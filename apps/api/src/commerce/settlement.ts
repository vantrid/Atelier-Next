import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import type {Account,Permission} from '@atelier/contracts';
import {contentDigest} from '../ai.js';
import {can} from '../auth.js';
import {audit,one,type Database,type Tx} from '../db.js';
import {conflict,denied,missing,parse} from '../errors.js';
import {history,lockOrder,transition} from './orders.js';
import {actReturn,refundLimit} from './returns.js';
import {event} from './policy.js';
import {ghnSandboxShipment,vnPaySandboxNotice,vnPaySandboxPayment,vnPaySandboxRefund} from './sandbox-contracts.js';
import {sandboxTransport} from './sandbox-transport.js';

// Server-only fixture integration. No default fetch, credentials, HTTP route or automatic dispatch.
type Merchant=Parameters<typeof vnPaySandboxNotice>[0];
type Shop=Parameters<typeof ghnSandboxShipment>[0];
type Binding={tenant:string;merchant:Merchant;shop:Shop;transport:ReturnType<typeof sandboxTransport>};
type Common={key:string;orderId:string;amountVnd:number;actor:string};
type Instruction=Common&(
  |{kind:'PAY';transactionDate:string;expiresAt:string;ip:string;orderType:string}
  |{kind:'SHIP';parcel:Record<string,unknown>}
  |{kind:'REFUND';returnId:string;transactionDate:string;createdAt:string;ip:string}
);
type State='APPROVED'|'SENDING'|'PENDING_RECONCILIATION'|'CONFIRMED'|'NOT_EXECUTED';
type Row={request_key:string;order_id:string;return_id:string|null;kind:Instruction['kind'];account_code:string;
  approved_by:string;amount_vnd:string;snapshot_hash:string;state:State;provider_ref:string|null;evidence_ref:string|null;transaction_date:string|null};
const changed=()=>conflict('Giao dịch khác bản đã duyệt hoặc chưa đủ chứng từ.');
const compact=z.string().regex(/^[A-Za-z0-9_-]{1,50}$/);
const permission={PAY:'FINANCE',REFUND:'REFUNDS',SHIP:'SHIPPING'} as const;
function localOnly() {
  if(!['local','staging'].includes(process.env.ATELIER_MODE??'')) throw denied();
}
async function authorized(db:Tx,id:string,...rights:Permission[]) {
  const actor=await one<Account>(db,'SELECT id,name,email,role,grants FROM shop_users WHERE id=$1 AND active FOR SHARE',[id]);
  if(!actor||!rights.every(right=>can(actor,right))) throw denied();
  return actor;
}
async function locked(db:Tx,key:string) {
  const source=await one(db,'SELECT order_id FROM settlement_operations WHERE request_key=$1',[key]);
  if(!source) throw missing();
  const target=await lockOrder(db,source.order_id);
  const row=(await one<Row>(db,'SELECT * FROM settlement_operations WHERE request_key=$1 FOR UPDATE',[key]))!;
  return {row,target};
}
async function record(db:Tx,key:string,state:State,actor:string|null,ref?:string,evidence?:string) {
  const result=await one<Row>(db,`UPDATE settlement_operations SET state=$2,updated_at=clock_timestamp(),
    provider_ref=$3,evidence_ref=$4,reviewed_by=$5 WHERE request_key=$1 RETURNING *`,[key,state,ref,evidence,actor]);
  await audit(db,actor,key,'settlement.'+state.toLowerCase(),randomUUID());
  return result!;
}

