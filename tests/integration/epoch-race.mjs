import assert from 'node:assert/strict';
import {Client} from 'pg';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

// Hold an actual catalogue import open during the two competing admin requests.
// Native provisioning and native Product jobs have no authority on the bridge.
export async function epochRace({root,load,view,lock,settled,mark}){
 assert.equal(root,resolve(import.meta.dirname,'../../.atelier/integration-lab/m2/.atelier/integration-lab'));
 assert.equal(process.env.ATELIER_AI_EGRESS,'disabled');
 process.env.ATELIER_MODE='local';
 const app=name=>import(pathToFileURL(join(root,'next/apps/api/dist',name+'.js')));
 const {mapSnapshot}=await app('integration/driver');
 const {enqueue,link}=await app('integration/service');
 const {provision}=await app('saas/provisioning');
 const {enqueueRun}=await app('ai-platform/runs');
 const {decideWorkflow}=await app('ai-platform/approvals');
 const {claimAutomation,workClaimed}=await app('ai-platform/orchestrator');
 const cfg={user:'atelier_app',password:load('pg-config.json').runtime,host:'127.0.0.1',port:55480,database:'postgres'};
 const clients=[new Client(cfg),new Client(cfg),new Client(cfg)];
 const [reader,ai,create]=clients;
 const first=async(db,sql,args)=>(await db.query(sql,args)).rows[0];
 const row=(sql,args)=>first(ai,sql,args);
 const bind=async db=>{
  await db.connect();await db.query('BEGIN');
  await db.query("SELECT set_config('atelier.tenant_id',$1,true)",[view.tenant]);
 };
 try{
  for(const db of clients)await bind(db);
  const original=await link(reader);
  await mapSnapshot(reader,view.site,view.snapshot);
  const owner=await row("SELECT id,role,email,name,grants FROM shop_users WHERE role='OWNER' AND active");
  const category=await row("INSERT INTO categories(tenant_id,name,slug) VALUES(current_tenant(),'Fixture','epoch') RETURNING id");
  const draft=await row("INSERT INTO products(tenant_id,category_id,name,description,sku,price,stock,status) VALUES(current_tenant(),$1,'Fixture','Mẫu thử',$2,100000,0,'DRAFT') RETURNING id",[category.id,view.snapshot.items[0].sku]);
  const job=await enqueueRun(ai,owner,{kind:'PRODUCT',input:{productId:draft.id},trace:randomUUID(),key:randomUUID()});
  const drain=async()=>{
   for(let i=0;i<8;i++){
    const claim=await claimAutomation(ai);
    if(!claim)return;
    await workClaimed({async inShop(t,fn){assert.equal(t,view.tenant);return fn(ai,25000)}},view.tenant,claim);
   }
   throw Error('job did not settle');
  };
  await drain();
  const pending=await row("SELECT id,digest FROM ai_workflow_approvals WHERE run_id=$1 AND state='PENDING'",[job.id]);
  assert(pending);
  const admin=await first(create,"SELECT id FROM platform_users WHERE active LIMIT 1");
  const plan=await first(create,"SELECT v.id FROM saas_plan_versions v JOIN saas_plans p ON p.id=v.plan_id WHERE p.code='business' ORDER BY v.version DESC LIMIT 1");
  const requests=lock();
  let waited=false;
  for(let n=0;n<60&&!waited;n++){
   waited=(await row("SELECT EXISTS(SELECT FROM pg_stat_activity WHERE $1=ANY(pg_blocking_pids(pid))) waiting",[reader.processID])).waiting;
   if(!waited)await delay(25);
  }
  const created=await provision(create,{key:randomUUID(),slug:'fixture-epoch',name:'Shop mẫu',template:'FASHION_EDITORIAL',
   owner:{name:'Fixture',email:'owner@epoch.test'},brand:{logo:'Mẫu',headline:'Cửa hàng mới',description:'Dữ liệu thử',accent:'#46513b',font:'editorial',layout:'split'},
   planVersionId:plan.id,timezone:'Asia/Ho_Chi_Minh',locale:'vi-VN',currency:'VND',aiLimit:1000,trialDays:0},admin.id,randomUUID());
  assert.notEqual(created.website.id,view.tenant);
  assert.equal(await link(create),undefined);
  await reader.query('ROLLBACK');
  const locks=await requests;
  await settled('ACTIVE');
  assert(waited);
  const current=await link(ai);
  assert.equal(current.epoch,view.epoch+1);
  await assert.rejects(mapSnapshot(ai,view.site,view.snapshot),e=>e.status===409);
  await assert.rejects(enqueue(ai,original,'LOCK',{},{}),e=>e.status===409);
  const decision={decision:'APPROVE',digest:pending.digest,reason:'Fixture'};
  await ai.query('SAVEPOINT version_change');
  await ai.query('UPDATE products SET version=version+1 WHERE id=$1',[draft.id]);
  assert.equal((await decideWorkflow(ai,owner,pending.id,decision,randomUUID())).state,'STALE');
  await ai.query('ROLLBACK TO version_change');
  await decideWorkflow(ai,owner,pending.id,decision,randomUUID());
  await drain();
  assert.equal((await row('SELECT status FROM products WHERE id=$1',[draft.id])).status,'PUBLISHED');
  assert.deepEqual(await link(ai),current);
  assert.equal((await row("SELECT count(*)::int n FROM integration_deliveries WHERE seq>$1",[current.watermark])).n,0);
  assert.deepEqual(current.snapshot.items,original.snapshot.items);
  mark('T14.import+provision+native-product',{waited,epoch:[original.epoch,current.epoch],separateTenant:true,
   oldImport:409,oldLock:409,staleProduct:'STALE',nativeOnly:true,linkedWrites:0});
  return locks;
 }finally{for(const db of clients)await db.end()}
}
