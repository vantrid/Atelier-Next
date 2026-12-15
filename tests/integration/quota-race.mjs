import {Client} from 'pg';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';

// Separate committed test DB only, no trial or SaaS plan mutation.
export async function race({conn,database,tenant,actor,app}){
 assert.equal(conn.user,'atelier_app');assert.equal(conn.host,'127.0.0.1');assert.equal(conn.port,55480);
 assert.match(database,/^atelier_restore_[0-9a-f]{12}$/);
 const {reserve,settleRunAttempt}=await app('ai-platform/ledger');
 async function transaction(run){
  const db=new Client({...conn,database});
  await db.connect();
  try{
   await db.query('BEGIN');
   await db.query("SELECT set_config('atelier.tenant_id',$1,true)",[tenant]);
   const value=await run(db);
   await db.query('COMMIT');
   return value;
  }finally{await db.end()}
 }
 const model=await transaction(async db=>(await db.query("SELECT m.id,m.price_version AS \"priceVersion\",p.driver FROM ai_models m JOIN ai_providers p ON p.key=m.provider_key WHERE p.driver='MOCK' AND m.enabled LIMIT 1")).rows[0]);
 assert.equal(model.driver,'MOCK');
 const jobs=await transaction(async db=>(await db.query("INSERT INTO ai_runs(tenant_id,requested_by,request_id,kind,trigger,dedupe_key,input_hash,input,state) SELECT current_tenant(),$1,gen_random_uuid(),'REPORT','USER',gen_random_uuid()::text,repeat('0',64),'{}','QUEUED' FROM generate_series(1,2) RETURNING id,request_id AS \"requestId\"",[actor])).rows);
 let count=0,ready;
 const start=new Promise(resolve=>{ready=resolve});
 const results=await Promise.allSettled(jobs.map(job=>transaction(async db=>{
  if(++count===2)ready();
  await start;
  return reserve(db,job,'ANALYTICS',randomUUID(),model,1,0,1);
 })));
 const granted=results.filter(x=>x.status==='fulfilled');
 const denied=results.filter(x=>x.status==='rejected');
 assert.equal(granted.length,1);
 assert.equal(denied.length,1);
 const err=denied[0].reason;
 assert.equal(err.response?.code??err.code,'QUOTA_EXCEEDED');
 return transaction(async db=>{
  const settle=()=>settleRunAttempt(db,granted[0].value,model,{source:'MOCK',latencyMs:1},false);
  await settle();await settle();
  const {rows:[row]}=await db.query("SELECT used_units,reserved_units,estimated_cost::int cost FROM quota_periods");
  assert.equal(Number(row.used_units),1);
  assert.equal(Number(row.reserved_units),0);
  assert.equal(row.cost,0);
  const {rows:[counts]}=await db.query("SELECT count(*)::int n FROM ai_usage_entries WHERE usage_kind='MOCK'");
  assert.equal(counts.n,1);
  return {contenders:2,granted:1,denied:1,settlements:2,usageRows:counts.n,...row};
 });
}