type Route={tenant:string;host:string;merchantCode:string;shopId:number;credentialRef:string};
// Host, configuration and credential resolver are supplied by the server, never a callback.
export function sandboxLedger(database:Database,tenantId:string,verifiedHost:string,routes:readonly Route[],
  resolve:(ref:string)=>Omit<Binding,'transport'>|undefined,transport:Binding['transport']) {
  localOnly();
  for(const field of ['tenant','host','merchantCode','shopId','credentialRef'] as const) {
    if(new Set(routes.map(route=>route[field])).size!==routes.length) throw denied();
  }
  const route=routes.find(row=>row.tenant===tenantId&&row.host===verifiedHost);
  if(!route||!route.credentialRef||!z.uuid().safeParse(tenantId).success) throw denied();
  const entry=resolve(route.credentialRef);
  if(!entry||entry.tenant!==tenantId||entry.merchant.code!==route.merchantCode||entry.shop.id!==route.shopId||
    !/^[A-Z0-9]{8}$/.test(route.merchantCode)||!Number.isSafeInteger(route.shopId)||route.shopId<=0||
    entry.merchant.secret.length<16||!/^[A-Za-z0-9_-]{16,200}$/.test(entry.shop.token)) throw denied();
  let url:URL;
  try {url=new URL(entry.merchant.returnUrl);} catch {throw denied();}
  if(url.protocol!=='https:'||url.host!==verifiedHost||url.username||url.password||url.hash||url.search) throw denied();
  return boundLedger(database,{tenant:tenantId,merchant:{...entry.merchant},shop:{...entry.shop},transport});
}

