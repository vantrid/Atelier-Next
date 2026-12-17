import {review,stage} from './document-import.mjs';
import {DatabaseSync} from 'node:sqlite';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,realpathSync,mkdtempSync} from 'node:fs';
import assert from 'node:assert/strict';
import {verifyBuild} from './build-proof.mjs';

const root=resolve(import.meta.dirname,'../../.atelier/integration-lab');
const lab=join(root,'m2/.atelier/integration-lab');
const {sum:build}=verifyBuild(lab);
assert.equal(realpathSync(root),root);
const folder=mkdtempSync(join(root,'documents-'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const image=hash(readFileSync(join(lab,'fashion/public/products/demo/shirt.webp')));
const shop='fashion-fixture',at='2026-12-17T09:00:00+07:00';
const products=new Map(['s','m','x'].map(sku=>[sku,{image,shop:sku==='x'?'other':shop}]));
const account={shop,at,id:'a',kind:'account',role:'CUSTOMER',email:'a@example.invalid'};
const order={shop,at,id:'o',kind:'order',buyer:'a',currency:'VND',key:'k',fee:25000,total:325000,
 lines:['s','m'].map((sku,i)=>({sku,image,price:100000,quantity:i+1}))};
const payment={shop,at,id:'p',kind:'payment',order:'o',key:'pay',total:order.total,currency:'VND',state:'COD_RECEIVED'};
const refund={shop,at,id:'r',kind:'refund',payment:'p',key:'refund',total:150000,currency:'VND'};
const base=[account,order,payment,refund];
const inspect=values=>review(values.map(x=>typeof x==='string'?x:JSON.stringify(x)),shop,products);
const cases=[
 [0,'SCHEMA',x=>x.email='wrong'],[0,'SCHEMA',x=>x.role='OWNER'],[0,'SCHEMA',x=>x.password='forbidden'],
 [0,'TENANT',x=>x.shop='other'],[0,'SCHEMA',x=>x.shop='bad slug'],[1,'SCHEMA',x=>delete x.buyer],
 [1,'SCHEMA',x=>x.at='2026-02-29T09:00:00Z'],[1,'SCHEMA',x=>x.at='2026-12-17T09:00:00+15:00'],
 [1,'SCHEMA',x=>x.lines[0].quantity=-1],[1,'SCHEMA',x=>x.lines=Array(41).fill(x.lines[0])],
 [1,'SCHEMA',x=>x.lines[0].price='100000'],[1,'SCHEMA',x=>x.lines=[]],[1,'BUYER',x=>x.buyer='missing'],
 [1,'DUPLICATE_LINE',x=>x.lines[1].sku='s'],[1,'ASSET_OR_SKU',x=>x.lines[0].sku='x'],
 [1,'ASSET_OR_SKU',x=>x.lines[1].image='0'.repeat(64)],[1,'AMOUNT',x=>x.total++],
 [2,'SCHEMA',x=>x.currency='USD'],[2,'CHRONOLOGY',x=>x.at='2026-12-17T01:59:59Z'],
 [2,'UNKNOWN',x=>x.state='UNKNOWN'],[2,'AMOUNT',x=>x.total--],[2,'ORDER',x=>x.order='missing'],
 [3,'EXCESS',x=>x.total=400000],[3,'PAYMENT',x=>x.payment='other'],[3,'SCHEMA',x=>x.total=0.5]
];
for(const [i,reason,mutate] of cases){
 const test=structuredClone(base);mutate(test[i]);
 assert.equal(inspect(test)[i].reason,reason);
}
for(const [extra,idx,reason] of [
 [{...account,id:'b',email:account.email.toUpperCase()},0,'DUPLICATE'],
 [{...order,id:'b'},1,'DUPLICATE'],[{...order,key:'other'},1,'DUPLICATE'],
 [{...payment,id:'p2',key:'p2'},2,'MULTIPLE_SETTLEMENTS'],
 [{...refund,id:'r2',key:'r2',total:200000},3,'EXCESS']
]){
 const result=inspect([...base,extra]);
 assert.equal(result[idx].reason,reason);assert.equal(result.at(-1).reason,reason);
}
const batch=[...base,'{',{...order,id:'o2',key:'o2'},{...payment,id:'p2',order:'o2',key:'p2',state:'UNKNOWN'},
 {...refund,id:'r2',payment:'p2',key:'r2'}];
const rows=inspect(batch);
assert.deepEqual(rows.map(x=>x.reason),['ACCEPT','ACCEPT','ACCEPT','ACCEPT','JSON','ACCEPT','UNKNOWN','PAYMENT']);
assert.deepEqual(inspect(batch.toReversed()).reverse().map(x=>x.reason),rows.map(x=>x.reason));
const file=join(folder,'review.sqlite');
let db=new DatabaseSync(file);
try{
 assert.throws(()=>stage(db,rows,i=>{if(i===3)throw Error('FAULT')}),/FAULT/);
 assert.equal(db.prepare('SELECT cursor FROM manifest').get().cursor,2);
 db.close();db=new DatabaseSync(file);
 assert.equal(stage(db,rows),6);assert.equal(stage(db,rows),0);
 assert.throws(()=>stage(db,rows.slice(1)),/MANIFEST/);
 assert.equal(db.prepare('SELECT count(*) n FROM review').get().n,8);
 const corrupt=new DatabaseSync(':memory:');
 try{
  stage(corrupt,rows);
  corrupt.exec("UPDATE review SET reason='ACCEPT' WHERE line=7");
  assert.throws(()=>stage(corrupt,rows),/CONFLICT/);
 }finally{corrupt.close()}
}finally{db.close()}
writeFileSync(join(folder,'evidence.json'),JSON.stringify({build,fixture:hash(JSON.stringify(batch)),rows,
 cases:cases.map(([i,reason])=>[base[i].kind,reason]),collisions:5,orderIndependent:true,cursor:2,resumed:6,replayed:0,manifestChangedDenied:true,
 stageOnly:true},null,2),{flag:'wx'});
console.log(folder);
