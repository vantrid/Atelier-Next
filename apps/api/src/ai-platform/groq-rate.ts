import {createHash,randomUUID} from 'node:crypto';
import {GROQ_INTERNAL,GROQ_MODEL,uuidSchema,type AgentCode,type GroqLimitView,type Input,type groqApprovalInput} from '@atelier/contracts';
import {audit,one,type Tx} from '../db.js';
import {conflict} from '../errors.js';
import {GatewayFault} from './gateway.js';
import {GroqFault,type GroqResult} from './groq.js';

const leaseSeconds=18;
type FixtureMode=NonNullable<GroqLimitView['fixtureMode']>;
export type GroqObservation='TRANSPORT_FIXTURE'|'LIVE_FIXTURE';
const smokeFixtures=['TEXT','TOOLS','STRUCTURED','STREAM'];
type Control={version:number;enabled:boolean;providerEnabled:boolean;verified:boolean;keyMatches:boolean;approvalId:string|null;approvedUntil:Date|null;
  fixtureTenant:string|null;fixtureAgent:AgentCode|null;workflowMode:FixtureMode|null;approvedCalls:number;smokeVerified:boolean;
  rpm:number|null;rpd:number|null;tpm:number|null;tpd:number|null;itpm:number|null;otpm:number|null;
  headerRpd:number|null;headerTpm:number|null;requestsLeft:number|null;tokensLeft:number|null;
  blockedUntil:Date|null;blocked:boolean;health:string|null};
type Counters=GroqLimitView['usage']&{inputMinute:number;outputMinute:number;usedSmoke:number;estimated:number|null;
  liveResponses:number;transportResponses:number};
