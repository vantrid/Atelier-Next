// The accepted subset is one synthetic COD sale plus one cancellation and one received return.
// Never run on a live shop. No database path, URL or arbitrary rows accepted from the CLI.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {createServer} from 'node:net';
import environment from '../../scripts/integration/environment.mjs';
import {project,verifyCluster} from './cluster-delta.mjs';

export async function restoreCopy(delta){
 const {lab,database,orders,refunds,returns,receipts,moves,stock,p,v,variantId,supplierId}=delta;
 const root=fileURLToPath(new URL('../../.atelier/integration-lab/gate47',import.meta.url));
 assert.equal(realpathSync(root),root);
 assert.equal(realpathSync(lab),resolve(root,'../m2/.atelier/integration-lab'));
 assert.match(database,/^atelier_restore_[a-f0-9]{12}$/);
 const {file,cwd,history}=delta.source;
 assert.equal(realpathSync(cwd),join(root,database+'-checkout','integration-lab/fashion'));
 assert.equal(realpathSync(file),join(cwd,'work/bridge/shop.sqlite'));
 const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
 const extra=delta.extra;
 const key=hash({database,orders,refunds,returns,receipts,moves,stock,variantId,supplierId,product:p.id,variant:v.id,extra});
 const paid=orders.find(o=>o.status==='COMPLETED'),cancel=orders.find(o=>o.status==='CANCELLED');
 const [receipt]=receipts,[refund]=refunds,[returned]=returns;
 assert.equal(orders.length,extra?3:2);assert(paid&&cancel);
 assert.equal(orders.filter(o=>o.status==='CANCELLED'&&Number(o.captured)===0).length,extra?2:1);
 assert.equal(returns.length,1);assert.equal(receipts.length,1);assert.equal(refunds.length,1);
 assert.equal(returned.state,'REFUNDED');assert.equal(returned.order_id,paid.id);
 assert.equal(returned.id,refund.return_id);assert.equal(refund.order_id,paid.id);
 assert.equal(returned.restocked,1);assert.equal(returned.received,1);
 assert.equal(receipt.accepted,1);assert.equal(receipt.rejected,1);
 assert.equal(Number(cancel.captured),0);
 assert.equal(Number(paid.total),Number(paid.subtotal)+paid.delivery_fee);
 assert.equal(Number(paid.captured),Number(paid.total));
 assert.equal(Number(refund.amount),Number(paid.refunded));
 assert.equal(stock.reserved,0);
 const iso=x=>new Date(x).toISOString();
 const item={productId:p.id,variantId:v.id,quantity:1,price:p.price,size:v.size,color:v.color,name:p.name,
  image:p.album[0].file.url,thumbnail:p.album[0].thumbnail.url};
 let db=new DatabaseSync(file);
 const one=(s,...a)=>db.prepare(s).get(...a);
 const run=(s,...a)=>db.prepare(s).run(...a);
 const all=(s,...a)=>db.prepare(s).all(...a);
 const balance=()=>JSON.parse(one('SELECT variants FROM products WHERE id=?',p.id).variants).find(x=>x.id===v.id).stock;
 const ensureClosed=()=>{
  if(one("SELECT 1 FROM orders WHERE status NOT IN ('completed','cancelled')"))throw Error('OPEN_ORDER');
  if(one("SELECT 1 FROM order_returns WHERE status NOT IN ('received','rejected')"))throw Error('OPEN_RETURN');
 };
 function verify(){
  if(extra)verifyCluster(db,extra);
  const paymentReceipt=one('SELECT * FROM order_payment_receipts WHERE order_id=?',paid.id);
  assert.equal(paymentReceipt.amount,Number(paid.captured));assert.equal(paymentReceipt.reference,paid.reference);
  assert.equal(paymentReceipt.method,'COD');assert.equal(paymentReceipt.reconciliation_ref,paid.reconciliation_ref);
  const reversal=one('SELECT * FROM order_refund_receipts WHERE order_id=?',paid.id);
  assert.equal(reversal.return_id,returned.id);assert.equal(reversal.amount,Number(refund.amount));
  assert.deepEqual(all('PRAGMA foreign_key_check'),[]);
   history?.verify(db,paid,refund,extra,orders.length);
  ensureClosed();
  assert.equal(balance(),stock.on_hand);
  for(const o of orders){
   const row=one('SELECT o.*,m.subtotal,m.shipping_fee FROM orders o JOIN order_metadata m ON o.id=m.order_id WHERE o.id=?',o.id);
   assert.equal(row.status,o.status.toLowerCase());assert.equal(row.total,Number(o.total));
   assert.equal(row.shipping_fee,o.delivery_fee);assert.equal(row.subtotal,Number(o.subtotal));
   assert.deepEqual(JSON.parse(row.items),[item]);
  }
  const money=one('SELECT * FROM order_financials WHERE order_id=?',paid.id);
  assert.equal(money.cod_received,Number(paid.captured));assert.equal(money.refund_amount,Number(refund.amount));
  assert.equal(one('SELECT tracking_code FROM shipments WHERE order_id=?',paid.id).tracking_code,paid.tracking);
  assert.equal(one("SELECT status FROM order_returns WHERE id=?",returned.id).status,'received');
  assert.equal(one("SELECT status FROM purchase_receipts WHERE id=?",receipt.id).status,'confirmed');
  assert.equal(one("SELECT count(*) n FROM inventory_ledger WHERE idempotency LIKE 'next:%'").n,3);
  assert.deepEqual(all('PRAGMA foreign_key_check'),[]);
  assert.equal(one('PRAGMA integrity_check').integrity_check,'ok');
 }
 function apply(digest){
  db.function('lab_applying',()=>0);
  db.function('lab_reverse_scope',()=>database);
  db.exec('BEGIN IMMEDIATE');
  try{
   assert.equal(one('SELECT locked FROM lab_writer').locked,0);
   if(!history)ensureClosed();
   db.exec('CREATE TABLE IF NOT EXISTS lab_reverse(id TEXT PRIMARY KEY, digest TEXT NOT NULL, payload TEXT NOT NULL) STRICT');
   const known=one('SELECT * FROM lab_reverse WHERE id=?',database);
   if(known){
    assert.equal(one("SELECT state FROM lab_transfer WHERE scope=?",database).state,'RETURNED');
    if(known.digest!==digest)throw Error('CONFLICT');
    verify();db.exec('COMMIT');return 0;
   }
   // Other connections see FROZEN until every document and balance verifies.
   assert.equal(run("UPDATE lab_transfer SET state='RETURNED' WHERE scope=? AND state='FROZEN'",database).changes,1);
   history?.resume(db,extra?.events);
   ensureClosed();
   assert.equal(balance(),v.stock);
   assert.equal(one('SELECT price FROM products WHERE id=?',p.id).price,p.price);
   const actor=one("SELECT id FROM users WHERE role='owner'").id;
   if(extra)project(db,extra,actor);
   run("INSERT INTO suppliers(id,name,created) VALUES(?,?,?)",supplierId,'Kho mẫu',iso(receipt.received_at));
   const lines=[{productId:p.id,variantId:v.id,quantity:receipt.accepted,unitCost:receipt.unit_cost}];
   run("INSERT INTO purchase_receipts(id,supplier_id,document_no,lines,status,created_by,created,confirmed_by,confirmed_at,confirm_key,payload_hash) VALUES(?,?,?,?,'confirmed',?,?,?,?,?,?)",
    receipt.id,supplierId,receipt.id,JSON.stringify(lines),actor,iso(receipt.received_at),actor,iso(receipt.received_at),receipt.id,hash(receipt));
   for(const o of orders){
    assert.equal(Number(o.subtotal),p.price);
    run("INSERT INTO orders(id,name,phone,address,items,total,status,created,idempotency,payload_hash,completed_at,inventory_released) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
     o.id,'Khách thử','0900000000','Địa chỉ thử',JSON.stringify([item]),Number(o.total),o.status.toLowerCase(),iso(o.placed_at),'next:'+o.id,hash(o),o.delivered_at?iso(o.delivered_at):null,Number(o.status==='CANCELLED'));
    run("INSERT INTO order_metadata(order_id,payment_method,source,shipping_fee,subtotal,actor) VALUES(?,'COD','next-fixture',?,?,?)",o.id,o.delivery_fee,Number(o.subtotal),actor);
   }
   run("INSERT INTO shipments(order_id,state,tracking_code,updated) VALUES(?,'delivered',?,?)",paid.id,paid.tracking,iso(paid.delivered_at));
   run("INSERT INTO order_returns(id,order_id,status,items,reason,actor,created,received_at,idempotency,payload_hash,receive_key,receive_hash) VALUES(?,?,'received',?,?,?,?,?,?,?,?,?)",
    returned.id,paid.id,JSON.stringify([{...item,receivedQuantity:returned.received,restockQuantity:returned.restocked}]),'Hoàn thử',actor,iso(returned.created_at),iso(returned.received_at),returned.id,hash(returned),returned.id,hash(returned));
   run('INSERT INTO order_financials(order_id,cod_received,cod_received_at,refund_amount,refund_recorded_at,evidence_ref,recorded_by,updated) VALUES(?,?,?,?,?,?,?,?)',
    paid.id,Number(paid.captured),iso(paid.delivered_at),Number(refund.amount),iso(refund.created_at),paid.reconciliation_ref+'/'+refund.reference,actor,iso(refund.created_at));
   run("INSERT INTO order_payment_receipts VALUES(?,?,'COD',?,'VND',?,NULL,NULL,?,?,?)",
    paid.reference,paid.id,Number(paid.captured),paid.merchant_code,iso(paid.paid_at),iso(paid.reconciled_at),paid.reconciliation_ref);
   run('INSERT INTO order_refund_receipts VALUES(?,?,?,?,?,?)',refund.id,paid.id,returned.id,refund.reference,Number(refund.amount),iso(refund.created_at));
   let ending=v.stock;
   // Opening balance already exists. Reservation and release affect held stock only.
   for(const kind of ['RECEIPT','SHIP','RETURN']){
    const group=moves.filter(m=>m.kind===kind);
    assert.equal(group.length,1);
    const [m]=group;
    ending+=m.quantity;
    assert.equal(ending,m.physical_balance);
    assert(ending>=0);
    run('INSERT INTO inventory_ledger(product_id,variant_id,delta,balance,source,reference,reason,actor,idempotency,created) VALUES(?,?,?,?,?,?,?,?,?,?)',
     p.id,v.id,m.quantity,ending,kind.toLowerCase(),m.source_id,'Next fixture',actor,'next:'+m.id,iso(m.occurred_at));
   }
   assert.equal(ending,stock.on_hand);
   const variants=JSON.parse(one('SELECT variants FROM products WHERE id=?',p.id).variants);
   variants.find(x=>x.id===v.id).stock=ending;
   run('UPDATE products SET variants=?,revision=revision+1 WHERE id=?',JSON.stringify(variants),p.id);
   run('INSERT INTO lab_reverse VALUES(?,?,?)',database,digest,JSON.stringify({orders,receipts,returns,refunds,moves,variantId,source:v.id}));
   verify();db.exec('COMMIT');return 1;
  }catch(e){db.exec('ROLLBACK');throw e}
 }

 try{
  const expectedStock=stock.on_hand;
  try{
   stock.on_hand++;
   assert.throws(()=>apply(key),{code:'ERR_ASSERTION'});
  }finally{stock.on_hand=expectedStock}
  assert.equal(one('SELECT state FROM lab_transfer').state,'FROZEN');
  if(extra){
   extra.balances[0].on_hand++;
   try{assert.throws(()=>apply(key),{code:'ERR_ASSERTION'})}
   finally{extra.balances[0].on_hand--}
   assert.equal(one("SELECT state FROM lab_transfer").state,'FROZEN');
   assert.equal(one("SELECT count(*) n FROM orders").n,8);
  }
  assert.equal(one('SELECT count(*) n FROM orders').n,history?8:0);
  assert.throws(()=>db.exec('UPDATE products SET price=price'),/Commerce frozen/);
  assert.equal(apply(key),1);
  db.close();db=new DatabaseSync(file);
  assert.equal(apply(key),0);
  assert.throws(()=>apply(hash('conflict')),/CONFLICT/);
  // Synthetic probes never commit. Open or late documents prevent unfreezing.
  for(const [sql,id,reason] of [
   ["UPDATE orders SET status='shipping' WHERE id=?",paid.id,/OPEN_ORDER/],
   ["UPDATE order_returns SET status='requested' WHERE id=?",returned.id,/OPEN_RETURN/]
  ]){
   db.exec('BEGIN');run(sql,id);assert.throws(ensureClosed,reason);db.exec('ROLLBACK');
  }
  verify();
 }finally{db.close()}
 const probe=createServer();
 await new Promise((yes,no)=>probe.once('error',no).listen(0,'127.0.0.1',yes));
 const port=probe.address().port;
 await new Promise(yes=>probe.close(yes));
 const env={...environment(),NODE_ENV:'test',AI_TEST_PROVIDER:'fixture',HOST:'127.0.0.1',PORT:String(port),DB_PATH:file};
 assert(!env.FASHION_LAB_KEY);
 const proc=spawn(process.execPath,[join(lab,'fashion/server/index.mjs')],{cwd,env,windowsHide:true,stdio:'ignore'});
 const closed=once(proc,'exit');
 try{
  const base='http://127.0.0.1:'+port;
  let ready=false;
  for(let i=0;i<60&&!ready;i++){
   if(proc.exitCode!==null)throw Error('Offline server failed '+proc.exitCode);
   try{ready=(await fetch(base+'/api/health',{redirect:'error'})).ok}catch{await delay(250)}
  }
  assert(ready);
  const catalog=await (await fetch(base+'/api/products')).json();
  const product=catalog.find(x=>x.id===p.id);
  assert.equal(product.variants.find(x=>x.id===v.id).stock,stock.on_hand);
  assert.equal(product.price,p.price);
  if(extra)for(const sku of extra.skus){
   const linked=catalog.find(x=>x.id===sku.source);
   assert.equal(linked.variants.find(v=>v.id===sku.external).stock,extra.balances.find(x=>x.id===sku.variantId).on_hand);
   assert.equal(linked.price,sku.price);
  }
  assert.equal((await fetch(base+'/shop')).status,200);
 }finally{if(proc.exitCode===null)proc.kill();await closed}
 db=new DatabaseSync(file);
 try{verify()}finally{db.close()}
 return {database,fixtureOnly:true,orders:orders.length+(extra?.orders.length??0),paid:paid.id,receipt:receipt.id,refund:refund.id,returned:returned.id,
  opening:v.stock,ending:stock.on_hand,cod:Number(paid.captured),refunded:Number(paid.refunded),deliveryFee:paid.delivery_fee,
  replayInserted:0,conflictRejected:true,openOrderBlocked:true,lateReturnBlocked:true,independentServer:true,
  file:database+'-checkout/integration-lab/fashion/work/bridge/shop.sqlite',sameSource:true,failedImportStayedFrozen:true,writerTransferred:true};
}
