// Rehearsal only. Measure the entire same-origin BFF -> Nest -> signed Express -> SQLite path.
import assert from 'node:assert/strict';
import {freemem,totalmem} from 'node:os';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export async function measure({root,admin,control,settled,current,mark,database}){
 const v=current;
 const ids=JSON.parse(readFileSync(join(root,'session.json')));
 function resources(){
  const list=['server','worker','web','fashion'].map(k=>ids[k]);
  assert(list.every(Number.isSafeInteger));
  const ps='@(Get-Process -Id '+list.join(',')+'|Select-Object Id,CPU,WorkingSet64)|ConvertTo-Json -Compress';
  const data=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-Command',ps],{windowsHide:true,encoding:'utf8'}));
  return {resources:data.map(({Id,CPU,WorkingSet64})=>({component:['api','worker','web','fashion'][list.indexOf(Id)],CPU,WorkingSet64})),
   heapRunner:process.memoryUsage().heapUsed,free:freemem()};
 }
 function stats(times,elapsed){
  times.sort((a,b)=>a-b);
  const pct=n=>+times[Math.ceil(times.length*n)-1].toFixed(2);
  return {samples:times.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),perSecond:+(1000*times.length/elapsed).toFixed(2)};
 }
 async function sample(task,clients,n){
  const start=performance.now(),times=[];let errors=0;
  await Promise.all(Array.from({length:clients},async()=>{
   for(let i=0;i<n;i++){
    if(freemem()<Math.max(500e6,totalmem()*.06))throw Error('Low memory');
    const t=performance.now();
    try{await task()}catch{errors++}
    times.push(performance.now()-t);
   }
  }));
  return {clients,errors,...stats(times,performance.now()-start)};
 }
 assert.equal(v().state,'READ_ONLY');
 const before=resources();
 mark('sql.ping',await sample(()=>database.query('SELECT 1'),1,50));
 try{
 for(const state of ['READ_ONLY','ACTIVE']){
  if(state==='ACTIVE'){await control('lock');await settled(state)}
  const dto={action:'sync',epoch:v().epoch,digest:v().digest};
  const segments=['read','lock','write','audits','view','writeAndView','handler'];
  const timings=[];
  const sync=async()=>{
   const r=await admin.api('control',dto);
   assert.equal(r.state,state);assert.equal(r.digest,dto.digest);
   assert.equal(r.snapshot.items.length,v().snapshot.items.length);
   assert.equal(r.metrics.pending+r.metrics.failed+r.metrics.unknown,0);
   assert(segments.every(k=>Number.isFinite(r.timingMs[k])));
   timings.push(r.timingMs);
  };
  await sync();
  for(const clients of [1,5,10]){
   timings.length=0;
   const result=await sample(sync,clients,clients===1?25:6);
   assert.equal(timings.length,result.samples);
   result.p95Ms=Object.fromEntries(segments.map(k=>[k,stats(timings.map(t=>t[k]),1).p95]));
   mark('adapter.'+state,result);
   assert.equal(result.errors,0);
   if(clients===10){
    // Sample a separate burst to avoid adding observer traffic to the measured P95.
    const observations=[];
    let done=false;
    const load=sample(sync,clients,4).finally(()=>{done=true});
    try{
     do{
      const {rows}=await database.query(`SELECT wait_event_type AS kind,wait_event AS event,state,
       cardinality(pg_blocking_pids(pid)) AS blockers,
       extract(epoch FROM clock_timestamp()-xact_start)::float8*1000 AS elapsed,
       CASE WHEN query LIKE '%pg_advisory%' THEN 'advisory'
        WHEN query LIKE '%site_links%FOR UPDATE%' THEN 'row'
        WHEN query LIKE '%integration_deliveries%' THEN 'queue'
        WHEN query LIKE '%tenant_audit%' THEN 'audit' ELSE 'other' END AS phase
       FROM pg_stat_activity WHERE datname=current_database() AND usename=current_user
       AND pid<>pg_backend_pid() AND xact_start IS NOT NULL`);
      observations.push(rows);
      await new Promise(r=>setTimeout(r,8));
     }while(!done);
    }finally{assert.equal((await load).errors,0)}
    const active=observations.flat(),waits=active.filter(x=>x.blockers);
    mark('pg.'+state,{samples:observations.length,maxTransactions:Math.max(...observations.map(x=>x.length)),
     blocked:waits.length,row:waits.filter(x=>x.phase==='row').length,advisory:waits.filter(x=>x.phase==='advisory').length,
     waits:[...new Set(waits.map(x=>x.event))],maxAgeMs:Math.max(0,...active.map(x=>x.elapsed)),
     maxBlockers:Math.max(0,...waits.map(x=>x.blockers))});
   }
  }
 }
 }finally{
  if(v().state==='ACTIVE'){
   await control('release');await settled('READ_ONLY');
  }
 }
 const events=async()=> (await database.query("SELECT count(*) n, max(d.seq)::int last, count(*) FILTER (WHERE d.state!='ACK') pending, percentile_disc(0.95) within group(order by extract(epoch from i.received_at-d.created_at)*1000) lag95 FROM integration_deliveries d LEFT JOIN integration_inbox i USING(tenant_id,site_id,event_id)")).rows[0];
 await database.query('BEGIN');
 try{
  await database.query("SELECT set_config('atelier.tenant_id',$1,true)",[v().tenant]);
  const queue=await events();
  assert.equal(queue.pending,'0');assert.equal(queue.last,v().watermark);
  mark('queue+resources',{queue,before,after:resources()});
 }finally{await database.query('ROLLBACK')}
}
