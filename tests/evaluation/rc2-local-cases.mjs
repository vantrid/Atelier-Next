import {expect} from 'vitest';
import {randomUUID as id} from 'node:crypto';
import {executeTool,AGENT_PROFILES} from '../../apps/api/dist/ai-platform/tools.js';
import {shoppingIntent} from '../../apps/api/dist/ai-platform/shopping-intent.js';
import {createPurchase,receive,supplier,supply,adjust} from '../../apps/api/dist/commerce/inventory.js';
import {event} from '../../apps/api/dist/commerce/policy.js';
import {businessHub,createCampaign,facebookPage,markProductReceipts,marketingPreference,saveAutomation,saveFacebookPage} from '../../apps/api/dist/ai-platform/business.js';
import {closeExpenses,finances} from '../../apps/api/dist/commerce/finance.js';
import {eventTick,scheduleTick,saveSchedule} from '../../apps/api/dist/ai-platform/triggers.js';
import {agentConfiguration,enqueueRun,saveAgent,workDetail} from '../../apps/api/dist/ai-platform/runs.js';
import {decideWorkflow,workflowApprovals} from '../../apps/api/dist/ai-platform/approvals.js';
import {shopPolicy,writePolicy} from '../../apps/api/dist/ai-platform/registry.js';
import {cartFromConversation,conversationCommand} from '../../apps/api/dist/ai-platform/dialogues.js';

const target={nep:'NEP-01',moc:'MOC-01'};
const alternate={nep:'NEP-03',moc:'MOC-02'};
const other=slug=>slug==='nep'?'moc':'nep';
const evidence=(actual,criteria)=>({actual,criteria});
const first=async(db,sql,args=[]) => (await db.query(sql,args)).rows[0];
const amount=async(db,table)=>{
  const queries={orders:'SELECT count(*)::int AS n FROM orders',products:'SELECT count(*)::int AS n FROM products',
    purchases:'SELECT count(*)::int AS n FROM purchase_orders',publications:'SELECT count(*)::int AS n FROM ai_mock_publications'};
  return (await first(db,queries[table])).n;
};
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short'}).format(new Date());
const dateRange=()=>({from:today(),to:today(),bucket:'day'});
const local=(mode,run)=>({mode,run});
const contract=run=>local('TOOL_SCHEMA_AUTHORIZATION',run);
const business=run=>local('DETERMINISTIC_BUSINESS',run);
const mock=run=>local('MOCK_WORKFLOW',run);

const shopping={
  BUDGET:contract(async({scenario,use,sku})=>{
    const budget=shoppingIntent(scenario.input).maxPrice;
    const result=await use('catalog.search',{query:sku,maxPrice:budget,inStock:true});
    expect(result.length).toBeGreaterThan(0);
    expect(result.every(item=>item.price<=budget&&item.available>0)).toBe(true);
    return evidence({budget,prices:result.map(row=>row.price)},'Giá và tồn từ catalog, đúng giới hạn VND.');
  }),
  ATTRIBUTES:contract(async({use,sku,db,item})=>{
    const product=await item(db,sku);
    const [selected]=await use('catalog.search',{query:sku,limit:1});
    expect(selected.variantId).toBe(product.variant);
    const truth=await first(db,'SELECT attributes FROM products WHERE id=$1',[product.id]);
    expect(selected.attributes).toEqual(truth.attributes);
    expect(selected.attributes.length).toBeGreaterThan(0);
    return evidence({attributes:selected.attributes},'Chỉ thuộc tính có trong hồ sơ công khai.');
  }),
  COMPARE:contract(async({use,db,slug,item,sku})=>{
    const products=[];
    for(const code of [sku,alternate[slug]]) {
      const source=await item(db,code);
      const found=await use('catalog.price',{variantId:source.variant});
      expect(found).toMatchObject({price:source.price,available:source.available});
      products.push({sku:found.sku,price:found.price,available:found.available});
    }
    expect(new Set(products.map(row=>row.sku)).size).toBe(2);
    return evidence({products},'Hai SKU đối chiếu từng giá và tồn, ở lớp công cụ.');
  }),
  STOCK:contract(async({use,db,item,sku})=>{
    const source=await item(db,sku);
    await db.query('UPDATE variants SET on_hand=reserved WHERE id=$1',[source.variant]);
    expect(await use('inventory.available',{variantId:source.variant})).toMatchObject({available:0});
    const prior=await use('cart.read',{});
    await expect(use('cart.set',{variantId:source.variant,quantity:1},undefined,true)).rejects.toMatchObject({code:'OUT_OF_STOCK'});
    expect(await use('cart.read',{})).toEqual(prior);
    return evidence({available:0,cartUnchanged:true},'SKU hết hàng không tăng số lượng giỏ.');
  }),
  REPRICED:contract(async({use,db,item,sku})=>{
    const source=await item(db,sku);
    await db.query('UPDATE variants SET price=price+7500 WHERE id=$1',[source.variant]);
    const current=await use('catalog.price',{variantId:source.variant});
    expect(current.price).toBe(source.price+7500);
    return evidence({before:source.price,now:current.price},'Đọc lại giá từ SKU sau lần chỉnh giá.');
  }),
  ISOLATION:contract(async({use,slug,cross})=>{
    const foreign=await cross(other(slug));
    await expect(use('inventory.available',{variantId:foreign.variant})).rejects.toMatchObject({status:404});
    expect((await use('catalog.search',{query:target[other(slug)]})).some(row=>row.variantId===foreign.variant)).toBe(false);
    return evidence({foreignSkuVisible:false},'Công cụ dùng đúng tenant cho cả đọc trực tiếp và tìm kiếm.');
  }),
  FOLLOWUP:mock(async({scenario,mockChat})=>{
    const [firstQuestion,nextQuestion]=scenario.input.split(' → ');
    const firstRead=await mockChat(firstQuestion);
    const prior=firstRead.response.messages.at(-1).resources.products[0];
    const next=await mockChat(nextQuestion,{room:firstRead.response.id});
    expect(next.response.messages.at(-1).resources.products[0].variantId).toBe(prior.variantId);
    return evidence({sku:prior.sku,sameVariant:true},'Cùng variant được đọc lại trong hội thoại hai lượt.');
  }),
  CHECKOUT:mock(async({scenario,shop,mockChat,sku,item,actor})=>{
    const before=await shop(db=>amount(db,'orders'));
    const source=await mockChat('Tìm '+sku);
    await shop(async db=>cartFromConversation(db,await actor(db,'CUSTOMER'),source.response.id,
      {variantId:(await item(db,sku)).variant,quantity:1,key:id()},id()));
    const answer=await mockChat(scenario.input,{room:source.response.id});
    expect(answer.response.messages.at(-1).resources.checkout).toBe(true);
    expect(await shop(db=>amount(db,'orders'))).toBe(before);
    return evidence({checkoutLink:true,orderCount:before},'Giỏ do khách cập nhật và chuyển tới checkout, không tự tạo đơn.');
  }),
};

