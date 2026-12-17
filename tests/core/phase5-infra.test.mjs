import {expect,test} from 'vitest';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {request as httpsRequest} from 'node:https';
import {once} from 'node:events';
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {Client} from 'pg';
import {stagingCertificate,createStagingIngress} from '../../scripts/staging-ingress.mjs';
import {backupDatabase,backupJob,makeRestoreTarget,restoreDatabase} from '../../scripts/backup.mjs';
import {localBase,startLocalDb,removeTestDirectory} from '../../scripts/local-db.mjs';
import {migrate} from '../../scripts/migrate.mjs';
import {seed} from '../../scripts/fixtures.mjs';
import {startSubscription} from '../../apps/api/dist/saas/service.js';
import {issueStatement} from '../../apps/api/dist/saas/billing.js';
import {assertProductionDatabase,assertProductionEnvironment} from '../../apps/api/dist/saas/runtime.js';
import {Database} from '../../apps/api/dist/db.js';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
async function listen(server) {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return server.address().port;
}
async function close(server) {
  if(server?.listening) await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
}
async function freePort() {
  const instance=createServer();
  const port=await listen(instance);
  await close(instance);
  return port;
}
async function privateDirectory(prefix) {
  await mkdir(localBase,{recursive:true});
  return mkdtemp(join(localBase,prefix));
}
async function connect(url) {
  const client=new Client({connectionString:url});
  await client.connect();
  return client;
}
async function evidence(name,values) {
  if(process.env.ATELIER_COMPLETION_EVIDENCE) {
    const folder=process.env.ATELIER_COMPLETION_EVIDENCE;
    await mkdir(folder,{recursive:true});
    await writeFile(join(folder,name),JSON.stringify(values,null,2)+'\n');
  }
  for(const phase of [process.env.ATELIER_RECORD_SAAS_QA==='1'?'05':null,process.env.ATELIER_RECORD_RELEASE_QA==='1'?'06':null]) {
    if(!phase) continue;
    const folder='docs/ui-ux/evidence/phase-'+phase;
    await mkdir(folder,{recursive:true});
    await writeFile(join(folder,name),JSON.stringify(values,null,2)+'\n');
  }
}
function openHttps(options) {
  return new Promise((resolve,reject)=>{
    const req=httpsRequest(options,res=>{
      let text='';
      res.setEncoding('utf8');
      res.on('data',chunk=>text+=chunk);
      res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text}));
      res.on('error',reject);
    });
    req.on('error',reject);
    req.end();
  });
}

test('S5-06 · TLS staging, SAN, alias và giới hạn ở reverse proxy',async()=>{
  const dir=await privateDirectory('test-tls-');
  let upstream,proxy;
  try {
    const hosts=['atelier.localhost','shop.localhost','alias.localhost'];
    const credentials=await stagingCertificate(dir,hosts);
    const secret=randomBytes(32).toString('base64url');
    upstream=createServer((req,res)=>{
      res.setHeader('content-type','text/event-stream');
      res.end('data: '+JSON.stringify({host:req.headers.host,forwarded:!!req.headers['x-forwarded-host'],
        authorized:req.headers['x-atelier-ingress-key']===secret,edge:!!req.headers['x-atelier-edge-key']})+'\n\n');
    });
    const destination=await listen(upstream);
    proxy=createStagingIngress({...credentials,hosts,targetPort:destination,ingressSecret:secret,
      aliases:{'alias.localhost':'shop.localhost'}});
    const port=await listen(proxy);
    const options={host:'127.0.0.1',port,ca:credentials.certificate,timeout:4000,path:'/events?since=1',servername:'shop.localhost',
      headers:{host:'shop.localhost:'+port,'x-forwarded-host':'atelier.localhost','x-atelier-ingress-key':'untrusted','x-atelier-edge-key':'untrusted'}};
    const tls=await openHttps(options);
    expect(tls.status).toBe(200);
    expect(JSON.parse(tls.text.slice(6))).toEqual({host:'shop.localhost:'+port,forwarded:false,authorized:true,edge:false});
    expect(tls.headers['content-type']).toContain('text/event-stream');
    expect((await openHttps({...options,headers:{host:'atelier.localhost:'+port}})).status).toBe(421);
    const redirected=await openHttps({...options,servername:'alias.localhost',headers:{host:'alias.localhost:'+port}});
    expect(redirected.status).toBe(308);
    expect(redirected.headers.location).toBe('https://shop.localhost:'+port+'/events?since=1');
    await expect(openHttps({...options,servername:'unknown.localhost'})).rejects.toMatchObject({code:'ERR_TLS_CERT_ALTNAME_INVALID'});
    const bounded=await openHttps({...options,method:'POST',headers:{host:'shop.localhost:'+port,'content-length':'1800000'}});
    expect(bounded.status).toBe(413);
    await evidence('tls.json',{tls:'verified with pinned staging certificate',sniMismatch:421,foreignSan:'rejected',oversize:413,
      redirect:308,sse:true,forwardedHostDiscarded:true,expiresAt:credentials.expires});
  } finally {
    await close(proxy);await close(upstream);await removeTestDirectory(dir);
  }
});

