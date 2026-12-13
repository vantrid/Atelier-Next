import { randomUUID } from 'node:crypto';
import type { Address, AddressInput, CartLine, CartView, Input, Quote, checkoutInput, quoteInput, cartInput } from '@atelier/contracts';
import { one,type Tx } from '../db.js';
import { conflict, Failure, missing } from '../errors.js';
import { lockStock,move } from './inventory.js';
import { event,settings,theme } from './policy.js';
import { order,history } from './orders.js';
import { shippingFee } from './shipping.js';
import { PAYMENT_ADAPTERS } from './payment-adapters.js';
import {requireSales} from '../saas/service.js';

export async function addresses(db:Tx,buyer:string) {
  return (await db.query<Address>(
    'SELECT id,recipient,phone,street,ward,city FROM customer_addresses WHERE buyer_id=$1 ORDER BY created_at DESC LIMIT 30',[buyer])).rows;
}
export async function saveAddress(db:Tx,buyer:string,input:AddressInput,id?:string) {
  const values=[buyer,input.recipient,input.phone,input.street,input.ward,input.city];
  const row=id ? await one<Address>(db,
    `UPDATE customer_addresses SET recipient=$2,phone=$3,street=$4,ward=$5,city=$6
       WHERE buyer_id=$1 AND id=$7 RETURNING id,recipient,phone,street,ward,city`,[...values,id])
    : await one<Address>(db,
      `INSERT INTO customer_addresses(tenant_id,buyer_id,recipient,phone,street,ward,city)
       VALUES(current_tenant(),$1,$2,$3,$4,$5,$6) RETURNING id,recipient,phone,street,ward,city`,values);
  if(!row) throw missing();
  return row;
}
export async function removeAddress(db:Tx,buyer:string,id:string) {
  const change=await db.query('DELETE FROM customer_addresses WHERE buyer_id=$1 AND id=$2',[buyer,id]);
  if(!change.rowCount) throw missing();
  return {removed:true};
}
async function lockCart(db:Tx,buyer:string) {
  await db.query('INSERT INTO carts(tenant_id,buyer_id) VALUES(current_tenant(),$1) ON CONFLICT DO NOTHING',[buyer]);
  await db.query('SELECT revision FROM carts WHERE buyer_id=$1 FOR UPDATE',[buyer]);
}
export async function cart(db:Tx,buyer:string):Promise<CartView> {
  const head=await one<{version:number}>(db,'SELECT revision AS version FROM carts WHERE buyer_id=$1',[buyer]);
  if(!head) return {version:0,lines:[],subtotal:0};
  const policy=await theme(db,'other');
  const rules=new Map(policy.returnRules.map(rule=>[rule.categoryId,rule.days]));
  const rows=(await db.query<Omit<CartLine,'returnDays'>&{categoryId:string}>(`SELECT v.id,v.sku,v.options,v.price,v.active,
    coalesce(v.asset_key,p.asset_key) AS "assetKey",v.on_hand-v.reserved AS available,p.name,p.id AS "productId",
    p.category_id AS "categoryId",c.quantity,c.seen_price AS "savedPrice",(c.quantity::bigint*v.price)::text AS "lineTotal",
    (v.active AND p.status='PUBLISHED') AS sellable
    FROM cart_lines c JOIN variants v ON v.tenant_id=c.tenant_id AND v.id=c.variant_id
    JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id
    WHERE c.buyer_id=$1 ORDER BY v.id`,[buyer])).rows;
  const lines=rows.map(({categoryId,...line})=>({...line,lineTotal:Number(line.lineTotal),returnDays:rules.get(categoryId)??policy.returnDays}));
  return {version:head.version,lines,subtotal:lines.reduce((sum,line)=>sum+line.lineTotal,0)};
}
export async function updateCart(db:Tx,buyer:string,input:Input<typeof cartInput>) {
  await lockCart(db,buyer);
  let quantity=input.quantity;
  if(quantity && input.mode==='add') {
    const existing=await one<{quantity:number}>(db,'SELECT quantity FROM cart_lines WHERE buyer_id=$1 AND variant_id=$2',[buyer,input.variantId]);
    quantity+=existing?.quantity??0;
  }
  if(!quantity) {
    const removed=await db.query('DELETE FROM cart_lines WHERE buyer_id=$1 AND variant_id=$2',[buyer,input.variantId]);
    if(!removed.rowCount) return cart(db,buyer);
  } else {
    const variant=await one<{price:number;available:number}>(db,
      `SELECT v.price,v.on_hand-v.reserved AS available FROM variants v JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id
        WHERE v.id=$1 AND v.active AND p.status='PUBLISHED'`,[input.variantId]);
    if(!variant) throw missing();
    if(quantity>99||quantity>variant.available) throw new Failure(409,'OUT_OF_STOCK','Số lượng vượt mức có thể bán.');
    const updated=await db.query(`INSERT INTO cart_lines(tenant_id,buyer_id,variant_id,quantity,seen_price)
      SELECT current_tenant(),$1,$2,$3,$4 WHERE EXISTS(SELECT 1 FROM cart_lines WHERE buyer_id=$1 AND variant_id=$2)
        OR (SELECT count(*) FROM cart_lines WHERE buyer_id=$1)<40
      ON CONFLICT(tenant_id,buyer_id,variant_id) DO UPDATE SET quantity=excluded.quantity,seen_price=excluded.seen_price`,
      [buyer,input.variantId,quantity,variant.price]);
    if(!updated.rowCount) throw conflict('Giỏ hàng hỗ trợ tối đa 40 dòng sản phẩm.');
  }
  await db.query('UPDATE carts SET revision=revision+1 WHERE buyer_id=$1',[buyer]);
  return cart(db,buyer);
}
function assertCart(view:CartView) {
  if(!view.lines.length) throw conflict('Giỏ hàng đang trống.');
  if(view.lines.some(line=>!line.sellable||line.quantity>line.available))
    throw new Failure(409,'OUT_OF_STOCK','Giỏ hàng có biến thể ngừng bán hoặc đã thiếu tồn.');
}
export async function createQuote(db:Tx,buyer:string,input:Input<typeof quoteInput>):Promise<Quote> {
  await requireSales(db);
  await lockCart(db,buyer);
  const address=await one<AddressInput>(db,'SELECT recipient,phone,street,ward,city FROM customer_addresses WHERE id=$1 AND buyer_id=$2',
    [input.addressId,buyer]);
  if(!address) throw missing();
  const view=await cart(db,buyer);
  assertCart(view);
  const config=await settings(db,true);
  if(!PAYMENT_ADAPTERS[input.payment].enabled(config)) throw conflict('Phương thức thanh toán đã thay đổi. Vui lòng chọn lại.');
  const fee=shippingFee(config,input.delivery);
  const {refundFreight}=await theme(db,'other');
  const payload={address,cart:view,delivery:input.delivery,payment:input.payment,fee,total:view.subtotal+fee,currency:'VND' as const,refundFreight};
  const quote=await one<{id:string;expiresAt:string}>(db,
    `INSERT INTO checkout_quotes(tenant_id,buyer_id,cart_revision,payload,expires_at)
     VALUES(current_tenant(),$1,$2,$3,now()+interval '10 minutes') RETURNING id,expires_at AS "expiresAt"`,
    [buyer,view.version,JSON.stringify(payload)]);
  return {...payload,...quote!};
}
export async function recoverOrder(db:Tx,buyer:string,key:string) {
  const found=await one<{id:string}>(db,'SELECT id FROM orders WHERE buyer_id=$1 AND request_key=$2',[buyer,key]);
  if(!found) throw missing();
  return order(db,found.id,buyer);
}
function quoteMatches(a:CartView,b:CartView) {
  return a.version===b.version && a.subtotal===b.subtotal && a.lines.length===b.lines.length
    && a.lines.every((line,i)=>line.id===b.lines[i].id && line.price===b.lines[i].price && line.quantity===b.lines[i].quantity
      && line.returnDays===b.lines[i].returnDays && line.sku===b.lines[i].sku
      && JSON.stringify(line.options)===JSON.stringify(b.lines[i].options) && line.name===b.lines[i].name);
}
export async function checkout(db:Tx,buyer:string,input:Input<typeof checkoutInput>) {
  await lockCart(db,buyer);
  const previous=await one<{id:string;quoteId:string}>(db,
    'SELECT id,quote_id AS "quoteId" FROM orders WHERE buyer_id=$1 AND request_key=$2',[buyer,input.key]);
  if(previous) {
    if(previous.quoteId!==input.quoteId) throw conflict('Mã xác nhận đã được dùng cho một báo giá khác.');
    return order(db,previous.id,buyer);
  }
  await requireSales(db);
  const quote=await one<{payload:Omit<Quote,'id'|'expiresAt'>;valid:boolean}>(db,
    'SELECT payload,expires_at>clock_timestamp() AS valid FROM checkout_quotes WHERE id=$1 AND buyer_id=$2',[input.quoteId,buyer]);
  if(!quote) throw missing();
  if(!quote.valid) throw new Failure(409,'QUOTE_EXPIRED','Báo giá đã hết hạn. Hãy tính lại tổng đơn.');
  const saved=quote.payload;
  const config=await settings(db,true);
  const payment=PAYMENT_ADAPTERS[saved.payment];
  if(!payment.enabled(config)) throw conflict('Phương thức thanh toán đã thay đổi. Vui lòng chọn lại.');
  const fee=shippingFee(config,saved.delivery);
  await db.query('SELECT id FROM products WHERE id=ANY($1::uuid[]) ORDER BY id FOR SHARE',[saved.cart.lines.map(l=>l.productId)]);
  const locked=await lockStock(db,saved.cart.lines.map(line=>line.id));
  const latest=await cart(db,buyer);
  assertCart(latest);
  const {refundFreight}=await theme(db,'other');
  if(fee!==saved.fee || refundFreight!==(saved.refundFreight??false) || !quoteMatches(latest,saved.cart) || latest.lines.some(line=>!locked.has(line.id)))
    throw new Failure(409,'QUOTE_CHANGED','Giá, chính sách hoặc giỏ hàng đã thay đổi. Hãy tính lại.');
  const clock=await one<{valid:boolean}>(db,'SELECT expires_at>clock_timestamp() AS valid FROM checkout_quotes WHERE id=$1',[input.quoteId]);
  if(!clock?.valid) throw new Failure(409,'QUOTE_EXPIRED','Báo giá đã hết hạn.');
  const id=randomUUID();
  const number='AT-'+id.slice(0,8).toUpperCase();
  await db.query(
    `INSERT INTO orders(tenant_id,id,number,buyer_id,quote_id,request_key,status,stock_state,hold_until,address,
       subtotal,delivery_fee,total,delivery_method,refund_freight)
     VALUES(current_tenant(),$1,$2,$3,$4,$5,'NEW','HELD',now()+$6*interval '1 minute',$7,$8,$9,$10,$11,$12)`,
    [id,number,buyer,input.quoteId,input.key,payment.reservationMinutes,JSON.stringify(saved.address),latest.subtotal,fee,latest.subtotal+fee,saved.delivery,refundFreight]);
  for(const line of latest.lines) {
    await db.query(`INSERT INTO order_lines(tenant_id,order_id,variant_id,snapshot,quantity,unit_price)
      VALUES(current_tenant(),$1,$2,$3,$4,$5)`,[id,line.id,JSON.stringify(line),line.quantity,line.price]);
    await move(db,locked.get(line.id)!,{kind:'RESERVE',physical:0,held:line.quantity,source:id,actor:buyer});
  }
  await db.query('INSERT INTO order_payments(tenant_id,order_id,provider,status,amount) VALUES(current_tenant(),$1,$2,$3,$4)',
    [id,saved.payment,payment.initialStatus,latest.subtotal+fee]);
  await history(db,id,'order.created','NEW',buyer);
  await event(db,'OrderCreated',id,id,{orderId:id,total:latest.subtotal+fee,currency:'VND'});
  await db.query('DELETE FROM cart_lines WHERE buyer_id=$1',[buyer]);
  await db.query('UPDATE carts SET revision=revision+1 WHERE buyer_id=$1',[buyer]);
  return order(db,id,buyer,false,true);
}