function boundLedger(database:Database,binding:Binding) {
  const {tenant,merchant,shop,transport}=binding;
  const scope=<T>(fn:(db:Tx)=>Promise<T>)=>{localOnly();return database.inShop(tenant,fn);};
  const account=(kind:Row['kind'])=>kind==='SHIP'?String(shop.id):merchant.code;
  function check(row:Row) {
    if(row.account_code!==account(row.kind)) throw changed();
  }
  async function prepare(db:Tx,input:Instruction,claim:boolean) {
    const {kind,key,orderId,actor,amountVnd}=input;
    const target=await lockOrder(db,orderId);
    await authorized(db,actor,permission[kind],'APPROVE');
    const fingerprint=contentDigest({tenant,account:account(kind),input});
    const prior=await one<Row>(db,'SELECT * FROM settlement_operations WHERE request_key=$1 FOR UPDATE',[key]);
    if(prior&&prior.snapshot_hash!==fingerprint) throw changed();
    if(claim&&!prior) throw missing();
    if(prior&&(!claim||prior.state!=='APPROVED')) return {row:prior};
    const payment=(await one(db,'SELECT reference FROM order_payments WHERE order_id=$1',[orderId]))!;
    const reference:string=payment.reference;
    const requestId=key.replaceAll('-','');
    const amount=Number(target.amount);
    let send:()=>Promise<string|null>;
    let paymentUrl:string|undefined;
    if(kind==='SHIP') {
      if(target.delivery!=='GHN_MOCK'||target.status!=='PACKED'||amountVnd!==(target.provider==='COD'?amount:0)) throw changed();
      const payload={...input.parcel,clientCode:orderId,codVnd:amountVnd};
      ghnSandboxShipment(shop,payload);
      send=async()=>{
        const code=await transport.create(shop,payload);
        return verifyShipment(orderId,amountVnd,code);
      };
    } else if(kind==='REFUND') {
      const original=await one(db,`SELECT provider_ref,account_code,transaction_date FROM settlement_operations
        WHERE order_id=$1 AND kind='PAY' AND state='CONFIRMED'`,[orderId]);
      if(!original||original.transaction_date!==input.transactionDate||original.account_code!==merchant.code||target.provider!=='VNPAY_MOCK'||
        !await one(db,"SELECT 1 FROM return_cases WHERE order_id=$1 AND id=$2 AND state='RECEIVED' FOR UPDATE",
          [orderId,input.returnId])) throw changed();
      const available=await refundLimit(db,input.returnId)+(prior?amountVnd:0);
      const payload={requestId,reference,providerTransaction:original.provider_ref,transactionDate:input.transactionDate,
        createdAt:input.createdAt,ip:input.ip,actorReference:actor.replaceAll('-',''),amountVnd,
        paidVnd:Number(target.captured),refundableVnd:available};
      vnPaySandboxRefund(merchant,payload);
      send=async()=>{
        const response=await transport.refund(merchant,payload);
        return response.outcome==='SUCCEEDED'?response.responseId:null;
      };
    } else {
      if(target.provider!=='VNPAY_MOCK'||target.status!=='NEW'||target.paymentStatus!=='AWAITING'||
        target.expired||amountVnd!==amount||!/^\d{14}$/.test(input.transactionDate)) throw changed();
      // Pay is confirmed only by an authenticated IPN or a read-only query.
      paymentUrl=vnPaySandboxPayment(merchant,{reference,amountVnd,createdAt:input.transactionDate,
        expiresAt:input.expiresAt,ip:input.ip,orderType:input.orderType});
      send=async()=>null;
    }
    if(prior) return {row:await record(db,key,'SENDING',actor),send,paymentUrl};
    const row=(await one<Row>(db,`INSERT INTO settlement_operations
      (tenant_id,request_key,order_id,return_id,kind,account_code,amount_vnd,snapshot_hash,approved_by,transaction_date)
      VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [key,orderId,kind==='REFUND'?input.returnId:null,kind,account(kind),amountVnd,fingerprint,actor,kind==='SHIP'?null:input.transactionDate]))!;
    await audit(db,actor,key,'settlement.approved',randomUUID());
    return {row};
  }
  async function verifyShipment(clientCode:string,codVnd:number,orderCode:string) {
    const packet=await transport.track(shop,{clientCode,codVnd,orderCode});
    return ['READY','DISPATCHED','IN_TRANSIT','DELIVERED'].includes(packet.status)?orderCode:null;
  }
  async function finish(key:string,ref:string|null,review?:{by:string;evidence:string;failed:boolean}) {
    return scope(async db=>{
      const {row,target}=await locked(db,key);
      check(row);
      if(review) await authorized(db,review.by,'FINANCE','APPROVE',permission[row.kind]);
      if(row.state==='CONFIRMED'||row.state==='NOT_EXECUTED') {
        if((ref&&row.provider_ref!==ref)||(review&&(row.evidence_ref!==review.evidence||
          review.failed!==(row.state==='NOT_EXECUTED')))) throw changed();
        return row;
      }
      if(review) {
        if(row.state!=='PENDING_RECONCILIATION'&&row.state!=='APPROVED') throw changed();
        if(review.failed) return record(db,key,'NOT_EXECUTED',review.by,undefined,review.evidence);
      }
      if(row.state==='APPROVED') throw changed();
      if(!ref) return row.state==='SENDING'?record(db,key,'PENDING_RECONCILIATION',null):row;
      const actor=await authorized(db,review?.by??row.approved_by,permission[row.kind],'APPROVE');
      const result=await record(db,key,'CONFIRMED',actor.id,parse(compact,ref),review?.evidence);
      if(row.kind==='REFUND') {
        await actReturn(db,row.return_id!,{action:'REFUND',key,amount:Number(row.amount_vnd),reference:'VNP-'+ref,
          note:'Đã xác minh hoàn tiền thử nghiệm'},actor);
      } else if(row.kind==='SHIP') {
        await transition(db,row.order_id,{action:'DISPATCH'},actor);
      } else {
        if(target.status!=='NEW'||target.paymentStatus!=='AWAITING'||target.stockState!=='HELD'||
          target.amount!==row.amount_vnd) throw changed();
        await db.query("UPDATE order_payments SET status='PAID',captured=amount,paid_at=now() WHERE order_id=$1",[target.id]);
        await db.query('UPDATE orders SET hold_until=NULL WHERE id=$1',[target.id]);
        await history(db,target.id,'payment.paid',target.status,actor.id);
        await event(db,'PaymentSucceeded',target.id,target.id,{orderId:target.id,provider:target.provider,amount:Number(target.amount)});
      }
      return result;
    });
  }
  async function lookup(key:string,kind:Row['kind']) {
    return scope(async db=>{
      const {row}=await locked(db,key);
      check(row);
      if(row.kind!==kind||!['SENDING','PENDING_RECONCILIATION','CONFIRMED'].includes(row.state)) throw changed();
      const payment=(await one(db,'SELECT reference FROM order_payments WHERE order_id=$1',[row.order_id]))!;
      return {row,reference:payment.reference as string,amountVnd:Number(row.amount_vnd)};
    });
  }
  return {
    approve:(input:Instruction)=>scope(async db=>(await prepare(db,input,false)).row),
    async dispatch(input:Instruction) {
      const {row,send,paymentUrl}=await scope(db=>prepare(db,input,true));
      if(!send) return row;
      // The transaction owning SENDING is already committed. Never repeat a write on timeout.
      let result:string|null=null;
      try {result=await send();} catch { /* retain reservation until independent verification */ }
      const finished=await finish(input.key,result);
      return paymentUrl&&finished.state==='PENDING_RECONCILIATION'?{...finished,paymentUrl}:finished;
    },
    async notice(key:string,query:URLSearchParams) {
      const {reference,amountVnd}=await lookup(key,'PAY');
      const packet=vnPaySandboxNotice(merchant,query,{reference,amountVnd});
      return finish(key,packet.outcome==='SUCCEEDED'?packet.providerTransaction:null);
    },
    async queryPayment(key:string,query:{requestId:string;transactionDate:string;createdAt:string;ip:string}) {
      const {reference,amountVnd,row}=await lookup(key,'PAY');
      if(row.transaction_date!==query.transactionDate) throw changed();
      const packet=await transport.query(merchant,{...query,reference},amountVnd);
      return finish(key,packet.outcome==='SUCCEEDED'?packet.providerTransaction:null);
    },
    async findShipment(key:string,code:string) {
      const {row,amountVnd}=await lookup(key,'SHIP');
      return finish(key,await verifyShipment(row.order_id,amountVnd,code));
    },
    // A callback requests a fresh read of a known shipment. It cannot post a payment.
    async shipmentHint(hint:{shopId:number;orderCode:string}) {
      if(hint.shopId!==shop.id||!compact.safeParse(hint.orderCode).success) throw changed();
      const row=await scope(db=>one<Row>(db,`SELECT * FROM settlement_operations WHERE kind='SHIP'
        AND state='CONFIRMED' AND account_code=$1 AND provider_ref=$2`,[String(shop.id),hint.orderCode]));
      if(!row) throw missing();
      return transport.track(shop,{orderCode:row.provider_ref!,clientCode:row.order_id,codVnd:Number(row.amount_vnd)});
    },
    async verifyTransfer(key:string) {
      const {row,amountVnd}=await lookup(key,'SHIP');
      if(!row.provider_ref||amountVnd<=0) throw changed();
      const packet=await transport.track(shop,{orderCode:row.provider_ref,clientCode:row.order_id,codVnd:amountVnd});
      if(packet.status!=='DELIVERED'||!packet.collected||!packet.transferred) throw changed();
      await scope(db=>db.query(`UPDATE settlement_operations SET transferred_at=coalesce(transferred_at,now())
        WHERE request_key=$1 AND state='CONFIRMED' AND provider_ref=$2`,[key,row.provider_ref]));
    },
    // QueryDr only concerns the original payment. Refund review requires its own statement line.
    async review(key:string,by:string,line:{orderId:string;account:string;amountVnd:number;requestId:string;
      evidence:string;outcome:'NOT_EXECUTED'|'REFUNDED';refundRef?:string}) {
      const row=await scope(async db=>(await locked(db,key)).row);
      if(line.orderId!==row.order_id||line.requestId!==key.replaceAll('-','')||line.account!==row.account_code||
        line.amountVnd!==Number(row.amount_vnd)||!['NOT_EXECUTED','REFUNDED'].includes(line.outcome)) throw changed();
      const failed=line.outcome==='NOT_EXECUTED';
      if(!failed&&(row.kind!=='REFUND'||!line.refundRef)) throw changed();
      return finish(key,failed?null:line.refundRef!,{by,evidence:parse(compact,line.evidence),failed});
    },
  };
}
