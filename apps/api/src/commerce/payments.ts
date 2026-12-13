import type { Input, paymentNotice } from '@atelier/contracts';
import { contentDigest } from '../ai.js';
import { one,type Tx } from '../db.js';
import { conflict,Failure,missing } from '../errors.js';
import { event,merchant } from './policy.js';
import { history,lockOrder,releaseStock } from './orders.js';
import { PAYMENT_ADAPTERS } from './payment-adapters.js';

type Notice=Input<typeof paymentNotice>;
const vnPayMock=PAYMENT_ADAPTERS.VNPAY_MOCK.callback;
export async function notice(db:Tx,input:Notice) {
  const credentials=await merchant(db);
  if(credentials.merchant!==input.merchant || !vnPayMock.verifies(input,credentials.secret))
    throw new Failure(403,'BAD_SIGNATURE','Chữ ký hoặc mã merchant không hợp lệ.');
  const found=await one<{id:string}>(db,
    "SELECT order_id AS id FROM order_payments WHERE provider='VNPAY_MOCK' AND reference=$1",[input.reference]);
  if(!found) throw missing();
  const target=await lockOrder(db,found.id);
  if(input.amount!==Number(target.amount)*100) throw new Failure(409,'PAYMENT_AMOUNT','Số tiền thanh toán không khớp với đơn.');
  const hash=contentDigest({...input,signature:input.signature.toLowerCase()});
  const previous=await one<{hash:string;outcome:string}>(db,
    'SELECT payload_hash AS hash,outcome FROM payment_inbox WHERE event_id=$1',[input.eventId]);
  if(previous) {
    if(previous.hash!==hash) throw conflict('Mã sự kiện đã có nội dung khác.');
    return {outcome:previous.outcome,replayed:true};
  }
  if(target.paymentStatus!=='AWAITING'||await one(db,`SELECT 1 FROM settlement_operations WHERE order_id=$1 AND kind='PAY'
    AND state<>'NOT_EXECUTED'`,[target.id])) throw conflict('Giao dịch không còn chờ thanh toán mô phỏng.');
  if(target.expired||target.status!=='NEW') throw new Failure(409,'PAYMENT_EXPIRED','Phiên thanh toán đã hết hạn.');
  await db.query('INSERT INTO payment_inbox(tenant_id,event_id,order_id,payload_hash,outcome) VALUES(current_tenant(),$1,$2,$3,$4)',
    [input.eventId,target.id,hash,input.outcome]);
  if(input.outcome==='SUCCESS') {
    await db.query("UPDATE order_payments SET status='PAID',captured=amount,paid_at=now() WHERE order_id=$1",[target.id]);
    await db.query('UPDATE orders SET hold_until=NULL WHERE id=$1',[target.id]);
    await history(db,target.id,'payment.paid',target.status,null);
    await event(db,'PaymentSucceeded',target.id,target.id,{orderId:target.id,provider:'VNPAY_MOCK',amount:Number(target.amount)});
  } else {
    await releaseStock(db,target);
    await db.query("UPDATE order_payments SET status='FAILED' WHERE order_id=$1",[target.id]);
    await db.query("UPDATE orders SET status='CANCELLED',stock_state='RELEASED',hold_until=NULL WHERE id=$1",[target.id]);
    await history(db,target.id,'payment.failed','CANCELLED',null);
    await event(db,'PaymentFailed',target.id,target.id,{orderId:target.id,provider:'VNPAY_MOCK',reason:'DECLINED'});
  }
  return {outcome:input.outcome,replayed:false};
}
export async function simulatePayment(db:Tx,buyer:string,id:string,outcome:Notice['outcome']) {
  if(process.env.ATELIER_MODE!=='local') throw missing();
  const row=await one<{reference:string;amount:string}>(db,
    `SELECT p.reference,p.amount FROM order_payments p JOIN orders o ON o.tenant_id=p.tenant_id AND o.id=p.order_id
      WHERE o.id=$1 AND o.buyer_id=$2 AND p.provider='VNPAY_MOCK'`,[id,buyer]);
  if(!row) throw missing();
  const credentials=await merchant(db);
  return notice(db,vnPayMock.build(credentials.merchant,row.reference,Number(row.amount),outcome,credentials.secret));
}
