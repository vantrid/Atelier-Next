import type { Account, DeliveryMethod, Input, OrderListRow, OrderView, OrderState, PaymentMethod, listFilters, orderActionInput } from '@atelier/contracts';
import { can } from '../auth.js';
import { one,type Tx } from '../db.js';
import { conflict,denied,Failure,missing } from '../errors.js';
import { lockStock,move } from './inventory.js';
import { event,observe } from './policy.js';
import { SHIPPING_ADAPTERS } from './shipping.js';
import { PAYMENT_ADAPTERS } from './payment-adapters.js';

const SUMMARY=`o.id,o.number,o.status,o.total::text,p.status AS "paymentStatus",s.status AS "shipmentStatus",
  o.placed_at AS "placedAt",o.address->>'recipient' AS customer`;
const RELATIONS=` FROM orders o JOIN order_payments p ON p.tenant_id=o.tenant_id AND p.order_id=o.id
  LEFT JOIN shipments s ON s.tenant_id=o.tenant_id AND s.order_id=o.id `;
export async function listOrders(db:Tx,query:Input<typeof listFilters>,buyer?:string) {
  const {q='',status,page=1,sort='recent'}=query;
  const where=`WHERE ($1::uuid IS NULL OR o.buyer_id=$1) AND ($2::text IS NULL OR o.status=$2)
     AND strpos(lower(o.number || ' ' || (o.address->>'recipient')),lower($3))>0`;
  const args=[buyer??null,status??null,q];
  const total=Number((await one<{total:string}>(db,'SELECT count(*) AS total'+RELATIONS+where,args))!.total);
  const rows=(await db.query<OrderListRow>('SELECT '+SUMMARY+RELATIONS+where+
    (sort==='oldest'?' ORDER BY o.placed_at,o.id':' ORDER BY o.placed_at DESC,o.id')+' LIMIT 15 OFFSET $4',[...args,(page-1)*15])).rows;
  return {rows:rows.map(row=>({...row,total:Number(row.total)})),total,page,pages:Math.max(1,Math.ceil(total/15))};
}
export async function order(db:Tx,id:string,buyer?:string,includeCost=false,justCreated=false):Promise<OrderView> {
  // The checkout transaction still owns the new order. Legacy migration fixtures also create orders before 019.
  const pending=justCreated?'NULL::text':`(SELECT kind FROM settlement_operations x WHERE x.order_id=o.id
    AND x.tenant_id=o.tenant_id AND x.state IN ('APPROVED','SENDING','PENDING_RECONCILIATION')
    ORDER BY x.created_at LIMIT 1)`;
  const row=await one<Omit<OrderView,'lines'|'timeline'|'returns'>>(db,
    `SELECT ${SUMMARY},o.subtotal::text,o.delivery_fee AS fee,o.delivered_at AS "deliveredAt",o.stock_state AS "stockState",
     o.hold_until AS "holdUntil",o.address,
     ${pending} AS "pendingOperation",
     jsonb_build_object('provider',p.provider,'status',p.status,'captured',p.captured,'refunded',p.refunded,
        'reconciledAt',p.reconciled_at,'reference',p.reference) AS payment,
     CASE WHEN s.order_id IS NULL THEN NULL ELSE jsonb_build_object('provider',s.provider,'tracking',s.tracking,
        'status',s.status,'dueAt',s.due_at) END AS shipment
     ${RELATIONS} WHERE o.id=$1 AND ($2::uuid IS NULL OR o.buyer_id=$2)`,[id,buyer??null]);
  if(!row) throw missing();
  const lines=(await db.query<{snapshot:OrderView['lines'][number];cogs:string|null}>(
    'SELECT snapshot,cogs_micros AS cogs FROM order_lines WHERE order_id=$1 ORDER BY variant_id',[id])).rows
    .map(line=>includeCost?{...line.snapshot,cogs:line.cogs}:line.snapshot);
  const timeline=(await db.query<OrderView['timeline'][number]>(
    `SELECT id,event,status,CASE WHEN $2::boolean THEN NULL ELSE note END AS note,created_at AS "createdAt"
      FROM order_history WHERE order_id=$1 ORDER BY created_at,id LIMIT 100`,[id,!!buyer])).rows;
  const returns=(await db.query<OrderView['returns'][number]>(
    'SELECT id,state,reason,created_at AS "createdAt" FROM return_cases WHERE order_id=$1 ORDER BY created_at DESC LIMIT 60',[id])).rows;
  return {...row,total:Number(row.total),subtotal:Number(row.subtotal),lines,timeline,returns};
}
type LockedOrder={id:string;buyerId:string;status:OrderState;delivery:DeliveryMethod;expired:boolean;stockState:string;deliveredAt:string|null};
type LockedPayment={amount:string;captured:string;refunded:string;provider:PaymentMethod;paymentStatus:string;reconciled:boolean};
export async function lockOrder(db:Tx,id:string) {
  const row=await one<LockedOrder>(db,`SELECT id,buyer_id AS "buyerId",status,delivery_method AS delivery,stock_state AS "stockState",
    delivered_at AS "deliveredAt",coalesce(hold_until<=clock_timestamp(),false) AS expired FROM orders WHERE id=$1 FOR UPDATE`,[id]);
  if(!row) throw missing();
  const payment=await one<LockedPayment>(db,`SELECT amount,captured,refunded,provider,status AS "paymentStatus",
     reconciled_at IS NOT NULL AS reconciled FROM order_payments WHERE order_id=$1 FOR UPDATE`,[id]);
  if(!payment) throw missing();
  return {...row,...payment};
}
export type OrderLock=Awaited<ReturnType<typeof lockOrder>>;
export function history(db:Tx,id:string,key:string,state:OrderState,actor:string|null,note?:string) {
  return db.query('INSERT INTO order_history(tenant_id,order_id,event,status,actor_id,note) VALUES(current_tenant(),$1,$2,$3,$4,$5)',
    [id,key,state,actor,note??null]);
}
async function stockLines(db:Tx,id:string) {
  return (await db.query<{variantId:string;quantity:number;cogs:string|null}>(
    'SELECT variant_id AS "variantId",quantity,cogs_micros AS cogs FROM order_lines WHERE order_id=$1 ORDER BY variant_id',[id])).rows;
}
export async function releaseStock(db:Tx,target:OrderLock,actor?:string) {
  if(target.stockState!=='HELD') throw conflict('Đơn không còn tồn đang giữ.');
  const lines=await stockLines(db,target.id);
  const locked=await lockStock(db,lines.map(l=>l.variantId));
  for(const line of lines) await move(db,locked.get(line.variantId)!,
    {kind:'RELEASE',physical:0,held:-line.quantity,source:target.id,actor});
}
async function dispatch(db:Tx,target:OrderLock,input:Input<typeof orderActionInput>,actor:string) {
  if(target.stockState!=='HELD') throw conflict('Tồn của đơn chưa được giữ.');
  const verified=await one(db,"SELECT provider_ref FROM settlement_operations WHERE order_id=$1 AND kind='SHIP' AND state='CONFIRMED'",[target.id]);
  const tracking=verified?.provider_ref??SHIPPING_ADAPTERS[target.delivery].tracking(target.id,input.tracking);
  const lines=await stockLines(db,target.id);
  const locked=await lockStock(db,lines.map(l=>l.variantId));
  for(const line of lines) {
    const variant=locked.get(line.variantId)!;
    const cost=variant.avgCost===null?null:(BigInt(variant.avgCost)*BigInt(line.quantity)).toString();
    await move(db,variant,{kind:'SHIP',physical:-line.quantity,held:-line.quantity,source:target.id,actor});
    await db.query('UPDATE order_lines SET cogs_micros=$1 WHERE order_id=$2 AND variant_id=$3',[cost,target.id,line.variantId]);
  }
  await db.query(`INSERT INTO shipments(tenant_id,order_id,provider,tracking,status,due_at)
    VALUES(current_tenant(),$1,$2,$3,'DISPATCHED',now()+interval '3 days')`,[target.id,target.delivery,tracking]);
  await db.query("UPDATE orders SET stock_state='CONSUMED',hold_until=NULL WHERE id=$1",[target.id]);
}
export async function addRefund(db:Tx,id:string,returnId:string|null,amount:number,reference:string,actor:string,reason:string,
  key?:string,hash?:string|null) {
  const row=await one(db,`UPDATE order_payments SET refunded=refunded+$2,status=CASE WHEN refunded+$2=captured THEN 'REFUNDED'
    ELSE 'PARTIAL_REFUND' END WHERE order_id=$1 AND $2>0 AND refunded+$2<=captured RETURNING order_id`,[id,amount]);
  if(!row) throw conflict('Số tiền hoàn vượt phần có thể hoàn của đơn.');
  await db.query(`INSERT INTO refunds(tenant_id,order_id,return_id,amount,approved_by,reason,reference,request_key,request_hash)
    VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7,$8)`,[id,returnId,amount,actor,reason,reference,key,hash]);
}
async function cancelPayment(db:Tx,target:OrderLock,actor:Account,reason?:string) {
  const outstanding=Number(target.captured)-Number(target.refunded);
  if(outstanding>0) {
    if(!can(actor,'REFUNDS')) throw denied();
    if(await one(db,"SELECT 1 FROM settlement_operations WHERE order_id=$1 AND kind='PAY' AND state='CONFIRMED'",[target.id]))
      throw conflict('Cần chứng từ hoàn từ nhà cung cấp trước khi hủy đơn.');
    await addRefund(db,target.id,null,outstanding,'CANCEL-'+target.id,actor.id,reason||'Hủy đơn đã thanh toán');
  } else if(['AWAITING','COD_PENDING'].includes(target.paymentStatus)) {
    await db.query("UPDATE order_payments SET status='CANCELLED' WHERE order_id=$1",[target.id]);
  }
}
async function inspectFailed(db:Tx,target:OrderLock,input:Input<typeof orderActionInput>,actor:string) {
  const lines=await stockLines(db,target.id);
  const inspected=new Map(input.inspected?.map(l=>[l.variantId,l.restocked]));
  if(inspected.size!==lines.length||lines.some(l=>!inspected.has(l.variantId)||inspected.get(l.variantId)!>l.quantity))
    throw conflict('Kiểm nhận từng dòng hàng trước khi hoàn tồn.');
  const locked=await lockStock(db,lines.map(l=>l.variantId));
  for(const line of lines) {
    const restored=inspected.get(line.variantId)!;
    if(restored) await move(db,locked.get(line.variantId)!,{kind:'FAILED_RETURN',physical:restored,held:0,source:target.id,actor,
      incomingMicros:line.cogs===null?null:BigInt(line.cogs)*BigInt(restored)/BigInt(line.quantity)});
  }
  await db.query("UPDATE shipments SET status='RETURNED',updated_at=now() WHERE order_id=$1",[target.id]);
  await db.query("UPDATE orders SET stock_state='RESTOCKED' WHERE id=$1",[target.id]);
}
const transitions:Partial<Record<Input<typeof orderActionInput>['action'],{from:OrderState[];to:OrderState}>>={
  CONFIRM:{from:['NEW'],to:'CONFIRMED'},PREPARE:{from:['CONFIRMED'],to:'PREPARING'},PACK:{from:['PREPARING'],to:'PACKED'},
  DISPATCH:{from:['PACKED'],to:'HANDED_OVER'},TRANSIT:{from:['HANDED_OVER'],to:'IN_TRANSIT'},
  DELIVER:{from:['HANDED_OVER','IN_TRANSIT'],to:'DELIVERED'},FAIL:{from:['HANDED_OVER','IN_TRANSIT'],to:'DELIVERY_FAILED'},
  FAILED_RETURN:{from:['DELIVERY_FAILED'],to:'CANCELLED'},COMPLETE:{from:['DELIVERED'],to:'COMPLETED'},
  CANCEL:{from:['NEW','CONFIRMED','PREPARING','PACKED'],to:'CANCELLED'},
};
export async function transition(db:Tx,id:string,input:Input<typeof orderActionInput>,actor:Account) {
  const target=await lockOrder(db,id);
  const action=input.action;
  if(actor.role==='CUSTOMER' && target.buyerId!==actor.id) throw missing();
  if(actor.role==='CUSTOMER' && (action!=='CANCEL'||target.status!=='NEW'||Number(target.captured)>0)) throw denied();
  if(action==='RECONCILE') {
    if(!can(actor,'FINANCE')) throw denied();
    if(target.reconciled&&await one(db,`SELECT 1 FROM order_payments WHERE order_id=$1 AND reconciliation_ref=$2
      AND captured=$3 AND settlement_day IS NOT DISTINCT FROM $4::date AND settlement_tracking IS NOT DISTINCT FROM $5`,
      [id,input.reference,input.reconcileAmount,input.settlementDay??null,input.tracking??null])) return order(db,id);
    if(target.reconciled || !target.deliveredAt || !['PAID','PARTIAL_REFUND','REFUNDED'].includes(target.paymentStatus)
       || Number(target.captured)!==input.reconcileAmount || !input.reference)
      throw conflict('Cần đơn đã giao, mã đối soát và số tiền thu trùng chứng từ.');
    const ship=await one(db,`SELECT s.tracking,x.request_key,x.transferred_at FROM shipments s
      LEFT JOIN settlement_operations x ON x.order_id=s.order_id AND x.kind='SHIP' AND x.state='CONFIRMED'
      WHERE s.order_id=$1 AND s.status='DELIVERED'`,[id]);
    if(!ship||(input.tracking&&ship.tracking!==input.tracking)||
       (target.provider==='COD'&&ship.request_key&&(!ship.transferred_at||!input.settlementDay||!input.tracking)))
      throw conflict('Kiểm tra mã vận đơn, xác nhận chuyển COD và ngày sao kê.');
    if(input.settlementDay&&!await one(db,`SELECT 1 FROM orders WHERE id=$1 AND $2::date BETWEEN
      (delivered_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date`,[id,input.settlementDay]))
      throw conflict('Ngày đối soát nằm ngoài thời gian từ khi giao đến hôm nay.');
    await db.query(`UPDATE order_payments SET reconciled_at=now(),reconciliation_ref=$2,settlement_day=$3,settlement_tracking=$4
      WHERE order_id=$1`,[id,input.reference,input.settlementDay,input.tracking]);
    await history(db,id,'payment.reconciled',target.status,actor.id);
    return order(db,id);
  }
  if(actor.role!=='CUSTOMER' && !can(actor,['DISPATCH','TRANSIT','DELIVER','FAIL','FAILED_RETURN'].includes(action)?'SHIPPING':'ORDERS')) throw denied();
  const step=transitions[action];
  if(['DISPATCH','CANCEL'].includes(action)&&await one(db,`SELECT 1 FROM settlement_operations
    WHERE order_id=$1 AND kind IN ('PAY','SHIP') AND state IN ('APPROVED','SENDING','PENDING_RECONCILIATION')`,[id]))
    throw conflict('Cần đối soát giao dịch đang mở trước khi cập nhật đơn.');
  if(!step?.from.includes(target.status)) throw conflict('Thao tác không phù hợp trạng thái đơn hiện tại.');
  if(action!=='CANCEL'&&target.stockState==='HELD'&&target.expired)
    throw new Failure(409,'HOLD_EXPIRED','Hạn giữ hàng đã hết.');
  if(action==='CONFIRM') {
    if(!PAYMENT_ADAPTERS[target.provider].collectOnDelivery&&target.paymentStatus!=='PAID') throw conflict('Đơn đang chờ thanh toán.');
    await db.query('UPDATE orders SET hold_until=NULL WHERE id=$1',[id]);
  }
  if(action==='DISPATCH') await dispatch(db,target,input,actor.id);
  if(action==='TRANSIT'||action==='DELIVER'||action==='FAIL') {
    const state={TRANSIT:'IN_TRANSIT',DELIVER:'DELIVERED',FAIL:'FAILED'}[action];
    await db.query('UPDATE shipments SET status=$1,updated_at=now() WHERE order_id=$2',[state,id]);
    if(action==='FAIL') await event(db,'ShipmentFailed',id,id,{orderId:id});
  }
  if(action==='DELIVER') {
    await db.query('UPDATE orders SET delivered_at=now() WHERE id=$1',[id]);
    if(PAYMENT_ADAPTERS[target.provider].collectOnDelivery) {
      await db.query("UPDATE order_payments SET status='PAID',captured=amount,paid_at=now() WHERE order_id=$1",[id]);
      await event(db,'PaymentSucceeded',id,id,{orderId:id,provider:target.provider,amount:Number(target.amount)});
    }
  }
  if(action==='COMPLETE') await event(db,'OrderCompleted',id,id,{orderId:id});
  if(action==='CANCEL') {
    await cancelPayment(db,target,actor,input.note);
    await releaseStock(db,target,actor.id);
    await db.query("UPDATE orders SET stock_state='RELEASED',hold_until=NULL WHERE id=$1",[id]);
  }
  if(action==='FAILED_RETURN') {
    await cancelPayment(db,target,actor,input.note);
    await inspectFailed(db,target,input,actor.id);
  }
  await db.query('UPDATE orders SET status=$1 WHERE id=$2',[step.to,id]);
  await history(db,id,'order.'+action.toLowerCase(),step.to,actor.id,input.note);
  return order(db,id,actor.role==='CUSTOMER'?actor.id:undefined);
}
export async function commerceTick(db:Tx) {
  // A lost acknowledgement is never permission to send again.
  await db.query(`WITH stale AS (SELECT request_key FROM settlement_operations WHERE state='SENDING'
    AND updated_at<clock_timestamp()-interval '2 minutes' LIMIT 25 FOR UPDATE SKIP LOCKED)
    UPDATE settlement_operations SET state='PENDING_RECONCILIATION',updated_at=clock_timestamp()
    WHERE request_key IN (SELECT request_key FROM stale)`);
  const item=await one<{id:string}>(db,`SELECT id FROM orders WHERE stock_state='HELD' AND hold_until<=now()
     AND NOT EXISTS(SELECT 1 FROM settlement_operations x WHERE x.order_id=orders.id AND x.kind='PAY'
       AND x.state IN ('SENDING','PENDING_RECONCILIATION'))
     ORDER BY hold_until LIMIT 1 FOR UPDATE SKIP LOCKED`);
  if(item) {
    const row=await lockOrder(db,item.id);
    if(row.expired&&!await one(db,`SELECT 1 FROM settlement_operations WHERE order_id=$1 AND kind='PAY'
      AND state IN ('SENDING','PENDING_RECONCILIATION')`,[row.id])) {
      await db.query(`UPDATE settlement_operations SET state='NOT_EXECUTED',evidence_ref='expired-'||request_key,
        updated_at=clock_timestamp() WHERE order_id=$1 AND kind='PAY' AND state='APPROVED'`,[row.id]);
      await releaseStock(db,row);
      await db.query("UPDATE orders SET status='CANCELLED',stock_state='RELEASED',hold_until=NULL WHERE id=$1",[row.id]);
      await db.query("UPDATE order_payments SET status='EXPIRED' WHERE order_id=$1",[row.id]);
      await history(db,row.id,'order.expired','CANCELLED',null);
      if(row.provider==='VNPAY_MOCK') await event(db,'PaymentFailed',row.id,row.id,{orderId:row.id,provider:row.provider,reason:'EXPIRED'});
    }
  }
  const delayed=(await db.query<{id:string}>(`SELECT s.order_id AS id FROM shipments s WHERE s.due_at<=now()
     AND s.status IN ('DISPATCHED','IN_TRANSIT') AND NOT EXISTS(SELECT 1 FROM domain_outbox e
       WHERE e.name='ShipmentDelayed' AND e.entity_id=s.order_id) ORDER BY s.due_at LIMIT 12`)).rows;
  for(const shipment of delayed) await event(db,'ShipmentDelayed',shipment.id,shipment.id,{orderId:shipment.id});
  await observe(db);
}
