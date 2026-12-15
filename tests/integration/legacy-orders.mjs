// Existing orders keep their Fashion identity. This is a copy-only exercise:
// any unresolved settlement blocks transfer. The receiving ledger is a shadow.
import {DatabaseSync,backup} from 'node:sqlite';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdtempSync,readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';

const root=resolve('.atelier/integration-lab');
const lab=join(root,'m2/.atelier/integration-lab');
const template=join(root,'gate48/cold/shop/shop.sqlite');
assert.equal(realpathSync(template),template);
const hash=b=>createHash('sha256').update(b).digest('hex');
const {files,sum:build}=JSON.parse(readFileSync(join(lab,'build.json')));
async function service(name){
 const p='fashion/server/services/'+name+'-service.mjs';
 assert.equal(hash(readFileSync(join(lab,p))),files[p]);
 return import(pathToFileURL(join(lab,p)));
}
const {orderLifecycleService}=await service('order-lifecycle');
const {operationsService}=await service('operations');
const {inventoryService}=await service('inventory');
const {shippingService}=await service('shipping');
const folder=mkdtempSync(join(root,'legacy-'));
const path=join(folder,'shop.sqlite');
const cold=new DatabaseSync(template,{readOnly:true});
try{
 assert.equal(cold.prepare('SELECT count(*) AS n FROM orders').get().n,0);
 assert.equal(cold.prepare('SELECT locked FROM lab_writer').get().locked,0);
 await backup(cold,path);
}finally{cold.close()}
const evidence={build,fixture:hash(readFileSync(path)),source:'FASHION',shadowOnly:true,writerTransferred:false};
let db;
const open=()=>{db=new DatabaseSync(path);db.function('lab_applying',()=>0);db.exec('PRAGMA foreign_keys=ON')};
open();
const run=(s,...a)=>db.prepare(s).run(...a);
const get=(s,...a)=>db.prepare(s).get(...a);
const all=(s,...a)=>db.prepare(s).all(...a);
const now=()=>new Date().toISOString();
const tx=fn=>{
 const nested=db.isTransaction;
 if(nested)return fn();
 db.exec('BEGIN IMMEDIATE');
 try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}
};
const ctx={db,get,run,all,tx,now,order:r=>r,fail:(code,msg)=>Object.assign(Error(msg),{code})};
const life=orderLifecycleService(ctx),ship=shippingService(ctx,{name:'fixture'}),stock=inventoryService(ctx),finance=operationsService(ctx);
try{
 db.exec("CREATE TABLE lab_origin(order_id TEXT PRIMARY KEY REFERENCES orders,owner TEXT NOT NULL CHECK(owner='FASHION'),kind TEXT UNIQUE NOT NULL,settlement TEXT NOT NULL);"+
 "CREATE TABLE lab_delta(event TEXT PRIMARY KEY,order_id TEXT REFERENCES orders,receipt TEXT UNIQUE REFERENCES order_returns,body TEXT NOT NULL,ack INTEGER DEFAULT 0)");
 const actor=get("SELECT id FROM users WHERE role='owner'").id;
 const p=get("SELECT * FROM products WHERE active=1 AND json_extract(variants,'$[0].stock')>=9 ORDER BY id LIMIT 1");
 const v=JSON.parse(p.variants)[0];
 const line={productId:p.id,variantId:v.id,quantity:1};
 const items=JSON.stringify([{...line,name:p.name,price:p.price,size:v.size,color:v.color}]);
 const balance=()=>JSON.parse(get('SELECT variants FROM products WHERE id=?',p.id).variants)[0].stock;
 const rev=id=>get('SELECT revision FROM orders WHERE id=?',id).revision;
 const order=(id,status)=>life.change(id,actor,{status,revision:rev(id)});
 const move=(id,state)=>ship.change(id,actor,{state,revision:ship.read(id).revision,provider:'fixture',trackingCode:'FIX-'+id,trackingUrl:''});
 const amount=(id,refund=null)=>{
  const previous=get('SELECT * FROM order_financials WHERE order_id=?',id);
  return finance.financial(id,{revision:previous?.revision??0,reference:'FIX-'+id,cogs:null,expense:null,
   codReceived:p.price,codReceivedAt:previous?.cod_received_at??now(),refundAmount:refund,refundRecordedAt:refund?now():null},actor);
 };
 const request=id=>life.requested(id,actor,{idempotencyKey:randomUUID(),reason:'Fixture',items:[line]});
 const ids={};
 const kinds=['pending','held','paid','packed','shipping','cod_due','return_requested','unknown'];
 for(const kind of kinds){
  const id=ids[kind]=randomUUID();
  tx(()=>{
   run("INSERT INTO orders(id,name,phone,address,items,total,status,created,idempotency,payload_hash) VALUES(?,?,?,?,?,?,'pending',?,?,?)",
    id,'Fixture','0000000000','Lab',items,p.price,now(),id,hash(items));
   run("INSERT INTO lab_origin VALUES(?,'FASHION',?,?)",id,kind,kind==='unknown'?'UNKNOWN':kind==='paid'?'PAID_FIXTURE':'OPEN');
   stock.change({...line,delta:-1,source:'fixture_opening',reference:id,reason:'Legacy',actor,idempotency:'fixture:'+id});
  });
  if(['pending','unknown'].includes(kind))continue;
  order(id,'confirmed');
  if(['held','paid'].includes(kind))continue;
  move(id,'packed');if(kind==='packed')continue;
  move(id,'dispatched');if(kind==='shipping')continue;
  move(id,'delivered');if(kind==='return_requested'){amount(id);request(id)}
 }
 const inventory=()=>all("SELECT o.id,o.status,s.state,kind,owner,settlement,coalesce(f.cod_received,0) collected FROM lab_origin a JOIN orders o ON a.order_id=o.id LEFT JOIN shipments s ON s.order_id=o.id LEFT JOIN order_financials f ON f.order_id=o.id ORDER BY a.kind");
 evidence.initial=inventory();
 assert.equal(evidence.initial.length,8);
 assert.equal(balance(),v.stock-8);
 const cutoff=now();
 const hold=ids.held;
 order(hold,'cancelled');
 assert.throws(()=>order(hold,'cancelled'),e=>e.code===409);
 const complete=(id)=>{
  if(get('SELECT settlement FROM lab_origin WHERE order_id=?',id).settlement==='UNKNOWN')throw Error('QUERY_FIRST');
  if(get('SELECT status FROM orders WHERE id=?',id).status==='pending')order(id,'confirmed');
  if(ship.read(id).state==='waiting')move(id,'packed');
  if(ship.read(id).state==='packed')move(id,'dispatched');
  if(ship.read(id).state==='dispatched')move(id,'delivered');
  assert.equal(get('SELECT status FROM orders WHERE id=?',id).status,'completed');
 };
 assert.throws(()=>complete(ids.unknown),/QUERY_FIRST/);
 assert.throws(()=>move(ids.packed,'delivered'),e=>e.code===409);
 for(const kind of ['pending','paid','packed','shipping','cod_due']){
  complete(ids[kind]);
  if(kind!=='paid')amount(ids[kind]);
 }
 // The cutoff only separates histories. Do not grant a new stock writer.
 const late=request(ids.shipping);
 const inspect={revision:late.revision,idempotencyKey:randomUUID(),items:[{productId:p.id,variantId:v.id,receivedQuantity:1,restockQuantity:1}]};
 const settle=(receipt,approver,refund,body)=>tx(()=>{
  const row=get("SELECT r.order_id,o.total,f.cod_received,f.refund_amount,a.owner FROM order_returns r JOIN orders o ON r.order_id=o.id JOIN order_financials f ON o.id=f.order_id JOIN lab_origin a ON o.id=a.order_id WHERE r.id=?",receipt);
  assert(row&&row.owner==='FASHION');
  if(!get("SELECT 1 FROM users WHERE id=? AND role='owner'",approver))throw Error('APPROVAL');
  const old=get('SELECT * FROM lab_delta WHERE receipt=?',receipt);
  const payload=JSON.stringify({order:row.order_id,receipt,refund,body,owner:row.owner});
  if(old){if(payload!==old.body)throw Error('CONFLICT');return false}
  if(!Number.isSafeInteger(refund)||refund<=0||refund>Math.min(row.cod_received,row.total)-(row.refund_amount??0))throw Error('LIMIT');
  life.receive(receipt,approver,body);
  amount(row.order_id,refund+(row.refund_amount??0));
  run('INSERT INTO lab_delta(event,order_id,receipt,body) VALUES(?,?,?,?)',randomUUID(),row.order_id,receipt,payload);
  return true;
 });
 assert.throws(()=>settle(late.id,randomUUID(),p.price,inspect),/APPROVAL/);
 assert.throws(()=>settle(late.id,actor,p.price+1,inspect),/LIMIT/);
 assert(settle(late.id,actor,p.price,inspect));
 db.close();open();
 assert(!settle(late.id,actor,p.price,inspect));
 assert.throws(()=>settle(late.id,actor,p.price-1,inspect),/CONFLICT/);
 assert.throws(()=>request(ids.shipping),e=>e.code===409);
 const original=life.list(ids.return_requested)[0];
 const damaged={...inspect,idempotencyKey:randomUUID(),items:[{...inspect.items[0],restockQuantity:0}]};
 assert(settle(original.id,actor,p.price,damaged));
 assert.equal(balance(),v.stock-6);
 assert.equal(get("SELECT count(*) n FROM inventory_ledger WHERE source='return_received' AND reference=?",late.id).n,1);
 assert.equal(get("SELECT count(*) n FROM inventory_ledger WHERE source='return_received' AND reference=?",original.id).n,0);
 assert.deepEqual(life.contradictions(),[]);
 const shadow=new DatabaseSync(join(folder,'shadow.sqlite'));
 try{
  shadow.exec('CREATE TABLE journal(source TEXT,receipt TEXT UNIQUE,body TEXT,PRIMARY KEY(source,receipt))');
  const apply=()=>{
   let n=0;
   for(const row of all('SELECT * FROM lab_delta')){
    n+=shadow.prepare('INSERT INTO journal VALUES(?,?,?) ON CONFLICT DO NOTHING').run('FASHION',row.receipt,row.body).changes;
    assert.equal(shadow.prepare('SELECT body FROM journal WHERE receipt=?').get(row.receipt).body,row.body);
   }
   return n;
  };
  assert.equal(apply(),2);assert.equal(apply(),0);
  run('UPDATE lab_delta SET ack=1');
 }finally{shadow.close()}
 run("UPDATE lab_origin SET settlement='CANCELLED' WHERE order_id=? AND settlement='OPEN'",hold);
 run("UPDATE lab_origin SET settlement='COD_RECORDED' WHERE settlement='OPEN' AND EXISTS(SELECT 1 FROM order_financials f WHERE f.order_id=lab_origin.order_id AND f.cod_received=?)",p.price);
 evidence.final=inventory();
 assert.equal(evidence.final.length,8);
 assert.equal(evidence.final.filter(x=>x.status==='completed').length,6);
 const totals=get('SELECT sum(cod_received) cod,sum(refund_amount) refunds,count(cogs) costs FROM order_financials');
 assert.equal(totals.cod,5*p.price);
 assert.equal(totals.refunds,2*p.price);
 assert.equal(totals.costs,0);
 assert.deepEqual(all('PRAGMA foreign_key_check'),[]);
 evidence.cutoff=cutoff;
 evidence.totals={...totals,prepaidFixture:p.price,opening:v.stock,closing:balance(),profit:null};
 evidence.returnEvents={restocked:1,damaged:1,shadowRows:2,replayed:0,unauthorizedBlocked:true,excessBlocked:true};
 const documents=all("SELECT a.kind,a.owner,a.settlement,o.total,f.cod_received,f.refund_amount,(SELECT count(*) FROM lab_delta d WHERE d.order_id=o.id AND d.ack=1) AS receipts FROM orders o JOIN lab_origin a ON a.order_id=o.id LEFT JOIN order_financials f ON o.id=f.order_id ORDER BY a.kind");
 assert.equal(documents.length,8);
 for(const x of documents){
  const returned=['shipping','return_requested'].includes(x.kind);
  assert.equal(x.owner,'FASHION');
  assert.equal(x.total,p.price);
  assert.equal(x.receipts,Number(returned));
  assert.equal(x.refund_amount??0,returned?p.price:0);
  assert.equal(x.cod_received??0,['paid','held','unknown'].includes(x.kind)?0:p.price);
 }
 evidence.documents=documents;
 evidence.blocked=documents.filter(x=>!['CANCELLED','COD_RECORDED','PAID_FIXTURE'].includes(x.settlement)).map(x=>x.kind);
 assert.deepEqual(evidence.blocked,['unknown']);
 writeFileSync(join(folder,'evidence.json'),JSON.stringify(evidence,null,2),{flag:'wx'});
 console.log(folder,evidence.totals,evidence.blocked);
}finally{db.close()}