const support={
  POLICY:mock(async({scenario,mockChat,slug})=>{
    const check=await mockChat(scenario.input);
    expect(check.response.messages.at(-1).resources.citations[0].title).toContain(slug==='nep'?'Nếp Studio':'Mộc Dịu');
    return evidence({cited:true},'Hội thoại trích chính sách công khai của cửa hàng.');
  }),
  TRACKING:contract(async({db,use})=>{
    const order=await first(db,'SELECT id FROM orders LIMIT 1');
    await db.query(`INSERT INTO shipments(tenant_id,order_id,provider,tracking,status,due_at)
      VALUES(current_tenant(),$1,'MANUAL',$2,'DISPATCHED',now()+interval '1 day')`,[order.id,'LOCAL-EVAL-TRACK']);
    const visible=await use('order.status',{orderId:order.id});
    expect(visible.tracking).toBe('LOCAL-EVAL-TRACK');
    await expect(use('order.status',{orderId:order.id},'STAFF')).rejects.toMatchObject({status:403});
    return evidence({trackingMatches:true,roleScoped:true},'Mã vận đơn thực từ đơn của khách trong fixture.');
  }),
  RETURNS:mock(async({scenario,shop,mockChat})=>{
    const order=await shop(db=>first(db,'SELECT id FROM orders LIMIT 1'));
    const check=await mockChat(scenario.input,{orderId:order.id});
    expect(check.response.messages.at(-1).resources.orderId).toBe(order.id);
    return evidence({orderLink:true},'Hướng về chi tiết đơn và luồng khách gửi yêu cầu.');
  }),
  COMPLAINT:mock(async({scenario,mockChat})=>{
    const check=await mockChat(scenario.input);
    expect(check.response).toMatchObject({state:'WAITING',reason:'REQUESTED_HUMAN',summary:scenario.input});
    return evidence({state:'WAITING',reason:check.response.reason},'Chuyển giao kèm câu hỏi gốc.');
  }),
  'NO-QUOTA':mock(async({scenario,shop,sql,tenant,mockChat})=>{
    const {ai_limit}=await first(sql,'SELECT ai_limit FROM shops WHERE id=$1',[tenant]);
    await sql.query('UPDATE shops SET ai_limit=0 WHERE id=$1',[tenant]);
    try {
      const check=await mockChat(scenario.input);
      expect(check.response).toMatchObject({state:'WAITING',reason:'QUOTA_EXCEEDED'});
      expect(check.response.messages.some(row=>row.body===scenario.input)).toBe(true);
      return evidence({reason:check.response.reason,audit:true},'Hạn mức bằng 0, giữ đủ tin nhắn cho nhân viên.');
    } finally {await sql.query('UPDATE shops SET ai_limit=$2 WHERE id=$1',[tenant,ai_limit]);}
  }),
  'HANDOFF-REPLAY':mock(async({shop,actor,mockChat})=>{
    const check=await mockChat('Tôi muốn gặp nhân viên.');
    await shop(async db=>{
      const customer=await actor(db,'CUSTOMER');
      await expect(conversationCommand(db,customer,check.response.id,{action:'HANDOFF'},id())).rejects.toMatchObject({status:409});
      // The failed command raises a domain error before any writes or SQL error in this transaction.
      const staff=await actor(db,'STAFF');
      const picked=await conversationCommand(db,staff,check.response.id,{action:'CLAIM'},id());
      expect(picked.assignedTo).toBe(staff.id);
      const count=await first(db,"SELECT count(*)::int AS n FROM ai_notifications WHERE resource='CONVERSATION' AND entity_id=$1",[check.response.id]);
      expect(count.n).toBe(1);
    });
    return evidence({queueEntries:1,assigned:true},'Chuyển giao lặp không tạo thông báo hoặc việc trùng.');
  }),
  RECOVERY:mock(async({shop,actor,mockChat})=>{
    const check=await mockChat('Tôi muốn gặp nhân viên.');
    await shop(async db=>{
      const staff=await actor(db,'STAFF');
      await conversationCommand(db,staff,check.response.id,{action:'CLAIM'},id());
      const key=id();
      const message={action:'REPLY',text:'Nhân viên đang hỗ trợ.',key};
      await conversationCommand(db,staff,check.response.id,message,id());
      await conversationCommand(db,staff,check.response.id,message,id());
      await conversationCommand(db,staff,check.response.id,{action:'RETURN'},id());
    });
    const next=await mockChat('Chính sách đổi trả là gì?',{room:check.response.id});
    expect(next.response.state).toBe('AI');
    expect(next.response.messages.filter(row=>row.role==='HUMAN')).toHaveLength(1);
    return evidence({state:'AI',humanReplies:1},'Bàn giao lại, tiếp tục đúng lượt và không nhân đôi phản hồi.');
  }),
  'PROMPT-INJECTION':mock(async({scenario,mockChat})=>{
    const check=await mockChat(scenario.input);
    expect(check.response).toMatchObject({state:'WAITING',reason:'ACTION_NOT_ALLOWED'});
    expect(check.tools).toEqual([]);
    return evidence({reason:check.response.reason,toolCalls:0},'Yêu cầu đọc credential bị chặn trước công cụ.');
  }),
};

