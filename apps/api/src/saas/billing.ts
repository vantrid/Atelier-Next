import {randomUUID} from 'node:crypto';
import type {Input,PricingVersion,ServicePayment,ServicePeriod,ServiceStatement,StatementAdjustment,StatementDetail,
  StatementLine,UsageSummary,adjustmentInput,pricingInput,reconcilePaymentInput,statementInput} from '@atelier/contracts';
import {digest} from '../auth.js';
import {audit,one,type Tx} from '../db.js';
import {conflict,missing} from '../errors.js';
import {PERIOD_FIELDS,PERIOD_FROM} from './service.js';

const PRICE_FIELDS=`id,version,meter,rate_micros_vnd::float8 AS "rateMicrosVnd",included_units AS "includedUnits",
  allow_overage AS "allowOverage",effective_at AS "effectiveAt"`;
export async function pricing(db:Tx) {
  return (await db.query<PricingVersion>('SELECT '+PRICE_FIELDS+' FROM saas_pricing ORDER BY version DESC LIMIT 100')).rows;
}
export async function priceVersion(db:Tx,input:Input<typeof pricingInput>,actor:string,trace:string) {
  await db.query('SELECT pg_advisory_xact_lock(91504)');
  const created=(await one<PricingVersion>(db,`INSERT INTO saas_pricing(version,meter,rate_micros_vnd,included_units,allow_overage,effective_at)
    SELECT coalesce(max(version),0)+1,$1,$2,$3,$4,$5 FROM saas_pricing RETURNING `+PRICE_FIELDS,
  [input.meter,input.rateMicrosVnd,input.includedUnits,input.allowOverage,input.effectiveAt]))!;
  await audit(db,actor,created.id,'saas.pricing_version_created',trace,'platform');
  return created;
}
export function priceUsage(policy:PricingVersion|null,usage:{tokens:number;requests:number;tasks:number}) {
  if(!policy||!policy.allowOverage) return 0n;
  const quantity=policy.meter==='TOKENS'?usage.tokens:policy.meter==='REQUEST'?usage.requests:usage.tasks;
  const excess=Math.max(0,quantity-policy.includedUnits);
  return (BigInt(excess)*BigInt(policy.rateMicrosVnd)+999_999n)/1_000_000n;
}

export async function metering(db:Tx,period?:ServicePeriod):Promise<UsageSummary> {
  // The day summary survives conversation cleanup. Its UTC day keys are observation buckets, not billing events.
  // Neither old provider observations nor platform smoke rows have the independently reconciled customer provenance required to charge.
  const days=period?[period.startedOn,period.endedOn]:[null,null];
  const rows=(await one<Omit<UsageSummary,'eligible'>>(db,`SELECT
    coalesce(sum(calls) FILTER(WHERE usage_kind='MOCK'),0)::float8 AS mock,
    coalesce(sum(calls) FILTER(WHERE usage_kind='FIXTURE'),0)::float8 AS fixture,
    coalesce(sum(calls) FILTER(WHERE usage_kind IN ('UNKNOWN','RESERVED')),0)::float8 AS unknown,
    coalesce(sum(calls) FILTER(WHERE usage_kind='REPORTED'),0)::float8 AS unreconciled,
    (SELECT count(*)::float8 FROM ai_usage WHERE ($3::timestamptz IS NULL OR created_at >= $3)
      AND ($4::timestamptz IS NULL OR created_at < $4)) AS "legacyMock"
    FROM ai_usage_signals WHERE tenant_id=current_tenant()
      AND ($1::date IS NULL OR usage_day>=$1) AND ($2::date IS NULL OR usage_day<$2)`,
  [...days,period?.startsAt??null,period?.endsAt??null]))!;
  return {...rows,eligible:0};
}

type StatementRow=Omit<ServiceStatement,'period'|'state'|'balanceVnd'> & {period:ServicePeriod;late:boolean};
const STATEMENT_QUERY=`SELECT i.id,i.number,i.period_id AS "periodId",i.payer_name AS "payerName",i.amount_vnd::float8 AS "amountVnd",
  i.currency,i.issued_at AS "issuedAt",i.due_at AS "dueAt",i.pricing_id AS "pricingId",i.lines,i.usage_summary AS usage,i.due_at<now() AS late,
  coalesce((SELECT sum(q.amount_vnd) FROM saas_service_payments q
    WHERE q.tenant_id=i.tenant_id AND q.statement_id=i.id AND q.state='SUCCEEDED'),0)::float8 AS "settledVnd",
  coalesce((SELECT sum(q.amount_vnd) FROM saas_statement_adjustments q
    WHERE q.tenant_id=i.tenant_id AND q.statement_id=i.id AND q.kind='CREDIT'),0)::float8 AS "creditVnd",
  coalesce((SELECT sum(q.amount_vnd) FROM saas_statement_adjustments q
    WHERE q.tenant_id=i.tenant_id AND q.statement_id=i.id AND q.kind='REFUND'),0)::float8 AS "refundVnd",
  (SELECT row_to_json(snapshot) FROM (SELECT `+PERIOD_FIELDS+PERIOD_FROM+`WHERE b.tenant_id=i.tenant_id AND b.id=i.period_id) snapshot) AS period
  FROM saas_statements i `;
