import type {AgentCode,AiQuota,AiUsageRow,Input,usageFilter} from '@atelier/contracts';
import {CURRENT_PERIOD} from '../ai-gateway.js';
import {one,type Tx} from '../db.js';
import {Failure} from '../errors.js';
import type {GenerationResult} from './gateway.js';
import {shopPolicy,type Candidate} from './registry.js';
import {allowanceForDay} from './usage-limits.js';

type UsageKind='MOCK'|'REPORTED'|'UNKNOWN'|'RELEASED'|'FIXTURE';
type Hold={id:string;reserved:number;maxCost:number;period:string;agent:AgentCode;modelId:string;driver:Candidate['driver']};
const HOLD_FIELDS=`e.id,e.reserved,e.max_cost::float8 AS "maxCost",e.period_start::text AS period,
  e.agent,e.model_id AS "modelId",p.driver`;
function price(input:number,output:number,inputPrice:number,outputPrice:number) {
  const cost=BigInt(input)*BigInt(inputPrice)+BigInt(output)*BigInt(outputPrice);
  return Number((cost+999999n)/1000000n);
}
export async function quota(db:Tx,limit:number):Promise<AiQuota> {
  const row=await one<Omit<AiQuota,'limit'|'costLimit'>>(db,`SELECT used_units AS used,reserved_units AS reserved,
    estimated_cost::float8 AS cost,reserved_cost::float8 AS "costReserved" FROM quota_periods WHERE period_start=`+CURRENT_PERIOD);
  return {limit,costLimit:(await shopPolicy(db)).costLimit,...(row??{used:0,reserved:0,cost:0,costReserved:0})};
}
export async function reserve(db:Tx,job:{id:string;requestId:string},agent:AgentCode,key:string,model:Candidate,limit:number,
  costLimit:number,simulationUnits:number) {
  const live=model.driver==='OPENAI';
  const maxCost=live?price(model.contextTokens,model.outputTokens,model.inputPrice,model.outputPrice):0;
  const maxUnits=live?model.contextTokens+model.outputTokens:simulationUnits;
  await db.query('INSERT INTO quota_periods(tenant_id,period_start) VALUES(current_tenant(),'+CURRENT_PERIOD+') ON CONFLICT DO NOTHING');
  await db.query('SELECT 1 FROM quota_periods WHERE period_start='+CURRENT_PERIOD+' FOR UPDATE');
  if(!await allowanceForDay(db,agent,maxUnits)) throw new Failure(409,'QUOTA_EXCEEDED','Đã chạm hạn mức ngày của cửa hàng hoặc Agent.');
  const reserved=await db.query('UPDATE quota_periods SET reserved_units=reserved_units+$1,reserved_cost=reserved_cost+$2 WHERE period_start='
    +CURRENT_PERIOD+' AND used_units+reserved_units+$1<=$3 AND ($2=0 OR estimated_cost+reserved_cost+$2<=$4)',
  [maxUnits,maxCost,limit,costLimit]);
  if(!reserved.rowCount) throw new Failure(409,'QUOTA_EXCEEDED','Không đủ hạn mức hoặc ngân sách AI trong tháng.');
  const made=await one<{id:string}>(db,`INSERT INTO ai_usage_entries(tenant_id,run_id,model_id,request_id,agent,attempt_key,period_start,
    reserved,max_cost,price_version) VALUES(current_tenant(),$1,$2,$3,$4,$5,${CURRENT_PERIOD},$6,$7,$8) RETURNING id`,
  [job.id,model.id,job.requestId,agent,key,maxUnits,maxCost,model.priceVersion]);
  return made!.id;
}
async function settle(db:Tx,held:Hold,kind:UsageKind,units:number,estimated:number,usage:GenerationResult['usage'],latency:number|null) {
  const updated=await one<{id:string}>(db,`UPDATE ai_usage_entries SET usage_kind=$2,units=$3,estimated_cost=$4,
    input_tokens=$5,output_tokens=$6,other_tokens=$7,latency_ms=$8 WHERE id=$1 AND usage_kind='RESERVED' RETURNING id`,
  [held.id,kind,units,estimated,usage?.input??null,usage?.output??null,usage?.other??null,latency]);
  if(!updated) return;
  await db.query(`UPDATE quota_periods SET reserved_units=reserved_units-$2,reserved_cost=reserved_cost-$3,
    used_units=used_units+$4,estimated_cost=estimated_cost+$5 WHERE period_start=$1::date`,
  [held.period,held.reserved,held.maxCost,units,estimated]);
  await db.query(`INSERT INTO ai_usage_signals(tenant_id,period_start,usage_day,agent,model_id,usage_kind,units,input_tokens,output_tokens,estimated_cost,calls)
    VALUES(current_tenant(),$1::date,(now() AT TIME ZONE 'UTC')::date,$2,$3,$4,$5,$6,$7,$8,1)
    ON CONFLICT(tenant_id,period_start,usage_day,agent,model_id,usage_kind) DO UPDATE SET units=ai_usage_signals.units+excluded.units,
      input_tokens=ai_usage_signals.input_tokens+excluded.input_tokens,output_tokens=ai_usage_signals.output_tokens+excluded.output_tokens,
      estimated_cost=ai_usage_signals.estimated_cost+excluded.estimated_cost,calls=ai_usage_signals.calls+1`,
  [held.period,held.agent,held.modelId,kind,units,usage?.input??0,usage?.output??0,estimated]);
}
const HOLDS=`SELECT ${HOLD_FIELDS} FROM ai_usage_entries e JOIN ai_models m ON m.id=e.model_id
  JOIN ai_providers p ON p.key=m.provider_key WHERE e.usage_kind='RESERVED' AND `;
