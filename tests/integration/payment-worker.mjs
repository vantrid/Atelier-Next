import assert from 'node:assert/strict';
import {Client} from 'pg';
import {createHmac,randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export async function confirmMock({conn,database,tenant,next,env,api,page,order,outcome,checkExit,mark}){
 assert.match(database,/^atelier_restore_[a-f0-9]{12}$/);
 assert.equal(conn.user,'atelier_app');assert.equal(conn.host,'127.0.0.1');assert.equal(conn.port,55480);
 const app=path=>import(pathToFileURL(join(next,'apps/api/dist',path+'.js')));
 const {vnPayMock}=await app('commerce/payment-adapters');
 const {merchant}=await app('commerce/policy');
 const transaction=async fn=>{
  const db=new Client({...conn,database});await db.connect();
  try{
   await db.query('BEGIN');
   await db.query("SELECT set_config('atelier.tenant_id',$1,true)",[tenant]);
   const result=await fn(db);
   await db.query('COMMIT');return result;
  }finally{await db.end()}
 };
 const secret=await transaction(db=>merchant(db));
 const path='commerce/payment-notices/fixture';
 const build=(changes={},amount=order.total,merchantCode=secret.merchant)=>{
  const notice=vnPayMock.build(merchantCode,order.payment.reference,Number(amount),outcome,secret.secret);
  const payload=JSON.stringify({v:1,audience:'atelier.payment',site:database,tenant,epoch:2,nonce:randomUUID(),at:Date.now(),notice,...changes});
  return {payload,proof:createHmac('sha256',secret.secret).update('POST /v1/'+path+'\n'+payload).digest('hex')};
 };
 const body=build();
 const post=(input,status=201)=>api(page,path,input,status);
 await post({...body,proof:'0'.repeat(64)},403);
 for(const changes of [{epoch:1},{tenant:randomUUID()},{site:'other'},{at:Date.now()-90000}])await post(build(changes),403);
 await post(build({},order.total,'other'),403);
 assert.equal((await post(build({},Number(order.total)+1),409)).code,'PAYMENT_AMOUNT');
 const before=await Promise.all([post(body),post(body)]);
 assert.deepEqual(before.map(x=>x.replayed).sort(),[false,true]);
 assert(before.every(x=>x.state==='READY'));
 await checkExit();
 const read=()=>transaction(async db=>(await db.query(`SELECT c.state,p.status,p.captured,
   (SELECT count(*)::int FROM payment_inbox WHERE order_id=c.order_id) AS receipts
   FROM drill_callbacks c JOIN order_payments p USING(tenant_id,order_id) WHERE order_id=$1`,[order.id])).rows[0]);
 // Lose the connection just before the transaction would commit. The durable job must remain.
 const {paymentTick}=await app('integration/payment-queue');
 const old=[process.env.ATELIER_DRILL_SCOPE,process.env.ATELIER_LAB_TENANT];
 try{
  process.env.ATELIER_DRILL_SCOPE=database;process.env.ATELIER_LAB_TENANT=tenant;
  await assert.rejects(transaction(async db=>{
   assert.equal(await paymentTick(db,tenant),true);
   assert.equal((await db.query('SELECT count(*) n FROM payment_inbox WHERE order_id=$1',[order.id])).rows[0].n,'1');
   throw Error('STOP_BEFORE_COMMIT');
  }),/STOP_BEFORE_COMMIT/);
 }finally{
  for(const [i,k] of ['ATELIER_DRILL_SCOPE','ATELIER_LAB_TENANT'].entries()){
   if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];
  }
 }
 assert.deepEqual(await read(),{state:'READY',status:'AWAITING',captured:'0',receipts:0});
 const url='postgresql://atelier_app:'+encodeURIComponent(conn.password)+'@127.0.0.1:55480/'+database;
 for(let i=0;i<2;i++){
  const worker=spawn(process.execPath,['apps/api/dist/worker.js'],{cwd:next,env:{...env,ATELIER_DATABASE_URL:url},windowsHide:true,stdio:['ignore','pipe','pipe']});
  const closed=once(worker,'exit');
  let output='';worker.stdout.on('data',b=>output+=b);worker.stderr.on('data',b=>output+=b);
  try{
   for(let n=0;n<60;n++){
    assert.equal(worker.exitCode,null);
    if(output.includes('worker.started')&&(await read()).state==='DONE')break;
    await delay(100);
   }
   assert(output.includes('worker.started')&&!output.includes('poll_failed'));
   assert.deepEqual(await read(),{state:'DONE',status:outcome==='SUCCESS'?'PAID':'FAILED',captured:outcome==='SUCCESS'?String(order.total):'0',receipts:1});
   const ack=await post(body);
   assert(ack.replayed&&ack.state==='DONE');
  }finally{if(worker.exitCode===null)worker.kill();await closed}
 }
 mark('payment'+outcome,{outcome,wrongAmount:409,wrongMerchant:403,wrongTenant:403,stale:403,
  badMac:403,expired:403,freezeBlocked:true,preCommitReceipts:0,restarted:true,postCommitReplay:true,...await read()});
}