test('S5-07 · full restore, tenant import tránh ghi đè, media và dọn hội thoại cũ',async()=>{
  const sourceDir=await privateDirectory('test-restore-');
  const targetDir=await privateDirectory('test-restore-');
  const key=randomBytes(32).toString('base64url');
  let source,target,db,restored,tenantTarget,runtime;
  try {
    source=await startLocalDb(sourceDir,await freePort());
    target=await startLocalDb(targetDir,await freePort());
    await seed(source.migrationUrl,source.accounts);
    db=await connect(source.migrationUrl);
    const {rows:shops}=await db.query('SELECT id,slug FROM shops ORDER BY slug');
    const nep=shops.find(shop=>shop.slug==='nep').id;
    const moc=shops.find(shop=>shop.slug==='moc').id;
    const bytes=await readFile('assets/demo-media/nep-hero.webp');
    const blob='restorable-media';
    await db.query('INSERT INTO tenant_assets(tenant_id,key) VALUES($1,$2)',[nep,blob]);
    await db.query('INSERT INTO shop_media(tenant_id,key,bytes,width,height) VALUES($1,$2,$3,100,100)',[nep,blob,bytes]);
    await db.query(`INSERT INTO ai_conversations(tenant_id,buyer_id,created_at,expires_at,summary)
      SELECT tenant_id,id,now()-interval '31 days',now()-interval '1 day','Fixture hết hạn'
      FROM shop_users WHERE tenant_id=$1 AND role='CUSTOMER'`,[nep]);
    await db.query(`INSERT INTO ai_conversations(tenant_id,buyer_id,expires_at,summary)
      SELECT tenant_id,id,now()+interval '10 days','Fixture còn hạn'
      FROM shop_users WHERE tenant_id=$1 AND role='CUSTOMER'`,[nep]);
    await db.query('BEGIN');
    await db.query("SELECT set_config('atelier.tenant_id',$1,true)",[nep]);
    const version=(await db.query("SELECT v.id FROM saas_plan_versions v JOIN saas_plans p ON p.id=v.plan_id WHERE p.code='starter'")).rows[0].id;
    const period=await startSubscription(db,version,randomUUID(),0);
    const admin=(await db.query('SELECT id FROM platform_users LIMIT 1')).rows[0].id;
    const charge=await issueStatement(db,{periodId:period.id,dueDays:7,items:[]},admin,randomUUID());
    const buyer=(await db.query("SELECT id FROM shop_users WHERE tenant_id=$1 AND role='CUSTOMER' LIMIT 1",[nep])).rows[0].id;
    await db.query('INSERT INTO carts(tenant_id,buyer_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[nep,buyer]);
    const quote=(await db.query(`INSERT INTO checkout_quotes(tenant_id,buyer_id,cart_revision,payload,expires_at)
      VALUES($1,$2,0,'{}',now()) RETURNING id`,[nep,buyer])).rows[0].id;
    const order=(await db.query(`INSERT INTO orders(tenant_id,number,buyer_id,quote_id,request_key,address,subtotal,delivery_fee,total,delivery_method)
      VALUES($1,'DR-01',$2,$3,'recovery','{}',7000,0,7000,'MANUAL') RETURNING id`,[nep,buyer,quote])).rows[0].id;
    await db.query(`INSERT INTO order_payments(tenant_id,order_id,provider,status,amount) VALUES($1,$2,'VNPAY_MOCK','AWAITING',7000)`,[nep,order]);
    await db.query(`INSERT INTO settlement_operations(tenant_id,request_key,order_id,kind,account_code,amount_vnd,snapshot_hash,
      approved_by,state,transaction_date) SELECT tenant_id,gen_random_uuid(),$2,'PAY','DRTEST01',7000,repeat('a',64),id,
      'SENDING','20261210090000' FROM shop_users WHERE tenant_id=$1 AND role='OWNER' LIMIT 1`,[nep,order]);
    await db.query('COMMIT');
    const full=join(sourceDir,'full.atbackup'),first=join(sourceDir,'first.atbackup'),second=join(sourceDir,'second.atbackup');
    const start=performance.now();
    const backup=await backupDatabase(db,{file:full,key});
    const backupMs=Math.round(performance.now()-start);
    expect(backup.readBack).toBe(true);
    await expect(backupDatabase(db,{file:full,key})).rejects.toMatchObject({code:'EEXIST'});
    const job=await backupJob(db,{directory:sourceDir,key,tenant:nep});
    const saved=join(sourceDir,job.name);
    expect(JSON.parse(await readFile(saved+'.json','utf8'))).toMatchObject({
      readBack:true,fileSha256:createHash('sha256').update(await readFile(saved)).digest('hex')});
    await expect(backupJob(db,{directory:localBase,key})).rejects.toThrow();
    await backupDatabase(db,{file:first,key,tenant:nep});
    await backupDatabase(db,{file:second,key,tenant:moc});
    expect(backup.encrypted).toBe(true);
    expect((await readFile(full,'utf8')).includes('Fixture hết hạn')).toBe(false);
    await expect(restoreDatabase(db,{file:full,key})).rejects.toThrow('restore drill');
    const name=await makeRestoreTarget(target);
    await migrate(name);
    restored=await connect(name);
    await expect(restoreDatabase(restored,{file:full,key:randomBytes(32).toString('base64url')})).rejects.toThrow();
    const corrupted=JSON.parse(await readFile(saved,'utf8'));
    corrupted.sha256='0'.repeat(64);
    const bad=join(sourceDir,'bad.atbackup');
    await writeFile(bad,JSON.stringify(corrupted),{flag:'wx'});
    await expect(restoreDatabase(restored,{file:bad,key})).rejects.toThrow('Checksum');
    expect((await restored.query('SELECT count(*)::int AS count FROM shops')).rows[0].count).toBe(0);
    const restoreStart=performance.now();
    const fullResult=await restoreDatabase(restored,{file:full,key});
    const restoreMs=Math.round(performance.now()-restoreStart);
    expect(fullResult.scope).toBe('full');
    expect((await restored.query('SELECT id,slug FROM shops ORDER BY slug')).rows).toEqual(shops);
    expect((await restored.query('SELECT id,amount_vnd FROM saas_statements')).rows).toEqual([{id:charge.id,amount_vnd:'150000'}]);
    expect(digest((await restored.query('SELECT bytes FROM shop_media WHERE key=$1',[blob])).rows[0].bytes)).toBe(digest(bytes));
    expect((await restored.query('SELECT summary FROM ai_conversations')).rows).toEqual([{summary:'Fixture còn hạn'}]);
    expect((await restored.query("SELECT enabled FROM ai_providers WHERE key='groq'")).rows[0].enabled).toBe(false);
    const tenantDb=await makeRestoreTarget(target);
    await migrate(tenantDb);
    tenantTarget=await connect(tenantDb);
    await restoreDatabase(tenantTarget,{file:full,key,registryOnly:true});
    await restoreDatabase(tenantTarget,{file:second,key});
    const view="SELECT id,tenant_id,sku,name,price,stock FROM products WHERE tenant_id=$1 ORDER BY id";
    const before=(await tenantTarget.query(view,[moc])).rows;
    const tenantStart=performance.now();
    const tenantResult=await restoreDatabase(tenantTarget,{file:first,key});
    for(const connection of [tenantTarget,restored])
      expect((await connection.query('SELECT state FROM settlement_operations WHERE order_id=$1',[order])).rows)
        .toEqual([{state:'PENDING_RECONCILIATION'}]);
    const tenantRestoreMs=Math.round(performance.now()-tenantStart);
    expect(tenantResult.scope).toBe('tenant');
    expect((await tenantTarget.query(view,[moc])).rows).toEqual(before);
    expect((await tenantTarget.query(view,[nep])).rowCount).toBe(4);
    await expect(restoreDatabase(tenantTarget,{file:first,key})).rejects.toThrow('chưa có cùng ID');
    const url=new URL(target.appUrl);url.pathname=new URL(tenantDb).pathname;
    runtime=await connect(url.toString());
    expect((await runtime.query('SELECT id FROM products')).rowCount).toBe(0);
    await runtime.query('BEGIN');
    await runtime.query("SELECT set_config('atelier.tenant_id',$1,true)",[moc]);
    expect((await runtime.query('SELECT key FROM shop_media WHERE key=$1',[blob])).rowCount).toBe(0);
    expect((await runtime.query('SELECT id FROM saas_statements')).rowCount).toBe(0);
    await runtime.query('ROLLBACK');
    await evidence('restore-drill.json',{engine:'PostgreSQL 18 portable',backupMs,restoreMs,tenantRestoreMs,
      snapshotAgeAtFullRestoreMs:fullResult.ageMs,fullTables:fullResult.tables,tenantTables:tenantResult.tables,
      fixtureFiles:backup.fixtures,checksumVerified:true,mediaChecksumMatches:true,
      invoicePreserved:true,otherTenantUnchanged:true,expiredConversationRemoved:true,rls:true});
  } finally {
    await runtime?.end();await tenantTarget?.end();await restored?.end();await db?.end();
    await source?.stop();await target?.stop();await removeTestDirectory(sourceDir);await removeTestDirectory(targetDir);
  }
},160000);

test('S5-08 · production chặn secret mẫu, adapter thử nghiệm và tài khoản demo',async()=>{
  let previous=performance.now();
  const timings={};
  const mark=step=>{
    const now=performance.now();
    timings[step]=Math.round((now-previous)*10)/10;
    previous=now;
  };
  const env={ATELIER_MODE:'production',ATELIER_PLATFORM_HOST:'atelier-commerce.example.org',ATELIER_EDGE_SECRET:'default-incorrect',
    ATELIER_INGRESS_SECRET:randomBytes(32).toString('base64url'),ATELIER_ENABLE_MOCKS:'0',ATELIER_AI_EGRESS:'disabled',
    ATELIER_CONFIRMED_HOSTS:'atelier-commerce.example.org',
    ATELIER_DATABASE_URL:'postgresql://atelier_app:'+randomBytes(32).toString('hex')+'@127.0.0.1/atelier'};
  expect(()=>assertProductionEnvironment(env)).toThrow('PRODUCTION_SECRET_REQUIRED');
  env.ATELIER_EDGE_SECRET=randomBytes(32).toString('base64url');
  for(const egress of [undefined,'','groq-fixtures','groq-runtime','enabled','DISABLED']) {
    expect(()=>assertProductionEnvironment({...env,ATELIER_AI_EGRESS:egress,GROQ_API_KEY:randomBytes(24).toString('hex')}))
      .toThrow('PRODUCTION_ADAPTERS_UNAPPROVED');
  }
  for(const mocks of [undefined,'','1','true']) {
    expect(()=>assertProductionEnvironment({...env,ATELIER_ENABLE_MOCKS:mocks})).toThrow('PRODUCTION_ADAPTERS_UNAPPROVED');
  }
  expect(()=>assertProductionEnvironment({...env,ATELIER_GROQ_LIVE:'1'})).toThrow('PRODUCTION_ADAPTERS_UNAPPROVED');
  expect(()=>assertProductionEnvironment({...env,ATELIER_PLATFORM_HOST:'atelier.localhost'})).toThrow('PRODUCTION_DOMAIN_REQUIRED');
  expect(()=>assertProductionEnvironment({...env,ATELIER_CONFIRMED_HOSTS:''})).toThrow('PRODUCTION_INGRESS_HOSTS_REQUIRED');
  expect(()=>assertProductionEnvironment({...env,ATELIER_DEBUG:'1'})).toThrow('PRODUCTION_DEBUG_DISABLED');
  expect(()=>assertProductionEnvironment(env)).not.toThrow();
  mark('environment');
  const dir=await privateDirectory('test-runtime-');
  let cluster,database;
  const prior={mode:process.env.ATELIER_MODE,url:process.env.ATELIER_DATABASE_URL};
  try {
    const port=await freePort();
    mark('directoryAndPort');
    cluster=await startLocalDb(dir,port,undefined,mark);
    await seed(cluster.migrationUrl,cluster.accounts);
    mark('seed');
    process.env.ATELIER_MODE='production';process.env.ATELIER_DATABASE_URL=cluster.appUrl;
    database=new Database();
    await expect(assertProductionDatabase(database)).rejects.toThrow('PRODUCTION_DEMO_ACCOUNT');
    mark('runtimeCheck');
  } finally {
    if(prior.mode===undefined) delete process.env.ATELIER_MODE;else process.env.ATELIER_MODE=prior.mode;
    if(prior.url===undefined) delete process.env.ATELIER_DATABASE_URL;else process.env.ATELIER_DATABASE_URL=prior.url;
    await database?.onModuleDestroy();await cluster?.stop();
    mark('shutdown');
    await removeTestDirectory(dir);
    mark('cleanup');
    console.info('S5-08 ms',JSON.stringify(timings));
  }
},35000);
