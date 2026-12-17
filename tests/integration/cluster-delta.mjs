import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const digest=obj=>createHash('sha256').update(JSON.stringify(obj)).digest('hex');
const iso=date=>new Date(date).toISOString();
const sum=(rows,key)=>rows.reduce((n,x)=>n+Number(x[key]),0);

export async function collect({q,staff,mark}){
 const skus=staff.skus,ids=skus.map(x=>x.variantId);
 const events=await q('SELECT origin_id,epoch,action,body,created FROM drill_events ORDER BY origin_id');
 assert.equal(events.length,7);assert(events.every(x=>x.epoch===2&&x.body.id===x.origin_id));
 const gate=await q('SELECT epoch,state FROM drill_gate');
 assert.deepEqual(gate,[{epoch:3,state:'FROZEN'}]);
 const orders=await q(`SELECT o.id,o.status,o.placed_at,o.delivered_at,o.subtotal,o.total,o.delivery_fee,o.address,
  p.provider,p.captured,p.refunded,p.reconciliation_ref,p.paid_at,s.tracking,s.status AS shipment
  FROM orders o JOIN order_payments p USING(tenant_id) JOIN shipments s ON s.tenant_id=o.tenant_id AND s.order_id=o.id
  WHERE o.id=p.order_id AND o.buyer_id=ANY($1::uuid[]) ORDER BY o.id`,[staff.buyers.map(x=>x.id)]);
 assert.equal(orders.length,2);
 const orderIds=orders.map(o=>o.id);
 const lines=await q('SELECT order_id,variant_id,quantity,unit_price,snapshot FROM order_lines WHERE order_id=ANY($1::uuid[]) ORDER BY variant_id',[orderIds]);
 const refunds=await q(`SELECT f.id,f.order_id,f.amount,f.reference,f.created_at,r.id AS receipt,r.received_at,l.variant_id,l.received,l.restocked
   FROM refunds f JOIN return_cases r ON f.tenant_id=r.tenant_id AND f.return_id=r.id AND f.order_id=r.order_id
   JOIN return_lines l ON l.tenant_id=r.tenant_id AND l.return_id=r.id
   WHERE f.order_id=ANY($1::uuid[]) AND r.state='REFUNDED' ORDER BY f.created_at`,[orderIds]);
 assert.equal(refunds.length,2);assert.equal(new Set(refunds.map(x=>x.id)).size,2);
 assert.equal(lines.length,4);assert.equal(new Set(lines.map(x=>x.variant_id)).size,4);
 for(const o of orders){
  const items=lines.filter(x=>x.order_id===o.id);
  assert.equal(items.length,2);
  assert.equal(o.status,'COMPLETED');assert.equal(o.shipment,'DELIVERED');assert(o.tracking&&o.reconciliation_ref);
  assert.equal(Number(o.subtotal),items.reduce((n,x)=>n+x.quantity*x.unit_price,0));
  assert.equal(Number(o.total),Number(o.subtotal)+o.delivery_fee);assert.equal(o.total,o.captured);
  assert.equal(Number(o.refunded),sum(refunds.filter(x=>x.order_id===o.id),'amount'));
  assert(Number(o.refunded)<=Number(o.captured));
 }
 const incoming=await q(`SELECT r.id,r.received_at,p.supplier_id,s.name,l.variant_id,l.accepted,l.rejected,l.unit_cost
   FROM receipt_lines l JOIN purchase_receipts r ON r.tenant_id=l.tenant_id AND r.id=l.receipt_id
   JOIN purchase_orders p ON r.tenant_id=p.tenant_id AND p.id=r.purchase_id
   JOIN suppliers s ON s.tenant_id=p.tenant_id AND s.id=p.supplier_id
   WHERE l.variant_id=ANY($1::uuid[]) ORDER BY l.variant_id`,[ids]);
 assert.equal(incoming.length,4);assert.equal(new Set(incoming.map(x=>x.id)).size,1);
 const moves=await q(`SELECT id,kind,quantity,held,physical_balance,held_balance,occurred_at,variant_id,source_id
   FROM stock_moves WHERE variant_id=ANY($1::uuid[]) ORDER BY occurred_at,id`,[ids]);
 const balances=await q('SELECT id,on_hand,reserved,price FROM variants WHERE id=ANY($1::uuid[])',[ids]);
 for(const sku of skus){
  let physical=sku.stock,held=0;
  for(const m of moves.filter(x=>x.variant_id===sku.variantId)){
   if(m.kind==='OPENING'){assert.equal(m.quantity,physical);continue}
   physical+=m.quantity;held+=m.held;
   assert.equal(physical,m.physical_balance);assert.equal(held,m.held_balance);
   assert(physical>=held&&held>=0);
  }
  assert.equal(held,0);
  assert.deepEqual(balances.find(b=>b.id===sku.variantId),{id:sku.variantId,on_hand:physical,reserved:0,price:sku.price});
 }
 const cod=sum(orders.filter(x=>x.provider==='COD'),'captured');
 const prepaid=sum(orders.filter(x=>x.provider==='VNPAY_MOCK'),'captured');
 assert(cod&&prepaid);assert.equal(sum(orders,'total'),cod+prepaid);
 const refunded=sum(refunds,'amount');
 const result={skus,orders,lines,refunds,incoming,moves,balances,cod,prepaid,refunded,events};
 mark('delta',{digest:digest(result),orders:orders.map(({id,provider,captured,refunded,delivery_fee,status})=>({id,provider,captured,refunded,delivery_fee,status})),
  balances,moves:moves.length,receipts:1,lines:lines.length,refunds:refunds.length,cod,prepaid,refunded});
 return result;
}
export function project(db,x,actor){
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const first=(sql,...args)=>db.prepare(sql).get(...args);
 const [receipt]=x.incoming;
 const map=id=>{const s=x.skus.find(s=>s.variantId===id);assert(s);return {productId:s.source,variantId:s.external}};
 const lines=x.incoming.map(l=>({...map(l.variant_id),quantity:l.accepted,unitCost:l.unit_cost}));
 run('INSERT INTO suppliers(id,name,created) VALUES(?,?,?)',receipt.supplier_id,receipt.name,iso(receipt.received_at));
 run("INSERT INTO purchase_receipts(id,supplier_id,document_no,lines,status,created_by,created,confirmed_by,confirmed_at,confirm_key,payload_hash) VALUES(?,?,?,?,'confirmed',?,?,?,?,?,?)",
  receipt.id,receipt.supplier_id,receipt.id,JSON.stringify(lines),actor,iso(receipt.received_at),actor,iso(receipt.received_at),receipt.id,digest(x.incoming));
 for(const o of x.orders){
  const items=x.lines.filter(l=>l.order_id===o.id).map(l=>({...map(l.variant_id),quantity:l.quantity,price:l.unit_price,
   name:l.snapshot.name,size:l.snapshot.options.size,color:l.snapshot.options.mau}));
  const a=o.address;
  run("INSERT INTO orders(id,name,phone,address,items,total,status,created,idempotency,payload_hash,completed_at,inventory_released) VALUES(?,?,?,?,?,?,'completed',?,?,?,?,0)",
   o.id,a.recipient,a.phone,[a.street,a.ward,a.city].join(', '),JSON.stringify(items),Number(o.total),iso(o.placed_at),'next:'+o.id,digest({o,items}),iso(o.delivered_at));
  run("INSERT INTO order_metadata(order_id,payment_method,source,shipping_fee,subtotal,actor) VALUES(?,?,'next-fixture',?,?,?)",o.id,o.provider,o.delivery_fee,Number(o.subtotal),actor);
  run("INSERT INTO shipments(order_id,state,tracking_code,updated) VALUES(?,'delivered',?,?)",o.id,o.tracking,iso(o.delivered_at));
  const refunds=x.refunds.filter(r=>r.order_id===o.id);
  for(const f of refunds){
   const item=items.find(i=>i.variantId===map(f.variant_id).variantId);assert(item);
   const body=[{...item,receivedQuantity:f.received,restockQuantity:f.restocked}];
   run("INSERT INTO order_returns(id,order_id,status,items,reason,actor,created,received_at,idempotency,payload_hash,receive_key,receive_hash) VALUES(?,?,'received',?,?,?,?,?,?,?,?,?)",
    f.receipt,o.id,JSON.stringify(body),'Trả từng đợt',actor,iso(f.received_at),iso(f.received_at),f.receipt,digest(f),f.receipt,digest(body));
  }
  const cod=o.provider==='COD';
  run('INSERT INTO order_financials(order_id,cod_received,cod_received_at,refund_amount,refund_recorded_at,evidence_ref,recorded_by,updated) VALUES(?,?,?,?,?,?,?,?)',
   o.id,cod?Number(o.captured):null,cod?iso(o.delivered_at):null,Number(o.refunded),refunds.length?iso(refunds.at(-1).created_at):null,
   [o.reconciliation_ref,...refunds.map(x=>x.reference)].join('/'),actor,iso(refunds.at(-1)?.created_at??o.delivered_at));
 }
 for(const sku of x.skus){
  const variants=JSON.parse(first('SELECT variants FROM products WHERE id=?',sku.source).variants);
  const v=variants.find(v=>v.id===sku.external);assert.equal(v.stock,sku.stock);
  for(const m of x.moves.filter(m=>m.variant_id===sku.variantId&&m.quantity&&m.kind!=='OPENING')){
   v.stock+=m.quantity;assert.equal(v.stock,m.physical_balance);
   run('INSERT INTO inventory_ledger(product_id,variant_id,delta,balance,source,reference,reason,actor,idempotency,created) VALUES(?,?,?,?,?,?,?,?,?,?)',
    sku.source,sku.external,m.quantity,v.stock,m.kind.toLowerCase(),m.source_id,'Next fixture',actor,'cluster:'+m.id,iso(m.occurred_at));
  }
  run('UPDATE products SET variants=?,revision=revision+1 WHERE id=?',JSON.stringify(variants),sku.source);
 }
 db.exec('CREATE TABLE lab_cluster_documents(id TEXT PRIMARY KEY,body TEXT NOT NULL,digest TEXT NOT NULL) STRICT');
 for(const [key,data] of Object.entries(x))run('INSERT INTO lab_cluster_documents VALUES(?,?,?)',key,JSON.stringify(data),digest(data));
}
export function verifyCluster(db,x){
 const first=(sql,...args)=>db.prepare(sql).get(...args);
 for(const [key,data] of Object.entries(x)){
  const row=first('SELECT * FROM lab_cluster_documents WHERE id=?',key);
  assert.equal(row.digest,digest(data));assert.equal(digest(JSON.parse(row.body)),row.digest);
 }
 for(const o of x.orders){
  const row=first('SELECT o.*,m.payment_method,m.shipping_fee,f.cod_received,f.refund_amount,s.tracking_code FROM orders o JOIN order_metadata m ON o.id=m.order_id JOIN order_financials f ON o.id=f.order_id JOIN shipments s ON s.order_id=o.id WHERE o.id=?',o.id);
  assert.equal(row.total,Number(o.total));assert.equal(row.payment_method,o.provider);assert.equal(row.shipping_fee,o.delivery_fee);
  assert.equal(row.cod_received,o.provider==='COD'?Number(o.captured):null);
  assert.equal(row.refund_amount,Number(o.refunded));assert.equal(row.tracking_code,o.tracking);
  const items=JSON.parse(row.items);assert.equal(items.length,2);
  for(const line of x.lines.filter(l=>l.order_id===o.id)){
   const sku=x.skus.find(s=>s.variantId===line.variant_id);
   const l=items.find(i=>i.productId===sku.source&&i.variantId===sku.external);
   assert.equal(l.price,line.unit_price);assert.equal(l.quantity,line.quantity);
  }
 }
 for(const f of x.refunds){
  const r=first("SELECT * FROM order_returns WHERE order_id=? AND id=? AND status='received'",f.order_id,f.receipt);
  const [item]=JSON.parse(r.items);
  assert.equal(item.receivedQuantity,f.received);assert.equal(item.restockQuantity,f.restocked);
 }
 for(const sku of x.skus){
  const variants=JSON.parse(first('SELECT variants FROM products WHERE id=?',sku.source).variants);
  assert.equal(variants.find(v=>v.id===sku.external).stock,x.balances.find(b=>b.id===sku.variantId).on_hand);
 }
}
