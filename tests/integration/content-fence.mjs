// Run with both launchers stopped. Never change the rehearsal or primary shop.
import {DatabaseSync,backup} from 'node:sqlite';
import {readFileSync,realpathSync,mkdtempSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const base=resolve('.atelier/integration-lab');
const lab=join(base,'m2/.atelier/integration-lab');
const source=join(lab,'fashion/work/bridge/shop.sqlite');
assert.equal(realpathSync(source),source);
const load=path=>JSON.parse(readFileSync(path));
for(const root of [base,lab])assert.equal(load(join(root,'session.json')).running,false);
const build=load(join(lab,'build.json')).sum;
import {verifyBuild} from './build-proof.mjs';
assert.equal(build,verifyBuild(lab).sum);
assert.equal(load(join(base,'build.json')).sum,verifyBuild(base,false).sum);
const dir=mkdtempSync(join(base,'fence-'));
const file=join(dir,'copy.sqlite');
const input=new DatabaseSync(source,{readOnly:true});
try {
 assert.deepEqual({...input.prepare('PRAGMA quick_check').get()},{quick_check:'ok'});
 assert.equal(input.prepare('SELECT locked FROM lab_writer WHERE id=1').get().locked,0);
 await backup(input,file);
}finally{input.close()}

const db=new DatabaseSync(file);
const digest=value=>createHash('sha256').update(value).digest('hex');
const result={build,fixture:digest(readFileSync(file)),blocked:[],allowed:[]};
try{
 db.function('lab_applying',()=>0);
 const get=sql=>db.prepare(sql).get();
 const run=sql=>db.prepare(sql).run().changes;
 const snapshot=()=>digest(JSON.stringify(['lab_writer','products','settings','product_images','inventory_ledger','lab_skus','lab_studio']
   .map(t=>db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all())));
 const before=snapshot();
 db.exec('BEGIN IMMEDIATE');
 try{
  assert.equal(run('UPDATE lab_writer SET locked=1 WHERE id=1 AND locked=0'),1);
  const denied=(path,sql)=>{
   assert.throws(()=>run(sql),/(Content|Variants|Brand) locked/,path);
   result.blocked.push(path);
  };
  for(const field of ['name','description','category','sku','image','active'])
   denied('products.'+field,'UPDATE products SET '+field+'='+field);
  denied('products.insert','INSERT OR REPLACE INTO products SELECT * FROM products LIMIT 1');
  denied('products.delete','DELETE FROM products');
  const one=" WHERE id=(SELECT id FROM products WHERE active=1 AND json_array_length(variants)>0 LIMIT 1)";
  for(const field of ['id','sku','color','size'])
   denied('variants.'+field,"UPDATE products SET variants=json_set(variants,'$[0]."+field+"','test-fence')"+one);
  denied('variants.remove',"UPDATE products SET variants=json_remove(variants,'$[0]')"+one);
  denied('brand.update',"UPDATE settings SET value=value WHERE key='shopName'");
  denied('brand.rename',"UPDATE settings SET key='shopName' WHERE key!='shopName'");
  denied('brand.insert',"INSERT OR REPLACE INTO settings(key,value) VALUES ('shopName','Fixture')");
  denied('brand.delete',"DELETE FROM settings WHERE key='shopName'");
  denied('images.insert','INSERT OR REPLACE INTO product_images SELECT * FROM product_images LIMIT 1');
  denied('images.delete','DELETE FROM product_images');
  for(const field of ['product_id','url','thumbnail','color','alt','position'])
   denied('images.'+field,'UPDATE product_images SET '+field+'='+field);
  assert.equal(run('UPDATE products SET price=price+1'+one),1);
  assert.equal(run("UPDATE products SET variants=json_set(variants,'$[0].stock',json_extract(variants,'$[0].stock')+1)"+one),1);
  result.allowed.push('price','stock');
  assert.equal(run('UPDATE lab_writer SET locked=0 WHERE id=1'),1);
  assert.equal(run("UPDATE products SET name='Fixture'"+one),1);
  result.allowed.push('name.afterRelease');
 }finally{db.exec('ROLLBACK')}
 assert.equal(snapshot(),before);
 assert.equal(get('PRAGMA integrity_check').integrity_check,'ok');
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 result.restored=before;
}finally{db.close()}
writeFileSync(join(dir,'evidence.json'),JSON.stringify(result,null,2),{flag:'wx'});
console.log(dir,result.blocked.length,result.allowed.length);
