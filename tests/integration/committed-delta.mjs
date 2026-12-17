import {Client} from 'pg';
import {readFileSync,writeFileSync} from 'node:fs';
import {randomUUID,randomBytes} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
process.env.ATELIER_AI_EGRESS='disabled';
process.env.ATELIER_MODE='local';
process.env.ATELIER_DOMAIN_DNS='disabled';
delete process.env.GROQ_API_KEY;
const lab=resolve('.atelier/integration-lab');
const app=path=>import(pathToFileURL(resolve(lab,'next/apps/api/dist',path+'.js')));
const {catalog}=await app('integration/driver');
const {checkout,saveAddress,updateCart,createQuote,recoverOrder}=await app('commerce/checkout');
const {transition}=await app('commerce/orders');
const {requestReturn,actReturn}=await app('commerce/returns');
const {supplier,createPurchase,receive}=await app('commerce/inventory');
import {realpathSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {makeRestoreTarget} from '../../scripts/backup.mjs';
import {migrate} from '../../scripts/migrate.mjs';
import {fileURLToPath} from 'node:url';

// Drill on a disposable database. No commands go to either commerce writer.
const expected=fileURLToPath(new URL('../../.atelier/integration-lab/m2/.atelier/integration-lab',import.meta.url));
assert.equal(realpathSync(lab),expected);
const cfg=JSON.parse(readFileSync(resolve(lab,'next/.atelier/bridge/pg-config.json')));
const conn={host:'127.0.0.1',port:55480,user:'atelier_dev_migrator',password:cfg.migrator,database:'postgres'};
let db=new Client(conn);
const q=async(sql,args)=>(await db.query(sql,args)).rows;
const first=async(...args)=>(await q(...args))[0];
const results={build:JSON.parse(readFileSync(resolve(lab,'build.json'))).sum};
const mark=(key,data)=>{results[key]=data};
await db.connect();
try {
 assert.equal(realpathSync((await first('SHOW data_directory')).data_directory),resolve(lab,'next/.atelier/bridge/pgdata'));
 const row=await first("SELECT digest,snapshot FROM site_links JOIN shops ON tenant_id=shops.id WHERE slug='shop-lab' AND state='READ_ONLY'");
 const snapshot=catalog.parse(row.snapshot);
 mark('snapshot',row.digest);
 await db.end();
 const migrationUrl='postgresql://atelier_dev_migrator:'+encodeURIComponent(cfg.migrator)+'@127.0.0.1:55480/postgres';
 const target=await makeRestoreTarget({migrationUrl});
 const database=new URL(target).pathname.slice(1);
 assert.match(database,/^atelier_restore_[a-f0-9]{12}$/);
 mark('database',database);
 const p=snapshot.items[0],v=p.variants[0];
 const {prepareSource}=await import('./checkout-browser.mjs');
 const source=await prepareSource({lab,database,p,v,mark});
 const cluster=process.argv.includes('--cluster');
 const extended=process.argv.includes('--professional'),planCode=extended?'professional':'business';
 await migrate(target);
 db=new Client({...conn,database});
 await db.connect();
 const shop=await first("INSERT INTO shops(slug,name,industry,ai_limit) VALUES('drill','Drill','fashion',0) RETURNING id");
 await q("INSERT INTO commerce_settings(tenant_id) VALUES($1) ON CONFLICT DO NOTHING",[shop.id]);
 const staff={email:'packing@example.invalid',password:randomUUID()};
 if(cluster){
  const {install}=await import('./cluster-fence.mjs');
  await install({db,tenant:shop.id,database,history:source.history,mark});
  conn.options='-c atelier.drill_epoch=2';
  await q("SELECT set_config('atelier.drill_epoch','2',false)");
  await q('BEGIN');
  await q("SELECT set_config('atelier.tenant_id',$1,true)",[shop.id]);
  const plan=await first("SELECT v.id FROM saas_plan_versions v JOIN saas_plans p ON p.id=v.plan_id WHERE p.code=$1 ORDER BY v.version DESC LIMIT 1",[planCode]);
  await (await app('saas/service')).startSubscription(db,plan.id,randomUUID(),14);
  await q('COMMIT');
  staff.tenant=shop.id;
  staff.checkExit=async()=>{
   const admin=new Client({...conn,database});await admin.connect();
   try{
    await admin.query('BEGIN');
    await assert.rejects(admin.query("UPDATE drill_gate SET state='FROZEN',epoch=3 WHERE state='NEXT'"),/UNSETTLED_COMMERCE/);
   }finally{await admin.end()}
  };
  staff.buyers=[];
 }
 if(process.argv.includes('--browser')){
  const {hashPassword}=await app('auth');
  if(cluster)for(let i=0;i<2;i++){
   const email='buyer'+i+'@example.invalid',password=randomUUID();
   const person=await first("INSERT INTO shop_users(tenant_id,role,name,email,password_hash) VALUES($1,'CUSTOMER','Người mua thử',$2,$3) RETURNING id",[shop.id,email,await hashPassword(password)]);
   staff.buyers.push({email,password,id:person.id});
  }
  await q("INSERT INTO domains(host,tenant_id,verification) VALUES('drill.localhost',$1,'LOCAL')",[shop.id]);
  await q("INSERT INTO brands(tenant_id,name,logo,eyebrow,headline,description,theme,layout,accent) VALUES($1,'Atelier Fashion','ATELIER','THỬ NGHIỆM','Thời trang','Cửa hàng thử','ink','split','#334239')",[shop.id]);
  await q("INSERT INTO shop_themes(tenant_id) VALUES($1)",[shop.id]);
  const person=await first("INSERT INTO shop_users(tenant_id,role,name,email,password_hash,grants) VALUES($1,'STAFF','Nhân viên mẫu',$2,$3,'{ORDERS}') RETURNING id",[shop.id,staff.email,await hashPassword(staff.password)]);
  staff.id=person.id;
  for(const grant of ['INVENTORY','HANDOFF']){
   const email=grant.toLowerCase()+'@example.invalid',password=randomUUID();
   const member=await first(`INSERT INTO shop_users(tenant_id,role,name,email,password_hash,grants)
    VALUES($1,'STAFF',$2,$3,$4,$5) RETURNING id`,[shop.id,grant,email,await hashPassword(password),[grant]]);
   staff[grant]={email,password,id:member.id};
  }
  staff.owner={email:'owner@example.invalid',password:randomUUID()};
  staff.ownerHash=await hashPassword(staff.owner.password);
 }
 for(const role of ['OWNER','CUSTOMER']){
  await q('INSERT INTO shop_users(tenant_id,role,name,email,password_hash) VALUES($1,$2,$2,$3,$4)',[shop.id,role,role.toLowerCase()+'@example.invalid',role==='OWNER'&&staff.ownerHash||randomUUID()]);
 }
 const restart=async()=>{
  await db.end();
  db=new Client({...conn,user:'atelier_app',password:cfg.runtime,database});
  await db.connect();
  await q('BEGIN');
  await q("SELECT set_config('atelier.tenant_id',$1,true)",[shop.id]);
  assert.equal((await first('SELECT current_user')).current_user,'atelier_app');
 };
 await restart();
 const count=async()=>first('SELECT (SELECT count(*) FROM orders) orders,(SELECT count(*) FROM products) products,(SELECT count(*) FROM refunds) refunds');
 const initial=await count();
 assert.equal(initial.products,'0');
 const actors=await q('SELECT id,name,role,email,grants FROM shop_users');
 const owner=actors.find(x=>x.role==='OWNER'),buyer=actors.find(x=>x.email==='customer@example.invalid');
 const cat=await first("INSERT INTO categories(tenant_id,name,slug) VALUES(current_tenant(),$1,'fixture') RETURNING id",[p.category]);
 const item=await first("INSERT INTO products(tenant_id,category_id,name,description,sku,price,stock,status) VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,'PUBLISHED') RETURNING id",[cat.id,p.name,p.description,p.sku,p.price,v.stock]);
 const variantId=(await first('SELECT id FROM variants WHERE product_id=$1',[item.id])).id;
 if(cluster){
  const {admitHistory}=await import('./cluster-fence.mjs');
  await admitHistory(db,source.history,owner,mark);
  const sqlite=new DatabaseSync(source.file,{readOnly:true});
  try{
   const candidates=sqlite.prepare("SELECT id,sku,name,variants,price FROM products WHERE active=1 AND id NOT IN (?,?) AND json_array_length(variants)>=2 ORDER BY sku LIMIT 2").all(p.id,source.history.product);
   assert.equal(candidates.length,2);
   staff.skus=[];
   for(const product of candidates){
    const variants=JSON.parse(product.variants);
    for(const original of variants.slice(0,2)){
     const sku=product.sku+'-'+original.size+'-'+staff.skus.length;
     const target=await first("INSERT INTO products(tenant_id,category_id,name,description,sku,price,stock,status) VALUES(current_tenant(),$1,$2,'Fixture',$3,$4,$5,'PUBLISHED') RETURNING id",[cat.id,product.name,sku,product.price,original.stock]);
     const linked=await first('UPDATE variants SET options=$1 WHERE product_id=$2 RETURNING id',[JSON.stringify({size:original.size,mau:original.color}),target.id]);
     await q('INSERT INTO drill_skus VALUES(current_tenant(),$1,$2,$3)',[product.id,original.id,linked.id]);
     staff.skus.push({source:product.id,external:original.id,variantId:linked.id,price:product.price,stock:original.stock,sku});
    }
   }
  }finally{sqlite.close()}
  mark('skuMap',staff.skus);
  await q('INSERT INTO drill_skus VALUES(current_tenant(),$1,$2,$3)',[p.id,v.id,variantId]);
  // Isolated quote-only catalog for the 40-line limit. Never post these as Fashion sales.
  staff.boundary=await q(`WITH made AS (
   INSERT INTO products(tenant_id,category_id,name,description,sku,price,stock,status)
   SELECT current_tenant(),$1,'Fixture '||n,'Quote only','LIMIT-'||n,10000+n,1,'PUBLISHED'
   FROM generate_series(1,40) n RETURNING id
  ) SELECT id FROM made`,[cat.id]);
  staff.boundary=await q(`INSERT INTO drill_skus
   SELECT current_tenant(),gen_random_uuid(),gen_random_uuid()::text,id FROM variants
   WHERE product_id=ANY($1::uuid[]) RETURNING source_product AS "productId",source_variant AS "variantId",1 AS quantity`,
   [staff.boundary.map(x=>x.id)]);
  assert.equal(staff.boundary.length,40);
 }
 await q('UPDATE variants SET options=$1 WHERE id=$2',[JSON.stringify({size:v.size,mau:v.color}),variantId]);
 const balance=async()=>first('SELECT on_hand,reserved FROM variants WHERE id=$1',[variantId]);
 const vendor=await supplier(db,{name:'Kho mẫu',contact:'Bộ phận thử',note:'Dữ liệu mẫu',email:null,active:true});
 const purchase=await createPurchase(db,{supplierId:vendor.id,note:'Phiếu mẫu',lines:[{variantId,quantity:2,unitCost:10000}]},owner.id);
 const receipt={key:randomUUID(),extraCost:0,note:'Nhận mẫu',lines:[{variantId,accepted:1,rejected:1}]};
 await receive(db,purchase.id,receipt,owner.id);
 await receive(db,purchase.id,receipt,owner.id);
 assert.deepEqual(await balance(),{on_hand:v.stock+1,reserved:0});
 mark('receiptReplay',await balance());
 const address=await saveAddress(db,buyer.id,{recipient:'Mẫu',phone:'0900000000',street:'Địa chỉ thử nghiệm',ward:'Phường Mẫu',city:'Thành phố Mẫu'});
 const create=async()=>{
  await updateCart(db,buyer.id,{variantId,quantity:1,mode:'set'});
  const quote=await createQuote(db,buyer.id,{addressId:address.id,payment:'COD',delivery:'MANUAL'});
  const request={quoteId:quote.id,key:randomUUID()};
  const order=await checkout(db,buyer.id,request);
  assert.equal((await checkout(db,buyer.id,request)).id,order.id);
  assert.equal((await recoverOrder(db,buyer.id,request.key)).id,order.id);
  assert.equal(Number(order.total),p.price+quote.fee);
  return order;
 };
 const cancelled=await create();
 assert.equal((await balance()).reserved,1);
 const release=async()=>{
  await transition(db,cancelled.id,{action:'CANCEL'},owner);
  assert.deepEqual(await balance(),{on_hand:v.stock+1,reserved:0});
 };
 // Use the held order to change actual availability while the second
 // customer's cart is open. Both price changes commit on this drill DB.
 if(staff.id)await q('UPDATE variants SET price=price+1000 WHERE id=$1',[variantId]);
 else await release();
 const reprice=async()=>{
  await restart();
  await release();
  await q('UPDATE variants SET price=$1 WHERE id=$2',[p.price,variantId]);
  await q('UPDATE products SET version=version+1 WHERE id=$1',[item.id]);
  await q('COMMIT');
 };
 const codReference='LAB-COD-001';
 async function finish(order,observe){
   await restart();
   assert.equal((await balance()).reserved,1);
   let current;
   if(staff.id){
    const events=await q('SELECT event,status FROM order_history WHERE order_id=$1 AND actor_id=$2 ORDER BY created_at',[order.id,staff.id]);
    assert.deepEqual(events.map(x=>x.event),['order.confirm','order.prepare','order.pack']);
    mark('orderHistory',{events,actor:'STAFF'});
   }
   for(const action of [...(staff.id?[]:['CONFIRM','PREPARE','PACK']),'DISPATCH','TRANSIT','DELIVER','COMPLETE']){
    current=await transition(db,order.id,{action,tracking:'FIXTURE001'},owner);
    if(observe&&action!=='COMPLETE'){
     // A separate HTTP read must see each committed step, including handover.
     await q('COMMIT');
     const [row]=await observe();
     assert.equal(row.status,{DISPATCH:'HANDED_OVER',TRANSIT:'IN_TRANSIT',DELIVER:'DELIVERED'}[action]);
     assert.equal(row.shipment,{DISPATCH:'DISPATCHED',TRANSIT:'IN_TRANSIT',DELIVER:'DELIVERED'}[action]);
     assert.equal(Number(row.captured),action==='DELIVER'?Number(order.total):0);
     await restart();
    }
   }
   if(observe){
    const events=await q(`SELECT event,status FROM order_history WHERE order_id=$1 AND actor_id=$2
     AND event IN ('order.dispatch','order.transit','order.deliver','order.complete') ORDER BY created_at`,[order.id,owner.id]);
    assert.deepEqual(events.map(r=>r.event),['order.dispatch','order.transit','order.deliver','order.complete']);
    mark('shippingHistory',{events,order:order.id,actor:'OWNER'});
   }
   assert.equal(Number(current.payment.captured),Number(order.total));
   assert.deepEqual(await balance(),{on_hand:v.stock,reserved:0});
   const reconcile={action:'RECONCILE',reference:codReference,reconcileAmount:Number(order.total)};
   await assert.rejects(transition(db,order.id,{...reconcile,reconcileAmount:Number(order.total)+1},owner),e=>e.status===409);
   await transition(db,order.id,reconcile,owner);await transition(db,order.id,reconcile,owner);
   const entries=await first("SELECT count(*)::int n FROM order_history WHERE order_id=$1 AND event='payment.reconciled'",[order.id]);
   assert.equal(entries.n,1);
   mark('codCheck',{invalid:409,recorded:entries.n,replayed:0});
   await q('COMMIT');
   await restart();
   mark('checkout',{total:order.total,fee:order.fee,price:p.price,captured:current.payment.captured});
   const c=await requestReturn(db,buyer.id,{orderId:order.id,reason:'Thử hoàn',lines:[{variantId,quantity:1}]});
   await actReturn(db,c.id,{action:'APPROVE',note:'Duyệt thử'},owner);
   await actReturn(db,c.id,{action:'RECEIVE',lines:[{variantId,received:1,restocked:1}],note:'Nhận lại'},owner);
   const refund={action:'REFUND',amount:p.price,key:randomUUID(),reference:'LAB-REF-001',note:'Hoàn thử'};
   await assert.rejects(actReturn(db,c.id,{...refund,amount:Number(order.total)+1},owner));
   await actReturn(db,c.id,refund,owner);await actReturn(db,c.id,refund,owner);
   assert.equal((await first('SELECT count(*) n FROM refunds WHERE order_id=$1',[order.id])).n,'1');
   assert.equal((await count()).refunds,cluster?'3':'1');
   assert.deepEqual(await balance(),{on_hand:v.stock+1,reserved:0});
   mark('refund',{amount:p.price,...await balance()});
   await q('COMMIT');
   await restart();
 }
 let order;
 if(process.argv.includes('--browser')){
  await q('COMMIT');
  const {runCheckout}=await import('./checkout-browser.mjs');
  order=await runCheckout({lab,database,source,conn:{...conn,user:'atelier_app',password:cfg.runtime},tenant:shop.id,
    buyer:buyer.id,variantId,p,v,actions:{saveAddress,updateCart,createQuote,checkout,recoverOrder},staff,mark,finish,reprice});
 }else{
  order=await create();await q('COMMIT');await finish(order);
 }
 await q('COMMIT');
 if(cluster){
  // Separate ephemeral agent session on the six committed orders. No grant
  // or approval from this UI drill may leak into the reverse delta.
  await restart();
  const committed=await count();
  assert.deepEqual([committed.orders,committed.refunds],['6','3']);
  assert.equal((await first('SELECT buyer_id FROM orders WHERE id=$1',[order.id])).buyer_id,buyer.id);
  const active=actors.filter(a=>a.role!=='STAFF'||a.id===staff.id);
  const chatSubject=randomBytes(32).toString('hex');
  await (await import('./agent-workspace.mjs')).workspace({
   lab,db,q,first,buyer,actors:active,order,snapshot,p,v,item,variantId,id:shop.id,
   app,mark,cat,owner,results,storefront:true,combined:true,extended,
   chatCart:async input=>{
    const {guestBasket}=await app('integration/baskets');
    const partner=new Client({...conn,user:'atelier_app',password:cfg.runtime,database});
    await partner.connect();
    try{
     await partner.query('BEGIN');
     await partner.query("SELECT set_config('atelier.tenant_id',$1,true)",[shop.id]);
     const cart=input.checkout?await (await app('integration/chat-checkout')).chatCheckout(partner,
      {database,buyer:buyer.id,subject:chatSubject,conversation:input.conversation},input.checkout,input.body)
      :await guestBasket(partner,database,chatSubject,input);
     await partner.query('COMMIT');
     return cart;
    }finally{await partner.end()}
   }
  });
  await q('ROLLBACK');
  await restart();
  assert.deepEqual(await count(),{...committed,orders:'7'});
  const chat=results.chatCheckout;
  assert.equal((await recoverOrder(db,buyer.id,chat.quote)).id,chat.order);
  assert.equal((await balance()).reserved,1);
  await transition(db,chat.order,{action:'CANCEL'},buyer);
  assert.deepEqual(await balance(),{on_hand:v.stock+1,reserved:0});
  assert.deepEqual((await first('SELECT grants FROM shop_users WHERE id=$1',[staff.id])).grants,['ORDERS']);
  assert.equal((await first('SELECT count(*) n FROM ai_runs')).n,'0');
  mark('agentScope',{committed,plan:planCode,persistent:false});
  await q('COMMIT');
 }
 if(process.argv.includes('--quota')){
  const {race}=await import('./quota-race.mjs');
  mark('mockQuota',await race({conn:{...conn,user:'atelier_app',password:cfg.runtime},tenant:shop.id,database,actor:owner.id,app}));
 }
 // Terminal fence on this disposable database only. Drain concurrent writes
 // before taking the reverse delta, including writes via security definers.
 const admin=new Client({...conn,database});
 await admin.connect();
 try{
  assert.equal((await admin.query('SELECT current_database() d')).rows[0].d,database);
  assert.equal(realpathSync((await admin.query('SHOW data_directory')).rows[0].data_directory),resolve(lab,'next/.atelier/bridge/pgdata'));
  if(cluster)await (await import('./cluster-fence.mjs')).drain({admin,conn:{...conn,user:'atelier_app',password:cfg.runtime},tenant:shop.id,database,mark});
  await admin.query("BEGIN; SET LOCAL lock_timeout='5s'");
  const {rows:tables}=await admin.query("SELECT quote_ident(tablename) t FROM pg_tables WHERE schemaname='public' ORDER BY tablename");
  assert(tables.length>50);
  await admin.query('LOCK TABLE '+tables.map(x=>'public.'+x.t).join(',')+' IN ACCESS EXCLUSIVE MODE');
  await admin.query(`CREATE FUNCTION public.stop_drill_writes() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN RAISE EXCEPTION 'NEXT_FROZEN'; END $$`);
  for(const {t} of tables)await admin.query('CREATE TRIGGER stop_drill BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.'+t+
    ' FOR EACH STATEMENT EXECUTE FUNCTION public.stop_drill_writes()');
  await admin.query('COMMIT');
  mark('nextFence',{tables:tables.length,scope:database});
 }finally{await admin.end()}
 async function denyNext(){
  await restart();
  await assert.rejects(q('UPDATE variants SET price=price WHERE id=$1',[variantId]),/NEXT_FROZEN/);
  await q('ROLLBACK');
 }
 await denyNext();
 await restart();
 const orders=await q(`SELECT o.id,o.status,o.subtotal,o.delivery_fee,o.total,o.placed_at,o.delivered_at,p.captured,p.refunded,
  p.reconciliation_ref,p.reference,p.paid_at,p.reconciled_at,(SELECT merchant_code FROM commerce_settings) AS merchant_code,s.status AS shipment,s.tracking
  FROM orders o JOIN order_payments p ON p.tenant_id=o.tenant_id AND p.order_id=o.id
  LEFT JOIN shipments s ON s.tenant_id=o.tenant_id AND s.order_id=o.id WHERE o.buyer_id=$1 ORDER BY o.id`,[buyer.id]);
 const refunds=await q('SELECT id,order_id,return_id,amount,reference,created_at FROM refunds WHERE order_id=ANY($1::uuid[])',[orders.map(o=>o.id)]);
 const extra=cluster?await (await import('./cluster-delta.mjs')).collect({q,staff,mark}):null;
 assert.equal((await q('SELECT id FROM orders')).length,2+(extra?.orders.length??0));
 assert.equal((await q('SELECT id FROM refunds')).length,1+(extra?.refunds.length??0));
 const moves=await q('SELECT id,kind,quantity,held,source_id,physical_balance,held_balance,occurred_at FROM stock_moves WHERE variant_id=$1',[variantId]);
 const receipts=await q('SELECT r.id,r.received_at,l.accepted,l.rejected,l.unit_cost FROM purchase_receipts r JOIN receipt_lines l ON r.tenant_id=l.tenant_id AND r.id=l.receipt_id WHERE l.variant_id=$1',[variantId]);
 const returns=await q('SELECT r.id,r.order_id,r.state,r.created_at,r.received_at,l.quantity,l.received,l.restocked FROM return_cases r JOIN return_lines l ON l.tenant_id=r.tenant_id AND l.return_id=r.id WHERE l.variant_id=$1',[variantId]);
 assert.equal(orders.length,cluster?3:2);
 if(cluster)assert.equal(orders.find(x=>x.id===results.chatCheckout.order).status,'CANCELLED');
 assert.equal(orders.find(x=>x.id===cancelled.id).status,'CANCELLED');
 const paid=orders.find(x=>x.id===order.id);
 assert.equal(paid.status,'COMPLETED');
 assert.equal(paid.shipment,'DELIVERED');
 assert.equal(paid.reconciliation_ref,codReference);
 assert.equal(Number(paid.captured),Number(paid.total));
 assert.equal(Number(paid.refunded),p.price);
 assert.equal(refunds.length,1);
 assert.equal(refunds[0].order_id,paid.id);
 assert.equal(Number(refunds[0].amount),p.price);
 const stock=await balance();
 assert.deepEqual(stock,{on_hand:v.stock+1,reserved:0});
 const rows=[
  ...orders.map(o=>['order',o.id,o]),...refunds.map(r=>['refund',r.id,r]),
  ['balance',variantId,{...stock,sourceVariant:v.id,sourceProduct:p.id}]
 ];
 await q('COMMIT');
 // Staging only. Never open the storefront database or issue compensating charges.
 const path=resolve(lab,database+'.sqlite');
 let stage=new DatabaseSync(path);
 stage.exec('CREATE TABLE reverse_stage(kind TEXT, target TEXT, payload TEXT NOT NULL, PRIMARY KEY(kind,target)) STRICT');
 function apply(batch){
  stage.exec('BEGIN IMMEDIATE');
  let inserted=0;
  try{
   for(const [kind,key,payload] of batch){
    const value=JSON.stringify(payload);
    inserted+=stage.prepare('INSERT INTO reverse_stage VALUES(?,?,?) ON CONFLICT DO NOTHING').run(kind,key,value).changes;
    if(stage.prepare('SELECT payload FROM reverse_stage WHERE kind=? AND target=?').get(kind,key).payload!==value)throw Error('CONFLICT');
   }
   stage.exec('COMMIT');
   return inserted;
  }catch(e){stage.exec('ROLLBACK');throw e}
 }
 const expectedRows=cluster?5:4;
 assert.equal(apply(rows),expectedRows);
 stage.close();
 stage=new DatabaseSync(path);
 assert.equal(apply(rows),0);
 assert.throws(()=>apply([['balance','unexpected',stock],['balance',variantId,{on_hand:-1}]]),/CONFLICT/);
 assert.equal(stage.prepare('SELECT COUNT(*) n FROM reverse_stage').get().n,expectedRows);
 for(const [kind,key,expected] of rows){
  const data=stage.prepare('SELECT payload FROM reverse_stage WHERE kind=? AND target=?').get(kind,key);
  assert.deepEqual(JSON.parse(data.payload),JSON.parse(JSON.stringify(expected)));
 }
 stage.close();
 mark('staged',{rows,inserted:expectedRows,replayed:0,conflictingBatch:'rejected',appliedToFashion:false});
 if(process.argv.includes('--apply-copy')){
  const {restoreCopy}=await import('./restore-fashion.mjs');
  results.reverse=await restoreCopy({lab,database,source,orders,refunds,returns,receipts,moves,stock,p,v,variantId,supplierId:vendor.id,extra});
  await denyNext();
  mark('nextDeniedAfterReturn',true);
  results.staged.appliedToFashion=true;
 }
 writeFileSync(resolve(lab,database+'.json'),JSON.stringify(results,null,2));
 console.log(database,results.reverse?'RECONCILED ON COPY':'COMMITTED + REOPEN + REVERSE STAGING ONLY');
}finally{await db.end()}
