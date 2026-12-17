// Exercise the real Fashion draft rules against an isolated post-COD copy.
import assert from 'node:assert/strict';
import {DatabaseSync,backup} from 'node:sqlite';
import {mkdtempSync,realpathSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';

const lab=resolve('.atelier/integration-lab');
const rehearsal=join(lab,'m2/.atelier/integration-lab');
const load=p=>JSON.parse(readFileSync(p));
const sha=b=>createHash('sha256').update(b).digest('hex');
const name=process.argv[2];
assert.match(name,/^atelier_restore_[0-9a-f]{12}$/);
for(const dir of [lab,rehearsal])assert.equal(load(join(dir,'session.json')).running,false);
const proof=load(join(rehearsal,name+'.json'));
const source=join(lab,'gate47',name+(proof.reverse?.writerTransferred?'-checkout':''),'integration-lab/fashion/work/bridge/shop.sqlite');
assert.equal(realpathSync(source),source);
const {sum:build,files}=load(join(rehearsal,'build.json'));
assert.equal(proof.build,build);
assert.equal(proof.reverse.database,name);
assert.equal(proof.reverse.fixtureOnly,true);
const module='fashion/server/lab-studio.mjs';
const path=join(rehearsal,module);
assert.equal(realpathSync(path),path);
assert.equal(sha(readFileSync(path)),files[module]);
const {studio}=await import(pathToFileURL(path).href);
const dir=mkdtempSync(join(lab,'history-')),file=join(dir,'copy.sqlite');
const origin=new DatabaseSync(source,{readOnly:true});
try{await backup(origin,file)}finally{origin.close()}
const result={database:name,build,fixture:sha(readFileSync(file))};
const db=new DatabaseSync(file);
const get=(sql,...args)=>db.prepare(sql).get(...args);
const fingerprint=()=>sha(JSON.stringify(['orders','products','inventory_ledger','order_financials','lab_studio','lab_writer']
 .map(t=>db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all())));
try{
 db.function('lab_applying',()=>0);
 const before=fingerprint();
 db.exec('BEGIN IMMEDIATE');
 try{
  const paid=get('SELECT items FROM orders WHERE id=? AND status=?',proof.reverse.paid,'completed');
  assert(paid);
  const [line]=JSON.parse(paid.items);
  const p=get('SELECT * FROM products WHERE id=? AND active=1',line.productId);
  const variants=JSON.parse(p.variants);
  const target=variants.find(v=>v.id===line.variantId);
  assert.equal(target.stock,proof.reverse.ending);
  assert(variants.length>1);
  // Zero only the test stock, so stock alone cannot explain IN_USE.
  for(const v of variants)v.stock=0;
  db.prepare('UPDATE products SET variants=? WHERE id=?').run(JSON.stringify(variants),p.id);
  db.exec('UPDATE lab_writer SET locked=1,epoch=epoch+1 WHERE id=1');
  const state=()=>get('SELECT * FROM lab_writer');
  const epoch=state().epoch;
  const catalog=studio(db,fn=>fn(),state,()=>false,url=>{
   assert.match(url,/^\/products\/demo\/[a-z-]+\.webp$/);
   const media=join(rehearsal,'fashion/public',url);
   assert.equal(realpathSync(media),media);
   assert(readFileSync(media).length>0);
  });
  const design={id:p.id,name:p.name,description:p.description,sku:p.sku,category:p.category,
   photos:[{url:p.image,alt:'Fixture',color:null}],
   variants:variants.map(({id,size,color,sku},i)=>({id,size,color,sku:sku||'fixture-history-'+i}))};
  const draft=v=>catalog.apply({op:'DRAFT',design:{...design,variants:v}},epoch);
  const unchanged=fingerprint();
  assert.throws(()=>draft(design.variants.filter(v=>v.id!==target.id)),/IN_USE/);
  assert.equal(fingerprint(),unchanged);
  const free=variants.find(v=>!get('SELECT 1 FROM orders WHERE instr(items,?)>0',v.id));
  assert(free);
  draft(design.variants.filter(v=>v.id!==free.id));
  assert(catalog.read().drafts.some(x=>x.design.id===p.id));
  assert.throws(()=>catalog.apply({op:'PUBLISH',id:p.id},epoch+1),/OFFER_OR_REVISION/);
  db.prepare("INSERT INTO orders(id,name,phone,address,items,total,status,created,idempotency,payload_hash) SELECT 'test-history-new',name,phone,address,?,total,'pending',created,'test-history-new',payload_hash FROM orders WHERE id=?").run(JSON.stringify([{...line,variantId:free.id}]),proof.reverse.paid);
  assert.throws(()=>catalog.apply({op:'PUBLISH',id:p.id},epoch),/IN_USE/);
  result.referenceAfterDraftBlocked=true;
    assert.equal(get('SELECT items FROM orders WHERE id=?',proof.reverse.paid).items,paid.items);
  result.referencedBlocked=true;
  result.unreferencedDraftAccepted=true;
  result.stalePublicationBlocked=true;
 }finally{db.exec('ROLLBACK')}
 assert.equal(fingerprint(),before);
 result.unchanged=before;
}finally{db.close()}
writeFileSync(join(dir,'evidence.json'),JSON.stringify(result,null,2),{flag:'wx'});
console.log(dir,'History preserved');
