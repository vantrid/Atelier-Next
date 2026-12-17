// A disposable commerce database for committed contention and payment faults.
import assert from 'node:assert/strict';
import {Client} from 'pg';
import {realpathSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {makeRestoreTarget} from '../../scripts/backup.mjs';
import {migrate} from '../../scripts/migrate.mjs';
import {verifyBuild} from './build-proof.mjs';

const lab=realpathSync('.atelier/integration-lab');
assert.equal(lab,resolve(import.meta.dirname,'../../.atelier/integration-lab/m2/.atelier/integration-lab'));
assert.equal(process.env.ATELIER_AI_EGRESS,'disabled');
process.env.ATELIER_MODE='local';
const proof={build:verifyBuild(lab).sum};
const api=name=>import(pathToFileURL(join(lab,'next/apps/api/dist/commerce',name+'.js')));
const {saveAddress,updateCart,createQuote,checkout}=await api('checkout');
const {transition,commerceTick}=await api('orders');
const {vnPayMock}=await api('payment-adapters');
const {notice}=await api('payments');
const {merchant}=await api('policy');
const cfg=JSON.parse(readFileSync(join(lab,'next/.atelier/bridge/pg-config.json')));
const admin={user:'atelier_dev_migrator',host:'127.0.0.1',port:55480,database:'postgres',password:cfg.migrator};
const db=new Client(admin);
const first=async(c,sql,args)=>(await c.query(sql,args)).rows[0];
await db.connect();
try{
 assert.equal(realpathSync((await first(db,'SHOW data_directory')).data_directory),join(lab,'next/.atelier/bridge/pgdata'));
}finally{await db.end()}
const target=await makeRestoreTarget({migrationUrl:'postgresql://atelier_dev_migrator:'+encodeURIComponent(cfg.migrator)+'@127.0.0.1:55480/postgres'});
proof.database=new URL(target).pathname.slice(1);
assert.match(proof.database,/^atelier_restore_[0-9a-f]{12}$/);
await migrate(target);
const conn={...admin,database:proof.database};
const owner=new Client(conn);
await owner.connect();
try{
 const {id}=await first(owner,"INSERT INTO shops(slug,name,industry,ai_limit) VALUES('last-unit','Fixture','fashion',0) RETURNING id");
 await owner.query('INSERT INTO commerce_settings(tenant_id) VALUES($1)',[id]);
 const tx=async fn=>{
  const c=new Client({...conn,user:'atelier_app',password:cfg.runtime});
  await c.connect();
  try{
   await c.query('BEGIN');
   await c.query("SELECT set_config('atelier.tenant_id',$1,true)",[id]);
   const value=await fn(c);
   await c.query('COMMIT');return value;
  }finally{await c.end()}
 };
 const {customers,variantId}=await tx(async c=>{
  const customers=[];
  for(let i=0;i<2;i++){
   const buyer=await first(c,"INSERT INTO shop_users(tenant_id,name,email,role,password_hash) VALUES(current_tenant(),'Buyer',$1,'CUSTOMER','disabled') RETURNING id,role",['buyer'+i+'@example.test']);
   const address=await saveAddress(c,buyer.id,{recipient:'Khách thử',phone:'0900000000',street:'Địa chỉ thử',ward:'Phường Mẫu',city:'Thành phố Mẫu'});
   customers.push({...buyer,addressId:address.id});
  }
  const cat=await first(c,"INSERT INTO categories(tenant_id,name,slug) VALUES(current_tenant(),'Fixture','fixture') RETURNING id");
  const item=await first(c,"INSERT INTO products(tenant_id,category_id,name,description,sku,price,stock,status) VALUES(current_tenant(),$1,'Áo mẫu','Fixture','LAST-ONE',120000,1,'PUBLISHED') RETURNING id",[cat.id]);
  const variant=await first(c,'SELECT id FROM variants WHERE product_id=$1',[item.id]);
  return {customers,variantId:variant.id};
 });
 const quote=(buyer,payment)=>tx(async c=>{
  await updateCart(c,buyer.id,{variantId,quantity:1,mode:'set'});
  return createQuote(c,buyer.id,{addressId:buyer.addressId,payment,delivery:'MANUAL'});
 });
 const sell=(buyer,offer)=>tx(c=>checkout(c,buyer.id,{quoteId:offer.id,key:randomUUID()}));
 const balance=()=>tx(c=>first(c,'SELECT on_hand,reserved FROM variants WHERE id=$1',[variantId]));
 const offers=await Promise.all(customers.map(b=>quote(b,'COD')));
 const attempts=await Promise.allSettled(customers.map((b,i)=>sell(b,offers[i])));
 assert.equal(attempts.filter(r=>r.status==='fulfilled').length,1);
 assert.equal(attempts.find(r=>r.status==='rejected').reason.code,'OUT_OF_STOCK');
 const winner=attempts.findIndex(r=>r.status==='fulfilled');
 const order=attempts[winner].value;
 assert.deepEqual(await balance(),{on_hand:1,reserved:1});
 const cancel=()=>tx(c=>transition(c,order.id,{action:'CANCEL'},customers[winner]));
 await cancel();await assert.rejects(cancel(),e=>[403,409].includes(e.status));
 assert.deepEqual(await balance(),{on_hand:1,reserved:0});
 const buyer=customers[1-winner];
 const pay=async()=>sell(buyer,await quote(buyer,'VNPAY_MOCK'));
 const issue=(o,delta=0)=>tx(async c=>{
  const credential=await merchant(c);
  const {reference}=await first(c,'SELECT reference FROM order_payments WHERE order_id=$1',[o.id]);
  return vnPayMock.build(credential.merchant,reference,Number(o.total)+delta,'SUCCESS',credential.secret);
 });
 const delayed=await pay();
 const late=await issue(delayed);
 await owner.query("UPDATE orders SET hold_until=clock_timestamp()-interval '1 second' WHERE id=$1",[delayed.id]);
 await assert.rejects(tx(c=>notice(c,late)),e=>e.code==='PAYMENT_EXPIRED');
 await Promise.all([tx(commerceTick),tx(commerceTick)]);
 await tx(commerceTick);
 await assert.rejects(tx(c=>notice(c,late)),e=>e.status===409);
 assert.deepEqual(await balance(),{on_hand:1,reserved:0});
 const paid=await pay(),invalid=await issue(paid,1),receipt=await issue(paid);
 await assert.rejects(tx(c=>notice(c,invalid)),e=>e.code==='PAYMENT_AMOUNT');
 const replies=await Promise.all([tx(c=>notice(c,receipt)),tx(c=>notice(c,receipt))]);
 assert.deepEqual(replies.map(r=>r.replayed).sort(),[false,true]);
 const totals=await tx(c=>first(c,'SELECT sum(captured)::int as captured,(SELECT count(*)::int FROM payment_inbox) AS receipts FROM order_payments'));
 assert.deepEqual(totals,{captured:Number(paid.total),receipts:1});
 const moves=await tx(async c=>(await c.query('SELECT kind,held,held_balance,physical_balance FROM stock_moves WHERE variant_id=$1 ORDER BY occurred_at',[variantId])).rows);
 assert.equal(moves.filter(x=>x.held===-1).length,2);
 assert.equal(moves.filter(x=>x.held===1).length,3);
 assert(moves.every(x=>x.held_balance>=0&&x.held_balance<=x.physical_balance));
 assert.deepEqual(await balance(),{on_hand:1,reserved:1});
 Object.assign(proof,{buyers:2,won:1,rejected:'OUT_OF_STOCK',cancelled:1,expired:1,late:409,wrongAmount:409,duplicate:1,totals,moves});
 const file=join(lab,'last-unit-'+Date.now()+'.json');
 writeFileSync(file,JSON.stringify(proof,null,2),{flag:'wx'});
 console.log(file);
}finally{await owner.end()}
