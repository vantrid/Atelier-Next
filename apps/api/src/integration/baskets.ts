import { randomBytes,createHash } from 'node:crypto';
import { z } from 'zod';
import { cart,updateCart } from '../commerce/checkout.js';
import { one,audit,type Tx } from '../db.js';
import { conflict,denied,missing,parse } from '../errors.js';

// Available only in the isolated restore, where the launcher installed the commerce fence.
const item=z.strictObject({productId:z.uuid(),variantId:z.string().min(1).max(100),quantity:z.int().min(1).max(99)});
const lane=z.enum(['SHOP','CHAT']);
const revision=z.int().nonnegative();
const edit=z.discriminatedUnion('action',[
 z.strictObject({action:z.literal('read'),lane}),
 z.strictObject({action:z.literal('save'),lane,revision,items:z.array(item).max(40)}),
 z.strictObject({action:z.literal('offer'),lane,revision,buyer:z.uuid()})
]);
const accept=z.strictObject({ticket:z.string().regex(/^[a-f0-9]{64}$/),consent:z.literal(true),version:revision});
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
type InputLine=z.infer<typeof item>;
async function scope(db:Tx,expected:string){
 if(!/^atelier_restore_[0-9a-f]{12}$/.test(expected))throw missing();
 const gate=await one(db,`SELECT epoch FROM drill_gate WHERE state='NEXT' AND scope=current_database()
   AND scope=$1 AND epoch::text=current_setting('atelier.drill_epoch',true) FOR SHARE`,[expected]);
 if(!gate)throw denied();
 return gate.epoch;
}
async function resolveLines(db:Tx,items:InputLine[]){
 const result=[];
 const seen=new Set<string>();
 for(const {productId,variantId,quantity} of items){
  const variant=await one(db,`SELECT v.id,v.on_hand-v.reserved AS stock FROM drill_skus m
    JOIN variants v ON v.tenant_id=m.tenant_id AND v.id=m.variant
    JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id
    WHERE m.source_product=$1 AND m.source_variant=$2 AND v.active AND p.status='PUBLISHED'`,[productId,variantId]);
  if(!variant||seen.has(variant.id)||variant.stock<quantity)throw conflict('Biến thể không hợp lệ, bị lặp hoặc đã thiếu hàng.');
  seen.add(variant.id);result.push({variantId:variant.id as string,quantity});
 }
 return result;
}
export async function guestBasket(db:Tx,database:string,subject:string,input:unknown){
 if(!/^[a-f0-9]{64}$/.test(subject))throw denied();
 const epoch=await scope(db,database);
 const dto=parse(edit,input);
 await db.query(`INSERT INTO drill_baskets(tenant_id,subject,lane) VALUES(current_tenant(),$1,$2) ON CONFLICT DO NOTHING`,[subject,dto.lane]);
 const row=await one(db,'SELECT revision,items FROM drill_baskets WHERE subject=$1 AND lane=$2 FOR UPDATE',[subject,dto.lane]);
 if(!row)throw denied();
 if(dto.action==='read')return row;
 if(dto.revision!==row.revision)throw conflict('Giỏ đã thay đổi. Vui lòng tải lại.');
 if(dto.action==='offer'){
  if(!row.items.length)throw conflict('Giỏ trống.');
  const ticket=randomBytes(32).toString('hex');
  await db.query(`UPDATE drill_baskets SET ticket=$1,expires=clock_timestamp()+interval '2 minutes',epoch=$2,buyer=$5
   WHERE subject=$3 AND lane=$4`,[digest(ticket),epoch,subject,dto.lane,dto.buyer]);
  return {ticket,revision:row.revision};
 }
 await resolveLines(db,dto.items);
 return one(db,`UPDATE drill_baskets SET revision=revision+1,items=$1,ticket=null,expires=null
   WHERE subject=$2 AND lane=$3 RETURNING revision,items`,[JSON.stringify(dto.items),subject,dto.lane]);
}
export async function acceptBasket(db:Tx,buyer:string,input:unknown,trace:string){
 const epoch=await scope(db,process.env.ATELIER_DRILL_SCOPE??'');
 const dto=parse(accept,input);
 const row=await one(db,`SELECT subject,lane,items FROM drill_baskets WHERE ticket=$1 AND epoch=$2
   AND buyer=$3 AND expires>clock_timestamp() FOR UPDATE`,[digest(dto.ticket),epoch,buyer]);
 if(!row)throw conflict('Mã chuyển đã dùng hoặc hết hạn.');
 await db.query('INSERT INTO carts(tenant_id,buyer_id) VALUES(current_tenant(),$1) ON CONFLICT DO NOTHING',[buyer]);
 await db.query('SELECT revision FROM carts WHERE buyer_id=$1 FOR UPDATE',[buyer]);
 const prior=await cart(db,buyer);
 if(prior.version!==dto.version&&!(dto.version===0&&prior.version===1&&!prior.lines.length))throw conflict('Giỏ tài khoản đã thay đổi.');
 const lines=await resolveLines(db,row.items);
 for(const l of lines)await updateCart(db,buyer,{...l,mode:'add'});
 const used=await db.query(`UPDATE drill_baskets SET ticket=null,expires=null,items='[]',revision=revision+1
  WHERE ticket=$1 AND expires>clock_timestamp()`,[digest(dto.ticket)]);
 if(used.rowCount!==1)throw conflict('Mã hết hạn.');
 await audit(db,buyer,buyer,'integration.cart.accept.'+row.lane,trace);
 return cart(db,buyer);
}
