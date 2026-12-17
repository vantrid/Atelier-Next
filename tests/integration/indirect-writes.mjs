// Synthetic, stopped rehearsal only. Never use the original shop or upload store.
import assert from 'node:assert/strict';
import {DatabaseSync,backup} from 'node:sqlite';
import {createHash,randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync,realpathSync,mkdtempSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join,resolve,basename} from 'node:path';
import {pathToFileURL} from 'node:url';

const base=resolve(import.meta.dirname,'../../.atelier/integration-lab');
const lab=join(base,'m2/.atelier/integration-lab'),fashion=join(lab,'fashion');
const checked=p=>{assert.equal(realpathSync(p),p);return p};
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(readFileSync(checked(p)));
for(const dir of [lab,base])assert.equal(read(join(dir,'session.json')).running,false);
const {files,sum:build}=read(join(lab,'build.json'));
import {verifyBuild} from './build-proof.mjs';
assert.equal(build,verifyBuild(lab).sum);
assert.equal(read(join(base,'build.json')).sum,verifyBuild(base,false).sum);
const dir=mkdtempSync(join(base,'indirect-')),uploads=mkdtempSync(join(dir,'media-'));
const source=checked(join(lab,'fashion/work/bridge/shop.sqlite'));
const file=join(dir,'copy.sqlite'),seed=new DatabaseSync(source,{readOnly:true});
try{
 assert.equal(seed.prepare('SELECT locked FROM lab_writer').get().locked,0);
 assert.equal(seed.prepare('SELECT count(*) n FROM orders').get().n,0);
 await backup(seed,file);
}finally{seed.close()}
const proof={build,fixture:sha(readFileSync(file)),denied:[],allowed:[]};
async function service(name){
 const key='fashion/server/services/'+name+'-service.mjs',path=checked(join(lab,key));
 assert.equal(sha(readFileSync(path)),files[key]);return import(pathToFileURL(path));
}
const {mediaService}=await service('media');
const {operationsService}=await service('operations');
const {inventoryService}=await service('inventory');
const sharp=createRequire(join(fashion,'package.json'))('sharp');
const db=new DatabaseSync(file);
const get=(s,...a)=>db.prepare(s).get(...a),run=(s,...a)=>db.prepare(s).run(...a),all=(s,...a)=>db.prepare(s).all(...a);
const tx=fn=>{
 db.exec('SAVEPOINT work');
 try{const v=fn();db.exec('RELEASE work');return v}
 catch(error){db.exec('ROLLBACK TO work;RELEASE work');throw error}
};
const ctx={db,get,run,all,tx,now:()=>new Date().toISOString(),fail:(status,message)=>Object.assign(Error(message),{status})};
const media=mediaService(ctx,uploads),stock=inventoryService(ctx),ops=operationsService(ctx);
const digest=()=>sha(JSON.stringify(['products','product_images','settings','lab_writer','media_assets','inventory_ledger'].map(t=>all('SELECT * FROM '+t+' ORDER BY rowid'))));
try{
 db.function('lab_applying',()=>0);
 db.exec('PRAGMA foreign_keys=ON');
 const before=digest(),actor=get("SELECT id FROM users WHERE role='owner'").id;
 const image=await sharp({create:{width:420,height:460,channels:3,background:'navy'}}).png().withMetadata().toBuffer();
 const upload=(data=image,type='image/png',auth=()=>true)=>media.upload(data,type,actor,auth);
 const status=n=>e=>e.status===n;
 for(const [label,bytes,type,expected] of [
  ['mime',image,'image/jpeg',400],['corrupt',image.subarray(0,18),'image/png',400],
  ['size',Buffer.alloc(5242881),'image/png',413],
  ['dimensions',await sharp({create:{width:12001,height:1,channels:3,background:'red'}}).png().toBuffer(),'image/png',400]
 ]){
  await assert.rejects(upload(bytes,type),status(expected));proof.denied.push(label);
 }
 await assert.rejects(upload(image,'image/png',()=>false),status(403));
 assert.deepEqual(readdirSync(uploads),[]);proof.denied.push('revoked-during-decode');
 db.exec('BEGIN IMMEDIATE');
 try{
  const asset=await upload();
  const guest={headers:{}},admin={headers:{},user:{role:'owner',id:actor}};
  proof.media=[];
  for(const path of [asset.image,asset.thumbnail]){
   const bytes=readFileSync(checked(join(uploads,basename(path))));
   const meta=await sharp(bytes).metadata();
   assert.equal(meta.format,'webp');assert(!meta.exif&&!meta.xmp);
   assert.equal(media.canRead(guest,path),false);
   assert.equal(media.canRead(admin,path),true);
   assert(!media.canRead(guest,'/api/media/../'+basename(path)));
   proof.media.push({sha:sha(bytes),width:meta.width,height:meta.height});
  }
  proof.denied.push('private-original','private-thumbnail','noncanonical');
  const product=get("SELECT * FROM products WHERE active=1 AND image LIKE '/products/demo/%' LIMIT 1");
  const variant=JSON.parse(product.variants)[0];
  const line={id:randomUUID(),url:asset.image,alt:'Test',color:variant.color};
  const album={coverId:line.id,images:[line],revision:product.revision};
  const brand=get("SELECT value FROM settings WHERE key='shopName'").value;
  const pending=upload();
  run('UPDATE lab_writer SET locked=1,epoch=epoch+1 WHERE id=1');
  const locked=digest();
  await assert.rejects(pending,status(400));
  assert.equal(readdirSync(uploads).length,2);
  proof.denied.push('lock-during-decode');
  for(const [label,fn] of [
   ['saveAlbum',()=>media.saveAlbum(product.id,album,actor)],
   ['ensureCover',()=>media.ensureCover({...product,image:asset.image})],
   ['retire',()=>media.remove(asset.image,actor)]
  ]){
   assert.throws(fn,/locked/);assert.equal(digest(),locked);proof.denied.push(label);
  }
  const delta={productId:product.id,variantId:variant.id,delta:1,source:'fixture',reference:randomUUID(),reason:'Fixture',actor,idempotency:randomUUID()};
  stock.change(delta);
  const updated=get('SELECT * FROM products WHERE id=?',product.id);
  assert.equal(JSON.parse(updated.variants)[0].stock,variant.stock+1);
  assert.equal(updated.price,product.price);
  assert.equal(updated.name,product.name);
  assert.equal(get('SELECT count(*) n FROM inventory_ledger WHERE idempotency=?',delta.idempotency).n,1);
  ops.saveFee({amount:12000,revision:ops.fee().revision},actor);
  assert.equal(ops.fee().amount,12000);
  assert.equal(get("SELECT value FROM settings WHERE key='shopName'").value,brand);
  proof.allowed.push('inventory.change','operations.saveFee');
  run('UPDATE lab_writer SET locked=0,epoch=epoch+1 WHERE id=1');
  assert.throws(()=>media.saveAlbum(product.id,album,actor),status(409));
  proof.denied.push('stale-revision');
  media.saveAlbum(product.id,{...album,revision:updated.revision},actor);
  assert(media.canRead(guest,asset.image));
  assert.throws(()=>media.remove(asset.image,actor),status(409));
  proof.allowed.push('release.album','published.read');proof.denied.push('remove-referenced');
 }finally{db.exec('ROLLBACK')}
 assert.equal(digest(),before);assert.deepEqual(all('PRAGMA foreign_key_check'),[]);
 proof.restored=before;
 // Exercise the offline importer with its original SVG prerequisite. No CLI,
 // no default DB_PATH, and the lab's source file is never opened for writing.
 const script='fashion/scripts/migrate-demo-images.mjs';
 assert.equal(sha(readFileSync(checked(join(lab,script)))),files[script]);
 const {planDemoImages,applyDemoImages}=await import(pathToFileURL(join(lab,script)));
 const cwd=process.cwd();
 try{
  process.chdir(checked(fashion));
  const row=get("SELECT id,image FROM products WHERE active=1 AND image LIKE '/products/demo/%.webp' LIMIT 1");
  const legacy=row.image.replace('/demo/','/').replace('.webp','.svg');
  run('UPDATE products SET image=? WHERE id=?',legacy,row.id);
  const planned=planDemoImages(db);
  assert(planned.some(p=>p.id===row.id));
  run('UPDATE lab_writer SET locked=1 WHERE id=1');
  const locked=digest();
  assert.throws(()=>applyDemoImages(db),/Content locked/);
  assert.equal(digest(),locked);
  proof.denied.push('applyDemoImages');
  run('UPDATE lab_writer SET locked=0 WHERE id=1');
  const inconsistent=digest();
  assert.throws(()=>applyDemoImages(db),/UNIQUE constraint/);
  assert.equal(digest(),inconsistent);
  proof.denied.push('mixed-svg-webp');
  assert.equal(run('UPDATE product_images SET url=?,thumbnail=? WHERE product_id=? AND url=?',legacy,legacy,row.id,row.image).changes,1);
  assert.equal(applyDemoImages(db).length,planned.length);
  assert.equal(get('SELECT image FROM products WHERE id=?',row.id).image,row.image);
  assert.deepEqual(applyDemoImages(db),[]);
  proof.allowed.push('release.applyDemoImages');
 }finally{process.chdir(cwd)}
}finally{db.close()}
writeFileSync(join(dir,'evidence.json'),JSON.stringify(proof,null,2),{flag:'wx'});
console.log(dir,proof.denied.length,proof.allowed.length);
