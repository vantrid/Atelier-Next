import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

export async function rounds({app,db,q,first,buyer,actors,owner,address,variantId,balance,mark}){
 const {updateCart,createQuote,checkout}=await app('commerce/checkout');
 const {transition}=await app('commerce/orders');
 const {actReturn,requestReturn}=await app('commerce/returns');
 const staff=actors.find(a=>a.role==='STAFF');
 const base=await balance();
 const before=await first('SELECT price FROM variants WHERE id=$1',[variantId]);
 const veto=e=>e.status===409;
 await q('SAVEPOINT returns_test');
 await q("UPDATE shop_users SET grants='{RETURNS,ORDERS}' WHERE id=$1",[staff.id]);
 const receiver=await first('SELECT id,role,grants FROM shop_users WHERE id=$1',[staff.id]);
 const quote=async()=>{
  await updateCart(db,buyer.id,{variantId,quantity:2,mode:'set'});
  return createQuote(db,buyer.id,{addressId:address.id,payment:'COD',delivery:'MANUAL'});
 };
 const place=quoteId=>checkout(db,buyer.id,{quoteId,key:randomUUID()});
 const stale=await quote();
 for(const [sql,error] of [
  ['UPDATE variants SET price=price+1000','QUOTE_CHANGED'],
  ['UPDATE variants SET on_hand=0','OUT_OF_STOCK'],
  ['UPDATE commerce_settings SET manual_fee=manual_fee+1000','QUOTE_CHANGED']
 ]){
  await q('SAVEPOINT quote_change');
  await q(sql);
  await assert.rejects(place(stale.id),e=>e.code===error);
  await q('ROLLBACK TO quote_change');
 }
 const fail=await place((await quote()).id);
 for(const action of ['CONFIRM','PREPARE','PACK','DISPATCH','TRANSIT','FAIL'])
  await transition(db,fail.id,{action,tracking:'FAIL-001'},owner);
 await assert.rejects(transition(db,fail.id,{action:'FAILED_RETURN'},owner),veto);
 const inspect={action:'FAILED_RETURN',inspected:[{variantId,restocked:2}]};
 await transition(db,fail.id,inspect,owner);
 await assert.rejects(transition(db,fail.id,inspect,owner),veto);
 assert.deepEqual(await balance(),base);
 const order=await place((await quote()).id);
 for(const action of ['CONFIRM','PREPARE','PACK','DISPATCH','TRANSIT','DELIVER','COMPLETE'])
  await transition(db,order.id,{action,tracking:'SPLIT-001'},owner);
 const request=()=>requestReturn(db,buyer.id,{orderId:order.id,reason:'Kiểm nhận từng đợt',lines:[{variantId,quantity:1}]});
 for(const restocked of [0,1]){
  const receipt=await request();
  const act=(input,actor=receiver)=>actReturn(db,receipt.id,{note:'Kiểm nhận mẫu',...input},actor);
  await act({action:'APPROVE'});
  const receive={action:'RECEIVE',lines:[{variantId,received:1,restocked}]};
  await act(receive);await assert.rejects(act(receive),veto);
  const refund={action:'REFUND',key:randomUUID(),amount:before.price,reference:'ROUND-'+restocked};
  await assert.rejects(act(refund),e=>e.status===403);
  await assert.rejects(act({...refund,amount:before.price+1},owner),veto);
  await act(refund,owner);await act(refund,owner);
  await assert.rejects(act({...refund,key:randomUUID()},owner),veto);
  await assert.rejects(act({...refund,amount:1},owner),veto);
  const total=await first('SELECT sum(amount)::int refunded,count(*)::int n FROM refunds WHERE order_id=$1',[order.id]);
  assert.deepEqual(total,{refunded:(1+restocked)*before.price,n:1+restocked});
  assert.deepEqual(await balance(),{on_hand:base.on_hand-2+restocked,reserved:0});
 }
 await assert.rejects(request(),veto);
 const cases=await q(`SELECT c.state,l.received,l.restocked,f.amount::int,
  (SELECT count(*)::int FROM stock_moves m WHERE m.source_id=c.id AND m.kind='RETURN') moves
  FROM return_cases c JOIN return_lines l ON c.id=l.return_id JOIN refunds f ON f.return_id=c.id
  WHERE c.order_id=$1 ORDER BY l.restocked`,[order.id]);
 assert.deepEqual(cases,[0,1].map(n=>({state:'REFUNDED',received:1,restocked:n,amount:before.price,moves:n})));
 const result={goods:before.price*2,charged:order.total,rounds:2,restocked:1,damaged:1,duplicates:0,
  staffRefund:403,failedDelivery:'RETURNED',stalePrice:409,shortStock:409,staleFee:409,cases};
 await q('ROLLBACK TO returns_test');
 assert.deepEqual(await balance(),base);
 mark('returnRounds',result);
}
