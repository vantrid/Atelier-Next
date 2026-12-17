// Exercise compiled Next worker on the rehearsal DB. Every injected queue row
// lives in our own transaction. No connection to the Fashion driver is allowed.
import {randomBytes,randomUUID} from 'node:crypto';
import {Client} from 'pg';
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as wait} from 'node:timers/promises';
import {realpathSync,readFileSync,writeFileSync} from 'node:fs';
const root=resolve('.atelier/integration-lab/m2/.atelier/integration-lab');
assert.equal(realpathSync(root),root);
const json=p=>JSON.parse(readFileSync(join(root,p)));
assert.equal(json('session.json').running,true);
const storage='next/.atelier/bridge/';
const conn={user:'atelier_app',host:'127.0.0.1',port:55480,database:'postgres',password:json(storage+'pg-config.json').runtime};
const monitor=new Client({...conn,user:'atelier_dev_migrator',password:json(storage+'pg-config.json').migrator});
const db=new Client(conn);
await monitor.connect();
await db.connect();
let calls=0;
const query=async(sql,args)=>(await db.query(sql,args)).rows;
try{
 assert.equal(realpathSync((await monitor.query('SHOW data_directory')).rows[0].data_directory),resolve(root,storage,'pgdata'));
 const [{id}]=await query("SELECT id FROM shops WHERE slug='shop-lab'");
 Object.assign(process.env,{ATELIER_LAB_TENANT:id,ATELIER_AI_EGRESS:'disabled',ATELIER_MODE:'local',ATELIER_PLATFORM_HOST:'admin-lab.localhost',
  ATELIER_API_PORT:'4380',ATELIER_DATABASE_URL:'postgresql://atelier_app@127.0.0.1:55480/postgres',FASHION_LAB_KEY:randomBytes(32).toString('hex')});
 const {tick}=await import(pathToFileURL(join(root,'next/apps/api/dist/integration/service.js')));
 globalThis.fetch=async()=>{calls++;throw Error('offline fixture')};
 const start=async()=>{
  await query('BEGIN');
  await query("SET LOCAL lock_timeout='4s'");
  await query("SELECT set_config('atelier.tenant_id',$1,true)",[id]);
  const [l]=await query('SELECT * FROM site_links FOR UPDATE');
  assert.equal(l.state,'READ_ONLY');
  assert.equal((await query("SELECT 1 FROM integration_deliveries WHERE state<>'ACK'")).length,0);
  return l;
 };
 const before=await start();
 const result={build:json('build.json').sum,fixture:before.digest};
 const event=randomUUID(),seq=+before.watermark+1,epoch=+before.epoch+1;
 const run=()=>tick({transaction:fn=>fn(db)});
 const status=async()=> (await query('SELECT state,last_error,attempts FROM integration_deliveries WHERE event_id=$1',[event]))[0];
 const add=async(stale=false)=>{
  await query("UPDATE site_links SET state='TRANSFERRING'");
  await query("UPDATE integration_scopes SET authority='FROZEN' WHERE domain='content'");
  const payload={id:event,type:'LOCK',seq,epoch:stale?epoch-1:epoch,expected:before.digest};
  await query('INSERT INTO integration_deliveries(tenant_id,site_id,event_id,seq,epoch,payload) VALUES(current_tenant(),$1,$2,$3,$4,$5)',[before.site_id,event,seq,epoch,payload]);
 };
 await add(true);await run();
 assert.deepEqual(await status(),{state:'DEAD',last_error:'FENCE',attempts:0});assert.equal(calls,0);
 result.staleEpoch='DEAD before transport';
 await query('ROLLBACK');
 await start();await add();
 await query("UPDATE integration_scopes SET epoch=epoch+1 WHERE domain='content'");
 await run();
 assert.deepEqual(await status(),{state:'DEAD',last_error:'FENCE',attempts:0});assert.equal(calls,0);
 result.scopeEpoch='DEAD before transport';
 await query('ROLLBACK');
 await start();await add();
 for(let n=1;n<=5;n++){
  await query("UPDATE integration_deliveries SET next_at=now() WHERE event_id=$1",[event]);
  await run();
  assert.deepEqual(await status(),{state:n===5?'UNKNOWN':'PENDING',last_error:'OFFLINE',attempts:n});
 }
 await run();
 assert.equal(calls,5);
 assert.equal((await query("SELECT authority FROM integration_scopes WHERE domain='content'"))[0].authority,'FROZEN');
 result.noReceipt={attempts:calls,state:'UNKNOWN',authority:'FROZEN'};
 // Disconnect while a transaction holds uncommitted changes.
 await db.end();
 const check=new Client(conn);await check.connect();
 try{
  await check.query('BEGIN READ ONLY');await check.query("SELECT set_config('atelier.tenant_id',$1,true)",[id]);
  const [after]=(await check.query('SELECT * FROM site_links')).rows;
  assert.deepEqual(after,before);
  assert.equal((await check.query('SELECT 1 FROM integration_deliveries WHERE event_id=$1',[event])).rowCount,0);
  result.disconnect='rolled back before commit';
 }finally{await check.end()}
 const actor=new Client(conn),revoke=new Client(conn);
 await actor.connect();await revoke.connect();
 try{
  for(const c of [actor,revoke]){
   await c.query('BEGIN');await c.query("SELECT set_config('atelier.tenant_id',$1,true)",[id]);
  }
  // A preceding identity drill deliberately revokes all sessions. Create
  // this probe in the transaction that is about to be rolled back.
  const row=(await actor.query(`INSERT INTO shop_sessions(tenant_id,digest,user_id,host,expires_at)
   SELECT current_tenant(),$1,id,'shop-lab.localhost',clock_timestamp()+interval '1 minute'
   FROM shop_users WHERE role='OWNER' AND active RETURNING user_id`,[randomBytes(32).toString('hex')])).rows[0];
  assert(row);
  await actor.query('SELECT pg_advisory_xact_lock_shared(48026,hashtext($1::text))',[row.user_id]);
  await revoke.query("SET LOCAL lock_timeout='4s'");
  const changing=revoke.query('UPDATE shop_users SET active=false WHERE id=$1',[row.user_id]).then(r=>r.rowCount,()=>0);
  let blocked=false;
  for(let i=0;i<30&&!blocked;i++){
   blocked=(await monitor.query('SELECT $1=ANY(pg_blocking_pids($2)) AS waiting',[actor.processID,revoke.processID])).rows[0].waiting;
   if(!blocked)await wait(40);
  }
  await actor.query('ROLLBACK');
  assert.equal(await changing,1);assert(blocked);
  await revoke.query('ROLLBACK');
  result.revocationWaited=true;
 }finally{await actor.end();await revoke.end()}
 writeFileSync(join(root,'faults-'+Date.now()+'.json'),JSON.stringify(result,null,2),{flag:'wx'});
 console.log(result);
}finally{await db.end();await monitor.end()}

