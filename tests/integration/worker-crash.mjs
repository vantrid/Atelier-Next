import {Client} from 'pg';
import {join,resolve} from 'node:path';
import {readFileSync,realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';

// Interrupt exactly the rehearsal worker between SQLite COMMIT and PostgreSQL ACK.
export async function exercise({root,owner,control,settled,current,catalog,mark}){
 assert.equal(realpathSync(root),fileURLToPath(new URL('../../.atelier/integration-lab/m2/.atelier/integration-lab',import.meta.url)));
 const session=()=>JSON.parse(readFileSync(join(root,'session.json')));
 const old=session();
 assert(old.running&&Number.isSafeInteger(old.worker)&&old.worker>0);
 const storage=resolve(root,'next/.atelier/bridge');
 const cfg=JSON.parse(readFileSync(join(storage,'pg-config.json')));
 const blocker=new Client({host:'127.0.0.1',port:55480,user:'atelier_dev_migrator',database:'postgres',password:cfg.migrator});
 const query=async(sql,args)=>(await blocker.query(sql,args)).rows;
 await blocker.connect();
 let begin;
 let item=current().snapshot.items[0];
 const edit=async name=>owner.api('content',{product:item.id,name,category:item.category,description:item.description,epoch:current().epoch,digest:current().digest});
 const get=async()=> (await catalog()).find(x=>x.id===item.id);
 if(current().state==='ACTIVE'&&item.name.endsWith(' · crash')){
  // Recover the marker left by an interrupted timing probe before re-arming it.
  await edit(item.name.slice(0,-8));await settled('ACTIVE');
  await control('release');await settled('READ_ONLY');
  item=current().snapshot.items[0];
 }
 const name=item.name+' · crash';
 try{
  assert.equal(realpathSync((await query('SHOW data_directory'))[0].data_directory),resolve(storage,'pgdata'));
  assert.equal(current().state,'READ_ONLY');
  await control('lock');await settled('ACTIVE');
  const start=current().watermark;
  await query('BEGIN');
  await query("SET LOCAL lock_timeout='3s'");
  await query('LOCK TABLE integration_inbox IN ACCESS EXCLUSIVE MODE');
  await edit(name);
  const waiting=async()=> (await query("SELECT count(*)::int n FROM pg_locks WHERE relation='integration_inbox'::regclass AND NOT granted AND mode='RowExclusiveLock' AND pg_backend_pid()=ANY(pg_blocking_pids(pid))"))[0].n;
  for(let i=0;i<100&&!(await waiting());i++)await delay(100);
  assert.equal(await waiting(),1);
  const remote=await get();
  assert.equal(remote.name,name);
  assert.equal(remote.revision,item.revision+1);
  const info=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-Command',
   '$p=Get-CimInstance Win32_Process -Filter "ProcessId='+old.worker+'";[pscustomobject]@{ok=($p.Name -eq "node.exe" -and $p.CommandLine -match "apps[\\\\/]api[\\\\/]dist[\\\\/]worker.js")}|ConvertTo-Json'],{windowsHide:true,encoding:'utf8'}));
  assert(info.ok);
  assert.deepEqual(session(),old);
  assert.equal(await waiting(),1);
  begin=performance.now();
  process.kill(old.worker,'SIGKILL');
  await query('ROLLBACK');
  for(let i=0;i<60&&session().worker===old.worker;i++)await delay(100);
  assert.notEqual(session().worker,old.worker);
  assert.equal(session().run,old.run);
  await settled('ACTIVE');
  assert.equal(current().watermark,start+1);
  assert.deepEqual(await get(),remote);
  const rows=await query("SELECT d.state,count(i.event_id)::int receipts FROM integration_deliveries d JOIN integration_inbox i USING(tenant_id,site_id,event_id) WHERE d.site_id=$1 AND d.seq=$2 GROUP BY d.state",[current().site,start+1]);
  assert.deepEqual(rows,[{state:'ACK',receipts:1}]);
  mark('worker.crash.after-commit',{seq:start+1,recoveryMs:Math.round(performance.now()-begin),receipts:1,revisionDelta:1});
 }finally{
  await query('ROLLBACK');
  await blocker.end();
 }
 await edit(item.name);await settled('ACTIVE');
 await control('release');await settled('READ_ONLY');
 assert.equal((await get()).name,item.name);
 mark('worker.recovered+released',current().epoch);
}
