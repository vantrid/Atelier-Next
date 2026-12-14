import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {Client} from 'pg';
import {catalog} from '../../apps/api/dist/integration/driver.js';

const base=realpathSync('.');
assert(base.endsWith('integration-lab\\next'));
const command=process.argv[2]??'dry';
assert(['dry','stage','interrupt','undo'].includes(command));
const storage=join(base,'.atelier','bridge');
assert.equal(realpathSync(storage),storage);
const cfg=JSON.parse(readFileSync(join(storage,'pg-config.json')));
const client=new Client({user:'atelier_app',password:cfg.runtime,host:'127.0.0.1',port:55480,database:'postgres'});
const query=async(sql,params)=>(await client.query(sql,params)).rows;
const log={command,mapping:1,time:new Date().toISOString()};
const path=join(storage,'import-'+Date.now()+'-'+randomUUID()+'.json');
const trace=randomUUID();
async function scope(){
 await query('BEGIN');
 const [{id}]=await query("SELECT id FROM shops WHERE slug='shop-lab' AND status='ACTIVE'");
 await query("SELECT set_config('atelier.tenant_id',$1,true)",[id]);
 const [link]=await query("SELECT site_id,digest,snapshot FROM site_links WHERE state='READ_ONLY' FOR SHARE");
 assert(link&&(!log.digest||link.digest===log.digest),'Cần snapshot READ_ONLY chưa thay đổi');
 return link;
}
async function audit(action,site){
 await query("INSERT INTO tenant_audit(tenant_id,request_id,event,entity_id) VALUES(current_tenant(),$1,$2,$3)",[trace,'integration.batch_'+action,site]);
}
await client.connect();
try{
 await query('SELECT pg_advisory_lock(320417249)');
 const {site_id:site,digest,snapshot}=await scope();
 const result=catalog.safeParse(snapshot);
 if(!result.success){
  log.rejects=result.error.issues.map(x=>({field:x.path,code:x.code}));
  throw Error('REJECT');
 }
 const ids=await query('SELECT kind,source_id,target_id FROM external_ids WHERE site_id=$1',[site]);
 function mapped(kind,id){
  const row=ids.find(i=>i.kind===kind&&i.source_id===id);
  if(!row)throw Error('MISSING_MAPPING_'+kind);
  return row.target_id;
 }
 const items=result.data.items.map(p=>({...p,target:mapped('product',p.id),
  variants:p.variants.map(v=>({...v,target:mapped('variant',v.id)})),
  album:p.album.map(a=>({...a,target:mapped('image',a.file.sha),thumb:mapped('thumbnail',a.thumbnail.sha)}))}));
 const keys=[site,digest];
 Object.assign(log,{site,digest,items:items.length,sku:items.flatMap(i=>i.variants).length});
 if(command==='dry'){
  await query('ROLLBACK');
  log.status='VALID';
 }else if(command==='undo'){
  const changed=await query("UPDATE integration_batches SET state='ROLLED_BACK',updated_at=now() WHERE site_id=$1 AND digest=$2 AND state='VERIFIED' RETURNING state",keys);
  assert.equal(changed.length,1);
  await audit('rollback',site);
  await query('COMMIT');
  log.status='ROLLED_BACK';
 }else{
  await query("INSERT INTO integration_batches(tenant_id,site_id,digest,mapping_version,expected,state) VALUES(current_tenant(),$1,$2,1,$3,'STAGING') ON CONFLICT DO NOTHING",[...keys,items.length]);
  const [row]=await query('SELECT * FROM integration_batches WHERE site_id=$1 AND digest=$2 FOR UPDATE',keys);
  assert.equal(row.expected,items.length);assert.equal(row.mapping_version,1);
  assert.notEqual(row.state,'ROLLED_BACK','Không kích hoạt lại lô đã hoàn tác');
  log.from=row.progress;
  await query('COMMIT');
  for(let i=row.progress;i<items.length;i++){
   await scope();
   const p=items[i];
   await query('INSERT INTO integration_items(tenant_id,site_id,digest,target_id,body) VALUES(current_tenant(),$1,$2,$3,$4) ON CONFLICT DO NOTHING',[...keys,p.target,p]);
   await query('UPDATE integration_batches SET progress=$3,updated_at=now() WHERE site_id=$1 AND digest=$2',[...keys,i+1]);
   await audit('checkpoint',site);
   await query('COMMIT');
   if(command==='interrupt'){log.status='INTERRUPTED';log.progress=i+1;break}
  }
  if(!log.status){
   await scope();
   const seen=await query('SELECT target_id,body FROM integration_items WHERE site_id=$1 AND digest=$2',keys);
   assert.equal(seen.length,items.length);
   for(const item of items)assert.deepEqual(seen.find(x=>x.target_id===item.target)?.body,item);
   await query("UPDATE integration_batches SET state='VERIFIED',updated_at=now() WHERE site_id=$1 AND digest=$2",keys);
   await audit('verified',site);
   await query('COMMIT');
   log.status='VERIFIED';log.progress=seen.length;
  }
 }
} catch(err) {
 await query('ROLLBACK');
 log.status='REJECTED';log.code=err.code??err.message.split(' ')[0].slice(0,32);process.exitCode=1;
}finally{
 await client.end();
 writeFileSync(path,JSON.stringify(log,null,2),{flag:'wx'});
 console.log(log.status,log.from,log.progress,path);
}
