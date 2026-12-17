import {createHash} from 'node:crypto';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const root=resolve(import.meta.dirname,'../..');
export function verifyBuild(directory,current=true){
 assert.equal(realpathSync(directory),directory);
 const {sum,files}=JSON.parse(readFileSync(resolve(directory,'build.json')));
 assert.equal(sum,sha(JSON.stringify(Object.entries(files).sort())));
 for(const [path,digest] of Object.entries(files)){
  const [repo,...parts]=path.split('/');
  assert(['next','fashion'].includes(repo));
  const file=resolve(directory,path);
  assert(file.startsWith(directory+sep));
  assert.equal(realpathSync(file),file);
  assert.equal(sha(readFileSync(file)),digest,path);
  if(current)assert.equal(sha(readFileSync(resolve(root,repo==='next'?'.':'../Atelier/fashion',...parts))),digest,path);
 }
 return {sum,files:Object.keys(files).length};
}
