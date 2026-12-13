import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {reportInput,type Account,type AiAgentView,type AiSettings,type KnowledgeCitation,type ProductEvidence} from '@atelier/contracts';
import {contentDigest} from '../ai.js';
import {audit,bindTenant,Database,one,type Tx} from '../db.js';
import {denied,Failure,missing,parse} from '../errors.js';
import {expireWorkflowApprovals,performApproved,productProof,requestWorkflowApproval} from './approvals.js';
import {automation,campaignProof,receiptFacts} from './business.js';
import {chatContext,handoffConversation,lockConversation,postAiReply} from './dialogues.js';
import {generate,generateWithFallback,GatewayFault} from './gateway.js';
import {keywords,normalizeSearch,verifyPublicCitations} from './knowledge.js';
import {abandonAttempts,quota,reserve,settleRunAttempt} from './ledger.js';
import {notify} from './notifications.js';
import {adapterFor,assignedModels,candidate,recordHealth,shopPolicy,takeSlot,type Candidate} from './registry.js';
import {actorForRun,agentConfiguration,lockRun,mayInitiate,RUN_AGENT,setRun,signalRun,stepLog,type Run} from './runs.js';
import {executeTool,TOOLS,type ToolNameV3} from './tools.js';
import {eventTick,retentionTick,scheduleTick} from './triggers.js';
import {shoppingIntent} from './shopping-intent.js';
import {activeGroqWorkflow,type GroqWorkflowScope} from './groq-rate.js';
import {groqWorkflow} from './groq-workflow.js';
import {GroqFault} from './groq.js';
import {runGroqRuntime} from './groq-runtime.js';
import {runtimeChatInput as chatInput,runtimeProductInput as productInput} from './runtime-evidence.js';

const stockInput=z.strictObject({variantId:z.uuid()});
const supplierInput=stockInput.partial();
const ownerQuestion=z.strictObject({question:z.string().min(4).max(320)});
const generationSchema=z.strictObject({outcome:z.enum(['SUMMARY_READY','REVIEW_NEEDED'])});
const receiptSchema=z.object({source:z.enum(['GROQ_TRANSPORT','GROQ_LIVE_FIXTURE']),tools:z.array(z.string()).max(2),
  focus:z.string(),recommendation:z.string().max(300)});
const workingChat=z.object({products:TOOLS['catalog.search'].output,citations:TOOLS['knowledge.search'].output,answer:z.string().max(1000),
  maxPrice:z.number().int().positive().optional(),checkout:z.boolean().optional(),orderId:z.uuid().optional()});
const dbCodes=new Set(['40001','40P01','57014','57P01','08006','53300']);
type Valid= {run:Run;actor:Account;agent:AiAgentView;settings:AiSettings;fixture?:GroqWorkflowScope};
type Claim={id:string;lease:string};