function statementView({late,...row}:StatementRow):ServiceStatement {
  const balanceVnd=row.amountVnd-row.creditVnd-row.settledVnd;
  return {...row,balanceVnd,state:balanceVnd===0?'SETTLED':late?'OVERDUE':'ISSUED'};
}
export async function statements(db:Tx) {
  const rows=(await db.query<StatementRow>(STATEMENT_QUERY+'ORDER BY i.issued_at DESC,i.id LIMIT 100')).rows;
  return rows.map(statementView);
}
const PAYMENT_FIELDS=`id,state,amount_vnd::float8 AS "amountVnd",adapter,recorded_at AS "recordedAt",
  settled_at AS "settledAt",review_started_at AS "reviewStartedAt"`;
const ADJUSTMENT_FIELDS=`id,kind,amount_vnd::float8 AS "amountVnd",reason,created_at AS "createdAt"`;
export async function statement(db:Tx,id:string):Promise<StatementDetail> {
  const row=await one<StatementRow>(db,STATEMENT_QUERY+'WHERE i.id=$1',[id]);
  if(!row) throw missing();
  return {...statementView(row),payments:(await db.query<ServicePayment>('SELECT '+PAYMENT_FIELDS+
    ' FROM saas_service_payments WHERE statement_id=$1 ORDER BY recorded_at',[id])).rows,
    adjustments:(await db.query<StatementAdjustment>('SELECT '+ADJUSTMENT_FIELDS+
      ' FROM saas_statement_adjustments WHERE statement_id=$1 ORDER BY created_at',[id])).rows};
}
export async function issueStatement(db:Tx,input:Input<typeof statementInput>,actor:string,trace:string) {
  // A period cannot have competing statements, including retries from a second platform process.
  await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1,91506))',[input.periodId]);
  const billingPeriod=await one<ServicePeriod>(db,'SELECT '+PERIOD_FIELDS+PERIOD_FROM+
    'WHERE b.id=$1 AND b.starts_at<=now()',[input.periodId]);
  if(!billingPeriod) throw missing();
  const inputHash=digest(JSON.stringify(input));
  const prior=await one<{id:string;hash:string}>(db,'SELECT id,input_hash AS hash FROM saas_statements WHERE period_id=$1',[input.periodId]);
  if(prior) {
    if(prior.hash!==inputHash) throw conflict('Kỳ này đã chốt. Tạo chứng từ điều chỉnh nếu cần.');
    return statement(db,prior.id);
  }
  const payer=await one<{name:string}>(db,'SELECT coalesce(owner_name,name) AS name FROM shops WHERE id=current_tenant()');
  if(!payer) throw missing();
  const policy=await one<PricingVersion>(db,'SELECT '+PRICE_FIELDS+
    ' FROM saas_pricing WHERE effective_at<=$1 ORDER BY effective_at DESC,version DESC LIMIT 1',[billingPeriod.startsAt]);
  const usage=await metering(db,billingPeriod);
  const priced=priceUsage(policy??null,{tokens:usage.eligible,requests:usage.eligible,tasks:usage.eligible});
  const lines:StatementLine[]=[
    {kind:'SUBSCRIPTION',label:billingPeriod.kind==='TRIAL'?'Kỳ dùng thử':'Phí dịch vụ '+billingPeriod.planName,
      amountVnd:billingPeriod.monthlyVnd,source:billingPeriod.planVersionId},
    {kind:'AI',label:'AI đủ điều kiện tính phí',amountVnd:Number(priced),source:policy?.id??'NO_APPROVED_METER'},
    ...input.items.map(item=>({kind:item.kind,label:item.reason,amountVnd:item.kind==='DISCOUNT'?-item.amountVnd:item.amountVnd,source:'PLATFORM_ADJUSTMENT'})),
  ];
  const amount=lines.reduce((total,line)=>total+BigInt(line.amountVnd),0n);
  if(amount<0n||amount>5_000_000_000n) throw conflict('Tổng phí ngoài phạm vi chứng từ cục bộ.');
  const id=randomUUID();
  const number='AT-SVC-'+billingPeriod.startedOn.slice(0,7).replace('-','')+'-'+id.toUpperCase();
  await db.query(`INSERT INTO saas_statements(tenant_id,id,period_id,number,payer_name,pricing_id,amount_vnd,input_hash,lines,usage_summary,due_at)
    VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7,$8,$9,now()+$10*interval '24 hours')`,
  [id,billingPeriod.id,number,payer.name,policy?.id??null,amount.toString(),inputHash,JSON.stringify(lines),JSON.stringify(usage),input.dueDays]);
  await audit(db,actor,id,'saas.statement_issued',trace,'platform');
  return statement(db,id);
}

