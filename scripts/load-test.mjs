import {execFile,fork} from 'node:child_process';
import {once} from 'node:events';
import {Agent,request} from 'node:http';
import {createServer} from 'node:net';
import {cpus,freemem,totalmem,release} from 'node:os';
import {performance} from 'node:perf_hooks';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {readFile,writeFile,mkdir,readdir,mkdtemp} from 'node:fs/promises';
import {promisify} from 'node:util';
import {setTimeout as wait} from 'node:timers/promises';
import {Client} from 'pg';
import {localBase} from './local-db.mjs';

const shops=['nep','moc','bep'];
const agent=new Agent({keepAlive:true,maxSockets:70});
const collect=process.env.ATELIER_RECORD_RELEASE_QA==='1';
const mib=bytes=>Math.round(bytes/1048576);
const latency=values=>{
  if(!values.length) return null;
  const sorted=[...values].sort((a,b)=>a-b);
  const index=fraction=>Math.round(sorted[Math.ceil(fraction*sorted.length)-1]);
  return {p50:index(0.50),p95:index(0.95),p99:index(0.99)};
};
const asCpu=()=>cpus().reduce((sum,core)=>({busy:sum.busy+core.times.user+core.times.nice+core.times.sys+core.times.irq,
  total:sum.total+Object.values(core.times).reduce((a,b)=>a+b,0)}),{busy:0,total:0});
let memoryGuardChecks=0;
const lowMemory=()=>{
  const below=freemem()<700*1048576;
  if(below) memoryGuardChecks++;
  return below;
};

async function port() {
  const listener=createServer().listen(0,'127.0.0.1');
  await once(listener,'listening');
  const value=listener.address().port;
  await new Promise(resolve=>listener.close(resolve));
  return value;
}
const webPort=await port(),apiPort=await port(),dbPort=await port();
if(new Set([webPort,apiPort,dbPort]).size!==3) throw new Error('Cổng kiểm tải bị trùng.');
function http({shop,path,cookie,method='GET',body}) {
  return new Promise((resolve,reject)=>{
    const host=shop+'.localhost:'+webPort;
    const payload=body===undefined?undefined:JSON.stringify(body);
    const req=request({hostname:'127.0.0.1',port:webPort,path,method,agent,headers:{host,
      ...(cookie?{cookie}:{}),...(payload?{origin:'http://'+host,'content-type':'application/json','content-length':Buffer.byteLength(payload)}:{})}},res=>{
      const chunks=[];
      let bytes=0;
      res.on('data',chunk=>{
        bytes+=chunk.length;
        if(bytes>3_000_000) req.destroy(new Error('Phản hồi tải quá lớn.'));
        else chunks.push(chunk);
      });
      res.on('error',reject);
      res.on('end',()=>resolve({status:res.statusCode,body:Buffer.concat(chunks),cookie:res.headers['set-cookie']?.[0]?.split(';')[0]}));
    });
    req.setTimeout(7000,()=>req.destroy(new Error('Hết thời gian chờ trong môi trường tải cục bộ.')));
    req.on('error',reject);
    req.end(payload);
  });
}
async function checked(request) {
  const answer=await http(request);
  if(answer.status<200||answer.status>=300) throw new Error(request.path.split('?')[0]+' trả '+answer.status);
  return answer;
}
const parse=answer=>JSON.parse(answer.body.toString('utf8'));
async function sseWindow(shop,cookie,room,hold=false) {
  const started=performance.now();
  return new Promise((resolve,reject)=>{
    const req=request({hostname:'127.0.0.1',port:webPort,path:'/api/ai-center/conversations/'+room.id+'/events',
      headers:{host:shop+'.localhost:'+webPort,cookie,accept:'text/event-stream'}},res=>{
      if(res.statusCode!==200||!res.headers['content-type']?.includes('text/event-stream')) {
        res.resume();
        reject(new Error('SSE fixture không mở được.'));
        return;
      }
      let frame='',firstSnapshotMs;
      res.setEncoding('utf8');
      res.on('error',reject);
      res.on('end',()=>{
        if(hold&&firstSnapshotMs!==undefined&&frame.includes('event: window-end'))
          resolve({firstSnapshotMs,heartbeats:frame.match(/: heartbeat/g)?.length??0,durationMs:Math.round(performance.now()-started)});
        else reject(new Error('SSE kết thúc trước mốc dự kiến.'));
      });
      res.on('data',chunk=>{
        frame+=chunk;
        if(frame.length>32000) return req.destroy(new Error('Snapshot SSE vượt phạm vi đo.'));
        if(firstSnapshotMs===undefined&&/event: snapshot\r?\ndata: [^\n]+\r?\n\r?\n/.test(frame)) {
          firstSnapshotMs=Math.round(performance.now()-started);
          if(!hold) {resolve(firstSnapshotMs);res.destroy();}
        }
      });
    });
    req.setTimeout(7000,()=>req.destroy(new Error('Hết thời gian chờ snapshot SSE.')));
    req.on('error',reject);
    req.end();
  });
}
let db;
const profiling=process.env.ATELIER_LOAD_PROFILE==='1'&&process.platform==='win32';
const sseRounds=Number(process.env.ATELIER_SSE_ROUNDS??5);
if(!Number.isInteger(sseRounds)||sseRounds<1||sseRounds>60) throw new Error('Chọn từ 1 đến 60 vòng SSE.');
if(profiling) await mkdir(localBase,{recursive:true});
const profileDir=profiling?await mkdtemp(join(localBase,'load-memory-')):null;
const nodeOptions=[process.env.NODE_OPTIONS,profileDir?'--import='+new URL('./load-memory-sample.mjs',import.meta.url).href:null]
  .filter(Boolean).join(' ');
