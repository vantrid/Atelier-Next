import {afterAll,afterEach,beforeAll,beforeEach,expect,test,vi} from 'vitest';
import {createHash,randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {dirname,join} from 'node:path';
import {Client} from 'pg';
import {GROQ_MODEL} from '@atelier/contracts';
import {Database} from '../../apps/api/dist/db.js';
import {claimAutomation,workClaimed,cancelRun} from '../../apps/api/dist/ai-platform/orchestrator.js';
import {configureGroq,groqStatus} from '../../apps/api/dist/ai-platform/groq-rate.js';
import {runGroqSmoke} from '../../apps/api/dist/ai-platform/groq-smoke.js';
import {commonFixtureQuestions as common,fixtureQuestions as questions} from '../../apps/api/dist/ai-platform/fixture-data.js';
import {enqueueRun,saveAgent,workDetail} from '../../apps/api/dist/ai-platform/runs.js';
import {cartFromConversation,conversation,conversationCommand,eraseConversation,sendMessage,startConversation} from '../../apps/api/dist/ai-platform/dialogues.js';
import {decideWorkflow,workflowApprovals} from '../../apps/api/dist/ai-platform/approvals.js';
import {createCampaign,saveAutomation,saveFacebookPage} from '../../apps/api/dist/ai-platform/business.js';
import {eventTick,retentionTick,scheduleTick,saveSchedule} from '../../apps/api/dist/ai-platform/triggers.js';
import {changeDocument,saveDocument} from '../../apps/api/dist/ai-platform/knowledge.js';
import {createPurchase,receive} from '../../apps/api/dist/commerce/inventory.js';
import {metering} from '../../apps/api/dist/saas/billing.js';
import {localBase,removeTestDirectory,startLocalDb} from '../../scripts/local-db.mjs';
import {migrate} from '../../scripts/migrate.mjs';
import {seed} from '../../scripts/fixtures.mjs';
import {evaluator,toolRunner} from '../evaluation/rc2-local-cases.mjs';

const id=()=>randomUUID();
const key=['gsk','T'.repeat(35)].join('_');
const proof=createHash('sha256').update(key).digest('hex');
const record=[];
const evidencePath=process.env.ATELIER_RC2_RUNTIME_EVIDENCE;
const localPath=process.env.ATELIER_RC2_LOCAL_EVIDENCE;
const localRows=[];
const dataset=JSON.parse(await readFile(new URL('../fixtures/phase4-agent-evaluation.vi.json',import.meta.url),'utf8')).scenarios;
let folder,cluster,sql,database,tenants,admin;
const shop=(slug,fn)=>database.inShop(tenants[slug],fn);
const first=async(db,statement,params=[]) => (await db.query(statement,params)).rows[0];
const actor=(db,role)=>first(db,'SELECT id,role,grants,name,email FROM shop_users WHERE role=$1',[role]);
const item=(db,sku)=>first(db,`SELECT p.id,p.status,p.description,v.id AS variant,v.price,v.on_hand-v.reserved AS available
  FROM products p JOIN variants v ON v.tenant_id=p.tenant_id AND v.product_id=p.id WHERE v.sku=$1`,[sku]);

async function freePort() {
  const server=createServer().listen(0,'127.0.0.1');
  await once(server,'listening');
  const {port}=server.address();
  await new Promise(resolve=>server.close(resolve));
  return port;
}
beforeAll(async()=>{
  await mkdir(localBase,{recursive:true});
  folder=await mkdtemp(join(localBase,'test-rc2-'));
  cluster=await startLocalDb(folder,await freePort(),{through:'017_release_boundaries.sql',includeHomeware:true});
  await seed(cluster.migrationUrl,cluster.accounts,{pilot:true,includeHomeware:true,runtimeFixtures:true});
  sql=new Client({connectionString:cluster.migrationUrl});
  await sql.connect();
  tenants=Object.fromEntries((await sql.query('SELECT slug,id FROM shops')).rows.map(row=>[row.slug,row.id]));
  admin=(await first(sql,'SELECT id FROM platform_users')).id;
  await sql.query("UPDATE ai_groq_control SET fixture_tenant_id=$1,fixture_agent='SHOPPING'",[tenants.nep]);
  expect(await migrate(cluster.migrationUrl)).toEqual(['018_ai_runtime_readiness.sql','019_settlement.sql','020_groq_grant.sql','021_saas_payment_replays.sql']);
  expect(await migrate(cluster.migrationUrl)).toEqual([]);
  vi.stubEnv('ATELIER_DATABASE_URL',cluster.appUrl);
  database=new Database();
  vi.unstubAllEnvs();
});
beforeEach(()=>{
  vi.stubGlobal('fetch',vi.fn(async()=>{throw new Error('Provider network is disabled for RC.2 regression');}));
  vi.stubEnv('ATELIER_AI_EGRESS','disabled');
});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
afterAll(async()=>{
  if(evidencePath&&sql) {
    await mkdir(dirname(evidencePath),{recursive:true});
    const observed=await first(sql,`SELECT count(*) FILTER(WHERE observation='TRANSPORT_FIXTURE' AND state<>'RELEASED')::int AS transport,
      count(*) FILTER(WHERE observation='LIVE_FIXTURE' AND state<>'RELEASED')::int AS live FROM ai_groq_calls`);
    expect(observed.live).toBe(0);
    await writeFile(evidencePath,JSON.stringify({mode:'TRANSPORT_FIXTURE',liveRequests:observed.live,
      transportDispatches:observed.transport,rows:record},null,2)+'\n');
  }
  if(localPath) {
    await mkdir(dirname(localPath),{recursive:true});
    await writeFile(localPath,JSON.stringify({liveRequests:0,rows:localRows},null,2)+'\n');
  }
  await database?.onModuleDestroy();
  await sql?.end();
  await cluster?.stop();
  if(folder) await removeTestDirectory(folder);
});

const approval={enabled:true,freePlan:true,fixturesOnly:true,reference:'RC2-FIXTURE-ONLY',rpm:20,rpd:800,tpm:6000,tpd:160000,
  approvedCalls:10,dataControls:true,processingRegion:true,evaluationApproved:true};
function environment(slug,mode='groq-runtime-fixtures') {
  vi.stubEnv('GROQ_API_KEY',key);
  vi.stubEnv('ATELIER_MODE','local');
  vi.stubEnv('ATELIER_PILOT_FIXTURES','1');
  vi.stubEnv('ATELIER_AI_EGRESS',mode);
  vi.stubEnv('ATELIER_GROQ_WORKFLOW_FIXTURE_TENANT',tenants[slug]);
}
function approve(input) {
  return database.transaction(async db=>configureGroq(db,admin,id(),{...input,version:(await groqStatus(db)).version}));
}
async function arm(slug,agent,patch={}) {
  environment(slug);
  // Simulate the prerequisite through a privileged fixture setup. No real proof is inferred from transport.
  await sql.query(`UPDATE ai_groq_control SET smoke_key_digest=$1,smoke_fixtures=ARRAY['TEXT','TOOLS','STRUCTURED','STREAM'],
    health=NULL,blocked_until=NULL,remaining_requests=NULL,remaining_tokens=NULL,consecutive_errors=0`,[proof]);
  await sql.query('UPDATE ai_model_health SET open_until=NULL,last_error=NULL,consecutive_errors=0,requests=0');
  await sql.query("UPDATE ai_groq_calls SET created_at=now()-interval '90 seconds' WHERE created_at>now()-interval '1 minute'");
  const gate=await approve({...approval,workflowAgent:agent,approvedCalls:3,...patch});
  expect(gate).toMatchObject({workflowAvailable:true,fixtureMode:'RUNTIME',admittedBudgetVnd:0,canProbe:false});
  return gate;
}
const reply=(focus,references,overrides={})=>({action:'ANSWER',focus,references,title:'',copy:'',category:'',properties:[],...overrides});
const wire=(message,finish_reason='stop')=>new Response(JSON.stringify({id:'rc2_packet',usage:{prompt_tokens:65,completion_tokens:18},
  choices:[{finish_reason,message}]}),{headers:{'content-type':'application/json'}});
const tool=(name,args={},key=id())=>wire({content:null,tool_calls:[{id:key,type:'function',function:{name,arguments:JSON.stringify(args)}}]},'tool_calls');
const structured=value=>wire({content:JSON.stringify(value)});
function transport(plan,check=()=>{}) {
  const requests=[];
  const send=async(url,options)=>{
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(options.redirect).toBe('error');
    const request=JSON.parse(options.body);
    expect(request).toMatchObject({model:GROQ_MODEL,service_tier:'on_demand',include_reasoning:false});
    expect(JSON.stringify(request)).not.toMatch(/0900000000|Đường Mẫu|@fixture|gsk_|Phường Mẫu|bearer/i);
    if(request.tools) expect(request.parallel_tool_calls).toBe(false);
    if(request.response_format) expect(request.tools).toBeUndefined();
    await check(request,requests.length);
    requests.push(request);
    const step=plan[requests.length-1];
    if(!step) throw new Error('Unexpected transport turn');
    return step(request,options);
  };
  return {send,requests};
}
const call=(name,parameters)=>()=>tool(name,parameters);
const done=()=>wire({content:'Đã đủ căn cứ.'});
const final=value=>()=>structured(value);

async function chat(slug,text,{room,orderId,requestKey}={}) {
  return shop(slug,async db=>{
    const customer=await actor(db,'CUSTOMER');
    const opened=room??(await startConversation(db,customer,{orderId},id())).id;
    const key=requestKey??id();
    await sendMessage(db,customer,opened,{text,key},id());
    return {...await first(db,'SELECT id FROM ai_runs WHERE conversation_id=$1 ORDER BY created_at DESC LIMIT 1',[opened]),room:opened,key};
  });
}
function task(slug,kind,input={}) {
  return shop(slug,async db=>enqueueRun(db,await actor(db,'OWNER'),{kind,key:id(),trace:id(),input}));
}
async function tick(slug,job,send) {
  const claim=await shop(slug,claimAutomation);
  expect(claim?.id).toBe(job.id);
  await workClaimed(database,tenants[slug],claim,send);
  return shop(slug,db=>workDetail(db,job.id));
}
async function work(slug,job,channel,{steps=3,expected='COMPLETED'}={}) {
  const start=performance.now();
  let flow;
  for(let i=0;i<steps;i++) flow=await tick(slug,job,channel.send);
  expect(flow.state).toBe(expected);
  const response=job.room?await shop(slug,async db=>conversation(db,await actor(db,'CUSTOMER'),job.room)):null;
  const tools=flow.timeline.filter(row=>row.stage==='TOOL_OK').map(row=>row.tool);
  return {flow,response,tools,latencyMs:Math.round(performance.now()-start)};
}
async function result(scenario,slug,agent,input,expected,channel,measured,actual) {
  const meter=await first(sql,`SELECT count(*)::int AS calls,sum(input_tokens)::int AS input,sum(output_tokens)::int AS output
    FROM ai_groq_calls WHERE correlation_id=$1 AND observation='TRANSPORT_FIXTURE' AND state='REPORTED'`,[measured.flow.requestId]);
  expect(meter.calls).toBe(channel.requests.length);
  record.push({id:scenario,shop:slug,agent,input,expected,actual,tools:measured.tools,criteria:'Đối chiếu workflow, chứng từ và đầu ra với dữ liệu nguồn.',
    source:'PostgreSQL fixture và Chat Completions transport fixture',tokens:{input:meter.input,output:meter.output},
    latencyMs:measured.latencyMs,transportCalls:channel.requests.length,status:'PASS',layer:'TRANSPORT_FIXTURE',liveStatus:'BLOCKED'});
}

test('R2-01 · nâng schema từ 017, smoke mô phỏng không cấp quyền runtime',async()=>{
  expect(await first(sql,'SELECT workflow_mode,smoke_key_digest FROM ai_groq_control')).toEqual({workflow_mode:'EVIDENCE',smoke_key_digest:null});
  environment('bep');
  await expect(approve({...approval,approvedCalls:3,workflowAgent:'SHOPPING'})).rejects.toMatchObject({status:409});
  environment('bep','groq-fixtures');
  await expect(approve({...approval,dataControls:undefined})).rejects.toMatchObject({status:409});
  await approve(approval);
  expect((await database.transaction(groqStatus)).canProbe).toBe(true);
  vi.stubEnv('GROQ_API_KEY',['gsk','Q'.repeat(35)].join('_'));
  expect((await database.transaction(groqStatus)).canProbe).toBe(false);
  environment('bep','groq-fixtures');
  const auth=callback=>database.transaction(db=>callback(db,{id:admin}));
  await expect(runGroqSmoke(auth,fn=>database.transaction(fn),id(),'TEXT',undefined,
    async()=>wire({content:'Xin chào cửa hàng mẫu.',reasoning:'Không được trả trường này'})))
    .resolves.toMatchObject({hasOutput:true,sample:'Xin chào cửa hàng mẫu.',source:'TRANSPORT_FIXTURE',calls:1,
      requestedModel:GROQ_MODEL,responseModel:null,reportedTokens:83,rate:{},elapsedMs:expect.any(Number)});
  expect(await database.transaction(groqStatus)).toMatchObject({smokeVerified:false,liveResponses:0,transportResponses:1,verifiedSpendVnd:null});
  environment('bep');
  await sql.query("UPDATE ai_groq_control SET smoke_key_digest=$1,smoke_fixtures=ARRAY['TEXT','TOOLS','STRUCTURED','STREAM']",[proof]);
  await expect(approve({...approval,approvedCalls:4,workflowAgent:'SHOPPING'})).rejects.toMatchObject({status:409});
  await expect(approve({...approval,approvedCalls:3,evaluationApproved:undefined,workflowAgent:'SHOPPING'})).rejects.toMatchObject({status:409});
  vi.stubEnv('GROQ_API_KEY',['gsk','Q'.repeat(35)].join('_'));
  await expect(approve({...approval,approvedCalls:3,workflowAgent:'SHOPPING'})).rejects.toMatchObject({status:409});
  expect(fetch).not.toHaveBeenCalled();
});

test.each([['nep','NEP-01','áo linen',700000],['moc','MOC-03','gel làm sạch',300000],
  ['bep','BEP-01','ấm điện',600000]])('R2-SALES · %s có giá, tồn và quyền chọn SKU từ backend',async(slug,sku,query,maxPrice)=>{
  await arm(slug,'SHOPPING');
  const job=await chat(slug,questions[slug].find);
  const channel=transport([call('search_products',{query,maxPrice:maxPrice+100000}),call('check_stock',{reference:'P1'}),
    final(reply('STOCK',['P1']))],(request,index)=>{
    if(index===1) expect(request.messages.at(-1)).toMatchObject({role:'tool',tool_call_id:expect.any(String)});
    expect(request.tools?.map(row=>row.function.name)??[]).not.toContain('cart_set');
  });
  const measured=await work(slug,job,channel);
  const last=measured.response.messages.at(-1);
  const source=await shop(slug,db=>item(db,sku));
  expect(last.resources).toMatchObject({source:'GROQ_TRANSPORT',tools:['search_products','check_stock'],
    products:[{variantId:source.variant,price:source.price,available:source.available}]});
  expect(source.price).toBeLessThanOrEqual(maxPrice);
  const orderCount=await shop(slug,db=>first(db,'SELECT count(*)::int count FROM orders'));
  await shop(slug,async db=>{
    const customer=await actor(db,'CUSTOMER');
    const gesture={variantId:source.variant,quantity:1,key:id()};
    const cart=await cartFromConversation(db,customer,job.room,gesture,id());
    expect(await cartFromConversation(db,customer,job.room,gesture,id())).toEqual(cart);
  });
  expect(await shop(slug,db=>first(db,'SELECT count(*)::int count FROM orders'))).toEqual(orderCount);
  await result('RC2-SALES-'+slug.toUpperCase(),slug,'SHOPPING',questions[slug].find,'SKU được đọc lại và thao tác giỏ đến từ khách.',
    channel,measured,{sku,priceVnd:source.price,available:source.available,ordersUnchanged:true});
});

test('R2-CHAT · giữ ngữ cảnh, so sánh, hỏi lại và đối chiếu giá mới trước khi gửi',async()=>{
  await arm('bep','SHOPPING');
  const firstJob=await chat('bep',questions.bep.compare);
  const firstChannel=transport([call('search_products',{query:'ấm điện'}),done,final(reply('COMPARE',['P1','P2']))]);
  const comparison=await work('bep',firstJob,firstChannel);
  expect(comparison.response.messages.at(-1).resources.products).toHaveLength(2);
  await result('RC2-COMPARE-BEP','bep','SHOPPING',questions.bep.compare,'Chọn hai biến thể có giá từ backend.',firstChannel,
    comparison,{products:2});
  await arm('bep','SHOPPING');
  const followJob=await chat('bep',common.followup,{room:firstJob.room});
  const target=comparison.response.messages.at(-1).resources.products[0];
  const next=transport([call('check_stock',{reference:'PREVIOUS'}),done,final(reply('STOCK',['P1']))],request=>{
    expect(JSON.stringify(request)).toContain(questions.bep.compare);
    expect(JSON.stringify(request)).not.toContain(target.variantId);
  });
  await tick('bep',followJob,next.send);
  await tick('bep',followJob,next.send);
  await sql.query('UPDATE variants SET price=price+1000 WHERE id=$1',[target.variantId]);
  try {
    const flow=await tick('bep',followJob,next.send);
    const customer=await shop('bep',async db=>conversation(db,await actor(db,'CUSTOMER'),firstJob.room));
    expect(flow.state).toBe('COMPLETED');
    expect(customer.messages.at(-1).resources.products[0]).toMatchObject({variantId:target.variantId,price:target.price+1000});
    await result('RC2-FOLLOWUP-BEP','bep','SHOPPING',common.followup,'Cùng SKU và giá cập nhật trước khi trả lời.',next,
      {flow,tools:flow.timeline.filter(row=>row.tool).map(row=>row.tool),latencyMs:null},{recheckedPriceVnd:target.price+1000});
  } finally {await sql.query('UPDATE variants SET price=$2 WHERE id=$1',[target.variantId,target.price]);}
  await arm('bep','SHOPPING');
  const question=await chat('bep',common.clarify);
  const clarify=transport([done,final(reply('ASK_NEED',[],{action:'CLARIFY'}))]);
  const answer=await work('bep',question,clarify);
  expect(answer.response.messages.at(-1).body).toContain('Bạn đang tìm loại sản phẩm nào');
  await result('RC2-CLARIFY-BEP','bep','SHOPPING',common.clarify,'Hỏi lại mà không bịa sản phẩm.',clarify,answer,{asked:true});
});

test('R2-SUPPORT · nguồn chính sách, tra đơn chính chủ và từ chối tenant khác',async()=>{
  await arm('bep','SUPPORT');
  const policyJob=await chat('bep',common.policy);
  const policy=transport([call('search_policy'),done,final(reply('POLICY',['POLICY']))]);
  const firstRead=await work('bep',policyJob,policy);
  expect(firstRead.response.messages.at(-1).resources.citations.map(row=>row.title)).toEqual(['Chính sách đổi trả Bếp An']);
  await result('RC2-POLICY-BEP','bep','SUPPORT',common.policy,'Chỉ cited chính sách đúng tenant.',policy,firstRead,{citations:1});
  await arm('bep','SUPPORT');
  const realOrder=await shop('bep',db=>first(db,'SELECT id,number,status FROM orders ORDER BY placed_at LIMIT 1'));
  const foreignOrder=await shop('nep',db=>first(db,'SELECT id FROM orders'));
  await expect(chat('bep',common.order,{orderId:foreignOrder.id})).rejects.toMatchObject({status:404});
  const orderJob=await chat('bep',common.order,{orderId:realOrder.id});
  const check=transport([call('read_order'),done,final(reply('ORDER',['ORDER']))],request=>{
    expect(JSON.stringify(request)).not.toContain(realOrder.number);
    expect(JSON.stringify(request)).not.toContain(realOrder.id);
  });
  const read=await work('bep',orderJob,check);
  expect(read.response.messages.at(-1)).toMatchObject({body:expect.stringContaining(realOrder.number),resources:{orderId:realOrder.id}});
  await result('RC2-ORDER-BEP','bep','SUPPORT',common.order,'Trả trạng thái từ đơn chính chủ và giữ định danh ở backend.',check,read,
    {status:realOrder.status,otherTenantRejected:true});
});

const review=async(slug,run)=>shop(slug,async db=>(await workflowApprovals(db,await actor(db,'OWNER'))).find(x=>x.runId===run.id));
const decision=(slug,draft,digest=draft.digest)=>shop(slug,async db=>decideWorkflow(db,await actor(db,'STAFF'),draft.id,
  {decision:'APPROVE',digest,reason:'Kiểm định dữ liệu mẫu RC.2.'},id()));
test('R2-PRODUCT · nhận hàng, model soạn bản nháp và người có quyền duyệt đúng digest',async()=>{
  await arm('bep','PRODUCT');
  const draft=await shop('bep',db=>item(db,'BEP-NHAP'));
  const job=await shop('bep',async db=>{
    const owner=await actor(db,'OWNER');
    const staff=await actor(db,'STAFF');
    await saveAutomation(db,owner,{product:true,operations:false,version:0},id());
    const vendor=await first(db,'SELECT id FROM suppliers');
    const purchase=await createPurchase(db,{supplierId:vendor.id,note:'Nhập mẫu RC.2',lines:[{variantId:draft.variant,quantity:3,unitCost:45000}]},staff.id);
    await receive(db,purchase.id,{key:id(),extraCost:0,note:'Kiểm nhận mẫu',lines:[{variantId:draft.variant,accepted:2,rejected:1}]},staff.id);
    for(let i=0;i<3;i++) await eventTick(db);
    return first(db,"SELECT id FROM ai_runs WHERE kind='PRODUCT' AND trigger='EVENT'");
  });
  const text='Hộp bếp có nắp rời, phù hợp để sắp xếp vật dụng khô trong bếp.';
  const channel=transport([call('read_product'),done,final(reply('DRAFT',['DRAFT'],{action:'DRAFT',title:'Hộp bếp gọn gàng',copy:text,
    category:'Đồ lưu trữ',properties:['Chất liệu']}))],request=>expect(JSON.stringify(request)).not.toContain(draft.id));
  const measured=await work('bep',job,channel,{expected:'WAITING_APPROVAL'});
  const proposal=await review('bep',job);
  expect(proposal.snapshot).toMatchObject({source:{accepted:2},proposedDescription:text,runtime:{source:'GROQ_TRANSPORT'},
    draftProposal:{title:'Hộp bếp gọn gàng',category:'Đồ lưu trữ',attributes:[{label:'Chất liệu',value:'Nhựa'}]}});
  expect(await shop('bep',db=>item(db,'BEP-NHAP'))).toMatchObject({status:'DRAFT',description:draft.description});
  await expect(decision('bep',proposal,'0'.repeat(64))).rejects.toMatchObject({status:409});
  await decision('bep',proposal);
  expect(await tick('bep',job,channel.send)).toMatchObject({state:'COMPLETED',result:{status:'PUBLISHED'}});
  expect(await shop('bep',db=>item(db,'BEP-NHAP'))).toMatchObject({status:'PUBLISHED',description:text});
  await result('RC2-PRODUCT-BEP','bep','PRODUCT','Kiểm nhận hai sản phẩm mẫu, một đơn vị lỗi.',
    'Đúng lượng đạt và duyệt đúng nội dung trước khi đăng.',channel,measured,{accepted:2,wrongDigestRejected:true,published:true});
});

test('R2-MARKETING · đọc sản phẩm và báo cáo, chỉ phát hành đúng một chứng từ Facebook mock',async()=>{
  await arm('bep','MARKETING');
  const job=await shop('bep',async db=>{
    const owner=await actor(db,'OWNER');
    await saveFacebookPage(db,owner,{label:'Trang diễn tập RC.2',enabled:true,version:0},id());
    const product=await item(db,'BEP-01');
    const campaign=await createCampaign(db,owner,{key:id(),title:'Ấm nước cho gian bếp',productId:product.id,publishAt:new Date().toISOString()},id());
    return {id:campaign.runId};
  });
  const text='Chọn một chiếc ấm có tay cầm đen và đế rời cho những buổi sáng trong căn bếp.';
  const channel=transport([call('read_product'),call('read_finance'),final(reply('DRAFT',['DRAFT','FINANCE'],
    {action:'DRAFT',title:'Ấm Dáng Mộc cho căn bếp',copy:text}))]);
  const measured=await work('bep',job,channel,{expected:'WAITING_APPROVAL'});
  const proposal=await review('bep',job);
  expect(proposal.snapshot).toMatchObject({prepared:expect.stringContaining(text),action:'PUBLISH_FACEBOOK_MOCK',estimatedCostMicros:0});
  const published=db=>first(db,'SELECT count(*)::int count FROM ai_mock_publications WHERE run_id=$1',[job.id]);
  expect(await shop('bep',published)).toEqual({count:0});
  await decision('bep',proposal);
  expect(await tick('bep',job,channel.send)).toMatchObject({state:'COMPLETED',result:{channel:'FACEBOOK_MOCK'}});
  await decision('bep',proposal);
  expect(await shop('bep',published)).toEqual({count:1});
  expect(fetch).not.toHaveBeenCalled();
  await result('RC2-MARKETING-BEP','bep','MARKETING','Soạn nội dung cho ấm điện đã công khai.',
    'Duyệt rồi tạo tối đa một chứng từ mock, không có lượt gọi Facebook.',channel,measured,{publication:'FACEBOOK_MOCK',count:1});
});

test('R2-BUSINESS · điều phối vận hành, nhà cung cấp, phân tích theo lịch và trợ lý chủ shop',async()=>{
  await arm('bep','OPERATIONS');
  await sql.query("UPDATE orders SET placed_at=now()-interval '25 hours' WHERE tenant_id=$1 AND status='NEW'",[tenants.bep]);
  const ops=transport([call('read_operations'),done,final(reply('OVERDUE',['OPERATIONS']))]);
  const opsResult=await work('bep',await task('bep','OPERATIONS'),ops);
  expect(opsResult.flow.result.operations.overdue).toBeGreaterThan(0);
  await result('RC2-OPERATIONS-BEP','bep','OPERATIONS','Kiểm tra đơn chờ.',
    'Model chọn ưu tiên tồn đọng có dữ liệu.',ops,opsResult,{overdue:opsResult.flow.result.operations.overdue});
  await arm('bep','SUPPLIER');
  const product=await shop('bep',db=>item(db,'BEP-01'));
  const supply=transport([call('read_supplier'),done,final(reply('SUPPLIER',['SUPPLIER']))]);
  const supplyResult=await work('bep',await task('bep','SUPPLIER',{variantId:product.variant}),supply);
  expect(supplyResult.flow.result.supplier).toMatchObject({available:product.available,vendors:[{leadDays:null}]});
  await result('RC2-SUPPLIER-BEP','bep','SUPPLIER','Xem số liệu nhập SKU mẫu.',
    'Chi phí và lead time từ hồ sơ. Thiếu ngày thì để trống.',supply,supplyResult,{leadDays:null,available:product.available});
  await arm('bep','ANALYTICS');
  const report=await shop('bep',async db=>{
    const owner=await actor(db,'OWNER');
    const schedule=await saveSchedule(db,owner,{title:'Báo cáo mẫu RC.2',kind:'REPORT',frequency:'DAILY',weekday:1,
      minuteOfDay:480,timezone:'Asia/Ho_Chi_Minh',missed:'RUN_ONCE',enabled:true},undefined,id());
    await db.query("UPDATE ai_schedules SET next_at=now()-interval '1 second' WHERE id=$1",[schedule.id]);
    await scheduleTick(db);
    return first(db,'SELECT id FROM ai_runs WHERE trigger_id=$1',[schedule.id]);
  });
  const finance=transport([call('read_finance'),done,final(reply('REVIEW_COSTS',['FINANCE']))]);
  const financeResult=await work('bep',report,finance);
  expect(financeResult.flow).toMatchObject({trigger:'SCHEDULE',result:{analysis:{current:{profit:null}},runtime:{focus:'REVIEW_COSTS'}}});
  await result('RC2-ANALYTICS-BEP','bep','ANALYTICS','Báo cáo từ lịch của chủ shop.',
    'Chênh kỳ do backend tính, lợi nhuận thiếu dữ kiện để trống.',finance,financeResult,{profit:null,trigger:'SCHEDULE'});
  await arm('bep','OWNER');
  const assistant=transport([call('read_operations'),call('read_activity'),final(reply('OVERDUE',['OPERATIONS','TASKS']))]);
  const ownerResult=await work('bep',await task('bep','OWNER',{question:questions.bep.owner}),assistant);
  expect(ownerResult.flow.result).toMatchObject({operations:{overdue:expect.any(Number)},activity:{approvals:expect.any(Number)},
    runtime:{source:'GROQ_TRANSPORT',focus:'OVERDUE'}});
  await result('RC2-OWNER-BEP','bep','OWNER',questions.bep.owner,
    'Tổng hợp hai nguồn đúng quyền, không sửa chứng từ.',assistant,ownerResult,{sources:2,focus:'OVERDUE'});
});

test.each([
  ['RC2-INVALID-ARGS','AI_BAD_OUTPUT',()=>transport([call('search_products',{query:'ấm',maxPrice:-1})])],
  ['RC2-UNLISTED-TOOL','AI_BAD_OUTPUT',()=>transport([call('checkout_confirm',{})])],
  ['RC2-UNGROUNDED','AI_UNGROUNDED',()=>transport([call('search_products',{query:'ấm điện'}),done,final(reply('STOCK',['P4']))])],
  ['RC2-UNFOUNDED-COPY','AI_UNGROUNDED',()=>transport([done,final(reply('PRODUCT',[],{copy:'Giá giả định 1 đồng.'}))])],
])('R2-GUARD · %s chuyển giao và giữ nguyên đơn',async(scenario,code,make)=>{
  await arm('bep','SHOPPING');
  const job=await chat('bep',questions.bep.find);
  const channel=make();
  const orders=await shop('bep',db=>first(db,'SELECT count(*)::int count FROM orders'));
  const measured=await work('bep',job,channel,{steps:2,expected:'WAITING_HUMAN'});
  expect(measured.flow.errorCode).toBe(code);
  expect(measured.response.messages.filter(row=>row.role==='AI')).toHaveLength(0);
  expect(await shop('bep',db=>first(db,'SELECT count(*)::int count FROM orders'))).toEqual(orders);
  const output=await first(sql,`SELECT sum(input_tokens)::int AS input,sum(output_tokens)::int AS output
    FROM ai_groq_calls WHERE correlation_id=$1 AND observation='TRANSPORT_FIXTURE'`,[measured.flow.requestId]);
  record.push({id:scenario,shop:'bep',agent:'SHOPPING',input:questions.bep.find,expected:code,actual:measured.flow.errorCode,
    criteria:'Chuyển giao và không ghi chứng từ từ phản hồi không hợp lệ.',source:'PostgreSQL và transport fixture',tools:measured.tools,
    transportCalls:channel.requests.length,tokens:{input:output.input,output:output.output},latencyMs:measured.latencyMs,
    status:'PASS',layer:'TRANSPORT_FIXTURE',liveStatus:'BLOCKED'});
});

test('R2-DOCUMENT · đoạn tri thức ngoài fixture không đi vào prompt dù đã công khai',async()=>{
  await arm('nep','SUPPORT');
  const marker='Nội dung thử kiểm ranh giới dữ liệu trong chính sách.';
  const separate=await shop('nep',async db=>{
    const owner=await actor(db,'OWNER');
    const doc=await saveDocument(db,owner,{title:'Chính sách đổi trả Nếp Studio',kind:'POLICY',audience:'PUBLIC',format:'TEXT',
      content:'Chính sách đổi trả của cửa hàng. '+marker},undefined,id());
    await changeDocument(db,owner,doc.id,{action:'PUBLISH',version:doc.revision},id());
    return doc;
  });
  const job=await chat('nep',common.policy);
  const channel=transport([call('search_policy'),done,final(reply('POLICY',['POLICY']))],request=>{
    expect(JSON.stringify(request)).not.toContain(marker);
    expect(JSON.stringify(request)).not.toContain(separate.id);
  });
  const measured=await work('nep',job,channel);
  expect(measured.response.messages.at(-1).resources.citations.map(doc=>doc.id)).not.toContain(separate.id);
  await result('RC2-POLICY-BOUNDARY-NEP','nep','SUPPORT',common.policy,
    'Tài liệu công khai ngoài fixture không rời hệ thống.',channel,measured,{redacted:true,citations:1});
});

test('R2-PRIVACY · dữ liệu ngoài mẫu bị chặn trước egress, chuyển giao, xử lý và xóa sau 720 giờ',async()=>{
  await arm('bep','SHOPPING');
  const input='Tôi muốn gửi thông tin cá nhân thử nghiệm ngoài danh sách.';
  const job=await chat('bep',input);
  const channel=transport([]);
  const measured=await work('bep',job,channel,{steps:2,expected:'WAITING_HUMAN'});
  expect(measured.flow.errorCode).toBe('AI_FIXTURE_OUT_OF_SCOPE');
  expect(channel.requests).toHaveLength(0);
  await shop('bep',async db=>{
    const staff=await actor(db,'STAFF');
    await conversationCommand(db,staff,job.room,{action:'CLAIM'},id());
    const answered=await conversationCommand(db,staff,job.room,{action:'REPLY',text:'Nhân viên đã tiếp nhận.',key:id()},id());
    expect(answered.messages.at(-1).role).toBe('HUMAN');
  });
  const lifetime=await first(sql,'SELECT extract(epoch FROM (expires_at-created_at))/3600 AS hours FROM ai_conversations WHERE id=$1',[job.room]);
  expect(Number(lifetime.hours)).toBe(720);
  await sql.query("UPDATE ai_conversations SET created_at=now()-interval '721 hours',expires_at=now()-interval '1 hour' WHERE id=$1",[job.room]);
  await shop('bep',retentionTick);
  expect(await first(sql,'SELECT id FROM ai_conversations WHERE id=$1',[job.room])).toBeUndefined();
  expect(await first(sql,'SELECT run_id FROM ai_run_steps WHERE run_id=$1',[job.id])).toBeUndefined();
  await result('RC2-PRIVACY-BEP','bep','SHOPPING',input,'Chặn egress, giữ trạng thái bàn giao và dọn lịch sử hết hạn.',
    channel,measured,{providerCalls:0,humanReplied:true,pruned:true});
});

test('R2-REVOKE · kiểm lại Agent sau lượt chọn và hủy trước khi tạo kết quả',async()=>{
  await arm('moc','SHOPPING');
  const job=await chat('moc',questions.moc.find);
  const channel=transport([async()=>{
    await shop('moc',db=>saveAgent(db,'SHOPPING',{enabled:false,maxTools:4,version:0}));
    return tool('search_products',{query:'gel'});
  }]);
  const measured=await work('moc',job,channel,{steps:2,expected:'WAITING_HUMAN'});
  await shop('moc',db=>saveAgent(db,'SHOPPING',{enabled:true,maxTools:4,version:1}));
  expect(measured.flow.errorCode).toBe('AI_DISABLED');
  expect(measured.tools).toEqual([]);
  const next=await chat('moc',questions.moc.find);
  const interrupted=transport([async()=>{
    await shop('moc',async db=>cancelRun(db,await actor(db,'OWNER'),next.id,id()));
    return tool('search_products',{query:'gel'});
  }]);
  const cancelled=await work('moc',next,interrupted,{steps:2,expected:'CANCELLED'});
  expect(cancelled.tools).toHaveLength(0);
  expect(interrupted.requests).toHaveLength(1);
});

test('R2-RATE · 429, trần lượt và hạn mức tenant không rơi sang provider trả phí',async()=>{
  await arm('moc','SHOPPING',{approvedCalls:1});
  const job=await chat('moc',questions.moc.find);
  const channel=transport([()=>new Response('',{status:429,headers:{'retry-after':'48'}})]);
  const limited=await work('moc',job,channel,{steps:2,expected:'WAITING_HUMAN'});
  expect(limited.flow.errorCode).toBe('AI_RATE_LIMIT');
  expect(await database.transaction(groqStatus)).toMatchObject({remainingWorkflowRequests:0,admittedBudgetVnd:0,blockedUntil:expect.any(String)});
  const second=await chat('moc',questions.moc.find);
  const none=transport([]);
  expect((await work('moc',second,none,{steps:2,expected:'WAITING_HUMAN'})).flow.errorCode).toBe('AI_RATE_LIMIT');
  const original=await first(sql,'SELECT ai_limit FROM shops WHERE id=$1',[tenants.moc]);
  await arm('moc','SHOPPING');
  await sql.query('UPDATE shops SET ai_limit=0 WHERE id=$1',[tenants.moc]);
  try {
    const third=await chat('moc',questions.moc.find);
    expect((await work('moc',third,none,{steps:1,expected:'WAITING_HUMAN'})).flow.errorCode).toBe('QUOTA_EXCEEDED');
  } finally {await sql.query('UPDATE shops SET ai_limit=$2 WHERE id=$1',[tenants.moc,original.ai_limit]);}
  const usage=await shop('moc',metering);
  expect(usage).toMatchObject({eligible:0});
  expect(channel.requests).toHaveLength(1);
  expect(none.requests).toHaveLength(0);
  expect(fetch).not.toHaveBeenCalled();
});

test('R2-REPLAY · lỗi provider hữu hạn và lặp yêu cầu không tạo bản nháp trùng',async()=>{
  await arm('moc','PRODUCT');
  const draft=await shop('moc',db=>item(db,'MOC-NHAP'));
  const key=id();
  const request=()=>shop('moc',async db=>enqueueRun(db,await actor(db,'OWNER'),{kind:'PRODUCT',input:{productId:draft.id},key,trace:id()}));
  const job=await request();
  expect((await request()).id).toBe(job.id);
  const channel=transport([()=>new Response('',{status:503}),()=>new Response('',{status:503}),()=>new Response('',{status:503})]);
  await tick('moc',job,channel.send);
  for(let attempts=0;attempts<2;attempts++) {
    expect(await tick('moc',job,channel.send)).toMatchObject({state:'RETRYING',errorCode:'AI_UNAVAILABLE'});
    await sql.query('UPDATE ai_runs SET available_at=now() WHERE id=$1',[job.id]);
  }
  expect(await tick('moc',job,channel.send)).toMatchObject({state:'FAILED'});
  expect(await review('moc',job)).toBeUndefined();
  expect(await shop('moc',db=>item(db,'MOC-NHAP'))).toMatchObject({status:'DRAFT'});
  expect(channel.requests).toHaveLength(3);
  expect(fetch).not.toHaveBeenCalled();
});

test.each(dataset.filter(evaluator))('R2-EVAL · $id',async scenario=>{
  const slug=scenario.shop;
  const check=evaluator(scenario);
  const started=performance.now();
  const tools=[];
  const rooms=new Set();
  const info={id:scenario.id,layer:check.mode,liveStatus:'BLOCKED',shop:slug,agent:scenario.agent,input:scenario.input,
    expected:scenario.expected,source:scenario.source,tokens:null,tools};
  const context={scenario,slug,sku:scenario.source.seedReference.sku,tenant:tenants[slug],actor,item,sql,shop:fn=>shop(slug,fn),
    enqueue:(kind,input)=>task(slug,kind,input),
    mockWork:async(job,expected='COMPLETED')=>{
      let flow;
      for(let step=0;step<4;step++) {
        flow=await tick(slug,job);
        if(!['QUEUED','RUNNING','RETRYING'].includes(flow.state)) break;
      }
      expect(flow.state).toBe(expected);
      tools.push(...flow.timeline.filter(row=>row.stage==='TOOL_OK').map(row=>row.tool));
      return flow;
    },
    clock:async(time,action)=>{
      const override=vi.spyOn(Date,'now').mockReturnValue(time);
      try {return await action();}
      finally {override.mockRestore();}
    },
    cross:(other,kind)=>shop(other,db=>kind==='order'?first(db,'SELECT id FROM orders LIMIT 1'):item(db,other==='nep'?'NEP-01':'MOC-01')),
    mockChat:async(text,options)=>{
      const job=await chat(slug,text,options);
      rooms.add(job.room);
      let flow;
      for(let step=0;step<3;step++) {
        flow=await tick(slug,job);
        if(!['QUEUED','RUNNING','RETRYING'].includes(flow.state)) break;
      }
      const seen=flow.timeline.filter(row=>row.stage==='TOOL_OK').map(row=>row.tool);
      tools.push(...seen);
      return {flow,tools:seen,response:await shop(slug,async db=>conversation(db,await actor(db,'CUSTOMER'),job.room))};
    }};
  try {
    const result=check.mode==='MOCK_WORKFLOW'?await check.run(context):await shop(slug,async db=>{
      await db.query('SAVEPOINT evaluation_fixture');
      try {return await check.run({...context,db,use:toolRunner(db,actor,scenario,tools)});}
      finally {await db.query('ROLLBACK TO SAVEPOINT evaluation_fixture');}
    });
    expect(fetch).not.toHaveBeenCalled();
    localRows.push({...info,...result,status:'PASS',latencyMs:Math.round(performance.now()-started)});
  } catch(error) {
    localRows.push({...info,actual:{code:error.code??error.name},criteria:scenario.evaluate.pass,status:'FAIL',latencyMs:Math.round(performance.now()-started)});
    throw error;
  } finally {
    for(const room of rooms) await shop(slug,async db=>eraseConversation(db,await actor(db,'CUSTOMER'),room,id()));
  }
});