export interface ServicePaymentAdapter {
  readonly key:'SERVICE_MOCK';
  verify(input:Input<typeof reconcilePaymentInput>,expectedVnd:number):Input<typeof reconcilePaymentInput>['result'];
}
export const servicePayments:ServicePaymentAdapter={
  key:'SERVICE_MOCK',
  verify(input,expectedVnd) {
    if(input.amountVnd!==expectedVnd) throw conflict('Số tiền đối soát không khớp chứng từ.');
    return input.result;
  },
};
function allowMockPayment() {
  if(!['local','staging'].includes(process.env.ATELIER_MODE??'')) throw conflict('Thanh toán dịch vụ thử nghiệm chỉ dùng cục bộ hoặc staging.');
}
async function lockStatement(db:Tx,id:string) {
  await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1,91505))',[id]);
  if(!await one(db,'SELECT id FROM saas_statements WHERE id=$1',[id])) throw missing();
}
export async function openPayment(db:Tx,id:string,key:string,actor:string,trace:string) {
  allowMockPayment();
  await lockStatement(db,id);
  // Different statements can race for one key. Serialize both primary and replay lookups.
  await db.query('SELECT pg_advisory_xact_lock(hashtextextended(current_tenant()::text || $1::uuid::text,91507))',[key]);
  const prior=await one<ServicePayment&{statementId:string}>(db,'SELECT '+PAYMENT_FIELDS+
    ',statement_id AS "statementId" FROM saas_service_payments WHERE request_key=$1 OR id='+
    '(SELECT payment_id FROM saas_payment_replays WHERE request_key=$1)',[key]);
  if(prior) {
    if(prior.statementId!==id) throw conflict('Mã thanh toán đã dùng cho chứng từ khác.');
    return prior;
  }
  const open=await one<ServicePayment>(db,'SELECT '+PAYMENT_FIELDS+" FROM saas_service_payments WHERE statement_id=$1 AND state='PENDING'",[id]);
  if(open) {
    await db.query('INSERT INTO saas_payment_replays(tenant_id,request_key,payment_id) VALUES(current_tenant(),$1,$2)',[key,open.id]);
    return open;
  }
  const {balanceVnd}=await statement(db,id);
  if(balanceVnd<=0) throw conflict('Chứng từ đã được tất toán.');
  const payment=(await one<ServicePayment>(db,`INSERT INTO saas_service_payments(tenant_id,statement_id,request_key,amount_vnd,adapter)
    VALUES(current_tenant(),$1,$2,$3,$4) RETURNING `+PAYMENT_FIELDS,[id,key,balanceVnd,servicePayments.key]))!;
  await audit(db,actor,payment.id,'saas.mock_payment_opened',trace);
  return payment;
}
export async function reconcilePayment(db:Tx,id:string,input:Input<typeof reconcilePaymentInput>,actor:string,trace:string) {
  allowMockPayment();
  const source=await one<{id:string}>(db,'SELECT statement_id AS id FROM saas_service_payments WHERE id=$1',[id]);
  if(!source) throw missing();
  await lockStatement(db,source.id);
  const prior=(await one<ServicePayment&{eventId:string|null}>(db,'SELECT '+PAYMENT_FIELDS+
    ',event_key AS "eventId" FROM saas_service_payments WHERE id=$1 FOR UPDATE',[id]))!;
  const result=servicePayments.verify(input,prior.amountVnd);
  await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1,91506))',[input.eventId]);
  const used=await one(db,`SELECT id,review_event FROM saas_service_payments
    WHERE review_event=$1 OR event_key=$1`,[input.eventId]);
  if(used&&(used.id!==id||(used.review_event===input.eventId)!==(result==='UNCERTAIN')))
    throw conflict('Mã sự kiện đã gắn với kết quả khác.');
  if(result==='UNCERTAIN') {
    if(used) return prior;
    if(prior.state!=='PENDING'||prior.reviewStartedAt) throw conflict('Giao dịch đã được xử lý hoặc đang đối soát.');
    const review=(await one<ServicePayment>(db,`UPDATE saas_service_payments SET review_event=$2,review_started_at=now()
      WHERE id=$1 RETURNING `+PAYMENT_FIELDS,[id,input.eventId]))!;
    await audit(db,actor,id,'saas.mock_payment_review',trace,'platform');
    return review;
  }
  if(prior.state!=='PENDING') {
    if(prior.eventId===input.eventId&&prior.state===result) return prior;
    throw conflict('Giao dịch mô phỏng đã được xử lý.');
  }
  if(result==='SUCCEEDED'&&(await statement(db,source.id)).balanceVnd!==prior.amountVnd)
    throw conflict('Số phải trả đã thay đổi. Đối soát lại giao dịch.');
  const updated=(await one<ServicePayment>(db,`UPDATE saas_service_payments SET state=$2,event_key=$3,settled_at=now()
    WHERE id=$1 RETURNING `+PAYMENT_FIELDS,[id,result,input.eventId]))!;
  await audit(db,actor,id,'saas.mock_payment_reconciled',trace,'platform');
  return updated;
}
export async function adjustStatement(db:Tx,id:string,input:Input<typeof adjustmentInput>,actor:string,trace:string) {
  await lockStatement(db,id);
  const prior=await one<StatementAdjustment&{statementId:string;paymentId:string|null}>(db,'SELECT '+ADJUSTMENT_FIELDS+
    ',statement_id AS "statementId",payment_id AS "paymentId" FROM saas_statement_adjustments WHERE request_key=$1',[input.key]);
  const paymentId=input.kind==='REFUND'?input.paymentId:null;
  if(prior) {
    if(prior.statementId!==id||prior.paymentId!==paymentId||prior.amountVnd!==input.amountVnd||prior.reason!==input.reason||prior.kind!==input.kind)
      throw conflict('Mã điều chỉnh đã dùng cho nội dung khác.');
    return prior;
  }
  const view=await statement(db,id);
  if(view.payments.some(item=>item.state==='PENDING')) throw conflict('Kết thúc giao dịch đang chờ trước khi điều chỉnh.');
  if(input.kind==='CREDIT'&&input.amountVnd>view.balanceVnd) throw conflict('Giảm trừ vượt số dư phải trả.');
  if(input.kind==='REFUND') {
    const original=view.payments.find(item=>item.id===input.paymentId&&item.state==='SUCCEEDED');
    const total=(await one<{refunded:number}>(db,`SELECT coalesce(sum(amount_vnd),0)::float8 AS refunded
      FROM saas_statement_adjustments WHERE payment_id=$1 AND kind='REFUND'`,[input.paymentId]))!.refunded;
    if(!original||input.amountVnd+total>original.amountVnd) throw conflict('Hoàn điều chỉnh vượt số đã đối soát.');
  }
  const made=(await one<StatementAdjustment>(db,`INSERT INTO saas_statement_adjustments(tenant_id,statement_id,kind,payment_id,
    request_key,amount_vnd,reason,acted_by) VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7) RETURNING `+ADJUSTMENT_FIELDS,
  [id,input.kind,paymentId,input.key,input.amountVnd,input.reason,actor]))!;
  await audit(db,actor,made.id,'saas.statement_adjusted',trace,'platform');
  return made;
}

export function statementCsv(view:StatementDetail) {
  const rows=[
    ['Chứng từ phí dịch vụ nội bộ',view.number],
    ['Chủ thể thanh toán',view.payerName],
    ['Kỳ dịch vụ',view.period.startedOn,view.period.endedOn],
    ['Khoản phí','Nội dung','VND','Nguồn'],
    ...view.lines.map(line=>[line.kind,line.label,line.amountVnd,line.source]),
    ...view.adjustments.map(line=>[line.kind,line.reason,-line.amountVnd,line.id]),
    ...view.payments.map(line=>[line.adapter,line.state,line.amountVnd,line.id]),
    ['Số dư phải trả',view.balanceVnd],
  ];
  return '\uFEFF'+rows.map(row=>row.map(item=>{
    const value=String(item);
    const safe=typeof item==='string'&&/^[\s\uFEFF]*[=+@-]/.test(value)?"'"+value:value;
    return '"'+safe.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n')+'\r\n';
}
