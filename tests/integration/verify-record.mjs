// Offline, read-only verification of the integration evidence and the latest chapter.
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
import {verifyBuild} from './build-proof.mjs';
const dir=realpathSync('.atelier/integration-lab');
const manifest=JSON.parse(readFileSync('docs/completion/evidence/integration-lab.json'));
const report=readFileSync('ATELIER_FASHION_INTEGRATION_ANALYSIS.md','utf8');
const chapter=report.split(/^## Chương \d+\./m).at(-1);
const sha=x=>createHash('sha256').update(x).digest('hex');
const csv=readFileSync('docs/completion/MASTER_CHECKLIST.csv');
assert.equal(sha(csv),manifest.masterCsv);
function read(path){
 const p=realpathSync(resolve(dir,path));
 assert(p.startsWith(dir+sep));
 return readFileSync(p);
}
for(const [path,sum] of Object.entries(manifest.sha256))assert.equal(sha(read(path)),sum,path);
for(const [path,sum] of Object.entries(manifest.history.at(-1).sha256)){
 const where=manifest.archivedPaths[path]??path;
 assert.equal(sha(read(where)),sum,where);
}
for(const [key,p] of Object.entries(manifest.currentEvidence)){
 assert(manifest.sha256[p],key);
 const evidence=JSON.parse(read(p));
 if(evidence.build)assert.equal(evidence.build,manifest.build,p);
 if(evidence.fixture)assert.equal(evidence.fixture,manifest.fixtures[p],p);
}
const rows=chapter.split(/\r?\n/).filter(l=>/^\| (T|DM|SEC|IT)\d\d /.test(l)).map(l=>l.slice(2,-2).split(' | '));
assert.equal(new Set(rows.map(r=>r[0])).size,140);
assert.equal(rows.length,140);
const original=report.split('## Chương 29.')[1].split('## Chương 30.')[0].split(/\r?\n/);
const lines=report.split(/\r?\n/);
for(const [prefix,total] of Object.entries({T:71,IT:32,DM:22,SEC:15})){
 const map=manifest.reports[prefix],counts={};
 assert.equal(Object.keys(map).length,total);
 for(let i=1;i<=total;i++){
  const id=prefix+String(i).padStart(2,'0'),row=rows.find(x=>x[0]===id);
  assert(row,id);
  assert.equal(row.length,9,id);
  assert(row[5]&&row[8],id);
  assert.equal(row[4],map[id],id);
  assert.equal(row[3],manifest.history.at(-1).reports[prefix][id],id);
  if(prefix==='T')assert(original.some(l=>l.startsWith('| '+id+' | '+row[2]+' | ')),id);
  else assert.equal(row[1],lines.find(l=>l.startsWith('| '+id+' | ')).slice(2,-2).split(' | ').slice(1).join(' • '),id);
  counts[map[id]]=(counts[map[id]]??0)+1;
 }
 assert.deepEqual(counts,manifest.counts[prefix]);
}
for(const base of ['', 'm2/.atelier/integration-lab/']){
 const {files,sum}=verifyBuild(resolve(dir,base),Boolean(base));
 assert.equal(sum,base?manifest.build:manifest.history.at(-1).build);
 assert.equal(files,manifest.manifests[base+'build.json'].files);
 assert.equal(JSON.parse(read(base+'session.json')).running,false);
}
for(const key of manifest.suite.cases)assert(manifest.currentEvidence[key],key);
for(const [path,entry] of Object.entries(manifest.regression)){
 assert(manifest.sha256[path],path);
 assert.equal(entry.failed,0);
 const log=read(path).toString('utf16le');
 assert(log.includes(entry.passed+' passed')||log.includes('pass '+entry.passed),path);
}
console.log(JSON.stringify({records:rows.length,checksums:Object.keys(manifest.sha256).length,counts:manifest.counts}));