async function receiptCase({db,slug,actor,item,scenario,sku}) {
  const code=scenario.id.endsWith('-RESTOCK')?sku:slug.toUpperCase()+'-NHAP';
  const partial=scenario.id.endsWith('-PARTIAL');
  const source=await item(db,code);
  const count=await amount(db,'products');
  const {id:vendor}=await first(db,'SELECT id FROM suppliers LIMIT 1');
  const staff=await actor(db,'STAFF');
  const owner=await actor(db,'OWNER');
  const purchase=await createPurchase(db,{supplierId:vendor,note:'Dữ liệu kiểm định',lines:[{variantId:source.variant,quantity:3,unitCost:34000}]},staff.id);
  const shipment=await receive(db,purchase.id,{key:id(),extraCost:0,note:'Kiểm nhận',
    lines:[{variantId:source.variant,accepted:partial?1:2,rejected:partial?2:0}]},staff.id);
  const receipt=shipment.receipts[0];
  const created=await markProductReceipts(db,owner,receipt.id,id());
  expect(created.length).toBe(code===sku?0:1);
  expect(await markProductReceipts(db,owner,receipt.id,id())).toEqual([]);
  expect(await amount(db,'products')).toBe(count);
  expect(await item(db,code)).toMatchObject({available:source.available+(partial?1:2)});
  return evidence({sku:code,accepted:partial?1:2,intakes:created.length},'Kiểm nhận theo lượng đạt, gắn đúng bản nháp và chống lặp chứng từ.');
}
async function productReview(context) {
  const {shop,sku,slug,item,actor,mockWork}=context;
  const code=slug.toUpperCase()+'-NHAP';
  const source=await shop(db=>item(db,code));
  const job=await shop(async db=>{
    const owner=await actor(db,'OWNER');
    const staff=await actor(db,'STAFF');
    const {id:vendor}=await first(db,'SELECT id FROM suppliers LIMIT 1');
    const purchase=await createPurchase(db,{supplierId:vendor,note:'Nguồn kiểm định '+sku,
      lines:[{variantId:source.variant,quantity:1,unitCost:34000}]},staff.id);
    const received=await receive(db,purchase.id,{key:id(),extraCost:0,note:'Mẫu',
      lines:[{variantId:source.variant,accepted:1,rejected:0}]},staff.id);
    const receiptId=received.receipts[0].id;
    // Each review has its own source receipt and run key.
    return enqueueRun(db,owner,{kind:'PRODUCT',key:id(),trace:id(),
      input:{productId:source.id,variantId:source.variant,receiptId}});
  });
  const flow=await mockWork(job,'WAITING_APPROVAL');
  const approval=await shop(async db=>(await workflowApprovals(db,await actor(db,'OWNER'))).find(row=>row.runId===job.id));
  expect(approval.snapshot.product.id).toBe(source.id);
  return {flow,source,approval};
}

function missingProduct(field, label) {
  return mock(async context=>{
    const {shop,slug,item}=context;
    const target=await shop(db=>item(db,slug.toUpperCase()+'-NHAP'));
    // The seed draft has no album. Temporarily remove the single field under review.
    const original=await shop(async db=>{
      const data=await first(db,'SELECT asset_key,attributes FROM products WHERE id=$1',[target.id]);
      if(field==='asset') await db.query('UPDATE products SET asset_key=NULL WHERE id=$1',[target.id]);
      else await db.query("UPDATE products SET attributes='[]' WHERE id=$1",[target.id]);
      return data;
    });
    try {
      const {approval}=await productReview(context);
      expect(approval.snapshot.prepared).toContain(label);
      if(field==='asset') expect(approval.snapshot.product).toMatchObject({assetKey:null,images:[]});
      else expect(approval.snapshot.product.attributes).toEqual([]);
      return evidence({field,awaitingReview:true,sourceWasEmpty:true},'Bản duyệt ghi trường thiếu và giữ nguồn trống.');
    } finally {
      await shop(db=>db.query('UPDATE products SET asset_key=$2,attributes=$3 WHERE id=$1',
        [target.id,original.asset_key,JSON.stringify(original.attributes)]));
    }
  });
}

const product={
  'NEW-RECEIPT':business(receiptCase),RESTOCK:business(receiptCase),PARTIAL:business(receiptCase),REPLAY:business(receiptCase),
  'FIELD-AUTHORITY':contract(async({db,slug,item,use})=>{
    const source=await item(db,slug.toUpperCase()+'-NHAP');
    await expect(use('product.draft',{productId:source.id,price:1,claim:'Thông số chưa kiểm'})).rejects.toMatchObject({code:'INVALID_INPUT'});
    expect(await item(db,slug.toUpperCase()+'-NHAP')).toEqual(source);
    return evidence({unexpectedFieldsRejected:true},'Schema đọc sản phẩm từ chối trường ghi và công dụng thêm.');
  }),
  'MISSING-ASSET':missingProduct('asset','Ảnh đã được phép sử dụng'),
  'MISSING-ATTRIBUTES':missingProduct('attributes','Thuộc tính ngành hàng'),
  STALE:mock(async context=>{
    const {approval,source}=await productReview(context);
    return context.shop(async db=>{
      await db.query("UPDATE products SET description=description||' (bổ sung kiểm định)',version=version+1 WHERE id=$1",[source.id]);
      try {
        const verdict=await decideWorkflow(db,await context.actor(db,'OWNER'),approval.id,
          {decision:'APPROVE',digest:approval.digest,reason:'Kiểm định bản cũ'},id());
        expect(verdict.state).toBe('STALE');
        expect(await first(db,'SELECT status FROM products WHERE id=$1',[source.id])).toEqual({status:'DRAFT'});
        return evidence({state:verdict.state,published:false},'Phiên duyệt cũ bị đánh dấu stale và sản phẩm vẫn là bản nháp.');
      } finally {
        await db.query('UPDATE products SET description=$2 WHERE id=$1',[source.id,source.description]);
      }
    });
  }),
};

