import { createHash,createHmac,timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { paymentNotice } from '@atelier/contracts';
import { one,audit,type Tx } from '../db.js';
import { Failure,denied,missing,conflict,parse } from '../errors.js';
import { merchant } from '../commerce/policy.js';
import { PAYMENT_ADAPTERS } from '../commerce/payment-adapters.js';
import { notice } from '../commerce/payments.js';
import { serviceAccess } from '../saas/service.js';

const envelope=z.strictObject({payload:z.string().min(1).max(4096),proof:z.string().regex(/^[0-9a-f]{64}$/)});
const event=z.strictObject({v:z.literal(1),audience:z.literal('atelier.payment'),site:z.string().max(64),
 tenant:z.uuid(),epoch:z.int().positive(),nonce:z.uuid(),at:z.int(),notice:paymentNotice});
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');

async function gate(db:Tx,tenant:string){
 const site=process.env.ATELIER_DRILL_SCOPE;
 if(process.env.ATELIER_MODE!=='local'||!site||!/^atelier_restore_[a-f0-9]{12}$/.test(site)||
   tenant!==process.env.ATELIER_LAB_TENANT)throw missing();
 const current=await one<{epoch:number}>(db,`SELECT epoch FROM drill_gate WHERE scope=current_database() AND scope=$1
   AND current_tenant()=$2 AND state='NEXT' AND epoch::text=current_setting('atelier.drill_epoch',true) FOR SHARE`,[site,tenant]);
 if(!current)throw denied();
 const plan=await serviceAccess(db,false,true);
 if(!plan.managed||!plan.integrations||!plan.salesAllowed)throw denied();
 return {site,epoch:current.epoch};
}

// Verify the original signed bytes before parsing the inner provider message.
export async function receivePayment(db:Tx,tenant:string,value:unknown,trace:string){
 const {site,epoch}=await gate(db,tenant);
 const {payload,proof}=parse(envelope,value);
 const key=await merchant(db);
 const mac=createHmac('sha256',key.secret).update('POST /v1/commerce/payment-notices/fixture\n'+payload).digest();
 if(!timingSafeEqual(mac,Buffer.from(proof,'hex')))throw denied();
 let raw:unknown;
 try{raw=JSON.parse(payload)}catch{throw denied()}
 const msg=parse(event,raw),n=msg.notice;
 if(msg.site!==site||msg.tenant!==tenant||msg.epoch!==epoch||Math.abs(Date.now()-msg.at)>60000||
   n.merchant!==key.merchant||!PAYMENT_ADAPTERS.VNPAY_MOCK.callback.verifies(n,key.secret))throw denied();
 const order=await one<{order_id:string;amount:string;status:string}>(db,`SELECT order_id,amount,status FROM order_payments
    WHERE reference=$1 AND provider='VNPAY_MOCK' FOR UPDATE`,[n.reference]);
 if(!order)throw missing();
 if(Number(order.amount)*100!==n.amount)throw new Failure(409,'PAYMENT_AMOUNT','Số tiền không khớp với đơn.');
 const hash=digest(JSON.stringify(n));
 const previous=await one(db,'SELECT digest,state FROM drill_callbacks WHERE event_id=$1',[n.eventId]);
 if(previous){
  if(previous.digest!==hash)throw conflict('Mã sự kiện đã có nội dung khác.');
  return {eventId:n.eventId,state:previous.state,replayed:true};
 }
 if(order.status!=='AWAITING')throw conflict('Giao dịch đã kết thúc.');
 await db.query(`INSERT INTO drill_callbacks(tenant_id,event_id,nonce,epoch,order_id,digest,body,trace)
   VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7)`,[n.eventId,msg.nonce,epoch,order.order_id,hash,n,trace]);
 await audit(db,null,order.order_id,'integration.payment.accepted',trace);
 return {eventId:n.eventId,state:'READY',replayed:false};
}

export async function paymentTick(db:Tx,tenant:string){
 const {epoch}=await gate(db,tenant);
 const job=await one(db,`SELECT * FROM drill_callbacks WHERE state='READY'
    ORDER BY received,event_id LIMIT 1 FOR UPDATE SKIP LOCKED`);
 if(!job)return false;
 if(job.epoch!==epoch)throw denied();
 await db.query('SAVEPOINT callback_apply');
 let state='DONE';
 try{
  const n=parse(paymentNotice,job.body);
  if(n.eventId!==job.event_id||digest(JSON.stringify(n))!==job.digest)throw denied();
  await notice(db,n);
 }catch(e){
  if(!(e instanceof Failure))throw e;
  // Never retry an ambiguous or invalid settlement as a fresh payment.
  await db.query('ROLLBACK TO SAVEPOINT callback_apply');
  state='UNKNOWN';
 }
 await db.query("UPDATE drill_callbacks SET state=$1,processed=clock_timestamp() WHERE event_id=$2",[state,job.event_id]);
 await audit(db,null,job.order_id,'integration.payment.'+state.toLowerCase(),job.trace);
 return true;
}
