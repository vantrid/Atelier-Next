import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const lab=realpathSync('.atelier/integration-lab');
assert.equal(lab,fileURLToPath(new URL('../../.atelier/integration-lab/m2/.atelier/integration-lab',import.meta.url)));
const {catalog}=await import(pathToFileURL(resolve(lab,'next/apps/api/dist/integration/driver.js')));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const media=new Map();
for(const name of ['shirt','shirt-thumb']){
 const url='/products/demo/'+name+'.webp';
 const bytes=readFileSync(resolve(lab,'fashion/public'+url));
 media.set(url,{url,sha:sha(bytes),bytes:bytes.length,mime:'image/webp'});
}
const base={source:'fashion-fixture',host:'fashion-lab.localhost',prefix:'/',version:1,brand:'Lab',epoch:1,seq:0,locked:0};
function sample(n){
 const id=x=>'1178c1b3-9b8f-4daf-9634-'+String(x).padStart(12,'0');
 return {currency:'VND',unit:'piece',at:'2026-12-14T08:00:00+07:00',data:{
  id:id(2*n),sku:'LAB-'+n,name:'Áo sơ mi'.normalize('NFD'),description:'Mẫu',category:'Áo',revision:1,price:100000,
  variants:[{id:id(2*n+1),sku:'M-'+n,color:'Kem',size:'M',stock:1}],
  album:[{file:structuredClone([...media.values()][0]),thumbnail:structuredClone([...media.values()][1]),color:'Kem',alt:'Áo',position:0,cover:true}]
 }};
}
const cases=[
 ['ACCEPT',()=>{}],['JSON',null],['DUPLICATE',x=>x.data.sku='lab-0'],
 ['MEDIA',x=>x.data.album[0].file.sha='0'.repeat(64)],['ORPHAN',x=>x.data.category='Khác'],
 ['FORMAT',x=>x.at='2026-12-14T08:00:00'],['FORMAT',x=>x.unit='kg'],
 ['SCHEMA',x=>x.data.variants[0].stock=-1],['SCHEMA',x=>x.data.session='forbidden'],
 ['FORMAT',x=>x.currency='USD'],['DUPLICATE',x=>x.data.variants[0].sku='m-0'],
 ['MEDIA',x=>x.data.album[0].file.url='/products/demo/missing.webp'],['ACCEPT',()=>{}],
 ['FORMAT',x=>x.at='2026-02-29T08:00:00+07:00'],['FORMAT',x=>x.at='2026-04-31T08:00:00+07:00'],
 ['FORMAT',x=>x.at='2026-12-14T08:00:00+15:00'],['FORMAT',x=>x.at=['2026-12-14T08:00:00Z']],
 ['SCHEMA',x=>delete x.data.name],['SCHEMA',x=>x.data.variants=[]],
 ['SCHEMA',x=>x.data.price=1.5],['SCHEMA',x=>x.data.description='a'.repeat(2001)],
 ['MEDIA',x=>x.data.album[0].thumbnail.bytes++],['SCHEMA',x=>x.data.variants[0].stock='1']
];
const raw=cases.map(([,mutate],index)=>{
 const value=sample(index);
 if(!mutate)return '{';
 mutate(value);
 return JSON.stringify(value);
});
function instant(at){
 if(typeof at!=='string')return null;
 const m=/^(\d{4}-\d\d-\d\d)T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/.exec(at);
 if(!m||!Number.isFinite(Date.parse(at))||new Date(m[1]).toISOString().slice(0,10)!==m[1])return null;
 return new Date(at).toISOString();
}
assert.equal(instant(sample(0).at),'2026-12-14T01:00:00.000Z');
function classify(batch){
 const accepted=[],skus=new Set();
 function inspect(line){
  let row;
  try{row=JSON.parse(line)}catch{return 'JSON'}
  if(!row||Object.keys(row).sort().join()!=='at,currency,data,unit'||row.currency!=='VND'||row.unit!=='piece'||
   !instant(row.at))return 'FORMAT';
  const parsed=catalog.safeParse({...base,items:[row.data]});
  if(!parsed.success)return 'SCHEMA';
  const item=parsed.data.items[0];
  item.name=item.name.normalize('NFC');
  if(item.category!=='Áo')return 'ORPHAN';
  const keys=[item.sku,...item.variants.map(v=>v.sku)].filter(Boolean).map(s=>s.normalize('NFC').toUpperCase());
  if(keys.some(k=>skus.has(k))||new Set(keys).size!==keys.length||!catalog.safeParse({...base,items:[...accepted,item]}).success)return 'DUPLICATE';
  for(const image of item.album.flatMap(a=>[a.file,a.thumbnail])){
   const actual=media.get(image.url);
   if(!actual||actual.sha!==image.sha||actual.bytes!==image.bytes)return 'MEDIA';
  }
  accepted.push(item);
  keys.forEach(k=>skus.add(k));
  return 'ACCEPT';
 }
 return batch.map((line,i)=>{
  const reason=inspect(line);
  return {line:i+1,reason,result:reason==='ACCEPT'?'accepted':['JSON','SCHEMA'].includes(reason)?'rejected':'quarantined'};
 });
}
const records=classify(raw);
assert.deepEqual(records.map(x=>x.reason),cases.map(([expected])=>expected));
assert.deepEqual(records,classify(raw));
// Discover *all* collisions before accepting a batch. Do not silently choose
// the first account or merge two people. Only output line numbers, never values.
const fields=['email','slug','imageSha','sku','document','commandKey'];
const entry=n=>({email:'fixture-'+n+'@example.invalid',slug:'lab-'+n,imageSha:sha('image-'+n),
 sku:'ÁO-'+n,document:'DOC-'+n,commandKey:'cmd-'+n});
const duplicates=fields.flatMap((field,i)=>{
 const a=entry(i),b=entry(i+100);
 b[field]=['email','slug','sku'].includes(field)?' '+a[field].toLowerCase().normalize('NFD')+' ':a[field];
 return [a,b];
});
duplicates.splice(5,0,entry(999));
function collisions(lines){
 const byKey=new Map(),quarantine=lines.map(()=>[]);
 for(const [i,row] of lines.entries()){
  for(const field of fields){
   // Exact opaque keys. Case-folding is only for candidate review.
   const value=['email','slug','sku'].includes(field)?row[field].trim().normalize('NFC').toLowerCase():row[field];
   const key=JSON.stringify([field,value]);
   if(!byKey.has(key))byKey.set(key,[]);
   byKey.get(key).push(i);
  }
 }
 for(const [key,group] of byKey)if(group.length>1)
  for(const i of group)quarantine[i].push(JSON.parse(key)[0]);
 return quarantine;
}
const conflicts=collisions(duplicates);
const expected=fields.flatMap(field=>[[field],[field]]);
expected.splice(5,0,[]);
assert.deepEqual(conflicts,expected);
assert.deepEqual(collisions([...duplicates].reverse()).reverse(),expected);
const evidence={build:JSON.parse(readFileSync(resolve(lab,'build.json'))).sum,fixture:sha(JSON.stringify({raw,duplicates})),records,
 duplicateReview:conflicts.map((reason,i)=>({line:i+1,reason,result:reason.length?'quarantined':'accepted'})),orderIndependent:true};
writeFileSync(resolve(lab,'mixed-'+Date.now()+'.json'),JSON.stringify(evidence,null,2));
console.log(records.length,'classified twice, dry run only');
