import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';

test('Quét index kể cả khi nội dung tệp trên đĩa đã đổi, không in giá trị',async()=>{
  await mkdir('.atelier',{recursive:true});
  const cwd=await mkdtemp(resolve('.atelier','test-scan-'));
  const git=(...args)=>execFileSync('git',args,{cwd,stdio:'pipe'});
  git('init','--quiet');
  const value='fixture'.repeat(6);
  const path=join(cwd,'production.env.example');
  const empty='GHN_TOKEN=\nATELIER_AI_EGRESS=disabled\n';
  await writeFile(path,'GHN_TOKEN='+value+'\n');
  git('add','--','production.env.example');
  await writeFile(path,empty);
  const scan=()=>spawnSync(process.execPath,[resolve('scripts/scan-secrets.mjs')],{cwd,encoding:'utf8'});
  const before=scan();
  assert.equal(before.status,1);
  assert.equal((before.stdout+before.stderr).includes(value),false);
  assert.deepEqual(JSON.parse(before.stdout).findings,[{origin:'index',name:'production.env.example',kind:'assignment',count:1}]);
  git('add','--','production.env.example');
  const after=scan();
  assert.equal(after.status,0);
  assert.deepEqual(JSON.parse(after.stdout).findings,[]);
});
