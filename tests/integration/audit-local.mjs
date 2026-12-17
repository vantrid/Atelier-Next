// Match the exact lock and installed packages against archived reports only.
import {createHash} from 'node:crypto';
import {execSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import semver from 'semver';
const root=resolve(import.meta.dirname,'../../../Atelier/fashion');
const sha=b=>createHash('sha256').update(b).digest('hex');
const file=readFileSync(join(root,'package-lock.json'));
const {packages}=JSON.parse(file);
const chain=['@capacitor/cli','rimraf','glob','minimatch'];
const cache=execSync('npm.cmd cache ls --offline',{cwd:root,encoding:'utf8',windowsHide:true})
 .split(/\r?\n/);
const versions=chain.map((name,i)=>{
 const pkg=packages['node_modules/'+name];
 const installed=JSON.parse(readFileSync(join(root,'node_modules',name,'package.json')));
 assert.equal(installed.version,pkg.version);
 const parent=i?packages['node_modules/'+chain[i-1]].dependencies:packages[''].devDependencies;
 assert(semver.satisfies(pkg.version,parent[name]));
 const tarballs=cache.filter(x=>x.includes('/'+name+'/-/')&&x.endsWith('.tgz')).map(x=>x.split('/').at(-1));
 const instances=Object.entries(packages).filter(([p])=>p.endsWith('node_modules/'+name));
 assert(instances.length&&instances.every(([,x])=>x.dev===true));
 return {name,version:pkg.version,dev:pkg.dev,license:pkg.license,direct:i===0,from:i?chain[i-1]:'devDependencies',
  requested:parent[name],runtimeInstances:0,tarballs};
});
const snapshots=['dependency-audit-2026-11-01.json','dependency-audit-after-tenancy.json','final-npm-audit.json','npm-audit.json'].map(file=>{
 const bytes=readFileSync(join(root,'evidence',file));
 const {vulnerabilities}=JSON.parse(bytes.toString(bytes.readUInt16LE()===0xfeff?'utf16le':'utf8').replace(/^\uFEFF/,''));
 const matches=[];
 for(const {name,range,via,severity} of Object.values(vulnerabilities)){
  const affected=Object.entries(packages).filter(([p,pkg])=>p.endsWith('node_modules/'+name)&&semver.satisfies(pkg.version,range));
  if(affected.length)matches.push({name,range,severity,via:via.map(x=>typeof x==='string'?x:{source:x.source,range:x.range}),versions:affected.map(([,x])=>x.version)});
 }
 return {file,sha256:sha(bytes),matches};
});
console.log(JSON.stringify({offline:true,currentAdvisoryFeed:false,lock:sha(file),versions,snapshots},null,2));