const credentialDigest=(credential:string)=>createHash('sha256').update(credential).digest('hex');
async function control(db:Tx,lock=false) {
  const {credential}=groqEnvironment();
  return (await one<Control>(db,`SELECT g.version,g.enabled,p.enabled AND m.enabled AS "providerEnabled",
    coalesce(g.approved_until>clock_timestamp(),false) AS verified,g.approval_id AS "approvalId",
    coalesce(g.grant_key_digest=$2,false) AS "keyMatches",
    g.approved_until AS "approvedUntil",g.fixture_tenant_id AS "fixtureTenant",g.fixture_agent AS "fixtureAgent",
    g.workflow_mode AS "workflowMode",coalesce(g.smoke_key_digest=$2 AND g.smoke_fixtures @> $3::text[],false) AS "smokeVerified",
    g.approved_calls AS "approvedCalls",g.rpm,g.rpd,g.tpm,g.tpd,g.itpm,g.otpm,g.header_rpd AS "headerRpd",g.header_tpm AS "headerTpm",
    CASE WHEN g.request_reset_at>clock_timestamp() THEN g.remaining_requests END AS "requestsLeft",
    CASE WHEN g.token_reset_at>clock_timestamp() THEN g.remaining_tokens END AS "tokensLeft",
    g.blocked_until AS "blockedUntil",coalesce(g.blocked_until>clock_timestamp(),false) AS blocked,g.health
    FROM ai_groq_control g JOIN ai_providers p ON p.key='groq'
    JOIN ai_models m ON m.provider_key=p.key AND m.model_id=$1 WHERE g.singleton`+
    (lock?' FOR UPDATE OF g':''),[GROQ_MODEL,credential?credentialDigest(credential):null,smokeFixtures]))!;
}
export function groqEnvironment() {
  const key=process.env.GROQ_API_KEY;
  const credential=key&&/^gsk_[A-Za-z0-9_-]{20,150}$/.test(key)?key:null;
  const mode=process.env.ATELIER_AI_EGRESS;
  const tenant=uuidSchema.safeParse(process.env.ATELIER_GROQ_WORKFLOW_FIXTURE_TENANT);
  const workflowMode:FixtureMode|null=mode==='groq-runtime-fixtures'?'RUNTIME':mode==='groq-workflow-fixtures'?'EVIDENCE':null;
  const workflowTenant=workflowMode&&process.env.ATELIER_MODE==='local'&&
    process.env.ATELIER_PILOT_FIXTURES==='1'&&tenant.success?tenant.data:null;
  return {credential,egress:mode==='groq-fixtures'&&process.env.ATELIER_MODE==='local'&&
    process.env.ATELIER_PILOT_FIXTURES==='1',workflowTenant,workflowMode};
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
      count(*) FILTER(WHERE observation='LIVE_FIXTURE' AND state IN ('REPORTED','UNKNOWN') AND error_code IS NULL AND latency_ms IS NOT NULL)::int AS "liveResponses",
      count(*) FILTER(WHERE observation='TRANSPORT_FIXTURE' AND state IN ('REPORTED','UNKNOWN') AND error_code IS NULL AND latency_ms IS NOT NULL)::int AS "transportResponses",
      sum(estimated_micros)::float8 AS estimated FROM slots`,[approvalId,leaseSeconds]))!;
}
export async function groqStatus(db:Tx):Promise<GroqLimitView> {
  const environment=groqEnvironment();
  const gate=await control(db);
  const {inputMinute:_,outputMinute:__,usedSmoke,estimated,liveResponses,transportResponses,...usage}=await counters(db,gate.approvalId);
  const active=!!environment.credential&&gate.enabled&&gate.providerEnabled&&gate.verified&&!gate.blocked&&gate.health!=='AI_AUTH';
  const allowance=gate.verified?Math.max(0,gate.approvedCalls-usedSmoke):0;
  const workflow=environment.workflowTenant&&environment.workflowMode&&gate.fixtureAgent&&gate.approvalId?
    {tenant:environment.workflowTenant,agent:gate.fixtureAgent,approvalId:gate.approvalId,mode:environment.workflowMode}:null;
  return {model:GROQ_MODEL,credentialConfigured:!!environment.credential,configuredEgress:environment.egress||!!environment.workflowTenant,
    canProbe:environment.egress&&gate.keyMatches&&!gate.fixtureTenant&&active&&allowance>0,
    fixtureTenant:environment.workflowTenant,workflowAgent:gate.fixtureAgent,
    fixtureMode:environment.workflowTenant?environment.workflowMode:null,smokeVerified:gate.smokeVerified,liveResponses,transportResponses,
    workflowAvailable:!!workflow&&mayRunWorkflow(gate,workflow)&&active&&allowance>0,
    remainingWorkflowRequests:gate.fixtureTenant?allowance:0,
    enabled:gate.enabled,approvedUntil:gate.approvedUntil?.toISOString()??null,version:gate.version,remainingSmokeRequests:gate.fixtureTenant?0:allowance,
    blockedUntil:gate.blocked?gate.blockedUntil?.toISOString()??null:null,limits:caps(gate),usage,admittedBudgetVnd:0,verifiedSpendVnd:null,
    health:gate.health,referenceEstimateMicrosUsd:estimated};
}
export async function configureGroq(db:Tx,actor:string,trace:string,input:Input<typeof groqApprovalInput>) {
  const approvalId=randomUUID();
  const reference=input.reference?createHash('sha256').update(input.reference).digest('hex'):null;
  const environment=groqEnvironment();
  const workflowAgent=input.enabled?input.workflowAgent??null:null;
  const tenant=workflowAgent?environment.workflowTenant:null;
  if(workflowAgent&&(!tenant||!environment.credential||
    !await one(db,"SELECT 1 FROM shops s JOIN domains d ON d.tenant_id=s.id WHERE s.id=$1 AND d.verification='LOCAL' AND s.status='ACTIVE'",[tenant]))) {
    throw conflict('Tác vụ Groq yêu cầu cụm pilot cục bộ đã chọn một shop fixture và cấu hình credential.');
  }
  const workflowMode=tenant?environment.workflowMode:null;
  if(input.enabled&&environment.egress&&(!environment.credential||!input.dataControls||!input.processingRegion||
    !input.fixturesOnly||!input.freePlan||!input.approvedCalls)) throw conflict('Xác nhận khóa mới, dữ liệu, vùng và hạn mức smoke.');
  if(workflowMode==='RUNTIME'&&(!input.approvedCalls||input.approvedCalls>3))
    throw conflict('Mỗi Agent được duyệt từ một đến ba lượt.');
  const boundKey=input.enabled&&(environment.egress||workflowMode==='RUNTIME')&&environment.credential
    ?credentialDigest(environment.credential):null;
  if(workflowMode==='RUNTIME'&&(!input.dataControls||!input.processingRegion||!input.evaluationApproved||!(await control(db)).smokeVerified))
    throw conflict('Runtime cần smoke Groq thật đủ bốn kiểu bằng cùng credential và phê duyệt riêng cho đợt đánh giá.');
  const result=await db.query(`UPDATE ai_groq_control SET enabled=$1,version=version+1,
    approval_id=CASE WHEN $1 THEN $3::uuid END,approval_reference_hash=CASE WHEN $1 THEN $4::text END,
    approved_until=CASE WHEN $1 THEN now()+interval '1 hour' END,grant_key_digest=$15,
    rpm=$5,rpd=$6,tpm=$7,tpd=$8,itpm=$9,otpm=$10,fixture_tenant_id=$11,fixture_agent=$12,approved_calls=$13,workflow_mode=$14,
    health=CASE WHEN health='AI_AUTH' AND $1 THEN NULL ELSE health END
    WHERE singleton AND version=$2`,
  [input.enabled,input.version,approvalId,reference,input.rpm??null,input.rpd??null,input.tpm??null,input.tpd??null,
    input.itpm??null,input.otpm??null,tenant,workflowAgent,input.approvedCalls??10,workflowMode,boundKey]);
  if(!result.rowCount) throw conflict('Đọc lại cấu hình Groq trước khi lưu.');
  await db.query("UPDATE ai_providers SET enabled=$1,version=version+1,updated_at=now() WHERE key='groq'",[input.enabled]);
  await audit(db,actor,approvalId,input.enabled?(workflowAgent?'ai_groq.approved_workflow_fixture':'ai_groq.approved_fixtures'):'ai_groq.disabled',trace,'platform');
  return groqStatus(db);
}
export type GroqWorkflowScope={tenant:string;agent:AgentCode;approvalId:string;mode:FixtureMode};
function mayRunWorkflow(gate:Control,scope:GroqWorkflowScope) {
  const env=groqEnvironment();
  return gate.fixtureTenant===scope.tenant&&gate.fixtureAgent===scope.agent&&gate.approvalId===scope.approvalId&&
    env.workflowTenant===scope.tenant&&env.workflowMode===scope.mode&&gate.workflowMode===scope.mode&&!!env.credential&&
    (scope.mode==='EVIDENCE'||gate.smokeVerified&&gate.keyMatches);
}
export async function activeGroqWorkflow(db:Tx,tenant:string,agent:AgentCode,expected?:string) {
  const env=groqEnvironment();
  if(env.workflowTenant!==tenant||!env.workflowMode) return null;
  const gate=await control(db);
  const scope=gate.approvalId?{tenant,agent,approvalId:gate.approvalId,mode:env.workflowMode}:null;
  return scope&&gate.enabled&&gate.providerEnabled&&gate.verified&&(!expected||expected===gate.approvalId)&&mayRunWorkflow(gate,scope)
    ?scope:null;
}
export async function reserveGroq(db:Tx,trace:string,input:number,output:number,workflow?:GroqWorkflowScope,observation?:GroqObservation) {
  const gate=await control(db,true);
  if(observation==='LIVE_FIXTURE'&&(!gate.keyMatches||(workflow?workflow.mode!=='RUNTIME'||gate.approvedCalls>3:
    !groqEnvironment().egress))) throw new GroqFault('AI_EGRESS_DISABLED');
  if(!gate.enabled||!gate.providerEnabled||!gate.verified||gate.health==='AI_AUTH') throw new GroqFault('AI_EGRESS_DISABLED');
  if(workflow?!mayRunWorkflow(gate,workflow):!!gate.fixtureTenant) throw new GroqFault('AI_EGRESS_DISABLED');
  if(!Number.isSafeInteger(input)||input<1||input>6000||!Number.isSafeInteger(output)||output<1||output>1024)
    throw new GroqFault('AI_BAD_OUTPUT');
  const limit=caps(gate);
  const used=await counters(db,gate.approvalId);
  if(gate.blocked||used.usedSmoke>=gate.approvedCalls||used.rpm>=limit.rpm||used.rpd>=limit.rpd||
    used.tpm+input+output>limit.tpm||used.tpd+input+output>limit.tpd||used.inFlight>=limit.concurrent||
    used.inputMinute+input>(gate.itpm??Infinity)||used.outputMinute+output>(gate.otpm??Infinity)||
    (gate.requestsLeft??Infinity)<1||(gate.tokensLeft??Infinity)<input+output)
    throw new GroqFault('AI_RATE_LIMIT',true,false,{retryAfter:gate.blockedUntil?
      Math.max(1,Math.ceil((gate.blockedUntil.getTime()-Date.now())/1000)):60});
  const id=randomUUID();
  await db.query(`INSERT INTO ai_groq_calls(id,approval_id,correlation_id,reserved_input,reserved_output,purpose,observation)
    VALUES($1,$2,$3,$4,$5,$6,$7)`,[id,gate.approvalId,trace,input,output,workflow?'WORKFLOW_FIXTURE':'SMOKE',observation??'UNSPECIFIED']);
  await db.query(`UPDATE ai_groq_control SET
    remaining_requests=CASE WHEN request_reset_at>now() AND remaining_requests IS NOT NULL THEN greatest(0,remaining_requests-1) END,
    remaining_tokens=CASE WHEN token_reset_at>now() AND remaining_tokens IS NOT NULL THEN greatest(0,remaining_tokens-$1) END WHERE singleton`,[input+output]);
  return id;
}
export async function recordGroqSmoke(db:Tx,credential:string,fixture:string,callId:string) {
  await db.query(`UPDATE ai_groq_control g SET smoke_key_digest=$1,
    smoke_fixtures=CASE WHEN smoke_key_digest IS DISTINCT FROM $1 THEN ARRAY[$2]::text[]
      WHEN $2=ANY(smoke_fixtures) THEN smoke_fixtures ELSE array_append(smoke_fixtures,$2) END
    WHERE g.singleton AND EXISTS(SELECT 1 FROM ai_groq_calls c WHERE c.id=$3 AND c.approval_id=g.approval_id
      AND c.purpose='SMOKE' AND c.observation='LIVE_FIXTURE' AND c.latency_ms IS NOT NULL AND c.error_code IS NULL)`,
  [credentialDigest(credential),fixture,callId]);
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
