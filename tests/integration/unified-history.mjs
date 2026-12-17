import {randomUUID,createHash,generateKeyPairSync,sign} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';

function bank(expected){
 const {privateKey,publicKey}=generateKeyPairSync('ed25519');
 const issue=(outcome,fields={})=>{
  const body=JSON.stringify({issuer:'fixture-bank',scope:expected.scope,event:randomUUID(),transaction:expected.transaction,
   order:expected.order,amount:expected.amount,currency:'VND',outcome,at:new Date().toISOString(),...fields});
  return {body,signature:sign(null,Buffer.from(body),privateKey).toString('base64')};
 };
 return {publicKey,issue};
}
function exceptions(folder,statements,expected){
 const file=join(folder,'issuer-cases.sqlite');
 const {publicKey,issue}=bank(expected);
 let db=new DatabaseSync(file);
 let store=statements(db,publicKey,expected);
 try{
  assert.equal(store.read(),'UNKNOWN');
  const pending=issue('PENDING');
  assert.equal(store.receive(pending).outcome,'UNKNOWN');
  assert.throws(()=>store.receive(bank(expected).issue('FAILED')),/Signature/);
  assert.throws(()=>store.receive(issue('SUCCESS',{order:randomUUID()})),/Binding/);
  assert.throws(()=>store.receive(issue('FAILED',{transaction:randomUUID()})),/Binding/);
  const paid=issue('SUCCESS');
  assert.equal(store.receive(paid).outcome,'SUCCESS');
  db.close();db=new DatabaseSync(file);store=statements(db,publicKey,expected);
  assert.equal(store.read(),'SUCCESS');
  assert.deepEqual(store.receive(paid),{inserted:0,outcome:'SUCCESS'});
  assert.equal(store.receive(issue('PENDING')).outcome,'SUCCESS');
  db.exec('SAVEPOINT amount');
  assert.equal(store.receive(issue('SUCCESS',{amount:expected.amount+1})).outcome,'CONFLICT');
  db.exec('ROLLBACK TO amount;RELEASE amount');
  assert.equal(store.receive(issue('FAILED')).outcome,'CONFLICT');
  db.close();db=new DatabaseSync(file);
  assert.equal(statements(db,publicKey,expected).read(),'CONFLICT');
  return {initial:'UNKNOWN',late:'SUCCESS',replayed:0,wrongAmount:'CONFLICT',conflictingAfterReopen:'CONFLICT',badSignerRejected:true};
 }finally{db.close()}
}
export async function prepareHistory({lab,folder,source,scope,excluded,mark}){
 const module=file=>import(pathToFileURL(join(lab,'fashion/server',file+'.mjs')));
 const {statements,historyHash}=await module('lab-settlement');
 const {freezeCommerceCopy}=await module('commerce-lab');
 const service=name=>module('services/'+name+'-service');
 const {orderLifecycleService}=await service('order-lifecycle');
 const {operationsService}=await service('operations');
 const {inventoryService}=await service('inventory');
 const {shippingService}=await service('shipping');
 const hash=b=>createHash('sha256').update(b).digest('hex');
 let db=source;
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
function seed(){
 db.exec("CREATE TABLE lab_origin(order_id TEXT PRIMARY KEY REFERENCES orders,owner TEXT NOT NULL CHECK(owner='FASHION'),kind TEXT UNIQUE NOT NULL,settlement TEXT NOT NULL);"+
 "CREATE TABLE lab_delta(event TEXT PRIMARY KEY,order_id TEXT REFERENCES orders,receipt TEXT UNIQUE REFERENCES order_returns,body TEXT NOT NULL,ack INTEGER DEFAULT 0)");
 }
 const actor=get("SELECT id FROM users WHERE role='owner'").id;
 const p=get("SELECT * FROM products WHERE id<>? AND active=1 AND json_extract(variants,'$[0].stock')>=9 ORDER BY id LIMIT 1",excluded);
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
 function populate(){
 seed();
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
 }
 const inventory=()=>all("SELECT o.id,o.status,s.state,kind,owner,settlement,coalesce(f.cod_received,0) collected FROM lab_origin a JOIN orders o ON a.order_id=o.id LEFT JOIN shipments s ON s.order_id=o.id LEFT JOIN order_financials f ON f.order_id=o.id ORDER BY a.kind");
 populate();
 const evidence={initial:inventory()};
 assert.equal(evidence.initial.length,8);
 assert.equal(balance(),v.stock-8);

 const {publicKey,issue}=bank({order:ids.unknown,transaction:ids.unknown,scope,amount:p.price});
 const expected={order:ids.unknown,transaction:ids.unknown,scope,amount:p.price};
 const issuer=statements(db,publicKey,expected);
 const scenarios=exceptions(folder,statements,expected);
 assert.equal(issuer.read(),'UNKNOWN');
 assert.throws(()=>freezeCommerceCopy(db,scope),/Unsettled/);
 issuer.receive(issue('PENDING'));
 assert.throws(()=>freezeCommerceCopy(db,scope),/Unsettled/);
 // This scenario models the negative final statement from the pinned mock bank.
 const negative=issue('FAILED');
 assert.equal(issuer.receive(negative).outcome,'FAILED');
 assert.deepEqual(issuer.receive(negative),{inserted:0,outcome:'FAILED'});
 tx(()=>{
  assert.equal(issuer.read(),'FAILED');
  order(ids.unknown,'cancelled');
  assert.equal(run("UPDATE lab_origin SET settlement='CANCELLED' WHERE order_id=? AND settlement='UNKNOWN'",ids.unknown).changes,1);
 });
 const digest=historyHash(db,scope,publicKey);
 assert.throws(()=>freezeCommerceCopy(db,scope,'empty',publicKey),/Unsettled/);
 assert.equal(balance(),v.stock-7);
 mark('settlement',{...scenarios,final:'FAILED',order:ids.unknown,unsettledBlocked:true,mutations:0});
 mark('historyOpening',{digest,documents:evidence.initial,available:balance(),sku:p.sku});
 function resume(connection,events){
  db=connection;
  assert(db.isTransaction);
  assert.equal(historyHash(db,scope,publicKey),digest);
  assert.equal(get("SELECT state FROM lab_transfer").state,'RETURNED');
  assert.equal(statements(db,publicKey,expected).read(),'FAILED');
  if(events){
   const prior=inventory().filter(r=>r.kind!=='unknown');
   assert.equal(prior.length,events.length);
   for(const row of prior){
    const decision=events.find(e=>e.origin_id===row.id);
    assert(decision&&decision.epoch===2&&decision.body.writer==='NEXT'&&decision.body.origin==='FASHION');
    assert.equal(decision.body.prior,row.status);
    assert.equal(decision.action,row.kind==='held'?'CANCEL':'COMPLETE');
    assert.equal(decision.body.codDelta,decision.body.recorded-row.collected);
    assert.equal(decision.body.stockDelta,['held','shipping'].includes(row.kind)?1:0);
   }
  }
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

 assert(!settle(late.id,actor,p.price,inspect));
 assert.throws(()=>settle(late.id,actor,p.price-1,inspect),/CONFLICT/);
 assert.throws(()=>request(ids.shipping),e=>e.code===409);
 const original=life.list(ids.return_requested)[0];
 const damaged={...inspect,idempotencyKey:randomUUID(),items:[{...inspect.items[0],restockQuantity:0}]};
 assert(settle(original.id,actor,p.price,damaged));
 assert.equal(balance(),v.stock-5);
 assert.equal(get("SELECT count(*) n FROM inventory_ledger WHERE source='return_received' AND reference=?",late.id).n,1);
 assert.equal(get("SELECT count(*) n FROM inventory_ledger WHERE source='return_received' AND reference=?",original.id).n,0);
 assert.deepEqual(life.contradictions(),[]);

  run("UPDATE lab_origin SET settlement='CANCELLED' WHERE order_id=? AND settlement='OPEN'",hold);
  run("UPDATE lab_origin SET settlement='COD_RECORDED' WHERE settlement='OPEN' AND EXISTS(SELECT 1 FROM order_financials f WHERE f.order_id=lab_origin.order_id AND f.cod_received=?)",p.price);
  assert.equal(inventory().filter(x=>x.settlement==='OPEN').length,0);
 }
 function verify(connection,paid,refund,extra,primaryCount){
  db=connection;
  const docs=inventory();
  assert.equal(docs.length,8);
  assert.equal(get('SELECT count(*) n FROM orders').n,8+primaryCount+(extra?.orders.length??0));
  assert.equal(get('SELECT count(*) n FROM lab_delta').n,2);
  assert.equal(balance(),v.stock-5);
  for(const row of docs){
   assert.equal(row.id,ids[row.kind]);
   assert.equal(row.owner,'FASHION');
   assert.equal(row.status,['held','unknown'].includes(row.kind)?'cancelled':'completed');
   assert.equal(row.collected,['held','unknown','paid'].includes(row.kind)?0:p.price);
   assert.equal(get('SELECT refund_amount a FROM order_financials WHERE order_id=?',row.id)?.a??0,
     ['shipping','return_requested'].includes(row.kind)?p.price:0);
  }
  const totals=get('SELECT sum(cod_received) cod,sum(refund_amount) refunded FROM order_financials');
  assert.equal(totals.cod,5*p.price+Number(paid.captured)+(extra?.cod??0));
  assert.equal(totals.refunded,2*p.price+Number(refund.amount)+(extra?.refunded??0));
  if(extra){
   assert.equal(extra.events.length,7);
   for(const {body} of extra.events){
    const r=docs.find(d=>d.id===body.id);
    assert.equal(r.kind,body.kind);assert.equal(r.status,body.status);assert.equal(r.collected,body.recorded);
    assert.equal(get('SELECT refund_amount a FROM order_financials WHERE order_id=?',r.id)?.a??0,body.refund);
   }
  }
  mark('unified',{orders:8+primaryCount+(extra?.orders.length??0),legacy:docs,legacyOpening:v.stock,legacyClosing:balance(),...totals,prepaid:p.price+(extra?.prepaid??0),
   via:extra?'NEXT decisions, FASHION projection after freeze':'FASHION after Next freeze inside reverse commit',sameFile:true,unknownReplay:0});
 }
 return {digest,publicKey,resume,verify,opening:inventory(),price:p.price,product:p.id};
}