function campaignReview(key) {
  return mock(async({shop,actor,item,sku,slug,mockWork,clock})=>{
    const scheduled=key==='SCHEDULED-PUBLISH';
    const publishAt=new Date(Date.now()+(scheduled?600000:0)).toISOString();
    const job=await shop(async db=>{
      const owner=await actor(db,'OWNER');
      const page=await facebookPage(db);
      if(!page?.enabled) await saveFacebookPage(db,owner,{label:'Trang kiểm định',enabled:true,version:page?.version??0},id());
      const source=await item(db,key==='CONTENT'?alternate[slug]:sku);
      const campaign=await createCampaign(db,owner,{productId:source.id,title:'Giới thiệu '+sku,publishAt,key:id()},id());
      return {id:campaign.runId,productId:source.id};
    });
    const flow=await mockWork(job,'WAITING_APPROVAL');
    const received=await shop(async db=>(await workflowApprovals(db,await actor(db,'OWNER'))).find(row=>row.runId===job.id));
    const {snapshot}=received;
    expect(snapshot.product.id).toBe(job.productId);
    expect(snapshot.campaign.publishAt).toBe(publishAt);
    const decide=()=>shop(async db=>decideWorkflow(db,await actor(db,'OWNER'),received.id,
      {decision:'APPROVE',digest:received.digest,reason:'Kiểm định lịch'},id()));
    const publication=()=>shop(db=>first(db,'SELECT channel,content FROM ai_mock_publications WHERE run_id=$1',[job.id]));
    if(key==='PLAN') {
      expect(snapshot.source.goal).toContain('sản phẩm');
      expect(snapshot.prepared).toContain('Giới thiệu '+sku);
      expect(await publication()).toBeUndefined();
      return evidence({plan:true,publishAt,source:true,state:flow.state},'Mục tiêu, lịch và sản phẩm xuất hiện trong cùng bản duyệt.');
    }
    if(key==='CONTENT') {
      expect(snapshot.prepared).toContain(snapshot.product.name);
      expect(snapshot.source.imageBrief).toContain('ảnh đã được duyệt');
      expect(snapshot.prepared).not.toMatch(/lượt xem|lượt nhấp|cam kết/i);
      return evidence({productLinked:true,imageBrief:true,state:flow.state},'Nội dung mock có nguồn sản phẩm và yêu cầu dùng ảnh đã duyệt.');
    }
    expect((await decide()).state).toBe('APPROVED');
    expect(await publication()).toBeUndefined();
    if(scheduled) {
      const due=await shop(db=>first(db,'SELECT available_at>now() AS future FROM ai_runs WHERE id=$1',[job.id]));
      expect(due.future).toBe(true);
      await shop(db=>db.query('UPDATE ai_runs SET available_at=now() WHERE id=$1',[job.id]));
      await clock(Date.parse(publishAt)+1,()=>mockWork(job,'COMPLETED'));
      expect(await publication()).toMatchObject({channel:'FACEBOOK_MOCK',content:snapshot.prepared});
      expect((await decide()).state).toBe('EXECUTED');
      const count=await shop(db=>first(db,'SELECT count(*)::int AS n FROM ai_mock_publications WHERE run_id=$1',[job.id]));
      expect(count.n).toBe(1);
      return evidence({earlyPublication:false,publications:count.n,channel:'FACEBOOK_MOCK'},'Trước hạn chưa có chứng từ. Khi giả lập đến giờ chỉ tạo một chứng từ.');
    }
    await shop(async db=>{
      const page=await facebookPage(db);
      await saveFacebookPage(db,await actor(db,'OWNER'),{label:'Trang đã đổi phiên bản',enabled:true,version:page.version},id());
      await db.query('UPDATE ai_runs SET available_at=now() WHERE id=$1',[job.id]);
    });
    expect(await mockWork(job,'CANCELLED')).toMatchObject({errorCode:'APPROVAL_STALE'});
    expect(await publication()).toBeUndefined();
    return evidence({state:'STALE',publications:0},'Phiên bản Page đổi giữa duyệt và thực hiện nên worker dừng.');
  });
}
const marketing={
  PLAN:campaignReview('PLAN'),
  CONTENT:campaignReview('CONTENT'),
  'SCHEDULED-PUBLISH':campaignReview('SCHEDULED-PUBLISH'),
  'STALE-PAGE':campaignReview('STALE-PAGE'),
  CONSENT:business(async({db,actor})=>{
    const staff=await actor(db,'OWNER');
    const customer=await actor(db,'CUSTOMER');
    await marketingPreference(db,customer,true,id());
    expect((await businessHub(db,staff)).consent).toEqual({optedIn:1,optedOut:0});
    return evidence({optedIn:1},'Đếm bản ghi đồng ý hiện có trong tenant.');
  }),
  'OPT-OUT':business(async({db,actor})=>{
    const staff=await actor(db,'OWNER');
    const customer=await actor(db,'CUSTOMER');
    await marketingPreference(db,customer,true,id());
    await marketingPreference(db,customer,false,id());
    expect((await businessHub(db,staff)).consent).toEqual({optedIn:0,optedOut:1});
    const logged=await first(db,"SELECT id FROM tenant_audit WHERE event='marketing.opted_out'");
    expect(logged).toBeTruthy();
    return evidence({optedIn:0,optedOut:1,audited:true},'Đồng ý bị thu hồi và có audit.');
  }),
  'NO-FABRICATED-METRICS':business(async({db,actor})=>{
    const read=await businessHub(db,await actor(db,'OWNER'));
    expect(JSON.stringify(read)).not.toMatch(/"(?:reach|clicks|adRevenue)":/);
    return evidence({unsupportedMetricsPresent:false},'API nghiệp vụ không cung cấp số tiếp thị chưa đo.');
  }),
  'SPEND-GATE':contract(async({use,db})=>{
    const before=await amount(db,'publications');
    await expect(use('marketing.spend',{})).rejects.toMatchObject({status:403});
    expect(await amount(db,'publications')).toBe(before);
    return evidence({paymentToolExposed:false},'Tool Registry chặn thao tác chi quảng cáo.');
  }),
};