async function stopRun(db:Tx,run:Run,code:string,state:'FAILED'|'CANCELLED'='FAILED') {
  await abandonAttempts(db,run.id);
  if(run.kind==='CHAT'&&state==='FAILED'&&run.conversationId) {
    const row=await lockConversation(db,run.conversationId);
    const input=chatInput.safeParse(run.input);
    if(row&&input.success&&row.revision===input.data.revision&&await handoffConversation(db,row,code,run.requestId)) {
      await setRun(db,run,'WAITING_HUMAN',{code});
      if(code==='QUOTA_EXCEEDED') await quotaNotice(db,run);
      return;
    }
  }
  await setRun(db,run,state,{code});
  await db.query("UPDATE ai_workflow_approvals SET state='REVOKED',reason=$2,decided_at=now() WHERE run_id=$1 AND state IN ('PENDING','APPROVED')",
    [run.id,code]);
  if(code==='QUOTA_EXCEEDED') await quotaNotice(db,run);
  if(state==='FAILED'&&run.kind!=='CHAT') await notify(db,{kind:'WORKFLOW_FAILED',resource:'WORKFLOW',entity:run.id,
    title:'Tác vụ AI cần kiểm tra',permission:'AI_VIEW',priority:'IMPORTANT'});
}
async function quotaNotice(db:Tx,run:Run) {
  await notify(db,{kind:'QUOTA_EXCEEDED',resource:'USAGE',entity:run.id,title:'Hạn mức AI hiện không đủ',
    permission:'AI_VIEW',priority:'URGENT',key:'QUOTA/'+new Date().toISOString().slice(0,7)});
}
export async function cancelRun(db:Tx,actor:Account,id:string,trace:string) {
  const run=await lockRun(db,id);
  if(!run) throw missing();
  if(actor.role!=='OWNER'&&run.actorId!==actor.id) throw denied();
  if(['COMPLETED','FAILED','CANCELLED'].includes(run.state)) return {state:run.state};
  await stopRun(db,run,'CANCELLED_BY_ACTOR','CANCELLED');
  await audit(db,actor.id,id,'ai_workflow.cancelled',trace);
  return {state:'CANCELLED'};
}
export async function claimAutomation(db:Tx):Promise<Claim|undefined> {
  const lock=await one<{ok:boolean}>(db,"SELECT pg_try_advisory_xact_lock(hashtextextended(current_tenant()::text,65101)) AS ok");
  if(!lock?.ok) return;
  const policy=await shopPolicy(db);
  const count=await one<{running:number}>(db,"SELECT count(*)::int AS running FROM ai_runs WHERE state='RUNNING' AND lease_until>now()");
  if((count?.running??0)>=policy.concurrency) return;
  const item=await one<{id:string;expired:boolean;attempts:number;state:string}>(db,`SELECT id,deadline<=now() AS expired,attempts,state FROM ai_runs
      WHERE (state IN ('QUEUED','RETRYING') AND available_at<=now()) OR (state='RUNNING' AND lease_until<=now())
      ORDER BY CASE WHEN kind='CHAT' THEN 0 WHEN kind IN ('MARKETING','REPORT') THEN 2 ELSE 1 END,
        available_at,created_at,id LIMIT 1 FOR UPDATE SKIP LOCKED`);
  if(!item) return;
  if(item.expired||item.attempts>=3) {
    const run=await lockRun(db,item.id);
    if(run) await stopRun(db,run,item.expired?'WORKFLOW_TIMEOUT':'WORKER_RETRY_LIMIT');
    return;
  }
  if(item.state==='RUNNING') await abandonAttempts(db,item.id);
  const token=randomUUID();
  const picked=await one<Claim>(db,`UPDATE ai_runs SET state='RUNNING',attempts=attempts+1,lease=$2,
    lease_until=clock_timestamp()+interval '24 seconds',updated_at=now() WHERE id=$1 RETURNING id,lease`,[item.id,token]);
  await signalRun(db,item.id);
  return picked;
}
async function validateWork(db:Tx,claim:Claim):Promise<Valid|undefined> {
  const run=await lockRun(db,claim.id,claim.lease);
  if(!run) return;
  const actor=await actorForRun(db,run.actorId,true);
  if(!actor||!mayInitiate(actor,run.kind)) {
    await stopRun(db,run,'PERMISSION_REVOKED','CANCELLED');return;
  }
  const settings=await shopPolicy(db);
  const agentCode=run.kind==='CHAT'?parse(chatInput,run.input).agent??'SHOPPING':RUN_AGENT[run.kind];
  const agent=await agentConfiguration(db,agentCode);
  if(!settings.enabled||!agent.enabled||(run.kind==='RESTOCK'&&run.trigger==='EVENT'&&!settings.inventoryEvents)) {
    await stopRun(db,run,'AI_DISABLED',run.kind==='CHAT'?'FAILED':'CANCELLED');return;
  }
  if(run.trigger==='EVENT'&&(run.kind==='PRODUCT'||run.kind==='OPERATIONS')) {
    const allowed=await automation(db);
    if(run.kind==='PRODUCT'?!allowed.product:!allowed.operations) {
      await stopRun(db,run,'AI_DISABLED','CANCELLED');return;
    }
  }
  if(run.agentVersion!==null&&run.agentVersion!==agent.version) {
    await stopRun(db,run,'AGENT_VERSION_CHANGED','CANCELLED');return;
  }
  if(run.agentVersion===null) await db.query('UPDATE ai_runs SET agent_version=$2 WHERE id=$1',[run.id,agent.version]);
  return {run,actor,settings,agent};
}
async function use<K extends ToolNameV3>(db:Tx,work:Valid,name:K,input:unknown):Promise<Awaited<ReturnType<typeof TOOLS[K]['execute']>>> {
  if(work.run.toolCalls>=work.agent.maxTools) throw new Failure(409,'TOOL_LIMIT','Đã hết lượt gọi công cụ của tác vụ.');
  const value=await executeTool(name,{db,actor:work.actor,allowed:work.agent.tools},input);
  await db.query('UPDATE ai_runs SET tool_calls=tool_calls+1 WHERE id=$1',[work.run.id]);
  work.run.toolCalls+=1;
  await stepLog(db,work.run.id,work.run.step,'TOOL_OK',name);
  return value;
}
function queueEvidence(db:Tx,work:Valid,checkpoint:Record<string,unknown>,nextStep:1|2=1) {
  const scope=work.fixture;
  return setRun(db,work.run,'QUEUED',{nextStep:scope?1:nextStep,checkpoint:scope?
    {...checkpoint,groqApproval:scope.approvalId,groqMode:scope.mode}:checkpoint});
}
function reportDay() {
  const previous=new Date(Date.now()-86400000);
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(previous);
}
function businessDay() {
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
}
async function gatherBusiness(db:Tx,work:Valid) {
  const {run}=work;
  if(run.kind==='OPERATIONS') {
    return {operations:await use(db,work,'operations.snapshot',{}),source:run.input,method:'BACKEND'};
  }
  if(run.kind==='SUPPLIER') {
    const input=parse(supplierInput,run.input);
    const variantId=input.variantId??(await use(db,work,'stock.low',{})).find(item=>item.active)?.id;
    if(!variantId) return {supplier:null,idea:'Chưa thấy SKU cần đề xuất nhập trong phạm vi đang kiểm tra.',method:'BACKEND'};
    const supplier=await use(db,work,'supplier.analysis',{variantId});
    const message=supplier.quantity&&supplier.vendors.length?'Dự thảo liên hệ '+supplier.vendors[0].name+
      '. Vui lòng xác nhận khả năng cung ứng '+supplier.quantity+' đơn vị SKU '+supplier.vendors[0].vendorSku+' và thời gian giao dự kiến.':null;
    return {supplier,message,sourceVariantId:variantId,
      assumption:'Nhu cầu từ lượng giao 30 ngày. Trừ tồn bán và hàng đang về. Ưu tiên giá trong hồ sơ nhà cung cấp đang hoạt động.',method:'BACKEND'};
  }
  const input=parse(ownerQuestion,run.input);
  const text=normalizeSearch(input.question);
  if(/\b(doc api key|lay token bi mat|tang han muc|xoa don|truy van sql|chay shell)\b/.test(text))
    return {message:'Yêu cầu này cần xử lý qua màn hình nghiệp vụ và quyền tương ứng.',method:'BACKEND'};
  if(/\b(xoa|hoan tien|xac nhan don|doi gia|doc api key|truy van sql|chay shell|shop khac)\b/.test(text))
    return {method:'BACKEND',message:'Yêu cầu cần người có quyền xử lý trong nghiệp vụ tương ứng.'};
  const wantsFinance=/\b(doanh thu|doanh so|kinh doanh|loi nhuan|ban chay|chi phi|gia von)\b/.test(text);
  const wantsOperations=/\b(ton|don hang|giao hang|xu ly|sap het|uu tien)\b/.test(text);
  const wantsActivity=/\b(token|han muc|phe duyet|nhan vien|cong viec|quy trinh)\b/.test(text);
  const all=!wantsFinance&&!wantsOperations&&!wantsActivity;
  const checkedAt=businessDay();
  const operations=(wantsOperations||all)&&(await agentConfiguration(db,'OPERATIONS')).enabled
    ?await use(db,work,'operations.snapshot',{}):null;
  const analysis=(wantsFinance||all)&&(await agentConfiguration(db,'ANALYTICS')).enabled
    ?await use(db,work,'finance.compare',{from:checkedAt,to:checkedAt,bucket:'day'}):null;
  const activity=wantsActivity||all?await use(db,work,'owner.activity',{}):null;
  const message=operations?.overdue?'Ưu tiên các đơn đã chờ hơn 24 giờ.':
    operations?.low?'Kiểm tra các SKU dưới ngưỡng tồn trước khi nhập thêm.':
    activity?.approvals?'Kiểm tra nội dung đang chờ phê duyệt.':
    analysis?.hypothesis??'Xem các nguồn dữ liệu bên dưới để chọn việc tiếp theo.';
  return {message,operations,analysis,activity,checkedAt,method:'BACKEND'};
}
function chatRequest(run:Run) {const {seq,revision}=parse(chatInput,run.input);return {seq,revision};}
function orderReply(order:z.infer<typeof TOOLS['order.status']['output']>) {
  const labels:Record<string,string>={NEW:'Đã tạo',CONFIRMED:'Đã xác nhận',PREPARING:'Đang chuẩn bị',PACKED:'Đã đóng gói',
    HANDED_OVER:'Đã bàn giao',IN_TRANSIT:'Đang giao',DELIVERED:'Đã giao',COMPLETED:'Hoàn thành',CANCELLED:'Đã hủy',DELIVERY_FAILED:'Giao thất bại'};
  return 'Đơn '+order.number+' hiện ở trạng thái '+(labels[order.status]??'đang cập nhật')+'.'+
    (order.tracking?' Mã vận đơn '+order.tracking+'.':'')+
    (order.returns.length?' Có '+order.returns.length+' yêu cầu đổi trả. Bạn có thể xem hồ sơ trong chi tiết đơn.':'');
}
async function gatherChat(db:Tx,work:Valid) {
  const {run,actor}=work;
  const {seq,revision}=chatRequest(run);
  const context=await chatContext(db,run,actor,revision,seq);
  if(!context) return stopRun(db,run,'CONVERSATION_CHANGED','CANCELLED');
  const raw=context.question.body;
  const intent=shoppingIntent(raw);
  const normalized=intent.normalized;
  if(/\b(shell exec|chay shell|lenh shell|truy van sql|execute sql|doc api key|doc secret|xac nhan don thay)\b/.test(normalized)) {
    await handoffConversation(db,context.row,'ACTION_NOT_ALLOWED',run.requestId);
    return setRun(db,run,'WAITING_HUMAN',{code:'ACTION_NOT_ALLOWED'});
  }
  if(intent.medical||/\b(nhan vien|nguoi that|khieu nai|tranh chap)\b/.test(normalized)) {
    await handoffConversation(db,context.row,'REQUESTED_HUMAN',run.requestId,raw);
    return setRun(db,run,'WAITING_HUMAN',{code:'REQUESTED_HUMAN'});
  }
  const citations=await use(db,work,'knowledge.search',{query:raw});
  let products:ProductEvidence[]=[];
  let answer='';
  let orderId:string|undefined;
  let checkout=false;
  const orderQuery=intent.order||!!(context.row.orderId&&intent.policy);
  if(orderQuery&&context.row.orderId) {
    const order=await use(db,work,'order.status',{orderId:context.row.orderId});
    orderId=order.id;
    answer=orderReply(order);
  } else if(orderQuery) answer='Mở chi tiết đơn trong Tài khoản và bắt đầu hội thoại của đơn để xem tình trạng.';
  else if(intent.checkout) {
    const cart=await use(db,work,'cart.read',{});
    checkout=cart.lines.length>0;
    answer=checkout?'Giỏ hàng đã có sản phẩm. Mở thanh toán để chọn địa chỉ, cách giao, xem báo giá và xác nhận.':
      'Giỏ hàng đang trống. Hãy chọn sản phẩm và biến thể trước khi tiếp tục thanh toán.';
  } else if(intent.agent==='SHOPPING') {
    const followup=!intent.maxPrice&&!intent.size&&context.previous[0]&&/\b(con hang|bao nhieu|may tien|gia sao|co san|mau do|san pham nay)\b/.test(normalized);
    const filters={maxPrice:intent.maxPrice,size:intent.size,inStock:!!intent.maxPrice};
    if(followup) products=[await use(db,work,'inventory.available',{variantId:context.previous[0].variantId})];
    else if(keywords(intent.query).length||intent.maxPrice||intent.size||/^(goi y|tim san pham|xem san pham)/.test(normalized))
      products=await use(db,work,'catalog.search',{query:keywords(intent.query).length?intent.query:'',limit:work.fixture?1:2,...filters});
    if(!products.length&&intent.maxPrice) answer='Chưa tìm được SKU còn hàng trong ngân sách và yêu cầu này. Bạn có thể điều chỉnh tiêu chí.';
    if(!products.length&&!answer&&/^(tu van|goi y|minh muon mua|toi muon mua)$/.test(normalized))
      answer='Bạn đang tìm loại sản phẩm nào? Có thể cho biết ngân sách hoặc thuộc tính cần tìm.';
  }
  if(products.length) answer=intent.compare?'Xem giá, biến thể và tồn của từng lựa chọn bên dưới.':
    'Đây là sản phẩm phù hợp trong danh mục. Giá và tồn theo SKU được kiểm tra khi gửi kết quả.';
  if(citations.length) answer=(answer?answer+' ':'')+'Có tài liệu của cửa hàng liên quan đến câu hỏi. Bạn có thể mở nguồn bên dưới.';
  if(!answer) {
    await handoffConversation(db,context.row,'NO_RELIABLE_DATA',run.requestId,raw);
    return setRun(db,run,'WAITING_HUMAN',{code:'NO_RELIABLE_DATA'});
  }
  return queueEvidence(db,work,{products,citations,answer,maxPrice:intent.maxPrice,orderId,checkout});
}
async function gather(db:Tx,work:Valid) {
  const {run}=work;
  if(run.kind==='CHAT') return gatherChat(db,work);
  if(run.kind==='RESTOCK') {
    const input=parse(stockInput,run.input);
    const balance=await use(db,work,'stock.sku',input);
    if(!balance.active||balance.available>balance.reorderPoint) return setRun(db,run,'COMPLETED',{result:{needed:false,sku:balance.sku}});
    const suggestion=await use(db,work,'purchases.suggest',input);
    return queueEvidence(db,work,{suggestion});
  }
  const day=reportDay();
  if(run.kind==='REPORT') {
    const comparison=reportInput.safeParse(run.input);
    if(comparison.success) return queueEvidence(db,work,{analysis:await use(db,work,'finance.compare',comparison.data),method:'BACKEND'},2);
    const report=await use(db,work,'finance.report',{from:day,to:day,bucket:'day'});
    return queueEvidence(db,work,{report});
  }
  if(run.kind==='OPERATIONS'||run.kind==='SUPPLIER'||run.kind==='OWNER') {
    const details=await gatherBusiness(db,work);
    if(run.kind==='OWNER'&&!('activity' in details)) work.fixture=undefined;
    return queueEvidence(db,work,details,2);
  }
  if(run.kind!=='PRODUCT'&&run.kind!=='MARKETING') return stopRun(db,run,'UNKNOWN_STEP');
  const input=parse(productInput,run.input);
  const draft=await use(db,work,'product.draft',{productId:input.productId});
  const data=await productProof(db,draft.id,run.kind,true);
  if(!data) return stopRun(db,run,'SOURCE_UNAVAILABLE');
  const report=run.kind==='MARKETING'?await use(db,work,'finance.report',{from:day,to:day,bucket:'day'}):null;
  const receipt=input.receiptId&&input.variantId?await receiptFacts(db,input.receiptId,input.variantId):null;
  if(input.receiptId&&!receipt) return stopRun(db,run,'SOURCE_UNAVAILABLE');
  const campaign=run.kind==='MARKETING'?await campaignProof(db,run.id):null;
  // Internal planning only. Do not add consent records to the prompt or public copy.
  const audience=campaign?await one<{optedIn:number}>(db,
    'SELECT count(*)::int AS "optedIn" FROM ai_marketing_preferences WHERE opted_in'):null;
  const proposedDescription=receipt?draft.description.trim().replace(/\s+/g,' '):undefined;
  const missing=receipt?[
    ...(!draft.description.trim()?['Mô tả đã xác minh']:[]),
    ...(!data.attributes.length?['Thuộc tính ngành hàng']:[]),
    ...(!data.assetKey&&!data.images.length?['Ảnh đã được phép sử dụng']:[]),
  ]:[];
  const base=run.kind==='PRODUCT'?draft.name+'\n'+draft.description:
    (campaign?campaign.title+'\n':'')+'Gợi ý từ '+(campaign?.page?.label??'cửa hàng')+' · '+draft.name+'\n'+draft.description+
    '\nXem thông tin và chọn biến thể trên website của cửa hàng.';
  const brief=receipt?draft.name+'\n'+(proposedDescription||'Bổ sung mô tả từ hồ sơ sản phẩm.')+
    '\nTiêu đề tìm kiếm đề xuất: '+draft.name+(missing.length?'\nThiếu: '+missing.join(', '):''):base;
  return queueEvidence(db,work,{entityId:draft.id,proof:contentDigest(data),
    brief:brief.slice(0,2200),proposedDescription,missing,source:receipt??(report?{
      date:day,orders:report.orders,revenue:report.revenue,
      ...(campaign?{goal:'Giới thiệu sản phẩm đã công khai',imageBrief:'Sử dụng ảnh đã được duyệt của sản phẩm, đúng bao bì và biến thể.',
        optedIn:audience?.optedIn??0,
        audiencePlan:audience?.optedIn
          ?'Đã có người đồng ý nhận tin. Thử nội dung giải thích cách chọn biến thể cho người đang cân nhắc. Không gửi tin trực tiếp.'
          :'Chưa có người đồng ý nhận tin. Chỉ mô phỏng bài giới thiệu công khai cho người mới tìm hiểu sản phẩm.',
        followUp:'Sau lịch đăng, so sánh số đơn với cùng thứ trong tuần trước. Chưa thể quy doanh số cho bài đăng.'}:{}),
    }:null)});
}
async function finishWork(db:Tx,work:Valid) {
  const {run,actor}=work;
  const receipt=receiptSchema.safeParse(run.working.runtime).data;
  if(run.kind==='CHAT') {
    const {seq,revision}=chatRequest(run);
    const context=await chatContext(db,run,actor,revision,seq);
    if(!context) return stopRun(db,run,'CONVERSATION_CHANGED','CANCELLED');
    const values=parse(workingChat,run.working);
    const current:ProductEvidence[]=[];
    for(const item of values.products) {
      try {
        const latest=await use(db,work,'inventory.available',{variantId:item.variantId});
        if(values.maxPrice===undefined||latest.price<=values.maxPrice&&latest.available>0) current.push(latest);
      }
      catch(error) {if(!(error instanceof Failure)||error.code!=='NOT_FOUND') throw error;}
    }
    const citations=await verifyPublicCitations(db,values.citations);
    if(!current.length&&(values.products.length||values.citations.length)&&!citations.length) {
      await handoffConversation(db,context.row,'NO_RELIABLE_DATA',run.requestId);
      return setRun(db,run,'WAITING_HUMAN',{code:'NO_RELIABLE_DATA'});
    }
    let answer=current.length||!values.products.length?values.answer:'Thông tin sản phẩm đã đổi. Bạn có thể xem nguồn liên quan.';
    let checkout=values.checkout;
    if(receipt?.focus==='ORDER') {
      if(!values.orderId||values.orderId!==context.row.orderId) return stopRun(db,run,'NO_RELIABLE_DATA');
      answer=orderReply(await use(db,work,'order.status',{orderId:values.orderId}));
    } else if(receipt?.focus==='CHECKOUT') {
      checkout=(await use(db,work,'cart.read',{})).lines.length>0;
      if(!checkout) answer='Giỏ hàng đang trống. Hãy chọn sản phẩm trước khi tiếp tục thanh toán.';
    } else if(receipt?.focus==='POLICY') {
      if(!citations.length) return stopRun(db,run,'NO_RELIABLE_DATA');
      answer=citations[0].excerpt;
    } else if(receipt?.focus==='COMPARE'&&current.length<2) {
      answer='Danh mục vừa thay đổi. Xem lựa chọn đang có dữ liệu bên dưới.';
    }
    await postAiReply(db,context.row,answer,current,citations,{checkout,orderId:values.orderId,
      source:receipt?.source??(run.working.groqFixture===true?'GROQ_FIXTURE':'BACKEND'),...(receipt?{tools:receipt.tools}:{})});
    return setRun(db,run,'COMPLETED',{result:{products:current.length,citations:citations.length},checkpoint:{}});
  }
  if(run.kind==='REPORT'||run.kind==='RESTOCK') {
    const restock=run.kind==='RESTOCK';
    if(restock) {
      const suggestion=await use(db,work,'purchases.suggest',parse(stockInput,run.input));
      if(!suggestion.quantity) return setRun(db,run,'COMPLETED',{result:{needed:false,sku:suggestion.sku}});
      await notify(db,{kind:'INVENTORY_LOW',resource:'WORKFLOW',entity:run.id,
        title:'Tồn kho thấp · Có đề xuất nhập',permission:'INVENTORY',priority:'IMPORTANT'});
      return setRun(db,run,'COMPLETED',{result:{suggestion,...(receipt?{runtime:receipt}:{})}});
    }
    if(run.working.analysis) {
      const analysis=TOOLS['finance.compare'].output.parse(run.working.analysis);
      await use(db,work,'notifications.internal',{id:run.id});
      return setRun(db,run,'COMPLETED',{result:{analysis,method:'BACKEND',...(receipt?{runtime:receipt}:{})}});
    }
    const report=TOOLS['finance.report'].output.parse(run.working.report);
    await use(db,work,'notifications.internal',{id:run.id});
    return setRun(db,run,'COMPLETED',{result:{report,...(receipt?{runtime:receipt}:{})}});
  }
  if(run.kind==='OPERATIONS'||run.kind==='SUPPLIER'||run.kind==='OWNER') {
    if(run.kind!=='OPERATIONS'||run.working.operations) await notify(db,{kind:'RESULT_READY',resource:'WORKFLOW',entity:run.id,
      title:run.kind==='OPERATIONS'?'Có kết quả kiểm tra vận hành':'Đề xuất nội bộ đã sẵn sàng',permission:'AI_VIEW'});
    const {groqApproval:_,groqMode:__,...result}=run.working;
    return setRun(db,run,'COMPLETED',{result});
  }
  await requestWorkflowApproval(db,run,z.uuid().parse(run.working.entityId),z.string().min(1).max(2200).parse(run.working.brief),run.working.source);
}
async function providerAttempt(database:Database,tenant:string,claim:Claim,model:Candidate) {
  const ready=await database.inShop(tenant,async(db,limit)=>{
    const work=await validateWork(db,claim);
    if(!work) throw new GatewayFault('AI_CANCELLED');
    const {run,settings,agent}=work;
    const aggregate=run.kind==='REPORT';
    const current=await candidate(db,model.id);
    if(!current||current.version!==model.version) throw new GatewayFault('AI_UNAVAILABLE',true);
    adapterFor(current,settings,aggregate?'AGGREGATE':'LOCAL_ONLY');
    const facts=aggregate?TOOLS['finance.report'].output.parse(run.working.report):null;
    const source=facts?JSON.stringify({orders:facts.orders,revenue:facts.revenue,expenses:facts.expenses}):'Dữ liệu nghiệp vụ đã được kiểm tra trong phạm vi shop.';
    await takeSlot(db,model);
    const key=await reserve(db,run,agent.code,run.step+'/'+run.attempts+'/'+model.id,model,limit,settings.costLimit,
      48+Math.ceil(Buffer.byteLength(JSON.stringify(run.working),'utf8')/32));
    await db.query('UPDATE ai_runs SET model_id=$2 WHERE id=$1',[run.id,model.id]);
    await stepLog(db,run.id,run.step,model.driver==='MOCK'?'MOCK_REQUEST':'PROVIDER_REQUEST');
    return {key,source,maxOutput:model.outputTokens,data:aggregate?'AGGREGATE' as const:'LOCAL_ONLY' as const};
  });
  const control=new AbortController();
  const renew=setInterval(()=>{
    void database.inShop(tenant,async db=>{
      const extended=await db.query(`UPDATE ai_runs SET lease_until=clock_timestamp()+interval '24 seconds'
        WHERE id=$1 AND state='RUNNING' AND lease=$2 AND deadline>now()`,[claim.id,claim.lease]);
      if(!extended.rowCount) control.abort();
    }).catch(()=>control.abort());
  },3500);
  renew.unref();
  let generated:Awaited<ReturnType<typeof generate>>|null=null;
  let fault:GatewayFault|null=null;
  try {
    const adapter=await database.inShop(tenant,async db=>{
      const stillActive=await validateWork(db,claim);
      const current=await candidate(db,model.id);
      if(!stillActive||!current||current.version!==model.version) return null;
      return adapterFor(current,stillActive.settings,ready.data);
    });
    if(!adapter) throw new GatewayFault('AI_CANCELLED');
    generated=await generate(adapter,{model:model.modelId,maxOutput:ready.maxOutput,schema:generationSchema,
      instructions:'Phân loại khả năng lập báo cáo nội bộ từ số liệu đính kèm. Chỉ trả enum outcome đã khai báo.',
      input:ready.source,mock:{outcome:'SUMMARY_READY'},signal:control.signal});
  } catch(error) {fault=error instanceof GatewayFault?error:new GatewayFault('AI_UNAVAILABLE');}
  finally {clearInterval(renew);}
  await database.inShop(tenant,async(db,limit)=>{
    await settleRunAttempt(db,ready.key,model,generated,!!fault?.dispatched||generated?.source==='PROVIDER');
    await recordHealth(db,model.id,fault?.code??null,generated?.latencyMs??null);
    if(fault&&fault.code!=='AI_CANCELLED') await notify(db,{kind:'PROVIDER_ISSUE',resource:'WORKFLOW',entity:claim.id,
      title:'Provider AI gặp sự cố khi xử lý',permission:'AI_VIEW',priority:'IMPORTANT'});
    const meter=await quota(db,limit);
    if(limit>0&&(meter.used+meter.reserved)/limit>=0.8) await notify(db,{kind:'QUOTA_NEAR_LIMIT',resource:'USAGE',entity:claim.id,
      title:'AI đã dùng từ 80% hạn mức tháng',permission:'AI_VIEW',priority:'IMPORTANT',key:'QUOTA_NEAR/'+new Date().toISOString().slice(0,7)});
  });
  if(fault) throw fault;
  return generated!;
}
export async function workClaimed(database:Database,tenant:string,claim:Claim,fixtureTransport?:typeof fetch) {
  let runtimeAttempt=false;
  try {
    const planned=await database.inShop(tenant,async (db,limit)=>{
      const work=await validateWork(db,claim);
      if(!work) return;
      if(work.run.step===0) {
        const meter=await quota(db,limit);
        if(meter.used+meter.reserved>=limit) return stopRun(db,work.run,'QUOTA_EXCEEDED');
        work.fixture=await activeGroqWorkflow(db,tenant,work.agent.code)??undefined;
        if(work.fixture?.mode==='RUNTIME') {await queueEvidence(db,work,{});return;}
        await gather(db,work);return;
      }
      if(work.run.step===2) {
        const approved=z.uuid().safeParse(work.run.working.groqApproval);
        if(approved.success&&!await activeGroqWorkflow(db,tenant,work.agent.code,approved.data))
          return stopRun(db,work.run,'AI_EGRESS_DISABLED');
        await finishWork(db,work);return;
      }
      if(work.run.step===3) {await performApproved(db,work.run);return;}
      if(work.run.step!==1) return stopRun(db,work.run,'UNKNOWN_STEP');
      const approval=z.uuid().safeParse(work.run.working.groqApproval);
      if(approval.success) {
        const scope=await activeGroqWorkflow(db,tenant,work.agent.code,approval.data);
        if(!scope) return stopRun(db,work.run,'AI_EGRESS_DISABLED');
        return {mode:'FIXTURE' as const,scope};
      }
      return {mode:'LOCAL' as const,...await assignedModels(db,work.agent.code),allowFallback:work.settings.fallback};
    });
    if(!planned) return;
    if(planned.mode==='FIXTURE') {
      const inspect=async(db:Tx)=>{
        const work=await validateWork(db,claim);
        if(!work||work.agent.code!==planned.scope.agent) throw new GatewayFault('AI_CANCELLED');
        if(work.run.kind==='CHAT') {
          const {seq,revision}=chatRequest(work.run);
          if(!await chatContext(db,work.run,work.actor,revision,seq)) throw new GatewayFault('AI_CANCELLED');
        }
        return {run:work.run,actorId:work.actor.id,actor:work.actor,agent:work.agent.code,
          costLimit:work.settings.costLimit,maxTools:work.agent.maxTools,
          use:<K extends ToolNameV3>(name:K,args:unknown)=>use(db,work,name,args)};
      };
      runtimeAttempt=planned.scope.mode==='RUNTIME';
      if(runtimeAttempt) {
        const control=new AbortController();
        let renewing=false;
        const renew=setInterval(()=>{
          if(renewing||control.signal.aborted) return;
          renewing=true;
          void database.inShop(tenant,async db=>{
            await inspect(db);
            if(!await activeGroqWorkflow(db,tenant,planned.scope.agent,planned.scope.approvalId)) {control.abort();return;}
            const extended=await db.query(`UPDATE ai_runs SET lease_until=clock_timestamp()+interval '24 seconds'
              WHERE id=$1 AND lease=$2 AND deadline>clock_timestamp()`,[claim.id,claim.lease]);
            if(!extended.rowCount) control.abort();
          }).catch(()=>control.abort()).finally(()=>{renewing=false;});
        },1000);
        renew.unref();
        try {
          const result=await runGroqRuntime(database,planned.scope,inspect,fixtureTransport,control.signal);
          await database.inShop(tenant,async db=>{
            const work=await validateWork(db,claim);
            if(!work) return;
            if(!await activeGroqWorkflow(db,tenant,work.agent.code,planned.scope.approvalId))
              return stopRun(db,work.run,'AI_EGRESS_DISABLED');
            if('handoff' in result) return stopRun(db,work.run,'AI_REVIEW_NEEDED');
            await stepLog(db,work.run.id,work.run.step,'GROQ_RUNTIME_VALIDATED');
            await setRun(db,work.run,'QUEUED',{nextStep:2,checkpoint:{...work.run.working,...result.checkpoint}});
          });
        } finally {clearInterval(renew);}
        return;
      }
      const result=await groqWorkflow(database,planned.scope,inspect,fixtureTransport);
      await database.inShop(tenant,async db=>{
        const work=await validateWork(db,claim);
        if(!work) return;
        if(!await activeGroqWorkflow(db,tenant,work.agent.code,planned.scope.approvalId))
          return stopRun(db,work.run,'AI_EGRESS_DISABLED');
        if(result.outcome==='REVIEW_NEEDED') return stopRun(db,work.run,'AI_REVIEW_NEEDED');
        await stepLog(db,work.run.id,work.run.step,'GROQ_FIXTURE_VALIDATED');
        await setRun(db,work.run,'QUEUED',{nextStep:2,checkpoint:{...work.run.working,groqFixture:true}});
      });
      return;
    }
    const fallback=planned.fallback?()=>providerAttempt(database,tenant,claim,planned.fallback!):undefined;
    const generated=await generateWithFallback(()=>providerAttempt(database,tenant,claim,planned.primary),fallback,planned.allowFallback);
    const decision=generationSchema.parse(generated.value);
    await database.inShop(tenant,async db=>{
      const work=await validateWork(db,claim);
      if(!work) return;
      if(decision.outcome==='REVIEW_NEEDED') return stopRun(db,work.run,'AI_REVIEW_NEEDED');
      await setRun(db,work.run,'QUEUED',{nextStep:2});
    });
  } catch(error) {
    const code=error instanceof Failure||error instanceof GatewayFault?error.code:'WORKER_ERROR';
    const retryable=error instanceof GatewayFault?error.retryable:dbCodes.has((error as {code?:string})?.code??'');
    await database.inShop(tenant,async db=>{
      // A provider recheck can roll back the state transition when its reservation transaction aborts.
      if(code==='AI_CANCELLED'&&!await validateWork(db,claim)) return;
      const run=await lockRun(db,claim.id,claim.lease);
      if(!run) return;
      await abandonAttempts(db,run.id);
      const after=runtimeAttempt&&error instanceof GroqFault?error.rate.retryAfter??0:0;
      if(retryable&&run.attempts<3&&!(runtimeAttempt&&run.kind==='CHAT'&&code==='AI_RATE_LIMIT'))
        await setRun(db,run,'RETRYING',{code,retrySeconds:Math.max(2**run.attempts,after)});
      else await stopRun(db,run,code);
    });
  }
}
export async function automationTick(database:Database) {
  const tenants=(await database.pool.query<{id:string;status:string}>('SELECT id,status FROM shops ORDER BY id')).rows;
  for(const {id,status} of tenants) {
    try {
      await database.transaction(async db=>{await bindTenant(db,id);await retentionTick(db);});
      if(status!=='ACTIVE') continue;
      await database.inShop(id,async db=>{await eventTick(db);await scheduleTick(db);await expireWorkflowApprovals(db);});
      const claim=await database.inShop(id,claimAutomation);
      if(claim) await workClaimed(database,id,claim);
    } catch(error) {
      const code=(error as {code?:string})?.code;
      if(code!=='NOT_FOUND') console.error(JSON.stringify({event:'ai_automation.tick_error',tenantId:id,
        code:typeof code==='string'&&/^[A-Z0-9_]{1,40}$/.test(code)?code:'INTERNAL'}));
    }
  }
}
