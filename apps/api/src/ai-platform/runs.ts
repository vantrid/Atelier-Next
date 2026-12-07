import {AGENT_NAMES,type Account,type AgentCode,type AiAgentView,type AiWorkflowRow,type AiWorkflowView,
  type Input,type WorkKind,type WorkState,type aiAgentInput,type workFilter} from '@atelier/contracts';
import {can} from '../auth.js';
import {contentDigest} from '../ai.js';
import {audit,one,type Tx} from '../db.js';
import {conflict,denied,missing} from '../errors.js';
import {AGENT_PROFILES} from './tools.js';
import {agentAllowed} from '../saas/service.js';

export const RUN_AGENT={CHAT:'SHOPPING',RESTOCK:'OPERATIONS',REPORT:'ANALYTICS',PRODUCT:'PRODUCT',MARKETING:'MARKETING',
  OPERATIONS:'OPERATIONS',SUPPLIER:'SUPPLIER',OWNER:'OWNER'} as const;
export type Run=AiWorkflowRow&{actorId:string;trigger:'USER'|'EVENT'|'SCHEDULE';triggerId:string|null;
  conversationId:string|null;input:unknown;working:Record<string,unknown>;lease:string|null;agentVersion:number|null;toolCalls:number};
const ROW=`id,kind,state,step,attempts,error_code AS "errorCode",request_id AS "requestId",model_id AS "modelId",
  updated_at AS "updatedAt",created_at AS "createdAt",trigger,trigger_id AS "triggerId"`;
const WORK=ROW+',requested_by AS "actorId",conversation_id AS "conversationId",input,working,lease,agent_version AS "agentVersion",tool_calls AS "toolCalls"';
const SIGNAL=`run_id AS id,kind,state,step,attempts,error_code AS "errorCode",request_id AS "requestId",
  model_id AS "modelId",updated_at AS "updatedAt",tenant_id AS tenant`;
