import {resolve,join} from 'node:path';
import {readFileSync,realpathSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import assert from 'node:assert/strict';
import environment from '../../scripts/integration/environment.mjs';

const root=resolve(import.meta.dirname,'../../.atelier/integration-lab');
const cwd=join(root,'m2'),lab=join(cwd,'.atelier/integration-lab');
for(const directory of [root,lab]){
 assert.equal(realpathSync(directory),directory);
 assert.equal(JSON.parse(readFileSync(join(directory,'session.json'))).running,false);
}
const storage=join(lab,'next/.atelier/bridge');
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
  controls:['control-race.mjs'],
  checkout:['committed-delta.mjs','--apply-copy','--browser','--quota'],
  chat:['rehearsal.mjs','--fashion-chat'],
  business:['rehearsal.mjs','business','--portal'],
  professional:['rehearsal.mjs','professional','--portal']
 };
 const which=process.argv.includes('--controls')?'controls':process.argv.includes('--checkout')?'checkout':process.argv.includes('--portal')?
  (process.argv.includes('--professional')?'professional':'business'):'chat';
 for(const [script,...args] of process.argv.includes('--suite')?Object.values(cases):[cases[which]]){
  const child=spawn(process.execPath,[join(import.meta.dirname,script),...args],{stdio:'inherit',windowsHide:true,cwd,env:environment()});
  const [code]=await once(child,'exit');
  if(code!==0){process.exitCode=1;break}
 }
}finally{await cluster.stop()}