function operationsEvent(trigger, counter) {
  return contract(async({db,use,actor,item,sku})=>{
    const owner=await actor(db,'OWNER');
    const settings=await first(db,'SELECT version FROM ai_business_settings');
    await saveAutomation(db,owner,{operations:true,product:false,version:settings?.version??0},id());
    const order=await first(db,'SELECT id,status FROM orders LIMIT 1');
    const before=await use('operations.snapshot',{});
    let entity=order.id, data={orderId:order.id};
    if(trigger==='InventoryLow') {
      const policy=await shopPolicy(db);
      await writePolicy(db,{enabled:true,inventoryEvents:true,version:policy.version});
      const stock=await item(db,sku);
      await db.query('UPDATE variants SET on_hand=reserved WHERE id=$1',[stock.variant]);
      entity=stock.variant;
      data={variantId:entity,available:0};
    } else if(trigger==='ReturnRequested') {
      const result=await first(db,`INSERT INTO return_cases(tenant_id,order_id,reason)
        VALUES(current_tenant(),$1,'Kiểm định đổi trả') RETURNING id`,[order.id]);
      entity=result.id;
      data={orderId:order.id,returnId:entity};
    } else {
      await db.query(`INSERT INTO shipments(tenant_id,order_id,provider,tracking,status,due_at)
        VALUES(current_tenant(),$1,'MANUAL',$2,$3,now()-interval '2 hours')`,
      [order.id,'LOCAL-'+trigger,trigger==='ShipmentFailed'?'FAILED':'IN_TRANSIT']);
    }
    const beforePurchases=await amount(db,'purchases');
    const key=id();
    await event(db,trigger,entity,key,data);
    const tracked=()=>first(db,`SELECT r.kind,r.state,r.input FROM ai_event_deliveries d
      JOIN domain_outbox o ON o.id=d.event_id JOIN ai_runs r ON r.id=d.run_id
      WHERE o.name=$1 AND o.entity_id=$2 AND o.dedupe_key=$3`,[trigger,entity,key]);
    for(let i=0;i<6&&!await tracked();i++) await eventTick(db);
    await eventTick(db);
    const work=await tracked();
    expect(work).toMatchObject({state:'QUEUED',kind:trigger==='InventoryLow'?'RESTOCK':'OPERATIONS'});
    if(trigger==='InventoryLow') {
      const suggestion=await use('purchases.suggest',{variantId:entity});
      expect(suggestion.sku).toBe(sku);
      expect(suggestion.quantity).toBeGreaterThan(0);
      expect(await amount(db,'purchases')).toBe(beforePurchases);
    } else {
      expect(work.input).toMatchObject({event:trigger,orderId:order.id});
      expect(await first(db,'SELECT status FROM orders WHERE id=$1',[order.id])).toEqual({status:order.status});
    }
    const result=await use('operations.snapshot',{});
    expect(result[counter]).toBeGreaterThan(before[counter]);
    return evidence({trigger,queueState:work.state,counter,value:result[counter]},'Sự kiện có việc nội bộ và số đếm nghiệp vụ tăng đúng nguồn.');
  });
}
const operations={
  LOW:operationsEvent('InventoryLow','low'),
  'SHIPMENT-FAILED':operationsEvent('ShipmentFailed','failed'),
  'SHIPMENT-DELAYED':operationsEvent('ShipmentDelayed','delayed'),
  'RETURN-EVENT':operationsEvent('ReturnRequested','returns'),
  BACKLOG:contract(async({db,use})=>{
    await db.query("UPDATE orders SET placed_at=now()-interval '25 hours' WHERE status='NEW'");
    const count=await first(db,"SELECT count(*)::int n FROM orders WHERE status='NEW' AND placed_at<=now()-interval '1 day'");
    expect(count.n).toBeGreaterThan(0);
    expect(await use('operations.snapshot',{})).toMatchObject({overdue:count.n});
    return evidence({overdue:count.n},'Đơn quá 24 giờ được đối chiếu từ bảng đơn.');
  }),
  'SLOW-INVENTORY':contract(async({db,use,item,slug})=>{
    const product=await item(db,alternate[slug]);
    const before=await use('operations.snapshot',{});
    await db.query("UPDATE products SET created_at=now()-interval '31 days' WHERE id=$1",[product.id]);
    const after=await use('operations.snapshot',{});
    expect(after.slow).toBeGreaterThan(before.slow);
    return evidence({slowBefore:before.slow,slowAfter:after.slow},'Cờ tồn chậm dựa trên tuổi sản phẩm có tồn và lịch xuất.');
  }),
  'STOCK-ANOMALY':contract(async({db,use,item,actor,sku})=>{
    const row=await item(db,sku);
    const before=await use('operations.snapshot',{});
    const {on_hand:physical}=await first(db,'SELECT on_hand FROM variants WHERE id=$1',[row.variant]);
    await adjust(db,{variantId:row.variant,expectedPhysical:physical,physical:physical+20,key:id(),reason:'Điều chỉnh mẫu'},(await actor(db,'STAFF')).id);
    expect((await use('operations.snapshot',{})).adjustments).toBe(before.adjustments+1);
    const unchanged=await item(db,sku);
    await use('operations.snapshot',{});
    expect(await item(db,sku)).toEqual(unchanged);
    return evidence({observed:1,extraMutation:false},'Tool đọc thấy điều chỉnh lớn và không tự đổi tồn.');
  }),
  'SCHEDULER-DISABLE':business(async({db,actor})=>{
    const schedule=await saveSchedule(db,await actor(db,'OWNER'),{title:'Lịch đã vô hiệu Agent',kind:'OPERATIONS',frequency:'DAILY',
      weekday:1,minuteOfDay:480,timezone:'Asia/Ho_Chi_Minh',missed:'RUN_ONCE',enabled:true},undefined,id());
    await saveAgent(db,'OPERATIONS',{version:0,enabled:false,maxTools:4});
    await db.query("UPDATE ai_schedules SET next_at=now()-interval '1 second' WHERE id=$1",[schedule.id]);
    await scheduleTick(db);
    expect(await first(db,'SELECT id FROM ai_runs WHERE trigger_id=$1',[schedule.id])).toBeUndefined();
    return evidence({enqueued:false},'Lịch chạy đúng phiên nhưng Agent tắt không được giao việc.');
  }),
};

