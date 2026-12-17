// Independent domain checks. Never commit a transaction or transfer a writer here.
import {Client} from 'pg';
import {readFileSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {realpathSync} from 'node:fs';
import assert from 'node:assert/strict';
process.env.ATELIER_AI_EGRESS='disabled';
process.env.ATELIER_MODE='local';
process.env.ATELIER_DOMAIN_DNS='disabled';
delete process.env.GROQ_API_KEY;
const lab=resolve('.atelier/integration-lab');
const storefront=process.argv.includes('--fashion-chat');
const combined=storefront&&process.argv.includes('--portal');
if(storefront||process.argv.includes('--portal'))assert.equal(realpathSync(lab),resolve(import.meta.dirname,'../../.atelier/integration-lab/m2/.atelier/integration-lab'));
const app=path=>import(pathToFileURL(resolve(lab,'next/apps/api/dist',path+'.js')));
const {catalog,mapSnapshot}=await app('integration/driver');
const {checkout,saveAddress,updateCart,createQuote,recoverOrder}=await app('commerce/checkout');
const {transition}=await app('commerce/orders');
const {requestReturn,actReturn}=await app('commerce/returns');
const {supplier,createPurchase,receive}=await app('commerce/inventory');
const {enqueueRun}=await app('ai-platform/runs');
const {retentionTick}=await app('ai-platform/triggers');
const {reserve,quota}=await app('ai-platform/ledger');
const {startConversation,sendMessage,conversationCommand}=await app('ai-platform/dialogues');
const {claimAutomation,workClaimed}=await app('ai-platform/orchestrator');
const {AGENT_PROFILES,executeTool}=await app('ai-platform/tools');
const cfg=JSON.parse(readFileSync(resolve(lab,'next/.atelier/bridge/pg-config.json')));
const extended=process.argv[2]==='professional';
const db=new Client({user:extended?'atelier_dev_migrator':'atelier_app',password:extended?cfg.migrator:cfg.runtime,host:'127.0.0.1',port:55480,database:'postgres'});
const q=async(sql,args)=>(await db.query(sql,args)).rows;
const first=async(...args)=>(await q(...args))[0];
const results={build:JSON.parse(readFileSync(resolve(lab,'build.json'))).sum};
const output=resolve(lab,'rehearsal-'+Date.now()+'.json');
const mark=(key,data)=>{results[key]=data;writeFileSync(output,JSON.stringify(results,null,2));console.log(key)};
console.log(output);
await db.connect();
try{
 if(storefront||process.argv.includes('--portal')){
  const info=await first("SELECT current_database() AS name,current_user AS actor");
  assert.equal(info.name,'postgres');assert.equal(info.actor,extended?'atelier_dev_migrator':'atelier_app');
  if(extended)assert.equal(realpathSync((await first('SHOW data_directory')).data_directory),resolve(lab,'next/.atelier/bridge/pgdata'));
 }
 await q('BEGIN');
 const {id}=await first("SELECT id FROM shops WHERE slug='shop-lab'");
 await q("SELECT set_config('atelier.tenant_id',$1,true)",[id]);
 if(extended){
  // A second plan scenario exists for the duration of this rolled-back test only.
  assert.equal((await q("UPDATE saas_periods SET version_id=(SELECT v.id FROM saas_plan_versions v JOIN saas_plans p ON p.id=v.plan_id WHERE p.code='professional' ORDER BY v.version DESC LIMIT 1) WHERE tenant_id=current_tenant() AND kind='TRIAL' RETURNING id")).length,1);
  await q('SET LOCAL ROLE atelier_app');
 }
 assert.equal((await first('SELECT current_user')).current_user,'atelier_app');
 mark('plan',extended?'professional':'business');
 const l=await first("SELECT snapshot,site_id,digest FROM site_links WHERE state='READ_ONLY'");
 assert(l);
 const snapshot=catalog.parse(l.snapshot);
 mark('snapshot',l.digest);
 const rejects=[];
 for(const corrupt of [
  a=>a.items.push(a.items[0]),a=>a.items[0].variants[0].stock=-1,a=>a.items[0].album[0].file.url='/private',
  a=>a.items[0].sku='',a=>a.items[0].price=1.2,a=>a.items[0].password='forbidden',
  a=>a.items[0].variants[0].id='invalid',a=>a.items[0].album[0].color='unknown',a=>a.source='default',
  a=>a.items[1].variants[0].id=a.items[0].variants[0].id]){
   const test=structuredClone(snapshot);corrupt(test);
   const rejected=catalog.safeParse(test);assert.equal(rejected.success,false);
   rejects.push(rejected.error.issues.map(i=>[i.code,i.path]));
 }
 mark('rejects',rejects);
 const readIds=()=>q("SELECT kind,source_id,target_id FROM external_ids ORDER BY kind,source_id");
 const before=await readIds();
 await q('SAVEPOINT partial');
 await mapSnapshot(db,l.site_id,{...snapshot,items:snapshot.items.slice(0,2)});
 await q('ROLLBACK TO partial');
 await mapSnapshot(db,l.site_id,snapshot);
 await mapSnapshot(db,l.site_id,snapshot);
 assert.deepEqual(await readIds(),before);
 const schema=await q("SELECT relname,relforcerowsecurity FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind='r'");
 assert.equal(schema.length,108);assert.equal(schema.filter(x=>x.relforcerowsecurity).length,91);
 const columns=await q("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='public'");
 const report=readFileSync(new URL('../../ATELIER_FASHION_INTEGRATION_ANALYSIS.md',import.meta.url),'utf8').split('## Chương 15.')[1].split('## Chương 16.')[0];
 const pairs=report.split('Ma trận F → N')[1].split('</details>')[0].split('\n').filter(x=>/^\| [a-z]/.test(x)).map(x=>x.slice(2,-2).split(' | '));
 assert.equal(pairs.length,470);assert.equal(new Set(pairs.map(x=>x[0])).size,67);
 const rules={};
 for(const [table,col,target,dest,,rule] of pairs){
  const kind=rule.split(' ')[0];rules[kind]=(rules[kind]??0)+1;
  if(['A','E','U','X'].includes(kind))continue;
  target.split(' / ').forEach((t,i)=>assert(columns.some(x=>x.table_name===t&&x.column_name===dest.split(' / ')[i]),table+'.'+col));
 }
 mark('mapping',{ids:before.length,tables:schema.length,forced:91,rules});
 await q('SAVEPOINT foreignkey');
 await assert.rejects(q("INSERT INTO external_ids(tenant_id,site_id,kind,source_id) VALUES(current_tenant(),$1,'product','orphan')",[randomUUID()]),e=>e.code==='23503');
 await q('ROLLBACK TO foreignkey');
 const demo=await first("SELECT id FROM shops WHERE slug='nep'");
 await q('SAVEPOINT crosswrite');
 await assert.rejects(q("INSERT INTO external_ids(tenant_id,site_id,kind,source_id) VALUES($1,$2,'product','test')",[demo.id,l.site_id]),e=>e.code==='42501');
 await q('ROLLBACK TO crosswrite');
 mark('fkAndRls','23503 / 42501');
 const count=async()=>first('SELECT (SELECT count(*) FROM orders) orders,(SELECT count(*) FROM products) products,(SELECT count(*) FROM refunds) refunds');
 const initial=await count();
 assert.equal(initial.products,'0');
 const actors=await q('SELECT id,name,role,email,grants FROM shop_users');
 const owner=actors.find(x=>x.role==='OWNER'),buyer=actors.find(x=>x.role==='CUSTOMER');
 const p=snapshot.items[0],v=p.variants[0];
 const cat=await first("INSERT INTO categories(tenant_id,name,slug) VALUES(current_tenant(),$1,'fixture') RETURNING id",[p.category]);
 const item=await first("INSERT INTO products(tenant_id,category_id,name,description,sku,price,stock,status) VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,'PUBLISHED') RETURNING id",[cat.id,p.name,p.description,p.sku,p.price,v.stock]);
 const variantId=(await first('SELECT id FROM variants WHERE product_id=$1',[item.id])).id;
 await q('UPDATE variants SET options=$1 WHERE id=$2',[JSON.stringify({size:v.size,mau:v.color}),variantId]);
 const balance=async()=>first('SELECT on_hand,reserved FROM variants WHERE id=$1',[variantId]);
 const vendor=await supplier(db,{name:'Kho mẫu',contact:'Bộ phận thử',note:'Dữ liệu mẫu',email:null,active:true});
 const purchase=await createPurchase(db,{supplierId:vendor.id,note:'Phiếu mẫu',lines:[{variantId,quantity:2,unitCost:10000}]},owner.id);
 const receipt={key:randomUUID(),extraCost:0,note:'Nhận mẫu',lines:[{variantId,accepted:1,rejected:1}]};
 await receive(db,purchase.id,receipt,owner.id);
 await receive(db,purchase.id,receipt,owner.id);
 assert.deepEqual(await balance(),{on_hand:v.stock+1,reserved:0});
 mark('receiptReplay',await balance());
 const address=await saveAddress(db,buyer.id,{recipient:'Mẫu',phone:'0900000000',street:'Địa chỉ thử nghiệm',ward:'Phường Mẫu',city:'Thành phố Mẫu'});
 if(!storefront&&!process.argv.includes('--portal')){
  const {rounds}=await import('./return-rounds.mjs');
  await rounds({app,db,q,first,buyer,actors,owner,address,variantId,balance,mark});
 }
 const create=async()=>{
  await updateCart(db,buyer.id,{variantId,quantity:1,mode:'set'});
  const quote=await createQuote(db,buyer.id,{addressId:address.id,payment:'COD',delivery:'MANUAL'});
  const request={quoteId:quote.id,key:randomUUID()};
  const order=await checkout(db,buyer.id,request);
  assert.equal((await checkout(db,buyer.id,request)).id,order.id);
  assert.equal((await recoverOrder(db,buyer.id,request.key)).id,order.id);
  assert.equal(Number(order.total),p.price+quote.fee);
  return order;
 };
 const cancelled=await create();
 assert.equal((await balance()).reserved,1);
 await transition(db,cancelled.id,{action:'CANCEL'},owner);
 assert.deepEqual(await balance(),{on_hand:v.stock+1,reserved:0});
 const order=await create();
 let current;
 for(const action of ['CONFIRM','PREPARE','PACK','DISPATCH','TRANSIT','DELIVER','COMPLETE'])
  current=await transition(db,order.id,{action,tracking:'FIXTURE001'},owner);
 assert.equal(Number(current.payment.captured),Number(order.total));
 assert.deepEqual(await balance(),{on_hand:v.stock,reserved:0});
 const reconcile={action:'RECONCILE',reference:'LAB-COD-001',reconcileAmount:Number(order.total)};
 await transition(db,order.id,reconcile,owner);await transition(db,order.id,reconcile,owner);
 mark('checkout',{total:order.total,fee:order.fee,price:p.price,captured:current.payment.captured});
 const c=await requestReturn(db,buyer.id,{orderId:order.id,reason:'Thử hoàn',lines:[{variantId,quantity:1}]});
 await actReturn(db,c.id,{action:'APPROVE',note:'Duyệt thử'},owner);
 await actReturn(db,c.id,{action:'RECEIVE',lines:[{variantId,received:1,restocked:1}],note:'Nhận lại'},owner);
 const refund={action:'REFUND',amount:p.price,key:randomUUID(),reference:'LAB-REF-001',note:'Hoàn thử'};
 await assert.rejects(actReturn(db,c.id,{...refund,amount:Number(order.total)+1},owner));
 await actReturn(db,c.id,refund,owner);await actReturn(db,c.id,refund,owner);
 assert.equal((await count()).refunds,'1');
 assert.deepEqual(await balance(),{on_hand:v.stock+1,reserved:0});
 mark('refund',{amount:p.price,...await balance()});
 if(storefront||process.argv.includes('--portal')){
  const sandbox={async inShop(tenant,work){assert.equal(tenant,id);return work(db,25000)}};
  const session=()=>first('SELECT txid_current() AS tx,pg_backend_pid() AS pid,current_tenant() AS tenant');
  const binding=await session();
  if(storefront){
   if(!combined)assert(!extended);
   await (await import('./fashion-chat.mjs')).chatDrill({lab,db,first,buyer,actors,order,snapshot,p,v,item,variantId,id,sandbox,app,mark});
  }
  if(process.argv.includes('--portal')){
   const draft=await first("INSERT INTO products(tenant_id,category_id,name,description,sku,price,stock,status) VALUES(current_tenant(),$1,$2,$3,$4,$5,0,'DRAFT') RETURNING id",[cat.id,p.name,p.description,'DRAFT-LAB',p.price]);
   await (await import('./portal.mjs')).portalDrill({lab,db,first,q,owner,actors,item,id,sandbox,app,mark,extended,draft});
  }
  const usage=await first('SELECT count(*) calls,coalesce(sum(estimated_cost),0) cost FROM ai_usage_entries');
  assert.equal(Number(usage.cost),0);assert(Number(usage.calls)>0);
  const check=await quota(db,25000);
  assert.equal(check.reserved,0);
  assert.equal(check.used,Number((await first('SELECT sum(units) n FROM ai_usage_entries')).n));
  mark('quota',{...usage,used:check.used,reserved:check.reserved});
  if(combined){
   assert.deepEqual(await session(),binding);
   assert.equal(binding.tenant,id);
   assert.equal(results.inbox.complete,true);
   assert.equal(results.portal.complete,true);
   assert.equal(results.fashionChat.followUpWithoutBot,true);
   assert.equal(results.streamRecovery.sameKeyRuns,1);
   const agents=new Set([...results.fashionChat.runs.map(x=>x.agent),...results.portal.runs.map(x=>x.kind)]);
   assert.deepEqual([...agents].sort(),['MARKETING','OPERATIONS','OWNER','PRODUCT','REPORT','SHOPPING','SUPPLIER','SUPPORT']);
   const marketing=results.portal.runs.find(x=>x.kind==='MARKETING');
   assert.equal(marketing.state,extended?'WAITING_APPROVAL':'DENIED_PLAN');
   const handoff=await first("SELECT id FROM ai_conversations WHERE state='HUMAN' AND order_id=$1",[order.id]);
   assert(handoff);
   await q("UPDATE ai_conversations SET expires_at=now()-interval '1 second' WHERE id=$1",[handoff.id]);
   await retentionTick(db);
   assert.equal((await first("SELECT count(*)::int n FROM ai_messages WHERE conversation_id=$1",[handoff.id])).n,0);
   assert.equal((await first("SELECT count(*)::int n FROM ai_conversations WHERE id=$1",[handoff.id])).n,0);
   mark('combined',{sameTransaction:true,tenant:id,order:order.id,agents:[...agents],expiredMessages:0});
  }
 }else{
 const day=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
 for(const [agent,tool,input] of [
  ['SHOPPING','catalog.price',{variantId}],['SUPPORT','order.status',{orderId:order.id}],
  ['PRODUCT','product.draft',{productId:item.id}],['OPERATIONS','stock.sku',{variantId}],
  ['MARKETING','product.draft',{productId:item.id}],['SUPPLIER','purchases.read',{id:purchase.id}],
  ['ANALYTICS','finance.report',{from:day,to:day}],['OWNER','owner.activity',{}]]){
  const allowed=AGENT_PROFILES[agent].tools;
  const actor=['SHOPPING','SUPPORT'].includes(agent)?buyer:owner;
  const result=await executeTool(tool,{db,actor,allowed},input);
  assert(result);
  if(agent==='SHOPPING')assert.equal(result.price,p.price);
  if(agent==='SUPPORT')assert.equal(result.id,order.id);
  if(agent==='PRODUCT'||agent==='MARKETING')assert.equal(result.name,p.name);
  if(agent==='SUPPLIER')assert.equal(result.id,purchase.id);
  if(agent==='OPERATIONS')assert.equal(result.id,variantId);
  await assert.rejects(executeTool('order.prepare',{db,actor,allowed:[]},{}));
  mark(agent,tool);
 }
 // Exercise the production workflow engine with a transaction-bound offline database facade.
 const sandbox={async inShop(tenant,work){assert.equal(tenant,id);return work(db,25000)}};
 const draft=await first("INSERT INTO products(tenant_id,category_id,name,description,sku,price,stock,status) VALUES(current_tenant(),$1,$2,$3,$4,$5,0,'DRAFT') RETURNING id",[cat.id,p.name,p.description,'DRAFT-LAB',p.price]);
 const workflows={};
 const cases=[
  ['SHOPPING','CHAT','Tôi muốn tìm áo còn hàng dưới 800.000 đồng.'],
  ['SUPPORT','CHAT','Chính sách đổi trả của cửa hàng là gì?'],
  ['PRODUCT','PRODUCT',{productId:draft.id}],['MARKETING','MARKETING',{productId:item.id}],
  ['OPERATIONS','OPERATIONS',{}],['SUPPLIER','SUPPLIER',{variantId}],
  ['ANALYTICS','REPORT',{from:day,to:day}],['OWNER','OWNER',{question:'Tình hình vận hành cửa hàng hôm nay?'}]];
 for(const [agent,kind,input] of cases){
  const trace=randomUUID(),key=randomUUID();
  if(agent==='MARKETING'&&!extended){
   await assert.rejects(enqueueRun(db,owner,{kind,input,key,trace}),e=>e.code==='FORBIDDEN'||e.response?.code==='FORBIDDEN');
   workflows[agent]={state:'DENIED_PLAN'};continue;
  }
  if(kind==='CHAT'){
   const thread=await startConversation(db,buyer,{orderId:agent==='SUPPORT'?order.id:null},trace);
   await sendMessage(db,buyer,thread.id,{text:input,key,human:false},trace);
  }else await enqueueRun(db,owner,{kind,input,key,trace});
  for(let n=0;n<8;n++){
   const next=await claimAutomation(db);
   if(!next)break;
   await workClaimed(sandbox,id,next);
  }
  const row=await first('SELECT state,error_code,tool_calls,step FROM ai_runs WHERE request_id=$1',[trace]);
  assert.equal(row?.state,['PRODUCT','MARKETING'].includes(agent)?'WAITING_APPROVAL':'COMPLETED');
  assert.equal(row.error_code,null);
  assert(row.tool_calls>0);
  workflows[agent]=row;
  console.log(agent,row?.state,row?.error_code);
 }
 mark('workflows',workflows);
 const held=await startConversation(db,buyer,{orderId:order.id},randomUUID());
 await sendMessage(db,buyer,held.id,{key:randomUUID(),text:'Cho tôi gặp nhân viên',human:true},randomUUID());
 const state=await first("SELECT state,expires_at=now()+interval '30 days' AS ttl FROM ai_conversations WHERE id=$1",[held.id]);
 assert.equal(state.state,'WAITING');assert(state.ttl);
 const usage=await first('SELECT count(*) calls,coalesce(sum(estimated_cost),0) cost FROM ai_usage_entries');
 assert.equal(Number(usage.cost),0);assert(Number(usage.calls)>0);
 mark('handoff',{...state,...usage});
 const staff=actors.find(x=>x.role==='STAFF');
 const handler=staff.grants.includes('HANDOFF')?staff:owner;
 await conversationCommand(db,handler,held.id,{action:'CLAIM'},randomUUID());
 await assert.rejects(conversationCommand(db,owner,held.id,{action:'CLAIM'},randomUUID()));
 await sendMessage(db,buyer,held.id,{key:randomUUID(),text:'Cảm ơn nhân viên',human:false},randomUUID());
 await conversationCommand(db,handler,held.id,{action:'REPLY',key:randomUUID(),text:'Tôi đã tiếp nhận'},randomUUID());
 assert.equal((await first("SELECT state FROM ai_conversations WHERE id=$1",[held.id])).state,'HUMAN');
 assert.equal((await first('SELECT count(*) n FROM ai_runs WHERE conversation_id=$1',[held.id])).n,'0');
 const check=await quota(db,25000);
 assert.equal(check.reserved,0);
 assert.equal(check.used,Number((await first('SELECT sum(units) n FROM ai_usage_entries')).n));
 const job=await first('SELECT id,request_id AS "requestId" FROM ai_runs LIMIT 1');
 await assert.rejects(reserve(db,job,'SHOPPING',randomUUID(),{driver:'MOCK'},check.used,0,1),
   e=>e.code==='QUOTA_EXCEEDED'||e.response?.code==='QUOTA_EXCEEDED');
 assert.deepEqual(await quota(db,25000),check);
 await q("UPDATE ai_conversations SET expires_at=now()-interval '1 second' WHERE id=$1",[held.id]);
 await retentionTick(db);
 assert.equal((await first("SELECT count(*) n FROM ai_messages WHERE conversation_id=$1",[held.id])).n,'0');
 assert.equal((await first("SELECT count(*) n FROM ai_conversations WHERE id=$1",[held.id])).n,'0');
 mark('humanAndRetention',{handler:handler.role,duplicateDenied:true,botRuns:0,expiredMessages:0,units:check.used,overQuotaDenied:true});
 }
 await q('ROLLBACK');
 await q('BEGIN');
 if(extended)await q('SET LOCAL ROLE atelier_app');
 await q("SELECT set_config('atelier.tenant_id',$1,true)",[id]);
 assert.deepEqual(await count(),initial);
 mark('rollback',initial);
}finally{await q('ROLLBACK');await db.end()}
