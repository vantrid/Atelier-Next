import {spawn} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {createServer} from 'node:net';
import {existsSync,readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {Client} from 'pg';
import {startLocalDb,secret} from '../local-db.mjs';
import {seed} from '../fixtures.mjs';
import {hashPassword} from '../../apps/api/dist/auth.js';
import {startSubscription} from '../../apps/api/dist/saas/service.js';
import environment from './environment.mjs';
import assert from 'node:assert/strict';

const next=realpathSync('.'),lab=resolve('..'),fashion=resolve('../fashion'),storage=resolve('.atelier/bridge');
assert(next.endsWith('integration-lab\\next'));
assert.equal(realpathSync(fashion),fashion);
const source=join(fashion,'work/bridge/shop.sqlite');
for(const path of [join(fashion,'work'),resolve(source,'..'),source,resolve(source,'../uploads'),storage])
 if(existsSync(path))assert.equal(realpathSync(path),path);
const session=join(lab,'session.json'),stop=join(lab,'stop.request'),run=randomUUID();
const record=running=>writeFileSync(session,JSON.stringify({run,running,server:children[0]?.pid,worker:children[1]?.pid,web:children[2]?.pid,fashion:children[3]?.pid}));
for(const port of [3800,3801,4380,55480]){
 const ping=createServer();
 await new Promise((ok,no)=>ping.once('error',no).listen(port,'127.0.0.1',()=>ping.close(ok)));
}
let closing=false,exit=false,cluster,restarted=false;
const children=[];
function launch(cwd,file,args,env){
 const child=spawn(process.execPath,[file,...args],{cwd,env,windowsHide:true,stdio:['ignore','inherit','inherit']});
 const worker=file==='apps/api/dist/worker.js';
 if(worker&&restarted)children[1]=child;
 else children.push(child);
 child.once('exit',()=>{
  if(closing||exit)return;
  if(worker&&!restarted&&children.length===4){
   restarted=true;
   console.log('Worker lab gián đoạn. Khởi động lại một lần từ hàng đợi bền.');
   launch(cwd,file,args,env);record(true);
   return;
  }
  console.error('Tiến trình lab đã dừng',file);exit=true;process.exitCode=1;
 });
}
async function wait(port,path){
 for(let n=0;n<150&&!exit;n++){
  if((await fetch('http://127.0.0.1:'+port+path,{signal:AbortSignal.timeout(1200)}).catch(()=>null))?.ok)return;
  await delay(300);
 }
 throw Error('Health check '+port);
}
async function setup(db,accounts){
 await db.query('BEGIN');
 try{
  for(const name of ['integration/022_fashion_fixture.sql','integration/023_staging.sql','integration/024_delivery_authority.sql','integration/025_peer_identity.sql','integration/026_delivery_session.sql','integration/027_subjects.sql','integration/028_sync_indexes.sql']){
  const ddl=readFileSync('db/'+name,'utf8').replaceAll('\r\n','\n');
  const sha=createHash('sha256').update(ddl).digest('hex');
  const applied=(await db.query('SELECT sha256 FROM atelier_migrations WHERE name=$1',[name])).rows[0];
  if(applied)assert.equal(applied.sha256,sha);
  else{
   await db.query(ddl);
   await db.query('INSERT INTO atelier_migrations(name,sha256) VALUES($1,$2)',[name,sha]);
  }
  }
  let id=(await db.query("SELECT id FROM shops WHERE slug='shop-lab'")).rows[0]?.id;
  if(!id){
   id=(await db.query("INSERT INTO shops(slug,name,industry,ai_limit) VALUES('shop-lab','Atelier Fashion · Mẫu','fashion',25000) RETURNING id")).rows[0].id;
   await db.query("SELECT set_config('atelier.tenant_id',$1,true)",[id]);
   await db.query("INSERT INTO domains(host,tenant_id,verification) VALUES('shop-lab.localhost',$1,'LOCAL')",[id]);
   await db.query("INSERT INTO brands(tenant_id,name,logo,eyebrow,headline,description,theme,layout,accent) VALUES($1,'Atelier Fashion · Mẫu','ATELIER','THỬ NGHIỆM','Thời trang','Cửa hàng thử nghiệm','ink','split','#334239')",[id]);
   await db.query('INSERT INTO commerce_settings(tenant_id) VALUES($1)',[id]);
   await db.query('INSERT INTO shop_themes(tenant_id) VALUES($1)',[id]);
   for(const role of ['OWNER','STAFF','CUSTOMER']){
    const a=accounts[role.toLowerCase()];
    await db.query('INSERT INTO shop_users(tenant_id,role,name,email,password_hash) VALUES($1,$2,$3,$4,$5)',[id,role,'Mẫu '+role,a.email,await hashPassword(a.password)]);
   }
   const reviewer=accounts.reviewer;
   await db.query("INSERT INTO platform_users(name,email,password_hash) VALUES('Duyệt mẫu',$1,$2)",[reviewer.email,await hashPassword(reviewer.password)]);
   const plan=(await db.query("SELECT v.id FROM saas_plan_versions v JOIN saas_plans p ON p.id=v.plan_id WHERE p.code='business' ORDER BY v.version DESC LIMIT 1")).rows[0];
   await startSubscription(db,plan.id,randomUUID(),14);
  }
  await db.query('COMMIT');return id;
 }catch(error){await db.query('ROLLBACK');throw error}
}
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>{exit=true});
try{
 record(true);
 cluster=await startLocalDb(storage,55480,{includeHomeware:true});
 await seed(cluster.migrationUrl,cluster.accounts,{platform:'admin-lab.localhost',port:3800,includeHomeware:true,pilot:true});
 const accountsPath=join(storage,'lab-accounts.json');
 if(!existsSync(accountsPath))writeFileSync(accountsPath,JSON.stringify({admin:cluster.accounts.admin,...Object.fromEntries(
  ['reviewer','owner','staff','customer','fashion'].map(k=>[k,{email:k+'@fixture.test',password:secret()}]))},null,2),{flag:'wx',mode:0o600});
 const accounts=JSON.parse(readFileSync(accountsPath));
 const db=new Client({connectionString:cluster.migrationUrl});
 await db.connect();
 let tenant;
 try{tenant=await setup(db,accounts)}finally{await db.end()}
 const env=environment(),key=secret();
 const base={...env,ATELIER_MODE:'local',ATELIER_PLATFORM_HOST:'admin-lab.localhost',ATELIER_API_PORT:'4380',
 ATELIER_API_URL:'http://127.0.0.1:4380',ATELIER_WEB_PORT:'3800',ATELIER_EDGE_SECRET:cluster.edge,ATELIER_LAB_TENANT:tenant};
 const server={...base,FASHION_LAB_KEY:key,ATELIER_DATABASE_URL:cluster.appUrl,
  ATELIER_FIXTURE_ISSUER:process.env.ATELIER_FIXTURE_ISSUER};
 launch(next,'apps/api/dist/main.js',[],server);
 await wait(4380,'/health');
 launch(next,'apps/api/dist/worker.js',[],server);
 launch(resolve('apps/web'),resolve('node_modules/next/dist/bin/next'),['start','-H','127.0.0.1','-p','3800'],base);
 await wait(3800,'/healthz');
 launch(fashion,'server/index.mjs',[],{...env,NODE_ENV:'test',AI_TEST_PROVIDER:'fixture',HOST:'127.0.0.1',PORT:'3801',FASHION_LAB_KEY:key,
 DB_PATH:source,ADMIN_EMAIL:accounts.fashion.email,ADMIN_PASSWORD:accounts.fashion.password});
 await wait(3801,'/api/health');
 record(true);
 console.log('LAB READY · Chỉ dùng dữ liệu mẫu. Tài khoản trong '+accountsPath);
 console.log('http://admin-lab.localhost:3800/admin   http://shop-lab.localhost:3800/owner   http://shop-lab.localhost:3800/staff   http://fashion-lab.localhost:3801/shop');
 while(!exit&&!(existsSync(stop)&&readFileSync(stop,'utf8')===run))await delay(450);
}catch(error){
 console.error('Không khởi động được lab',error.code||error.name,error.stack?.split('\n').find(s=>s.includes('cluster.mjs:'))?.trim());
 process.exitCode=1;
}finally{
 closing=true;
 // Stop public ingress first. The durable queue remains available on restart.
 for(const i of [2,0,1,3]){
  const proc=children[i];
  if(proc&&proc.exitCode===null&&proc.signalCode===null){
   if(i===1)await delay(1500);
   await new Promise(done=>{proc.once('exit',done);if(!proc.kill())done()});
  }
 }
 if(cluster)await cluster.stop();
 record(false);
 console.log('Đã dừng lab, giữ dữ liệu.');
}
