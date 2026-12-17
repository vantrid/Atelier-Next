// Interleave two controller transactions against a disposable Fashion peer.
import assert from 'node:assert/strict';
import {Client} from 'pg';
import {createHmac,randomBytes,randomUUID} from 'node:crypto';
import {join,resolve} from 'node:path';
import {realpathSync,readFileSync,writeFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import {DatabaseSync,backup} from 'node:sqlite';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import environment from '../../scripts/integration/environment.mjs';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

const lab=resolve('.atelier/integration-lab');
assert.equal(realpathSync(lab),resolve(import.meta.dirname,'../../.atelier/integration-lab/m2/.atelier/integration-lab'));
const load=p=>JSON.parse(readFileSync(join(lab,p)));
assert.equal(load('session.json').running,false);
const cfg=load('next/.atelier/bridge/pg-config.json');
const conn={user:'atelier_app',password:cfg.runtime,database:'postgres',host:'127.0.0.1',port:55480};
const db=new Client(conn),peer=new Client(conn),monitor=new Client({...conn,user:'atelier_dev_migrator',password:cfg.migrator});
const key=randomBytes(32).toString('hex'),mac=s=>createHmac('sha256',key).update(s).digest('hex');
const endpoints=[];
const send=globalThis.fetch;
const cwd=join(mkdtempSync(join(lab,'withdraw-')),'integration-lab/fashion');
mkdirSync(join(cwd,'work/bridge'),{recursive:true});
const file=join(cwd,'work/bridge/shop.sqlite');
const input=new DatabaseSync(join(lab,'fashion/work/bridge/shop.sqlite'),{readOnly:true});
try{await backup(input,file)}finally{input.close()}
let child,closed,packet;
async function startPeer(secret){
 child=spawn(process.execPath,[join(lab,'fashion/server/index.mjs')],{cwd,env:{...environment(),HOST:'127.0.0.1',PORT:'3801',
  FASHION_LAB_KEY:secret,DB_PATH:file,NODE_ENV:'test',AI_TEST_PROVIDER:'fixture'},windowsHide:true,stdio:'ignore'});
 closed=once(child,'exit');
 for(let n=0;n<70;n++){
  assert.equal(child.exitCode,null);
  if((await send('http://127.0.0.1:3801/api/health',{redirect:'error'}).catch(()=>null))?.ok)return;
  await delay(100);
 }
 throw Error('Peer unavailable');
}
async function stop(){
 if(child?.exitCode===null)child.kill();
 await closed;
}
globalThis.fetch=async(url,options)=>{
 assert.equal(url,'http://127.0.0.1:3801/internal/fashion-v1');
 assert.equal(options.redirect,'error');
 const h=options.headers,n=h['x-lab-nonce'];
 assert.equal(h['x-lab-sign'],mac(['POST /internal/fashion-v1',h['x-lab-time'],n,options.body].join('\n')));
 const data=JSON.parse(options.body);
 assert.deepEqual(data,{action:'revoke'});
 endpoints.push(data.action);
 const response=await send(url,options);
 if(packet)return response;
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{revoked:true});
 packet=[url,{...options,signal:undefined}];
 throw Error('ACK lost before Next received it');
};
try{
 await monitor.connect();
 assert.equal(realpathSync((await monitor.query('SHOW data_directory')).rows[0].data_directory),join(lab,'next/.atelier/bridge/pgdata'));
 const [{id}]=(await monitor.query("SELECT id FROM shops WHERE slug='shop-lab'")).rows;
 const [actor]=(await monitor.query("SELECT id FROM platform_users WHERE active LIMIT 1")).rows;
 Object.assign(process.env,{ATELIER_LAB_TENANT:id,ATELIER_MODE:'local',ATELIER_AI_EGRESS:'disabled',ATELIER_PLATFORM_HOST:'admin-lab.localhost',
  ATELIER_API_PORT:'4380',ATELIER_DATABASE_URL:'postgresql://atelier_app@127.0.0.1:55480/postgres',FASHION_LAB_KEY:key});
 const {IntegrationController}=await import(pathToFileURL(join(lab,'next/apps/api/dist/integration/controller.js')));
 const controllers=[db,peer].map(client=>new IntegrationController({platform:(_req,work)=>work(client,actor)}));
 const req=()=>({res:{locals:{requestId:randomUUID()}}});
 for(const c of [db,peer]){await c.connect();await c.query('BEGIN');await c.query("SET LOCAL lock_timeout='5s'")}
 const start=await controllers[0].admin(req());
 assert.equal(start.state,'READ_ONLY');
 assert.deepEqual(start.metrics,{pending:0,failed:0,unknown:0,lag:0});
 const {digest,epoch,watermark,site}=start;
 const result={build:load('build.json').sum,fixture:digest,blocked:[],metrics:[],events:[]};
 const manage=(action,c=0)=>controllers[c].manage(req(),{action,digest,epoch});
 const rejected=e=>e.status===409;
 await db.query('SAVEPOINT queued');
 const event=randomUUID();
 await db.query("INSERT INTO integration_deliveries(tenant_id,site_id,event_id,seq,epoch,payload,created_at) VALUES(current_tenant(),$1,$2,$3,$4,$5,now()-interval '9 seconds')",[site,event,watermark+1,epoch,{id:event,type:'BRAND',seq:watermark+1,epoch}]);
 for(const [state,field] of [['PENDING','pending'],['UNKNOWN','unknown'],['DEAD','failed']]){
  await db.query('UPDATE integration_deliveries SET state=$1 WHERE event_id=$2',[state,event]);
  const view=await controllers[0].admin(req());
  assert.equal(view.metrics[field],1);assert(view.metrics.lag>=9);
  result.metrics.push(view.metrics);
  for(const op of ['release','pause','revoke','detach']){
   await assert.rejects(manage(op),rejected);
   result.blocked.push(state+'.'+op);
  }
 }
 assert.equal(endpoints.length,0);
 await db.query('ROLLBACK TO queued');
 const paused=await manage('pause');
 assert.equal(paused.state,'PAUSED');
 await startPeer(key);
 await assert.rejects(manage('revoke'),e=>e.status===503);
 assert(packet);
 await stop();
 const check=new DatabaseSync(file,{readOnly:true});
 try{assert.equal(check.prepare('SELECT count(*) n FROM lab_revocation').get().n,1)}finally{check.close()}
 assert.equal((await controllers[0].admin(req())).state,'PAUSED');
 await assert.rejects(manage('detach'),rejected);
 await startPeer(key);
 assert.equal((await send(...packet)).status,403);
 const {transport}=await import(pathToFileURL(join(lab,'next/apps/api/dist/integration/driver.js')));
 const intercepted=globalThis.fetch;
 globalThis.fetch=send;
 await assert.rejects(transport({action:'snapshot'}),e=>e.status===503);
 await stop();
 const rotated=randomBytes(32).toString('hex');
 await startPeer(rotated);
 await assert.rejects(transport({action:'revoke'}),e=>e.status===503);
 process.env.FASHION_LAB_KEY=rotated;
 assert.equal((await manage('revoke')).state,'REVOKED');
 globalThis.fetch=intercepted;
 result.peer={restarts:2,oldKeyDenied:true,replay:403,lostAck:503,detachedEarly:false,readDenied:true,reconfirmed:true};
 await assert.rejects(manage('resume'),rejected);
 // The concurrent call must wait, then re-check the committed state. Simulate
 // the revoking side losing its DB transaction after receiving the peer ACK.
 const detached=manage('detach',1).then(()=>false,e=>rejected(e));
 let waiting=false;
 for(let n=0;n<40&&!waiting;n++){
  waiting=(await monitor.query('SELECT $1=ANY(pg_blocking_pids($2)) waiting',[db.processID,peer.processID])).rows[0].waiting;
  if(!waiting)await delay(30);
 }
 assert(waiting);
 const final=await manage('detach');
 assert.equal(final.state,'DETACHED');
 await assert.rejects(manage('revoke'),rejected);
 for(const event of ['integration.pause','integration.revoke','integration.detach']){
  assert(final.history.some(x=>x.event===event));result.events.push(event);
 }
 assert.deepEqual(endpoints,['revoke']);
 await db.query('ROLLBACK');
 assert.equal(await detached,true);
 const restored=await controllers[1].admin(req());
 for(const field of ['state','digest','epoch','watermark','metrics'])assert.deepEqual(restored[field],start[field]);
 await peer.query('ROLLBACK');
 Object.assign(result,{waiting,detachedInTransaction:true,staleDetachDenied:true,source:'isolated Express and SQLite',rollback:restored.state});
 const path=join(lab,'controls-'+Date.now()+'.json');
 writeFileSync(path,JSON.stringify(result,null,2),{flag:'wx'});console.log(path);
}finally{globalThis.fetch=send;await stop();await Promise.all([db.end(),peer.end(),monitor.end()])}
