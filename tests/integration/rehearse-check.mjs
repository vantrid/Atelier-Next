// Exercise the isolated launcher. No signal or stop request goes to another run.
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {readFileSync,realpathSync} from 'node:fs';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import environment from '../../scripts/integration/environment.mjs';
import {verifyBuild} from './build-proof.mjs';
const root=resolve(import.meta.dirname,'../..'),base=join(root,'.atelier/integration-lab'),cwd=join(base,'m2');
const lab=join(cwd,'.atelier/integration-lab');
const session=dir=>JSON.parse(readFileSync(join(dir,'session.json')));
assert.equal(realpathSync('.'),root);
assert.equal(session(base).running,false);
const prior=session(lab);
assert.equal(prior.running,false);
const mode=process.argv[2];
const checks={
 content:[['delivery-faults'],['site-isolation'],['bridge','race'],['bridge','content','recovery','expire'],['bridge','crash']],
 studio:[['bridge','studio','forms','parallel']],
 perf:[['bridge','load'],['measure']]
};
assert(Object.hasOwn(checks,mode));
console.log(verifyBuild(lab));
const opts={windowsHide:true,stdio:['ignore','inherit','inherit'],env:environment()};
const args=action=>['scripts/integration-lab.mjs',action,'--rehearse'];
const start=performance.now();
const launcher=spawn(process.execPath,args('start'),opts);
const closed=once(launcher,'exit');
let run;
try{
 for(let i=0;i<240;i++){
  assert.equal(launcher.exitCode,null);
  await delay(300);
  let next;
  try{next=session(lab)}catch{continue}
  if(next.running&&next.run!==prior.run){
   run??=next.run;
   assert.equal(run,next.run);
   if(next.fashion)break;
  }
 }
 assert(run&&session(lab).fashion);
 console.log('startupMs',Math.round(performance.now()-start));
 assert.equal(spawnSync(process.execPath,args('health'),opts).status,0);
 for(const [test,...params] of checks[mode]){
  const t=performance.now();
  assert.equal(session(lab).run,run);
  const result=spawnSync(process.execPath,[join(import.meta.dirname,test+'.mjs'),...params],
   {...opts,cwd:test==='delivery-faults'?root:cwd});
  console.log(test,...params,'ms',Math.round(performance.now()-t),'exit',result.status);
  assert.equal(result.status,0);
 }
}finally{
 if(run&&session(lab).run===run&&session(lab).running){
  assert.equal(spawnSync(process.execPath,args('stop'),opts).status,0);
 }
 const [code]=await closed;
 assert.equal(code,0);
 assert.equal(session(lab).running,false);
}