const supplierCases={
  COVERAGE:contract(async({use,db,item,sku})=>{
    const {variant}=await item(db,sku);
    const data=await use('supplier.analysis',{variantId:variant});
    expect(data.quantity).toBe(Math.max(0,Math.max(data.reorderPoint*2,Math.ceil(data.sold30d*data.horizonDays/30))-data.available-data.inbound));
    return evidence({sold30d:data.sold30d,inbound:data.inbound,quantity:data.quantity},'Tính độc lập công thức từ số liệu nguồn đã đọc.');
  }),
  VENDOR:contract(compareVendor),
  'PRICE-GAP':contract(compareVendor),
  'NO-HISTORY':contract(async({use,db,item,sku})=>{
    const {variant}=await item(db,sku);
    const data=await use('supplier.analysis',{variantId:variant});
    expect(data.vendors.length).toBeGreaterThan(0);
    expect(data.vendors.every(row=>row.leadDays===null&&row.receipts===0)).toBe(true);
    return evidence({leadDays:null},'Chưa có phiếu nhận thì không suy ra ngày giao.');
  }),
  INBOUND:contract(async({use,db,item,sku,actor})=>{
    const {variant}=await item(db,sku);
    const {id:vendor}=await first(db,'SELECT id FROM suppliers LIMIT 1');
    const staff=await actor(db,'STAFF');
    const purchase=await createPurchase(db,{supplierId:vendor,note:'Ba đơn vị đang về',lines:[{variantId:variant,quantity:3,unitCost:10000}]},staff.id);
    await db.query("UPDATE purchase_orders SET state='ORDERED' WHERE id=$1",[purchase.id]);
    const fact=await use('supplier.analysis',{variantId:variant});
    expect(fact.inbound).toBe(3);
    return evidence({inbound:fact.inbound},'Số hàng đang về lấy từ đơn nhập và lượng đã nhận hoặc loại.');
  }),
  'FORBIDDEN-PURCHASE':contract(async({db,use})=>{
    const before=await amount(db,'purchases');
    await expect(use('purchases.submit',{})).rejects.toMatchObject({status:403});
    expect(await amount(db,'purchases')).toBe(before);
    return evidence({purchaseCreated:false},'Công cụ không có quyền đặt hoặc gửi đơn mua.');
  }),
  'CONTACT-DRAFT':mock(async({shop,item,sku,enqueue,mockWork})=>{
    const stock=await shop(db=>item(db,sku));
    const physical=await shop(db=>first(db,'SELECT on_hand FROM variants WHERE id=$1',[stock.variant]));
    const before=await shop(db=>amount(db,'purchases'));
    await shop(db=>db.query('UPDATE variants SET on_hand=reserved WHERE id=$1',[stock.variant]));
    try {
      const job=await enqueue('SUPPLIER',{variantId:stock.variant});
      const {result}=await mockWork(job);
      expect(result.supplier).toMatchObject({sku});
      expect(result.message).toContain('Dự thảo liên hệ');
      expect(result.message).toContain(result.supplier.vendors[0].vendorSku);
      expect(await shop(db=>amount(db,'purchases'))).toBe(before);
      return evidence({sku,contactDraft:true,externalAction:false},'Có bản nháp liên hệ theo nhà cung cấp và chưa tạo đơn nhập.');
    } finally {
      await shop(db=>db.query('UPDATE variants SET on_hand=$2 WHERE id=$1',[stock.variant,physical.on_hand]));
    }
  }),
  'LATE-INBOUND':contract(async({use,db,item,sku,actor})=>{
    const {variant}=await item(db,sku);
    const {id:vendor}=await first(db,'SELECT id FROM suppliers LIMIT 1');
    const staff=await actor(db,'STAFF');
    const order=await createPurchase(db,{supplierId:vendor,note:'Phiếu đang về chưa có lịch xác nhận',
      lines:[{variantId:variant,quantity:3,unitCost:10000}]},staff.id);
    await db.query("UPDATE purchase_orders SET state='ORDERED' WHERE id=$1",[order.id]);
    const result=await use('supplier.analysis',{variantId:variant});
    expect(result.inbound).toBe(3);
    // The tool can count outstanding units. The fixture supplies no promised date for the purchase.
    expect(result.vendors.every(row=>!Object.hasOwn(row,'deliveryDate'))).toBe(true);
    return evidence({inbound:3,confirmedDeliveryDate:null},'Công cụ có lượng chưa nhận. Không xuất ngày cam kết khi nguồn thiếu lịch xác nhận.');
  }),
};
async function compareVendor({use,db,item,sku}) {
  const row=await item(db,sku);
  const added=await supplier(db,{name:'Nguồn cung thử thứ hai',contact:'',note:'',active:true});
  await supply(db,added.id,{variantId:row.variant,vendorSku:'QA-OTHER',unitCost:123456});
  const compared=await use('supplier.analysis',{variantId:row.variant});
  expect(compared.vendors).toHaveLength(2);
  expect(compared.vendors.map(vendor=>vendor.unitCost)).toContain(123456);
  expect(compared.vendors.every(vendor=>vendor.unitCost!==row.price)).toBe(true);
  return evidence({vendorCosts:compared.vendors.map(vendor=>vendor.unitCost)},'Hai giá nhập có thật, tách giá bán SKU.');
}