const ACTIVE=['QUEUED','RETRYING','RUNNING'] as const;
export function activeState(state:string) {return ACTIVE.some(value=>value===state);}
export async function actorForRun(db:Tx,id:string,lock=false) {
  return one<Account>(db,'SELECT id,role,grants,name,email FROM shop_users WHERE id=$1 AND active'+(lock?' FOR SHARE':''),[id]);
}
export function mayInitiate(actor:Account,kind:WorkKind) {
  if(!can(actor,'AI_RUN')) return false;
  switch(kind) {
    case 'CHAT': return actor.role==='CUSTOMER';
    case 'REPORT': return can(actor,'FINANCE');
    case 'RESTOCK': return can(actor,'PURCHASE')&&can(actor,'INVENTORY');
    case 'PRODUCT': return can(actor,'CATALOG_EDIT');
    case 'MARKETING': return actor.role==='OWNER';
    case 'OPERATIONS': return can(actor,'ORDERS')&&can(actor,'INVENTORY');
    case 'SUPPLIER': return can(actor,'PURCHASE')&&can(actor,'INVENTORY');
    case 'OWNER': return actor.role==='OWNER';
  }
}
export function mayViewWork(actor:Account,kind:WorkKind) {
  if(actor.role==='OWNER') return true;
  if(!can(actor,'AI_VIEW')) return false;
  switch(kind) {
    case 'OWNER': return false;
    case 'REPORT': return can(actor,'FINANCE');
    case 'RESTOCK':
    case 'SUPPLIER': return can(actor,'PURCHASE')&&can(actor,'INVENTORY');
    case 'OPERATIONS': return can(actor,'ORDERS')&&can(actor,'INVENTORY');
    case 'PRODUCT': return can(actor,'CATALOG_EDIT')||can(actor,'APPROVE');
    case 'MARKETING': return can(actor,'APPROVE');
    case 'CHAT': return can(actor,'HANDOFF');
  }
}
export async function agentConfiguration(db:Tx,code:AgentCode):Promise<AiAgentView> {
  const current=await one<Pick<AiAgentView,'enabled'|'maxTools'|'version'|'dailyUnits'>>(db,
    'SELECT enabled,max_tools AS "maxTools",version,daily_units AS "dailyUnits" FROM ai_agent_settings WHERE agent=$1',[code]);
  const config=current??{version:0,enabled:AGENT_PROFILES[code].availability==='DEMONSTRATION',maxTools:4,dailyUnits:null};
  return {...AGENT_PROFILES[code],tools:[...AGENT_PROFILES[code].tools],code,promptVersion:'v1',...config,
    enabled:config.enabled&&await agentAllowed(db,code)};
}
export async function agents(db:Tx) {
  const rows:AiAgentView[]=[];
  for(const code of Object.keys(AGENT_NAMES) as AgentCode[]) rows.push(await agentConfiguration(db,code));
  return rows;
}
export async function saveAgent(db:Tx,code:AgentCode,input:Input<typeof aiAgentInput>) {
  if(input.version===0) {
    const made=await db.query(`INSERT INTO ai_agent_settings(tenant_id,agent,enabled,max_tools,daily_units) VALUES(current_tenant(),$1,$2,$3,$4)
      ON CONFLICT DO NOTHING`,[code,input.enabled,input.maxTools,input.dailyUnits??null]);
    if(!made.rowCount) throw conflict('Agent đã đổi cấu hình.');
  } else {
    const updated=await db.query(`UPDATE ai_agent_settings SET enabled=$2,max_tools=$3,version=version+1,
        daily_units=CASE WHEN $6 THEN $5::int ELSE daily_units END
      WHERE agent=$1 AND version=$4`,[code,input.enabled,input.maxTools,input.version,input.dailyUnits??null,input.dailyUnits!==undefined]);
    if(!updated.rowCount) throw conflict('Agent đã đổi cấu hình.');
  }
  return agentConfiguration(db,code);
}
export async function stepLog(db:Tx,id:string,step:number,stage:string,tool?:string,code?:string) {
  await db.query('INSERT INTO ai_run_steps(tenant_id,run_id,step,stage,tool,code) VALUES(current_tenant(),$1,$2,$3,$4,$5)',
    [id,step,stage,tool??null,code??null]);
}
export async function signalRun(db:Tx,id:string) {
  await db.query(`INSERT INTO ai_run_signals(tenant_id,run_id,request_id,kind,state,step,attempts,error_code,model_id,updated_at)
    SELECT tenant_id,id,request_id,kind,state,step,attempts,error_code,model_id,updated_at FROM ai_runs WHERE id=$1
    ON CONFLICT(tenant_id,run_id) DO UPDATE SET state=excluded.state,step=excluded.step,attempts=excluded.attempts,
      error_code=excluded.error_code,model_id=excluded.model_id,updated_at=excluded.updated_at`,[id]);
}
export async function enqueueRun(db:Tx,actor:Account,request:{
  kind:WorkKind;key:string;trace:string;input:unknown;trigger?:Run['trigger'];triggerId?:string;conversationId?:string;
}) {
  if(!mayInitiate(actor,request.kind)) throw denied();
  const hash=contentDigest({kind:request.kind,input:request.input});
  const key=(request.trigger??'USER')+'/'+(request.trigger&&request.trigger!=='USER'?'':actor.id+'/')+request.key;
  const prior=await one<AiWorkflowRow&{inputHash:string}>(db,'SELECT '+ROW+',input_hash AS "inputHash" FROM ai_runs WHERE dedupe_key=$1',[key]);
  if(prior) {
    if(prior.inputHash!==hash) throw conflict('Mã tác vụ đã dùng với nội dung khác.');
    const {inputHash:_,...row}=prior;
    return row;
  }
  if(request.kind!=='CHAT'&&!await agentAllowed(db,RUN_AGENT[request.kind])) throw denied();
  const created=await one<AiWorkflowRow>(db,`INSERT INTO ai_runs(tenant_id,requested_by,request_id,kind,trigger,trigger_id,
       conversation_id,dedupe_key,input_hash,input) VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT(tenant_id,dedupe_key) DO NOTHING RETURNING `+ROW,
  [actor.id,request.trace,request.kind,request.trigger??'USER',request.triggerId??null,request.conversationId??null,key,hash,JSON.stringify(request.input)]);
  if(!created) {
    const replay=await one<AiWorkflowRow&{inputHash:string}>(db,'SELECT '+ROW+',input_hash AS "inputHash" FROM ai_runs WHERE dedupe_key=$1',[key]);
    if(!replay||replay.inputHash!==hash) throw conflict('Mã tác vụ đã dùng với nội dung khác.');
    const {inputHash:_,...row}=replay;
    return row;
  }
  await stepLog(db,created.id,0,request.trigger??'USER');
  await signalRun(db,created.id);
  await audit(db,actor.id,created.id,'ai_workflow.queued',request.trace);
  return created;
}
export async function workList(db:Tx,filter:Input<typeof workFilter>,platform=false,actor?:Account) {
  if(!platform&&filter.tenant) throw denied();
  const table=platform?'ai_run_signals':'ai_runs';
  return (await db.query<AiWorkflowRow>('SELECT '+(platform?SIGNAL:ROW)+' FROM '+table+
    ' WHERE ($1::text IS NULL OR kind=$1) AND ($2::text IS NULL OR state=$2) AND ($3::uuid IS NULL OR tenant_id=$3)'+
    ' AND ($4::text[] IS NULL OR kind=ANY($4)) ORDER BY updated_at DESC LIMIT 80',
  [filter.kind??null,filter.state??null,platform?filter.tenant??null:null,
    actor?(Object.keys(RUN_AGENT) as WorkKind[]).filter(kind=>mayViewWork(actor,kind)):null])).rows;
}
export async function workDetail(db:Tx,id:string,actor?:Account):Promise<AiWorkflowView> {
  const row=await one<AiWorkflowRow&{result:AiWorkflowView['result']}>(db,'SELECT '+ROW+
    ",CASE WHEN kind='CHAT' THEN NULL ELSE result END AS result FROM ai_runs WHERE id=$1",[id]);
  if(!row) throw missing();
  if(actor&&!mayViewWork(actor,row.kind)) throw denied();
  if(actor&&row.kind==='OPERATIONS'&&row.result?.operations&&typeof row.result.operations==='object') {
    const original=row.result.operations as Record<string,unknown>;
    const runtime=row.result.runtime as {focus?:string}|undefined;
    row.result={...row.result,operations:{...original,delayed:can(actor,'SHIPPING')?original.delayed:null,
      failed:can(actor,'SHIPPING')?original.failed:null,returns:can(actor,'RETURNS')?original.returns:null}};
    if(runtime?.focus==='DELIVERY'&&!can(actor,'SHIPPING')) delete row.result.runtime;
  }
  const timeline=(await db.query<AiWorkflowView['timeline'][number]>(
    'SELECT stage,step,tool,code,created_at AS at FROM ai_run_steps WHERE run_id=$1 ORDER BY seq LIMIT 100',[id])).rows;
  return {...row,timeline};
}
export async function lockRun(db:Tx,id:string,lease?:string) {
  return one<Run>(db,'SELECT '+WORK+' FROM ai_runs WHERE id=$1'+(lease?" AND state='RUNNING' AND lease=$2 AND lease_until>clock_timestamp()":'')+
    ' FOR UPDATE',lease?[id,lease]:[id]);
}
export async function setRun(db:Tx,run:Run,state:WorkState,options:{code?:string;result?:unknown;checkpoint?:Record<string,unknown>;
  nextStep?:number;retrySeconds?:number;tool?:string;availableAt?:string}={}) {
  const stage=options.nextStep??run.step;
  await db.query(`UPDATE ai_runs SET state=$2,step=$3,error_code=$4,result=$5,
    working=coalesce($6::jsonb,working),lease=NULL,lease_until=NULL,attempts=CASE WHEN step<>$3 THEN 0 ELSE attempts END,
    available_at=greatest(now()+$7*interval '1 second',$8::timestamptz),
    deadline=CASE WHEN $2='WAITING_APPROVAL' THEN now()+interval '1 day' ELSE deadline END,
    updated_at=now() WHERE id=$1`,
  [run.id,state,stage,options.code??null,options.result?JSON.stringify(options.result):null,
    options.checkpoint?JSON.stringify(options.checkpoint):null,options.retrySeconds??0,options.availableAt??null]);
  await stepLog(db,run.id,stage,state,options.tool,options.code);
  await signalRun(db,run.id);
}
