// Reconcile only the pre-approved copies from the legacy and committed-delta drills.
import {DatabaseSync} from 'node:sqlite';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {realpathSync,readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import assert from 'node:assert/strict';

const [legacy,restore]=process.argv.slice(2);
const unified=legacy==='--unified';
if(!unified)assert.match(legacy,/^legacy-[a-zA-Z0-9_-]{6}$/);
assert.match(restore,/^atelier_restore_[0-9a-f]{12}$/);
const root=resolve(import.meta.dirname,'../../.atelier/integration-lab');
const path=p=>{const s=join(root,p);assert.equal(realpathSync(s),s);return s};
const digest=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(readFileSync(path(p)));
const c=read('m2/.atelier/integration-lab/'+restore+'.json'),k=unified?null:read(legacy+'/evidence.json');
if(unified){
 assert.equal(c.unified.orders,c.chatCheckout?15:c.exceptions?14:c.delta?12:10);
 assert(c.unified.sameFile&&c.nextDeniedAfterReturn&&c.reverse.writerTransferred);
 assert.equal(c.unified.legacy.length,8);
}else assert.equal(k.build,c.build);
assert.equal(c.reverse.database,restore);
if(c.reverse.writerTransferred){
 assert(c.reverse.sameSource&&c.nextDeniedAfterReturn&&c.reverse.failedImportStayedFrozen);
 assert.equal(c.nextFence.scope,restore);assert.equal(c.sourceFence.scope,restore);
}else assert.equal(c.reverse.writerTransferred,false);
if(k)assert.equal(k.writerTransferred,false);
const inputs=[...(k?[legacy+'/shop.sqlite']:[]),'gate47/'+restore+(c.reverse.writerTransferred?'-checkout':'')+'/integration-lab/fashion/work/bridge/shop.sqlite'];
const result={build:c.build,fixture:digest(JSON.stringify(inputs.map(n=>digest(readFileSync(path(n)))))),reports:[]};
function reconcile(events,current){
 const lines=new Map(),seen=new Set();
 for(const {product_id,variant_id,idempotency,source,delta,balance} of events){
  const key=product_id+'/'+variant_id;
  assert(!seen.has(idempotency),'DUPLICATE');
  seen.add(idempotency);
  const snap=source==='sample_snapshot'||source==='upgrade_snapshot';
  if(snap){assert.equal(delta,0);assert(!lines.has(key),'DUPLICATE_SNAPSHOT')}
  const line=lines.get(key)??{opening:snap?balance:0,delta:0};
  assert(Number.isSafeInteger(delta)&&Number.isSafeInteger(balance)&&balance>=0);
  line.delta+=delta;
  assert.equal(line.opening+line.delta,balance,'LEDGER');
  line.closing=balance;
  lines.set(key,line);
 }
 const active=new Set();
 for(const {product,variant,stock} of current){
  const key=product+'/'+variant;
  assert(!active.has(key),'DUPLICATE_SKU');
  active.add(key);
  assert.equal(lines.get(key)?.closing,stock,'STOCK');
 }
 for(const [key,line] of lines)if(!active.has(key))assert.equal(line.closing,0,'RETIRED');
 return [...lines].map(([key,line])=>({skuKey:digest(key),...line,retired:!active.has(key)}));
}
const owners=new Map();
for(const [i,input] of inputs.entries()){
 const db=new DatabaseSync(path(input),{readOnly:true});
 try{
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  const events=db.prepare('SELECT * FROM inventory_ledger ORDER BY rowid').all();
  const variants=db.prepare("SELECT p.id product,json_extract(i.value,'$.id') variant,json_extract(i.value,'$.stock') stock FROM products p,json_each(p.variants) i").all();
  const lines=reconcile(events,variants);
  assert.throws(()=>reconcile([...events,events[0]],variants),/DUPLICATE/);
  assert.throws(()=>reconcile(events,[{...variants[0],stock:variants[0].stock+1},...variants.slice(1)]),/STOCK/);
  assert.throws(()=>reconcile([...events.slice(0,-1),{...events.at(-1),delta:events.at(-1).delta+1}],variants),/LEDGER/);
  const docs=db.prepare("SELECT id,items,total,coalesce(m.shipping_fee,0) fee,f.cod_received,f.refund_amount,f.cogs,f.expense FROM orders o LEFT JOIN order_metadata m ON o.id=m.order_id LEFT JOIN order_financials f ON o.id=f.order_id").all();
  assert.equal(docs.length,unified?c.unified.orders:i?c.reverse.orders:k.initial.length);
  const totals={codRecorded:0,refunds:0,deliveryFees:0,unknown:0,cogs:null,expenses:null,profit:null,saasIncluded:false};
  const entries=[];
  const keys=new Set(variants.map(x=>x.product+'/'+x.variant));
  for(const d of docs){
   const local=unified?c.unified.legacy.find(x=>x.id===d.id):null;
   const fromNext=unified?!local:Boolean(i);
   const owner=fromNext?'NEXT':'FASHION';
   assert(!owners.has(d.id),'Overlapping sources');
   owners.set(d.id,owner);
   const original=fromNext?(c.staged.rows.find(([kind,key])=>kind==='order'&&key===d.id)?.[2]??c.delta?.orders.find(o=>o.id===d.id)):local??k.final.find(o=>o.id===d.id);
   assert(original);
   if(fromNext){
    if(original.provider==='VNPAY_MOCK'&&original.status==='CANCELLED'){
     assert.equal(d.cod_received,null);assert.equal(Number(original.captured),0);
     assert.equal(JSON.parse(db.prepare('SELECT note FROM order_metadata WHERE order_id=?').get(d.id).note).outcome,'FAILURE');
    }else if(original.provider==='VNPAY_MOCK'){
     assert.equal(d.cod_received,null);assert.equal(Number(original.captured),d.total);
     totals.prepaidNext=(totals.prepaidNext??0)+d.total;
     assert.equal(db.prepare('SELECT payment_method FROM order_metadata WHERE order_id=?').get(d.id).payment_method,'VNPAY_MOCK');
    }else assert.equal(Number(original.captured),d.cod_received??0);
    assert.equal(Number(original.refunded),d.refund_amount??0);
   }else{
    assert.equal(original.owner,owner);
    assert.equal(original.collected,d.cod_received??0);
   }
   if(original.settlement==='UNKNOWN'){
    assert.equal(d.cod_received,null);assert.equal(d.refund_amount,null);
    totals.unknown++;
   }
   assert.equal(d.cogs,null);assert.equal(d.expense,null);
   totals.codRecorded+=d.cod_received??0;
   totals.refunds+=d.refund_amount??0;
   if(d.cod_received||(original.provider==='VNPAY_MOCK'&&original.status==='COMPLETED'))totals.deliveryFees+=d.fee;
   entries.push({origin:owner,idHash:digest(d.id),recorded:d.cod_received,refunded:d.refund_amount,settlement:original.settlement??original.status});
   const items=JSON.parse(d.items);
   assert(items.length);
   for(const x of items)assert(keys.has(x.productId+'/'+x.variantId));
   assert.equal(items.reduce((sum,x)=>sum+x.price*x.quantity,d.fee),d.total);
   assert((d.refund_amount??0)<=(d.cod_received??0));
   if(fromNext&&d.id===c.reverse.paid){
    assert.equal(d.cod_received,c.reverse.cod);
    assert.equal(d.refund_amount,c.reverse.refunded);
    assert.equal(d.fee,c.reverse.deliveryFee);
   }
  }
  assert.equal(totals.codRecorded,unified?c.unified.cod:i?c.reverse.cod:k.totals.cod);
  assert.equal(totals.refunds,unified?c.unified.refunded:i?c.reverse.refunded:k.totals.refunds);
  assert.equal(totals.unknown,unified||i?0:1);
  if(unified){
   const periods=new Map();
   for(const row of db.prepare('SELECT order_id,cod_received,cod_received_at,refund_amount,refund_recorded_at FROM order_financials').all()){
    for(const [field,stamp] of [['cod_received','cod_received_at'],['refund_amount','refund_recorded_at']]){
     if(!row[field])continue;
     const instant=new Date(row[stamp]);
     assert(Number.isFinite(instant.getTime()));
     const period=instant.toISOString().slice(0,7)+'/'+owners.get(row.order_id);
     const group=periods.get(period)??{cod_received:0,refund_amount:0};
     group[field]+=row[field];
     periods.set(period,group);
    }
   }
   for(const [field,expected] of [['cod_received',totals.codRecorded],['refund_amount',totals.refunds]])
    assert.equal([...periods.values()].reduce((a,r)=>a+r[field],0),expected);
   assert.equal(entries.filter(x=>x.origin==='NEXT').length,c.reverse.orders);
   assert.equal(totals.deliveryFees,c.reverse.deliveryFee+(c.delta?.orders.filter(o=>o.status==='COMPLETED').reduce((n,x)=>n+x.delivery_fee,0)??0));
   if(c.delta){
    assert.equal(totals.prepaidNext,c.delta.prepaid);
    const bySource=db.prepare("SELECT payment_method,COUNT(*) n,SUM(subtotal) goods,SUM(shipping_fee) fees FROM order_metadata WHERE source='next-fixture' GROUP BY payment_method ORDER BY payment_method").all();
    assert.equal(bySource.reduce((n,x)=>n+x.n,0),c.chatCheckout?7:c.exceptions?6:4);
    if(c.exceptions){
     const paid=db.prepare("SELECT * FROM order_payment_receipts WHERE method='VNPAY_MOCK'").all();
     assert.equal(paid.length,1);assert.equal(paid[0].amount,totals.prepaidNext);
     assert.match(paid[0].payload_hash,/^[a-f0-9]{64}$/);
     const stamp=paid[0].paid_at.slice(0,7)+'/NEXT';
     const group=periods.get(stamp)??{cod_received:0,refund_amount:0};group.prepaid=paid[0].amount;periods.set(stamp,group);
     const refunds=db.prepare('SELECT count(*) n,sum(amount) amount FROM order_refund_receipts').get();
     assert.equal(refunds.n,3);assert.equal(refunds.amount,c.reverse.refunded+c.delta.refunded);
     result.native={payments:db.prepare('SELECT count(*) n FROM order_payment_receipts').get().n,refunds:refunds.n,prepaid:paid[0].amount};
     assert.equal(result.native.payments,3);
    }
    result.documentValues=bySource;
    result.inventory={opening:lines.reduce((n,x)=>n+x.opening,0),closing:lines.reduce((n,x)=>n+x.closing,0),net:lines.reduce((n,x)=>n+x.delta,0)};
    assert.equal(result.inventory.opening+result.inventory.net,result.inventory.closing);
   }
   result.recordedUTC=Object.fromEntries(periods);
   result.unpriced=['openingCash','bankSettlement','serviceFees','cogs','expenses','recognizedRevenue','profit'];
   result.prepaidSeparate=c.unified.prepaid;
   assert.equal(db.prepare('SELECT state FROM lab_transfer').get().state,'RETURNED');
  }
  result.reports.push({source:unified?'UNIFIED':i?'REVERSE':'HISTORY',events:events.length,variants:variants.length,documents:docs.length,lines,entries,totals});
 }finally{db.close()}
}
const {initial,available}=c.browser;
assert.equal(initial,c.receiptReplay.on_hand);
assert.equal(c.receiptReplay.reserved,0);
assert.equal(available,initial-1);
assert.equal(c.reflected.available,c.refund.on_hand-c.refund.reserved);
assert.equal(c.reflected.available,c.reverse.ending);
result.next={onHand:initial,reservedAtCheckout:initial-available,available,returned:c.reflected.available};
result.rejected=['duplicate','changed stock','changed movement'];
const folder=mkdtempSync(join(root,'ledger-'));
writeFileSync(join(folder,'evidence.json'),JSON.stringify(result,null,2),{flag:'wx'});
console.log(folder,result.reports.map(({lines,...r})=>({...r,checked:lines.length})));