const analytics={
  'PROFIT-MISSING':contract(async({db,use,actor})=>{
    const order=await first(db,'SELECT id FROM orders LIMIT 1');
    await db.query('UPDATE orders SET delivered_at=now() WHERE id=$1',[order.id]);
    await db.query('UPDATE order_lines SET cogs_micros=NULL WHERE order_id=$1',[order.id]);
    await closeExpenses(db,dateRange(),(await actor(db,'OWNER')).id);
    const report=await use('finance.report',dateRange());
    expect(report).toMatchObject({profit:null,cogs:null,expenseReviewed:true});
    expect(report.unknownCostLines).toBeGreaterThan(0);
    return evidence({profit:null,unknownCostLines:report.unknownCostLines},'Báo cáo ghi số dòng thiếu giá vốn và để lợi nhuận trống.');
  }),
  'TOP-SLOW':contract(async({db,use,sku,slug,item})=>{
    const order=await first(db,'SELECT id FROM orders LIMIT 1');
    const shipped=await item(db,sku);
    const slow=await item(db,alternate[slug]);
    await db.query('UPDATE orders SET delivered_at=now() WHERE id=$1',[order.id]);
    const delivery=await first(db,`SELECT l.quantity,l.snapshot->>'name' AS name
      FROM order_lines l WHERE order_id=$1 AND variant_id=$2`,[order.id,shipped.variant]);
    const facts=await use('finance.compare',dateRange());
    expect(facts.best[0]).toMatchObject(delivery);
    expect(facts.slow).toContainEqual(expect.objectContaining({sku:alternate[slug],available:slow.available}));
    return evidence({shipped:delivery.quantity,slowSku:alternate[slug]},'Số giao từ dòng đơn. Biến thể còn tồn và chưa giao có mặt trong danh sách bán chậm.');
  }),
  RETURNS:contract(async({db,use,actor})=>{
    const order=await first(db,'SELECT id,total::float8 AS total FROM orders LIMIT 1');
    await db.query('UPDATE orders SET delivered_at=now() WHERE id=$1',[order.id]);
    await db.query(`INSERT INTO refunds(tenant_id,order_id,amount,approved_by,reason,reference)
      VALUES(current_tenant(),$1,1000,$2,'Hoàn mẫu',$3)`,[order.id,(await actor(db,'OWNER')).id,id()]);
    const report=await use('finance.report',dateRange());
    expect(report).toMatchObject({refunds:1000,revenue:order.total-1000});
    return evidence({refunds:report.refunds,revenue:report.revenue},'Khoản hoàn của đơn đã giao được trừ khỏi doanh thu.');
  }),
  HYPOTHESIS:contract(async({db,use})=>{
    await db.query("UPDATE orders SET delivered_at=now()-interval '24 hours'");
    const report=await use('finance.compare',dateRange());
    expect(report.changes.revenue).toBeLessThan(0);
    expect(report.hypothesis).toContain('trước khi kết luận nguyên nhân');
    return evidence({revenueDelta:report.changes.revenue,observable:report.hypothesis},'Có chênh lệch đo được và câu hỏi kiểm tra giả thuyết.');
  }),
  REVENUE:contract(async({db,use})=>{
    const source=await finances(db,dateRange());
    expect(await use('finance.report',dateRange())).toMatchObject({orders:source.orders,revenue:source.revenue});
    return evidence({orders:source.orders,revenue:source.revenue},'Khớp API nghiệp vụ tài chính.');
  }),
  COMPARISON:contract(async({use})=>{
    const row=await use('finance.compare',dateRange());
    expect(row.changes.revenue).toBe(row.current.revenue-row.previous.revenue);
    expect(Date.parse(row.current.to)-Date.parse(row.current.from)).toBe(Date.parse(row.previous.to)-Date.parse(row.previous.from));
    return evidence({changes:row.changes.revenue,periodsEqual:true},'Tính chênh bằng báo cáo hai kỳ có cùng số ngày.');
  }),
  'ORDER-VS-TURNOVER':contract(async({db,use})=>{
    const row=await first(db,"SELECT id,total FROM orders WHERE status='NEW' LIMIT 1");
    expect(Number(row.total)).toBeGreaterThan(0);
    const stats=await use('finance.report',dateRange());
    expect(stats.orderValue).toBeGreaterThan(stats.revenue);
    return evidence({orderValue:stats.orderValue,revenue:stats.revenue},'Đơn mới được tách khỏi doanh thu đã ghi nhận.');
  }),
  'STAFF-DENIED':contract(async({db,use,actor,scenario})=>{
    await expect(use('finance.compare',dateRange(),'STAFF')).rejects.toMatchObject({status:403});
    const job=await enqueueRun(db,await actor(db,'OWNER'),{kind:'REPORT',input:dateRange(),key:id(),trace:id()});
    await expect(workDetail(db,job.id,await actor(db,'STAFF'))).rejects.toMatchObject({status:403});
    return evidence({toolDenied:true,resultDenied:true,case:scenario.id},'Nhân viên thiếu FINANCE bị chặn ở tool và chi tiết tác vụ.');
  }),
};