export async function settleRunAttempt(db:Tx,id:string,model:Candidate,result:GenerationResult|null,dispatched:boolean) {
  const hold=await one<Hold>(db,HOLDS+'e.id=$1 FOR UPDATE OF e',[id]);
  if(!hold) return;
  if(result?.source==='MOCK') return settle(db,hold,'MOCK',hold.reserved,0,null,result.latencyMs);
  if(model.driver==='GROQ'&&(result||dispatched)) {
    const usage=result?.usage??null;
    return settle(db,hold,'FIXTURE',usage?usage.input+usage.output:hold.reserved,0,usage,result?.latencyMs??null);
  }
  if(result?.usage) {
    const {input,output}=result.usage;
    return settle(db,hold,'REPORTED',input+output,price(input,output,model.inputPrice,model.outputPrice),result.usage,result.latencyMs);
  }
  return dispatched
    ? settle(db,hold,'UNKNOWN',hold.reserved,hold.maxCost,null,result?.latencyMs??null)
    : settle(db,hold,'RELEASED',0,0,null,null);
}
export async function abandonAttempts(db:Tx,run:string) {
  const rows=(await db.query<Hold>(HOLDS+'e.run_id=$1 ORDER BY e.id FOR UPDATE OF e',[run])).rows;
  for(const row of rows) {
    if(row.driver==='MOCK') await settle(db,row,'RELEASED',0,0,null,null);
    else if(row.driver==='GROQ') await settle(db,row,'FIXTURE',row.reserved,0,null,null);
    else await settle(db,row,'UNKNOWN',row.reserved,row.maxCost,null,null);
  }
}
export async function usage(db:Tx,filter:Input<typeof usageFilter>,platform=false) {
  const rows=(await db.query<AiUsageRow>(`SELECT s.tenant_id AS tenant,s.agent,m.name AS model,m.provider_key AS provider,
    s.usage_kind AS kind,s.period_start::text AS month,sum(s.calls)::int AS calls,sum(s.units)::float8 AS units,
    CASE WHEN s.usage_kind='REPORTED' THEN sum(s.input_tokens)::float8 END AS input,
    CASE WHEN s.usage_kind='REPORTED' THEN sum(s.output_tokens)::float8 END AS output,
    CASE WHEN s.usage_kind='REPORTED' THEN sum(s.estimated_cost)::float8 END AS cost
    FROM ai_usage_signals s JOIN ai_models m ON m.id=s.model_id
    WHERE ($1 OR s.tenant_id=current_tenant()) AND ($2::uuid IS NULL OR s.tenant_id=$2)
      AND ($3::text IS NULL OR s.agent=$3) AND ($4::text IS NULL OR m.provider_key=$4)
      AND ($5::uuid IS NULL OR m.id=$5) AND s.usage_day>=coalesce($6::date,current_date-90)
      AND s.usage_day<=coalesce($7::date,current_date)
    GROUP BY s.tenant_id,s.agent,m.id,s.usage_kind,s.period_start ORDER BY month DESC,provider,model,s.agent LIMIT 200`,
  [platform,platform?filter.tenant??null:null,filter.agent??null,filter.provider??null,filter.model??null,filter.from??null,filter.to??null])).rows;
  return platform?rows:rows.map(({tenant:_,...row})=>row);
}
