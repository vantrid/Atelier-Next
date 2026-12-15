import {DatabaseSync,backup} from 'node:sqlite';
import {mkdtempSync,readFileSync,realpathSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash,createHmac,randomBytes,randomUUID} from 'node:crypto';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import environment from '../../scripts/integration/environment.mjs';

const root=fileURLToPath(new URL('../../.atelier/integration-lab',import.meta.url));
const lab=join(root,'m2/.atelier/integration-lab');
const sha=b=>createHash('sha256').update(b).digest('hex');
const {sum:build,files}=JSON.parse(readFileSync(join(lab,'build.json')));
const module='fashion/server/integration-lab.mjs';
assert.equal(sha(readFileSync(join(lab,module))),files[module]);
const [mode,id]=process.argv.slice(2);
if(mode){
 const cwd=realpathSync('.');
 assert.equal(cwd,resolve('.'));
 assert(cwd.startsWith(root+'\\interruption-')&&cwd.endsWith('\\integration-lab\\fashion'));
 const file=resolve('work/bridge/shop.sqlite');
 assert.equal(realpathSync(file),file);
 const db=new DatabaseSync(file);
 const {integrationLab}=await import(pathToFileURL(join(lab,module)));
 let endpoint;
 const app={post:(path,raw,handler)=>{if(path==='/internal/fashion-v1')endpoint=handler},delete(){},patch(){},use(){}};
 const studio=integrationLab(app,db,file,()=>[],fn=>{
  db.exec('BEGIN IMMEDIATE');
  const value=fn();
  if(mode==='before'||mode==='media')process.exit(81);
  db.exec('COMMIT');
  if(mode==='after')process.exit(82);
  return value;
 });
 const state=db.prepare('SELECT * FROM lab_writer').get();
 assert.equal(state.locked,1);
 if(mode.startsWith('media')){
  const data=(await sharp({create:{width:540,height:750,channels:3,background:'#437d9a'}}).png().toBuffer()).toString('base64');
  const asset=await studio.upload({action:'upload',epoch:state.epoch,data,mime:'image/png'});
  assert.equal(asset.sha,sha(studio.asset(asset.url).content));
 }else{
  const nonce=randomUUID(),time=String(Date.now());
  const event={id,type:'BRAND',brand:'Lab recovery',epoch:state.epoch,seq:Number(process.argv[4])};
  const body=JSON.stringify({action:'deliver',event});
  const mac=s=>createHmac('sha256',process.env.FASHION_LAB_KEY).update(s).digest('hex');
  const headers={host:'127.0.0.1:3801','x-lab-nonce':nonce,'x-lab-time':time,'x-lab-sign':mac('POST /internal/fashion-v1\n'+time+'\n'+nonce+'\n'+body)};
  let proof,response;
  await endpoint({get:k=>headers[k],body:Buffer.from(body)},{set(k,v){proof=v;return this},type(){return this},sendStatus(code){throw Error(String(code))},
   send(raw){assert.equal(proof,mac(nonce+'\n'+raw));response=JSON.parse(raw)}});
  assert.deepEqual(response,{ack:event.seq,replay:true});
 }
 db.close();
}else{
 const copy=mkdtempSync(join(root,'interruption-'));
 const cwd=join(copy,'integration-lab/fashion');
 const file=join(cwd,'work/bridge/shop.sqlite');
 mkdirSync(join(cwd,'work/bridge'),{recursive:true});
 const source=join(root,'gate48/cold/shop/shop.sqlite');
 assert.equal(realpathSync(source),source);
 const input=new DatabaseSync(source,{readOnly:true});
 try{await backup(input,file)}finally{input.close()}
 const report={build,fixture:sha(readFileSync(file)),phases:[]};
 const setup=new DatabaseSync(file);
 setup.exec('UPDATE lab_writer SET locked=1,epoch=epoch+1 WHERE id=1 AND locked=0');
 setup.close();
 const id=randomUUID();
 function inspect(){
  const db=new DatabaseSync(file);
  try{
   const one=s=>db.prepare(s).get();
   assert.equal(one('PRAGMA integrity_check').integrity_check,'ok');
   return {seq:one('SELECT seq FROM lab_writer').seq,assets:one('SELECT count(*) n FROM lab_assets').n,
    receipt:db.prepare('SELECT count(*) n FROM lab_received WHERE id=?').get(id).n,brand:one("SELECT value FROM settings WHERE key='shopName'").value};
  }finally{db.close()}
 }
 const initial=inspect();
 const env={...environment(),NODE_ENV:'test',PORT:'3801',FASHION_LAB_KEY:randomBytes(40).toString('hex')};
 const run=(phase,code,expected)=>{
  const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),phase,id,String(initial.seq+1)],{env,cwd,windowsHide:true,encoding:'utf8',timeout:20000});
  assert.equal(child.status,code,child.stderr.slice(0,420));
  assert.deepEqual(inspect(),expected);
  report.phases.push({phase,exit:code,seq:expected.seq,receipts:expected.receipt,assets:expected.assets});
 };
 const committed={...initial,brand:'Lab recovery',seq:initial.seq+1,receipt:1};
 run('before',81,initial);
 run('after',82,committed);
 run('replay',0,committed);
 run('media',81,committed);
 run('media-commit',0,{...committed,assets:initial.assets+2});
 run('media-replay',0,{...committed,assets:initial.assets+2});
 const db=new DatabaseSync(file);
 try{
  assert.throws(()=>db.prepare("INSERT INTO media_assets(url,thumbnail,width,height,bytes,created_by,created) VALUES('x','y',1,1,1,'fixture','t')").run(),/Media locked/);
  report.mediaRegistrationDenied=true;
 }finally{db.close()}
 writeFileSync(join(copy,'evidence.json'),JSON.stringify(report,null,2),{flag:'wx'});
 console.log(copy,report.phases);
}