const child=fork('scripts/local.mjs',['load'],{env:{...process.env,ATELIER_WEB_PORT:String(webPort),ATELIER_API_PORT:String(apiPort),
  ATELIER_DB_PORT:String(dbPort),ATELIER_AI_EGRESS:'disabled',ATELIER_DOMAIN_DNS:'disabled',GROQ_API_KEY:undefined,
  ...(profileDir?{ATELIER_LOAD_MEMORY_DIR:profileDir,NODE_OPTIONS:nodeOptions}:{})},
  stdio:['ignore','pipe','pipe','ipc'],windowsHide:true});
child.stdout.resume();child.stderr.resume();
const stopped=once(child,'exit');
async function memory(label) {
  const samples=await Promise.all((await readdir(profileDir)).filter(name=>/^(next|api|worker)-\d+\.json$/.test(name)).map(async name=>{
    const row=await readFile(join(profileDir,name),'utf8').then(JSON.parse).catch(()=>null);
    return row&&Date.now()-row.at<3500?{role:name.split('-')[0],pid:Number(name.match(/\d+/)[0]),...row}:null;
  }));
  const pg=(await db.query("SELECT pid FROM pg_stat_activity")).rows.map(row=>row.pid);
  const live=[...new Set(pg.filter(pid=>Number.isInteger(pid)&&pid>0))];
  const {stdout}=await promisify(execFile)('powershell.exe',['-NoProfile','-Command',
    'Get-Process -Id '+live.join(',')+' -ErrorAction SilentlyContinue | Select-Object Id,WorkingSet64,PrivateMemorySize64 | ConvertTo-Json -Compress'],
    {windowsHide:true,timeout:6000});
  const postgres=[JSON.parse(stdout.trim()||'[]')].flat();
  return {label,hostFreeMiB:mib(freemem()),node:samples.filter(Boolean),postgres,
    driver:process.memoryUsage()};
}
try {
  for(let i=0;i<200;i++) {
    if(child.exitCode!==null) throw new Error('Tiến trình kiểm tải cục bộ dừng trước khi sẵn sàng.');
    const status=await fetch('http://127.0.0.1:'+webPort+'/healthz',{signal:AbortSignal.timeout(600)}).catch(()=>null);
    if(status?.ok) break;
    if(i===199) throw new Error('Ứng dụng kiểm tải không khởi động.');
    await wait(350);
  }
  const directory=join(localBase,'test-load-'+webPort);
  const accounts=JSON.parse(await readFile(join(directory,'demo-accounts.json'),'utf8'));
  const credentials=JSON.parse(await readFile(join(directory,'pg-config.json'),'utf8'));
  db=new Client({host:'127.0.0.1',port:dbPort,database:'postgres',user:'atelier_dev_migrator',password:credentials.migrator,
    connectionTimeoutMillis:2000,statement_timeout:4000});
  await db.connect();
  async function login(shop,role) {
    const response=await checked({shop,path:'/api/auth/login',method:'POST',body:accounts[role==='admin'?'admin':shop+role]});
    if(!response.cookie) throw new Error('Phiên fixture không được tạo.');
    return response.cookie;
  }
  const admin=await login('atelier','admin');
  const fixtures={};
  const setup=[];
  for(const shop of shops) {
    const buyer=await login(shop,'customer'),staff=await login(shop,'staff'),owner=await login(shop,'owner');
    const catalog=parse(await checked({shop,path:'/api/commerce/catalog'}));
    const item=catalog.rows.find(row=>row.available>0);
    const address=parse(await checked({shop,path:'/api/commerce/addresses',cookie:buyer}))[0];
    const orderList=parse(await checked({shop,path:'/api/commerce/orders',cookie:buyer}));
    const orderId=orderList.rows[0].id;
    fixtures[shop]={buyer,owner,variantId:item.variants.find(row=>row.available>0).id,addressId:address.id};
    const product='/products/'+item.id;
    setup.push(
      {name:'Storefront',shop,path:'/'},{name:'Catalog',shop,path:'/api/commerce/catalog'},
      {name:'Search',shop,path:'/products?'+new URLSearchParams({q:item.name.split(' ')[0]})},
      {name:'Product detail',shop,path:product},{name:'Image',shop,path:'/api/media/'+item.assetKey},
      {name:'Cart API',shop,path:'/api/commerce/cart',cookie:buyer},
      {name:'Checkout view',shop,path:'/checkout',cookie:buyer},
      {name:'Order API',shop,path:'/api/commerce/orders/'+orderId,cookie:buyer},
      {name:'Staff portal',shop,path:'/staff',cookie:staff},
      {name:'Staff orders',shop,path:'/api/commerce/manage/orders',cookie:staff},
      {name:'Owner dashboard',shop,path:'/owner',cookie:owner},
      {name:'Owner service',shop,path:'/api/saas/service',cookie:owner},
    );
  }
  setup.push({name:'Platform overview',shop:'atelier',path:'/admin',cookie:admin},
    {name:'Platform billing',shop:'atelier',path:'/api/platform/saas/summary',cookie:admin},
    {name:'Queue monitor',shop:'atelier',path:'/api/platform/ai-center/overview',cookie:admin});
  for(const entry of setup) await checked(entry);
  const memorySamples=[],sse=[],rooms=[];
  for(const shop of shops) {
    const cookie=fixtures[shop].buyer;
    const room=parse(await checked({shop,path:'/api/ai-center/conversations',cookie,method:'POST',body:{}}));
    rooms.push({shop,cookie,room});
    sse.push({shop,firstSnapshotMs:await sseWindow(shop,cookie,room)});
  }
  const sustainedSse=[];
  if(profiling) {
    memorySamples.push(await memory('idle-before'));
    for(let round=0;round<sseRounds&&!lowMemory();round++) {
      const six=await Promise.all(rooms.flatMap(({shop,cookie,room})=>[sseWindow(shop,cookie,room,true),sseWindow(shop,cookie,room,true)]));
      sustainedSse.push({round,streams:six});
      memorySamples.push(await memory('sse-round-'+round));
    }
  }
  const footprint=(await db.query(`SELECT (SELECT count(*)::int FROM shops) AS shops,
    (SELECT count(*)::int FROM products WHERE status='PUBLISHED') AS products,
    (SELECT count(*)::int FROM variants WHERE active) AS skus,
    (SELECT count(*)::int FROM shop_users WHERE role='CUSTOMER') AS customers,
    (SELECT count(*)::int FROM orders) AS orders, current_setting('server_version') AS postgres`)).rows[0];
  async function sample() {
    const before=performance.now();
    const counters=(await db.query(`SELECT
      (SELECT count(*)::int FROM pg_stat_activity WHERE datname=current_database()) AS connections,
      (SELECT count(*)::int FROM ai_run_signals WHERE state IN ('QUEUED','RETRYING','RUNNING')) AS backlog`)).rows[0];
    return {...counters,dbProbeMs:performance.now()-before,usedRamMiB:mib(totalmem()-freemem())};
  }
  const stages=[];
  for(const concurrency of [10,25,50]) {
    if(lowMemory()) break;
    const initialGuardChecks=memoryGuardChecks;
    const records=[],samples=[],runIds=[];
    const cpuBefore=asCpu();
    const begun=performance.now();
    const stopAt=begun+8500;
    async function measure(entry) {
      const started=performance.now();
      let status=0;
      try {
        const response=await http(entry);
        status=response.status;
        return response;
      } catch {return null;}
      finally {records.push({name:entry.name,ms:performance.now()-started,status});}
    }
    const reads=Array.from({length:concurrency},(_,worker)=>(async()=>{
      for(let turn=0;performance.now()<stopAt&&!lowMemory();turn++) {
        await measure(setup[(worker+turn*7)%setup.length]);
        await wait(85);
      }
    })());
    const queue=(async()=>{
      await wait(650);
      for(const shop of shops) {
        const {owner}=fixtures[shop];
        for(let count=0;count<2;count++) {
          const result=await measure({name:'Queue report',shop,path:'/api/ai-center/workflows',method:'POST',cookie:owner,
            body:{kind:'REPORT',key:randomUUID()}});
          if(result?.status===201) runIds.push(parse(result).id);
        }
      }
    })();
    const purchase=(async()=>{
      const shop=shops[stages.length];
      const {buyer,addressId,variantId}=fixtures[shop];
      const cart=await measure({name:'Cart update',shop,path:'/api/commerce/cart',method:'PUT',cookie:buyer,body:{variantId,quantity:1}});
      if(cart?.status!==200) return;
      const quote=await measure({name:'Checkout quote',shop,path:'/api/commerce/quotes',method:'POST',cookie:buyer,
        body:{addressId,payment:'COD',delivery:'MANUAL'}});
      if(quote?.status!==201) return;
      await measure({name:'Checkout confirm',shop,path:'/api/commerce/checkout',method:'POST',cookie:buyer,
        body:{quoteId:parse(quote).id,key:randomUUID()}});
    })();
    const metrics=(async()=>{
      do {samples.push(await sample());await wait(500);}
      while(performance.now()<stopAt&&!lowMemory());
    })();
    await Promise.all([...reads,queue,purchase,metrics]);
    const elapsed=performance.now()-begun;
    const cpuAfter=asCpu();
    const percentage=(dividend,divisor)=>Math.round(1000*dividend/Math.max(1,divisor))/10;
    const errors=records.filter(row=>row.status<200||row.status>=300);
    const byRoute=[...new Set(records.map(row=>row.name))].map(name=>{
      const group=records.filter(row=>row.name===name);
      return {name,requests:group.length,error:group.filter(row=>row.status<200||row.status>=300).length,
        ...latency(group.map(row=>row.ms))};
    });
    const drains=await sample();
    const completed=(await db.query(`SELECT extract(epoch FROM (updated_at-created_at))*1000 AS elapsed_ms
      FROM ai_runs WHERE id=ANY($1::uuid[]) AND state='COMPLETED'`,[runIds])).rows;
    const meter=(await db.query(`SELECT usage_kind,count(*)::int AS entries, sum(input_tokens)::int AS "inputTokens",
      sum(output_tokens)::int AS "outputTokens" FROM ai_usage_entries WHERE run_id=ANY($1::uuid[]) GROUP BY usage_kind`,[runIds])).rows;
    const done=completed.length;
    stages.push({concurrency,elapsedMs:Math.round(elapsed),requests:records.length,throughput:Math.round(10000*records.length/elapsed)/10,
      hostMemoryGuardTriggered:memoryGuardChecks>initialGuardChecks,
      errorRatePercent:percentage(errors.length,records.length),errors:errors.reduce((all,row)=>({...all,[row.status]:(all[row.status]??0)+1}),{}),
      ...latency(records.map(row=>row.ms)),cpuPercent:percentage(cpuAfter.busy-cpuBefore.busy,cpuAfter.total-cpuBefore.total),
      peakHostUsedRamMiB:Math.max(...samples.map(row=>row.usedRamMiB)),connectionsPeak:Math.max(...samples.map(row=>row.connections)),
      dbProbeMs:latency(samples.map(row=>row.dbProbeMs)),queuePeak:Math.max(...samples.map(row=>row.backlog)),queueAtEnd:drains.backlog,
      queueReportsAccepted:runIds.length,queueReportsCompleted:done,workerReportsPerSecond:Math.round(done*10000/elapsed)/10,
      mockWorkflowEndToEndMs:latency(completed.map(row=>Number(row.elapsed_ms))),usageByKind:meter,byRoute});
    if(profiling) memorySamples.push(await memory('post-load-'+concurrency));
    if(percentage(errors.length,records.length)>3||lowMemory()) break;
  }
  if(profiling) {
    await wait(12000);
    memorySamples.push(await memory('idle-after-12s'));
  }
  const liveRequests=(await db.query('SELECT count(*)::int AS count FROM ai_groq_calls')).rows[0].count;
  if(liveRequests!==0) throw new Error('Đường tải chỉ được sử dụng mock.');
  const result={host:{cpu:cpus()[0].model,logicalCpus:cpus().length,ramMiB:mib(totalmem()),os:release(),node:process.version},
    footprint,method:'Closed-loop HTTP trên 127.0.0.1, think time 85 ms, cửa sổ 8,5 giây, warmup mỗi route',
    mockDelayMs:35,liveRequests,sse,stages,abortedByHostMemory:memoryGuardChecks>0,
    ...(profiling?{memorySamples,sustainedSse,sseRounds,ramFloorMiB:700}:{})};
  if(collect) {
    const folder='docs/ui-ux/evidence/phase-06';
    await mkdir(folder,{recursive:true});
    await writeFile(join(folder,'load.json'),JSON.stringify(result,null,2)+'\n');
  }
  console.log(JSON.stringify(result));
  if(!stages.length||memoryGuardChecks||(profiling&&sustainedSse.length!==sseRounds)) process.exitCode=1;
} catch(error) {
  console.error('Kiểm tải thất bại. '+error.message);
  process.exitCode=1;
} finally {
  agent.destroy();
  await db?.end().catch(()=>undefined);
  if(child.connected) child.send('atelier-stop');
  const timeout=new AbortController();
  try {await Promise.race([stopped,wait(26000,undefined,{signal:timeout.signal}).then(()=>{
    child.kill();process.exitCode=1;
  })]);}
  finally {timeout.abort();}
}
