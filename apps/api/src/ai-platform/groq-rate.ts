import {createHash,randomUUID} from 'node:crypto';
import {GROQ_INTERNAL,GROQ_MODEL,type GroqLimitView,type Input,type groqApprovalInput} from '@atelier/contracts';
import {audit,one,type Tx} from '../db.js';
import {conflict} from '../errors.js';
import {GatewayFault} from './gateway.js';
import {GroqFault,type GroqResult} from './groq.js';

const smokeLimit=10;
const leaseSeconds=18;
type Control={version:number;enabled:boolean;providerEnabled:boolean;verified:boolean;approvalId:string|null;approvedUntil:string|null;
  rpm:number|null;rpd:number|null;tpm:number|null;tpd:number|null;itpm:number|null;otpm:number|null;
  headerRpd:number|null;headerTpm:number|null;requestsLeft:number|null;tokensLeft:number|null;
  blockedUntil:string|null;blocked:boolean;health:string|null};
type Counters=GroqLimitView['usage']&{inputMinute:number;outputMinute:number;usedSmoke:number;estimated:number|null};
async function control(db:Tx,lock=false) {
  return (await one<Control>(db,`SELECT g.version,g.enabled,p.enabled AND m.enabled AS "providerEnabled",
    coalesce(g.approved_until>clock_timestamp(),false) AS verified,g.approval_id AS "approvalId",
    g.approved_until AS "approvedUntil",g.rpm,g.rpd,g.tpm,g.tpd,g.itpm,g.otpm,g.header_rpd AS "headerRpd",g.header_tpm AS "headerTpm",
    CASE WHEN g.request_reset_at>clock_timestamp() THEN g.remaining_requests END AS "requestsLeft",
    CASE WHEN g.token_reset_at>clock_timestamp() THEN g.remaining_tokens END AS "tokensLeft",
    g.blocked_until AS "blockedUntil",coalesce(g.blocked_until>clock_timestamp(),false) AS blocked,g.health
    FROM ai_groq_control g JOIN ai_providers p ON p.key='groq'
    JOIN ai_models m ON m.provider_key=p.key AND m.model_id=$1 WHERE g.singleton`+
    (lock?' FOR UPDATE OF g':''),[GROQ_MODEL]))!;
}
export function groqEnvironment() {
  const key=process.env.GROQ_API_KEY;
  const credential=key&&/^gsk_[A-Za-z0-9_-]{20,150}$/.test(key)?key:null;
  return {credential,egress:process.env.ATELIER_AI_EGRESS==='groq-fixtures'};
}
function caps(gate:Control) {
  return {rpm:Math.min(GROQ_INTERNAL.rpm,gate.rpm??Infinity),
    rpd:Math.min(GROQ_INTERNAL.rpd,gate.rpd??Infinity,gate.headerRpd??Infinity),
    tpm:Math.min(GROQ_INTERNAL.tpm,gate.tpm??Infinity,gate.headerTpm??Infinity),
    tpd:Math.min(GROQ_INTERNAL.tpd,gate.tpd??Infinity),concurrent:GROQ_INTERNAL.concurrent};
}
async function counters(db:Tx,approvalId:string|null) {
  return (await one<Counters>(db,`WITH slots AS (
      SELECT *,created_at>now()-interval '1 minute' AS recent,
       CASE WHEN state='RELEASED' THEN 0 ELSE coalesce(input_tokens,reserved_input) END AS in_use,
       CASE WHEN state='RELEASED' THEN 0 ELSE coalesce(output_tokens,reserved_output) END AS out_use
      FROM ai_groq_calls WHERE created_at>now()-interval '1 day'
    ) SELECT count(*) FILTER(WHERE recent AND state<>'RELEASED')::int AS rpm,
      count(*) FILTER(WHERE state<>'RELEASED')::int AS rpd,
      coalesce(sum(in_use+out_use) FILTER(WHERE recent),0)::int AS tpm,
      coalesce(sum(in_use+out_use),0)::int AS tpd,
      coalesce(sum(in_use) FILTER(WHERE recent),0)::int AS "inputMinute",
      coalesce(sum(out_use) FILTER(WHERE recent),0)::int AS "outputMinute",
      count(*) FILTER(WHERE state='RESERVED' AND created_at>now()-$2*interval '1 second')::int AS "inFlight",
      count(*) FILTER(WHERE state='REPORTED')::int AS reported,
      count(*) FILTER(WHERE state='UNKNOWN' OR state='RESERVED' AND created_at<=now()-$2*interval '1 second')::int AS unknown,
      count(*) FILTER(WHERE error_code='AI_RATE_LIMIT')::int AS "rateErrors",
      count(*) FILTER(WHERE approval_id=$1 AND state<>'RELEASED')::int AS "usedSmoke",
      sum(estimated_micros)::float8 AS estimated FROM slots`,[approvalId,leaseSeconds]))!;
}
export async function groqStatus(db:Tx):Promise<GroqLimitView> {
  const environment=groqEnvironment();
  const gate=await control(db);
  const {inputMinute:_,outputMinute:__,usedSmoke,estimated,...usage}=await counters(db,gate.approvalId);
  return {model:GROQ_MODEL,credentialConfigured:!!environment.credential,configuredEgress:environment.egress,
    canProbe:environment.egress&&!!environment.credential&&gate.enabled&&gate.providerEnabled&&gate.verified&&!gate.blocked&&
      usedSmoke<smokeLimit&&gate.health!=='AI_AUTH',
    enabled:gate.enabled,approvedUntil:gate.approvedUntil,version:gate.version,remainingSmokeRequests:gate.verified?smokeLimit-usedSmoke:0,
    blockedUntil:gate.blocked?gate.blockedUntil:null,limits:caps(gate),usage,admittedBudgetVnd:0,verifiedSpendVnd:null,
    health:gate.health,referenceEstimateMicrosUsd:estimated};
}
export async function configureGroq(db:Tx,actor:string,trace:string,input:Input<typeof groqApprovalInput>) {
  const approvalId=randomUUID();
  const reference=input.reference?createHash('sha256').update(input.reference).digest('hex'):null;
  const result=await db.query(`UPDATE ai_groq_control SET enabled=$1,version=version+1,
    approval_id=CASE WHEN $1 THEN $3::uuid END,approval_reference_hash=CASE WHEN $1 THEN $4::text END,
    approved_until=CASE WHEN $1 THEN now()+interval '1 hour' END,
    rpm=$5,rpd=$6,tpm=$7,tpd=$8,itpm=$9,otpm=$10,
    health=CASE WHEN health='AI_AUTH' AND $1 THEN NULL ELSE health END
    WHERE singleton AND version=$2`,
  [input.enabled,input.version,approvalId,reference,input.rpm??null,input.rpd??null,input.tpm??null,input.tpd??null,input.itpm??null,input.otpm??null]);
  if(!result.rowCount) throw conflict('Đọc lại cấu hình Groq trước khi lưu.');
  await db.query("UPDATE ai_providers SET enabled=$1,version=version+1,updated_at=now() WHERE key='groq'",[input.enabled]);
  await audit(db,actor,approvalId,input.enabled?'ai_groq.approved_fixtures':'ai_groq.disabled',trace,'platform');
  return groqStatus(db);
}
export async function reserveGroq(db:Tx,trace:string,input:number,output:number) {
  const gate=await control(db,true);
  if(!gate.enabled||!gate.providerEnabled||!gate.verified||gate.health==='AI_AUTH') throw new GroqFault('AI_EGRESS_DISABLED');
  if(!Number.isSafeInteger(input)||input<1||input>6000||!Number.isSafeInteger(output)||output<1||output>1024)
    throw new GroqFault('AI_BAD_OUTPUT');
  const limit=caps(gate);
  const used=await counters(db,gate.approvalId);
  if(gate.blocked||used.usedSmoke>=smokeLimit||used.rpm>=limit.rpm||used.rpd>=limit.rpd||
    used.tpm+input+output>limit.tpm||used.tpd+input+output>limit.tpd||used.inFlight>=limit.concurrent||
    used.inputMinute+input>(gate.itpm??Infinity)||used.outputMinute+output>(gate.otpm??Infinity)||
    (gate.requestsLeft??Infinity)<1||(gate.tokensLeft??Infinity)<input+output)
    throw new GroqFault('AI_RATE_LIMIT',true,false,{retryAfter:60});
  const id=randomUUID();
  await db.query('INSERT INTO ai_groq_calls(id,approval_id,correlation_id,reserved_input,reserved_output) VALUES($1,$2,$3,$4,$5)',
    [id,gate.approvalId,trace,input,output]);
  await db.query(`UPDATE ai_groq_control SET
    remaining_requests=CASE WHEN request_reset_at>now() AND remaining_requests IS NOT NULL THEN greatest(0,remaining_requests-1) END,
    remaining_tokens=CASE WHEN token_reset_at>now() AND remaining_tokens IS NOT NULL THEN greatest(0,remaining_tokens-$1) END WHERE singleton`,[input+output]);
  return id;
}
export async function settleGroq(db:Tx,id:string,out:GroqResult|null,error:GatewayFault|null) {
  await control(db,true);
  const usage=out?.usage;
  const changed=await db.query(`UPDATE ai_groq_calls SET state=$2,input_tokens=$3,output_tokens=$4,reasoning_tokens=$5,
    estimated_micros=$6,provider_request_id=$7,latency_ms=$8,error_code=$9 WHERE id=$1 AND state='RESERVED'`,
  [id,usage?'REPORTED':out||error?.dispatched?'UNKNOWN':'RELEASED',usage?.input??null,usage?.output??null,usage?.other??null,
    usage?Math.ceil((170000*usage.input+360000*usage.output)/1000000):null,out?.providerRequestId??null,out?.latencyMs??null,error?.code??null]);
  if(!changed.rowCount) return;
  const rate=out?.rate??(error instanceof GroqFault?error.rate:{});
  await db.query(`UPDATE ai_groq_control SET header_rpd=least(header_rpd,$1::int),header_tpm=least(header_tpm,$2::int),
    remaining_requests=CASE WHEN $3::int IS NULL THEN remaining_requests
      WHEN request_reset_at>now() THEN least(remaining_requests,$3) ELSE $3 END,
    remaining_tokens=CASE WHEN $4::int IS NULL THEN remaining_tokens
      WHEN token_reset_at>now() THEN least(remaining_tokens,$4) ELSE $4 END,
    request_reset_at=CASE WHEN $3::int IS NULL THEN request_reset_at ELSE greatest(request_reset_at,now()+$5*interval '1 second') END,
    token_reset_at=CASE WHEN $4::int IS NULL THEN token_reset_at ELSE greatest(token_reset_at,now()+$6*interval '1 second') END,
    blocked_until=CASE WHEN $7='AI_RATE_LIMIT' THEN greatest(blocked_until,now()+$8*interval '1 second')
      WHEN $7 IN ('AI_TIMEOUT','AI_UNAVAILABLE') AND consecutive_errors>=2 THEN greatest(blocked_until,now()+interval '1 minute')
      ELSE blocked_until END,
    health=CASE WHEN health='AI_AUTH' THEN health ELSE $7 END,
    consecutive_errors=CASE WHEN $7::text IS NULL THEN 0 ELSE consecutive_errors+1 END
    WHERE singleton`,[rate.requestLimit??null,rate.tokenLimit??null,rate.requestsLeft??null,rate.tokensLeft??null,
    rate.requestReset??60,rate.tokenReset??60,error?.code??null,Math.max(1,rate.retryAfter??60)]);
}
