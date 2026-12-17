import {resolve,join} from 'node:path';
import {readFileSync,realpathSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import assert from 'node:assert/strict';
import environment from '../../scripts/integration/environment.mjs';
import {verifyBuild} from './build-proof.mjs';

const root=resolve(import.meta.dirname,'../../.atelier/integration-lab');
const show=process.argv.includes('--show');
if(show&&!process.stdin.isTTY)throw Error('Cần cửa sổ PowerShell tương tác.');
const cwd=join(root,'m2'),lab=join(cwd,'.atelier/integration-lab');
for(const directory of [root,lab]){
 assert.equal(realpathSync(directory),directory);
 assert.equal(JSON.parse(readFileSync(join(directory,'session.json'))).running,false);
}
const storage=join(lab,'next/.atelier/bridge');
verifyBuild(lab);
assert.equal(realpathSync(storage),storage);
assert(existsSync(join(storage,'pgdata/PG_VERSION'))&&!existsSync(join(storage,'pgdata/postmaster.pid')));
const probe=createServer();
probe.listen(55480,'127.0.0.1');
await once(probe,'listening');
await new Promise(ok=>probe.close(ok));
const {startLocalDb}=await import(pathToFileURL(join(lab,'next/scripts/local-db.mjs')));
const cluster=await startLocalDb(storage,55480,{includeHomeware:true});
try{
 const cases={
  ...(process.argv.includes('--cluster')?{cluster:['committed-delta.mjs','--apply-copy','--browser','--quota','--history','--cluster',...(process.argv.includes('--professional')?['--professional']:[])]}:{}),
  state:['state.mjs'],
  isolation:['agent-isolation.mjs'],
  controls:['control-race.mjs'],
  inventory:['last-unit.mjs'],
  checkout:['committed-delta.mjs','--apply-copy','--browser','--quota',...(process.argv.includes('--history')?['--history']:[])],
  chat:['rehearsal.mjs','--fashion-chat'],
  business:['rehearsal.mjs','business','--portal'],
  professional:['rehearsal.mjs','professional','--portal'],
  combined:['rehearsal.mjs','business','--fashion-chat','--portal'],
  combinedPro:['rehearsal.mjs','professional','--fashion-chat','--portal'],
  retention:['rehearsal.mjs','business']
 };
 const which=process.argv.includes('--isolation')?'isolation':process.argv.includes('--cluster')?'cluster':process.argv.includes('--workspace')?(process.argv.includes('--professional')?'combinedPro':'combined'):
  process.argv.includes('--inventory')?'inventory':process.argv.includes('--state')?'state':process.argv.includes('--controls')?'controls':process.argv.includes('--checkout')?'checkout':process.argv.includes('--portal')?
  (process.argv.includes('--professional')?'professional':'business'):'chat';
 for(const [script,...args] of process.argv.includes('--suite')?Object.values(cases):[cases[which]]){
  const child=spawn(process.execPath,[join(import.meta.dirname,script),...args,...(show?['--show']:[])],{stdio:'inherit',windowsHide:!show,cwd,env:environment()});
  const [code]=await once(child,'exit');
  if(code!==0){process.exitCode=1;break}
 }
}finally{await cluster.stop()}