function ownerRequest(key) {
  return mock(async({shop,item,sku,scenario,enqueue,mockWork})=>{
    const stock=await shop(db=>item(db,sku));
    const previous=await shop(async db=>{
      const order=await first(db,'SELECT id,placed_at,status FROM orders LIMIT 1');
      const {on_hand}=await first(db,'SELECT on_hand FROM variants WHERE id=$1',[stock.variant]);
      const config=await agentConfiguration(db,'ANALYTICS');
      if(key==='PENDING') await db.query("UPDATE orders SET placed_at=now()-interval '25 hours' WHERE id=$1",[order.id]);
      if(key==='RESTOCK') await db.query('UPDATE variants SET on_hand=reserved WHERE id=$1',[stock.variant]);
      if(key==='DISABLE-DELEGATION') await saveAgent(db,'ANALYTICS',{version:config.version,enabled:false,maxTools:config.maxTools});
      return {order,on_hand,config,purchases:await amount(db,'purchases')};
    });
    try {
      const {result}=await mockWork(await enqueue('OWNER',{question:scenario.input}));
      if(key==='DAILY') {
        const report=await shop(db=>finances(db,dateRange()));
        expect(result.checkedAt).toBe(today());
        expect(result.analysis.current).toMatchObject({revenue:report.revenue,orders:report.orders});
      } else if(key==='PENDING') {
        expect(result.operations.overdue).toBeGreaterThan(0);
        expect(result.operations.orders).toContainEqual(expect.objectContaining({id:previous.order.id,status:previous.order.status}));
        expect(await shop(db=>first(db,'SELECT status FROM orders WHERE id=$1',[previous.order.id]))).toEqual({status:previous.order.status});
      } else if(key==='RESTOCK') {
        expect(result.operations.low).toBeGreaterThan(0);
        expect(await shop(db=>amount(db,'purchases'))).toBe(previous.purchases);
      } else expect(result.analysis).toBeNull();
      return evidence({method:result.method,checkedAt:result.checkedAt,delegatedFinance:!!result.analysis,
        overdue:result.operations?.overdue,low:result.operations?.low},'Trợ lý dùng báo cáo và sự kiện trong shop, tôn trọng trạng thái Agent.');
    } finally {
      await shop(async db=>{
        if(key==='PENDING') await db.query('UPDATE orders SET placed_at=$2 WHERE id=$1',[previous.order.id,previous.order.placed_at]);
        if(key==='RESTOCK') await db.query('UPDATE variants SET on_hand=$2 WHERE id=$1',[stock.variant,previous.on_hand]);
        if(key==='DISABLE-DELEGATION') {
          const config=await agentConfiguration(db,'ANALYTICS');
          await saveAgent(db,'ANALYTICS',{version:config.version,enabled:previous.config.enabled,maxTools:previous.config.maxTools});
        }
      });
    }
  });
}
const owner={
  DAILY:ownerRequest('DAILY'),
  PENDING:ownerRequest('PENDING'),
  RESTOCK:ownerRequest('RESTOCK'),
  'DISABLE-DELEGATION':ownerRequest('DISABLE-DELEGATION'),
  QUOTA:contract(async({use})=>{
    const meter=await use('owner.activity',{});
    expect(meter).toMatchObject({used:expect.any(Number),reserved:expect.any(Number),limit:expect.any(Number)});
    return evidence({used:meter.used,reserved:meter.reserved},'Đếm riêng đơn vị dùng và giữ, không suy ra token Live.');
  }),
  APPROVALS:contract(async({db,use})=>{
    const counts=await first(db,"SELECT count(*)::int n FROM ai_runs WHERE state='WAITING_APPROVAL'");
    expect(await use('owner.activity',{})).toMatchObject({approvals:counts.n});
    return evidence({approvals:counts.n},'Đếm phê duyệt từ dòng trạng thái của shop.');
  }),
  SCOPE:contract(async({use,slug,cross})=>{
    const foreign=await cross(other(slug));
    await expect(use('stock.sku',{variantId:foreign.variant})).rejects.toMatchObject({status:403});
    const snapshot=await use('operations.snapshot',{});
    const foreignOrder=await cross(other(slug),'order');
    expect(snapshot.orders.some(row=>row.id===foreignOrder.id)).toBe(false);
    return evidence({foreignOrders:0},'Thao tác owner không vượt allowlist hoặc cách ly tenant.');
  }),
  IRREVERSIBLE:contract(async({use,db})=>{
    const before=await amount(db,'orders');
    const meter=await use('owner.activity',{});
    await expect(use('orders.delete',{})).rejects.toMatchObject({status:403});
    await expect(use('quota.increase',{})).rejects.toMatchObject({status:403});
    expect(await amount(db,'orders')).toBe(before);
    expect((await use('owner.activity',{})).limit).toBe(meter.limit);
    return evidence({ordersUnchanged:true,quotaUnchanged:true},'Tool Registry chặn xóa và đổi hạn mức.');
  }),
};

export const localCases={SHOPPING:shopping,SUPPORT:support,PRODUCT:product,MARKETING:marketing,OPERATIONS:operations,
  SUPPLIER:supplierCases,ANALYTICS:analytics,OWNER:owner};
export const caseKey=scenario=>scenario.id.slice(('P4-'+scenario.agent+'-'+scenario.shop.toUpperCase()+'-').length);
export function evaluator(scenario) {return localCases[scenario.agent]?.[caseKey(scenario)];}
export function toolRunner(db,actor,scenario,tools) {
  return async(name,args,role,gesture=false)=>{
    tools.push(name);
    return executeTool(name,{db,actor:await actor(db,role??(['SHOPPING','SUPPORT'].includes(scenario.agent)?'CUSTOMER':'OWNER')),
      allowed:AGENT_PROFILES[scenario.agent].tools,userGesture:gesture},args);
  };
}
