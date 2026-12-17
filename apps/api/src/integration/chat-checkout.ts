import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {addressInput} from '@atelier/contracts';
import {one,type Tx} from '../db.js';
import {conflict,denied,parse} from '../errors.js';
import {cart,checkout,createQuote,saveAddress,updateCart} from '../commerce/checkout.js';
import {guestBasket} from './baskets.js';

const prepare=z.strictObject({name:z.string(),phone:z.string(),address:z.string(),note:z.literal('').optional(),paymentMethod:z.literal('COD')});
const confirm=z.strictObject({draftId:z.uuid(),token:z.string().regex(/^[0-9a-f]{64}$/),confirmed:z.literal(true)});
const hash=(s:string)=>createHash('sha256').update(s).digest();
type Context={database:string;buyer:string;subject:string;conversation:string};

// Only the authenticated adapter can supply this binding. Never register these as agent tools.
export async function chatCheckout(db:Tx,ctx:Context,action:'prepare'|'confirm',input:unknown){
 const {database,buyer,subject,conversation}=ctx;
 const basket=await guestBasket(db,database,subject,{action:'read',lane:'CHAT'});
 const account=await one(db,"SELECT id FROM shop_users WHERE id=$1 AND active AND role='CUSTOMER' FOR SHARE",[buyer]);
 if(!account)throw denied();
 if(action==='confirm'){
  const dto=parse(confirm,input);
  const draft=await one(db,`SELECT d.* FROM drill_drafts d JOIN drill_gate g ON d.epoch=g.epoch
    WHERE d.quote_id=$1 AND d.buyer=$2 AND d.subject=$3 AND d.conversation=$4 AND d.expires>clock_timestamp() FOR UPDATE OF d`,
    [dto.draftId,buyer,subject,conversation]);
  if(!draft||!timingSafeEqual(hash(dto.token),draft.proof))throw denied();
  if(!draft.order_id&&draft.revision!==basket.revision)throw conflict('Giỏ tư vấn đã thay đổi.');
  const order=await checkout(db,buyer,{quoteId:dto.draftId,key:dto.draftId});
  if(!draft.order_id){
   await db.query('UPDATE drill_drafts SET order_id=$1 WHERE quote_id=$2',[order.id,dto.draftId]);
   await guestBasket(db,database,subject,{action:'save',lane:'CHAT',revision:basket.revision,items:[]});
  }else if(draft.order_id!==order.id)throw denied();
  return {id:order.id,total:order.total,status:order.status};
 }
 const body=parse(prepare,input);
 if(!basket.items.length)throw conflict('Giỏ tư vấn trống.');
 const address=parse(addressInput,{recipient:body.name,phone:body.phone,street:body.address,ward:'Phường Mẫu',city:'Thành phố Mẫu'});
 await db.query('INSERT INTO carts(tenant_id,buyer_id) VALUES(current_tenant(),$1) ON CONFLICT DO NOTHING',[buyer]);
 await db.query('SELECT revision FROM carts WHERE buyer_id=$1 FOR UPDATE',[buyer]);
 const previous=await cart(db,buyer);
 if(previous.lines.length) {
  const saved=await one(db,`SELECT 1 FROM drill_drafts d JOIN checkout_quotes q ON q.tenant_id=d.tenant_id AND q.id=d.quote_id
   WHERE d.buyer=$1 AND d.subject=$2 AND d.conversation=$3 AND d.order_id IS NULL AND q.cart_revision=$4`,
   [buyer,subject,conversation,previous.version]);
  if(!saved)throw conflict('Giỏ tài khoản có sản phẩm khác. Hãy xem lại trước khi đặt.');
  for(const line of previous.lines)await updateCart(db,buyer,{variantId:line.id,quantity:0,mode:'set'});
 }
 const source=new Map();
 for(const line of basket.items){
  const mapped=await one(db,'SELECT variant FROM drill_skus WHERE source_product=$1 AND source_variant=$2',[line.productId,line.variantId]);
  if(!mapped||source.has(mapped.variant))throw conflict('Mã sản phẩm không hợp lệ.');
  source.set(mapped.variant,line);
  await updateCart(db,buyer,{variantId:mapped.variant,quantity:line.quantity,mode:'set'});
 }
 const addr=await saveAddress(db,buyer,address);
 const quote=await createQuote(db,buyer,{addressId:addr.id,payment:'COD',delivery:'MANUAL'});
 const token=randomBytes(32).toString('hex');
 await db.query(`INSERT INTO drill_drafts(tenant_id,quote_id,buyer,conversation,subject,revision,epoch,proof,expires)
  SELECT current_tenant(),$1,$2,$3,$4,$5,epoch,$6,$7 FROM drill_gate WHERE scope=current_database() AND state='NEXT'`,
  [quote.id,buyer,conversation,subject,basket.revision,hash(token),quote.expiresAt]);
 return {id:quote.id,token,expires:quote.expiresAt,total:quote.total,shippingFee:quote.fee,
  items:quote.cart.lines.map(l=>({...source.get(l.id),name:l.name,price:l.price,size:l.options.size,color:l.options.mau}))};
}
