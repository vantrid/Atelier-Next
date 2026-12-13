import type { Account, Input, ReturnView, returnInput, returnActionInput } from '@atelier/contracts';
import { can } from '../auth.js';
import { contentDigest } from '../ai.js';
import { one,type Tx } from '../db.js';
import { conflict,denied,missing } from '../errors.js';
import { lockStock,move } from './inventory.js';
import { addRefund,history,lockOrder } from './orders.js';
import { event } from './policy.js';

const CASE=`r.id,r.order_id AS "orderId",r.state,r.reason,r.decision_note AS "decisionNote",r.created_at AS "createdAt",o.number`;
const JOIN=' FROM return_cases r JOIN orders o ON o.tenant_id=r.tenant_id AND o.id=r.order_id ';
export async function returns(db:Tx) {
  return (await db.query<ReturnView>('SELECT '+CASE+JOIN+' ORDER BY r.created_at DESC LIMIT 60')).rows;
}
export async function refundLimit(db:Tx,id:string) {
  const result=await one<{maximum:string}>(db,`SELECT LEAST(p.captured-p.refunded-
    coalesce((SELECT sum(amount_vnd) FROM settlement_operations WHERE order_id=o.id AND kind='REFUND'
      AND state IN ('APPROVED','SENDING','PENDING_RECONCILIATION')),0),
    coalesce((SELECT sum(r.received::bigint*l.unit_price) FROM return_lines r
      JOIN order_lines l ON l.tenant_id=r.tenant_id AND l.order_id=r.order_id AND l.variant_id=r.variant_id
      WHERE r.return_id=c.id),0)
    +CASE WHEN o.refund_freight AND NOT EXISTS(SELECT 1 FROM order_lines l WHERE l.order_id=o.id
      AND NOT EXISTS(SELECT 1 FROM return_lines r WHERE r.return_id=c.id AND r.variant_id=l.variant_id AND r.received=l.quantity))
      THEN o.delivery_fee ELSE 0 END)::text AS maximum
    FROM return_cases c JOIN orders o ON o.id=c.order_id AND o.tenant_id=c.tenant_id
      JOIN order_payments p ON p.order_id=o.id AND p.tenant_id=o.tenant_id WHERE c.id=$1`,[id]);
  return Number(result?.maximum??0);
}
export async function returnCase(db:Tx,id:string,buyer?:string) {
  const row=await one<ReturnView>(db,'SELECT '+CASE+JOIN+' WHERE r.id=$1 AND ($2::uuid IS NULL OR o.buyer_id=$2)',[id,buyer??null]);
  if(!row) throw missing();
  const lines=(await db.query<ReturnView['lines'][number]>(
    `SELECT l.variant_id AS "variantId",l.quantity,l.received,l.restocked,o.snapshot->>'name' AS name,o.unit_price AS price
     FROM return_lines l JOIN order_lines o ON o.tenant_id=l.tenant_id AND o.order_id=l.order_id AND o.variant_id=l.variant_id
     WHERE l.return_id=$1 ORDER BY l.variant_id`,[id])).rows;
  const pendingRefund=!!await one(db,`SELECT 1 FROM settlement_operations WHERE return_id=$1
    AND state IN ('APPROVED','SENDING','PENDING_RECONCILIATION')`,[id]);
  return {...row,lines,pendingRefund,refundMaximum:await refundLimit(db,id)};
}
export async function requestReturn(db:Tx,buyer:string,input:Input<typeof returnInput>) {
  const target=await lockOrder(db,input.orderId);
  if(target.buyerId!==buyer) throw missing();
  if(!target.deliveredAt||!['DELIVERED','COMPLETED'].includes(target.status)) throw conflict('Đơn chưa đủ điều kiện đổi trả.');
  const orderData=(await db.query<{variantId:string;quantity:number;days:number;claimed:number}>(
    `SELECT l.variant_id AS "variantId",l.quantity,(l.snapshot->>'returnDays')::int AS days,
       coalesce((SELECT sum(CASE WHEN r.state IN ('REQUESTED','APPROVED') THEN rl.quantity ELSE rl.received END)
         FROM return_lines rl JOIN return_cases r ON r.tenant_id=rl.tenant_id AND r.id=rl.return_id
         WHERE rl.order_id=l.order_id AND rl.variant_id=l.variant_id AND r.state<>'REJECTED'),0)::int AS claimed
     FROM order_lines l WHERE order_id=$1`,[input.orderId])).rows;
  const byId=new Map(orderData.map(line=>[line.variantId,line]));
  const now=Date.now();
  for(const line of input.lines) {
    const found=byId.get(line.variantId);
    if(!found || line.quantity+found.claimed>found.quantity || !found.days ||
      now>new Date(target.deliveredAt).getTime()+found.days*86400000) {
      throw conflict('Mặt hàng vượt số lượng đã mua, hết hạn hoặc không thuộc phạm vi đổi trả.');
    }
  }
  const row=await one<{id:string}>(db,
    'INSERT INTO return_cases(tenant_id,order_id,reason) VALUES(current_tenant(),$1,$2) RETURNING id',[input.orderId,input.reason]);
  for(const line of input.lines) await db.query(
    'INSERT INTO return_lines(tenant_id,order_id,return_id,variant_id,quantity) VALUES(current_tenant(),$1,$2,$3,$4)',
    [input.orderId,row!.id,line.variantId,line.quantity]);
  await history(db,input.orderId,'return.requested',target.status,buyer);
  await event(db,'ReturnRequested',row!.id,row!.id,{orderId:input.orderId,returnId:row!.id});
  return returnCase(db,row!.id,buyer);
}
const rules={
  APPROVE:{from:'REQUESTED',to:'APPROVED'},REJECT:{from:'REQUESTED',to:'REJECTED'},
  RECEIVE:{from:'APPROVED',to:'RECEIVED'},REFUND:{from:'RECEIVED',to:'REFUNDED'},CLOSE:{from:'RECEIVED',to:'CLOSED'},
} as const;
export async function actReturn(db:Tx,id:string,input:Input<typeof returnActionInput>,actor:Account) {
  const found=await one<{orderId:string}>(db,'SELECT order_id AS "orderId" FROM return_cases WHERE id=$1',[id]);
  if(!found) throw missing();
  const order=await lockOrder(db,found.orderId);
  const locked=await one<{state:string}>(db,'SELECT state FROM return_cases WHERE id=$1 FOR UPDATE',[id]);
  const action=input.action;
  const next=rules[action];
  if(!can(actor,action==='REFUND'?'REFUNDS':'RETURNS')) throw denied();
  const hash=input.key?contentDigest({id,input,actor:actor.id}):null;
  if(action==='REFUND'&&input.key) {
    const previous=await one(db,'SELECT request_hash FROM refunds WHERE request_key=$1',[input.key]);
    if(previous) {
      if(previous.request_hash!==hash) throw conflict('Mã hoàn đã dùng cho yêu cầu khác.');
      return returnCase(db,id);
    }
  }
  if(locked?.state!==next.from) throw conflict('Yêu cầu đổi trả đã đổi trạng thái.');
  if(['REFUND','CLOSE'].includes(action)&&await one(db,`SELECT 1 FROM settlement_operations
    WHERE return_id=$1 AND state IN ('APPROVED','SENDING','PENDING_RECONCILIATION')`,[id]))
    throw conflict('Khoản hoàn đang chờ xác minh. Không hoàn lại hoặc đóng phiếu.');
  if(action==='RECEIVE') {
    const actual=new Map(input.lines?.map(line=>[line.variantId,line]));
    const items=(await db.query<{variantId:string;allowed:number;ordered:number;cogs:string|null}>(
      `SELECT r.variant_id AS "variantId",r.quantity AS allowed,o.quantity AS ordered,o.cogs_micros AS cogs FROM return_lines r
       JOIN order_lines o ON o.tenant_id=r.tenant_id AND o.order_id=r.order_id AND o.variant_id=r.variant_id WHERE r.return_id=$1`,[id])).rows;
    if(actual.size!==items.length||items.some(item=>!actual.has(item.variantId)||actual.get(item.variantId)!.received>item.allowed))
      throw conflict('Ghi nhận số hàng thực tế cho từng dòng đổi trả.');
    const stock=await lockStock(db,items.map(item=>item.variantId));
    for(const item of items) {
      const inspection=actual.get(item.variantId)!;
      await db.query('UPDATE return_lines SET received=$1,restocked=$2 WHERE return_id=$3 AND variant_id=$4',
        [inspection.received,inspection.restocked,id,item.variantId]);
      if(inspection.restocked) await move(db,stock.get(item.variantId)!,{kind:'RETURN',source:id,actor:actor.id,
        physical:inspection.restocked,held:0,note:input.note,
        incomingMicros:item.cogs===null?null:BigInt(item.cogs)*BigInt(inspection.restocked)/BigInt(item.ordered)});
    }
  }
  if(action==='REFUND') {
    if(await one(db,`SELECT 1 FROM settlement_operations WHERE order_id=$1 AND kind='PAY' AND state='CONFIRMED'`,[order.id])
      &&!await one(db,`SELECT 1 FROM settlement_operations WHERE return_id=$1 AND request_key=$2 AND state='CONFIRMED'
        AND amount_vnd=$3 AND 'VNP-'||provider_ref=$4`,[id,input.key,input.amount,input.reference]))
      throw conflict('Cần xác nhận hoàn tiền từ nhà cung cấp.');
    const cap=await refundLimit(db,id);
    if(!input.amount||input.amount>cap||!input.reference) throw conflict('Nhập chứng từ và số hoàn trong giới hạn hàng thực nhận.');
    await addRefund(db,order.id,id,input.amount,input.reference,actor.id,input.note,input.key,hash);
  }
  await db.query(`UPDATE return_cases SET state=$1,decision_note=$2,
    approved_by=CASE WHEN $1='APPROVED' THEN $3 ELSE approved_by END,
    received_at=CASE WHEN $1='RECEIVED' THEN now() ELSE received_at END WHERE id=$4`,[next.to,input.note,actor.id,id]);
  await history(db,order.id,'return.'+action.toLowerCase(),order.status,actor.id,input.note);
  if(action==='CLOSE'||action==='REFUND') await event(db,'ReturnCompleted',id,id,{orderId:order.id,returnId:id,state:next.to});
  return returnCase(db,id);
}
