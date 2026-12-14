import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import environment from '../../scripts/integration/environment.mjs';

const root=resolve('.atelier/integration-lab'),fashion=resolve(root,'fashion');
const lab='http://127.0.0.1:3801',base='http://127.0.0.1:3802';
const probe=createServer();
await new Promise((ok,no)=>probe.once('error',no).listen(3802,'127.0.0.1',()=>probe.close(ok)));
const token=randomUUID();
const source=spawn(process.execPath,['server/index.mjs'],{windowsHide:true,cwd:fashion,
 env:{...environment(),NODE_ENV:'test',AI_TEST_PROVIDER:'fixture',HOST:'127.0.0.1',PORT:'3802',ADMIN_PASSWORD:randomUUID(),DB_PATH:resolve(fashion,'work',token,'perf.sqlite')}});
const closed=once(source,'exit');
function resources(){
 const command="$r=Get-NetTCPConnection -State Listen | Where-Object {$_.LocalPort -in (3801,3802,4380,3800)};@($r|ForEach-Object {$p=Get-Process -Id $_.OwningProcess;[PSCustomObject]@{port=$_.LocalPort;cpu_s=$p.CPU;ram_bytes=$p.WorkingSet64}})|ConvertTo-Json -Compress";
 return JSON.parse(execFileSync('powershell.exe',['-NoProfile','-Command',command],{windowsHide:true,encoding:'utf8'}));
}
async function sample(n,fn){
 const times=[];let errors=0;
 const start=performance.now();
 for(let i=0;i<n;i++){
  const now=performance.now();
  try{await fn();times.push(performance.now()-now)}catch{errors++}
 }
 const duration=performance.now()-start;
 times.sort((a,b)=>a-b);
 const pct=p=>times[Math.ceil(p*times.length)-1];
 return {n,errors,p50:pct(.5),p95:pct(.95),p99:pct(.99),perSecond:times.length*1000/duration};
}
const read=async url=>{
 const r=await fetch(url+'/api/products/page?page=1&pageSize=20',{signal:AbortSignal.timeout(3000)});
 const data=await r.json();
 assert.equal(data.total,6);
 return data.items.map(p=>[p.name,p.price,p.variants.map(v=>v.stock)]);
};
const sse=async url=>{
 const headers={'Content-Type':'application/json','x-atelier-client':'1'};
 const response=await fetch(url+'/api/sales/conversations',{method:'POST',headers,body:'{}'});
 const data=await response.json();
 const conversationId=data.id||data.conversation?.id;
 assert(conversationId);
 const cookie=response.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
 const stream=await fetch(url+'/api/sales/chat',{method:'POST',headers:{...headers,cookie},signal:AbortSignal.timeout(5000),
 body:JSON.stringify({text:'Tôi muốn gặp nhân viên',conversationId,requestId:randomUUID()})});
 const body=await stream.text();
 assert(stream.ok&&stream.headers.get('content-type').includes('event-stream')&&body.includes('done'));
};
try{
 for(let i=0;i<80;i++){
  if((await fetch(base+'/api/health').catch(()=>null))?.ok)break;
  await delay(100);
 }
 assert.deepEqual(await read(base),await read(lab));
 for(let i=0;i<12;i++){await read(base);await read(lab)}
 const summary={build:JSON.parse(readFileSync(resolve(root,'build.json'))).sum,
 before:resources(),direct:await sample(150,()=>read(base)),linked:await sample(150,()=>read(lab)),
 directHandoff:await sample(5,()=>sse(base)),linkedHandoff:await sample(5,()=>sse(lab)),after:resources()};
 writeFileSync(resolve(root,'perf-'+Date.now()+'.json'),JSON.stringify(summary,null,2));
 console.log(summary);
 assert.equal(summary.direct.errors+summary.linked.errors+summary.directHandoff.errors+summary.linkedHandoff.errors,0);
}finally{source.kill();await closed}
