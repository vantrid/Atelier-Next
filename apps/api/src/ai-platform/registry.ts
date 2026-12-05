import {randomUUID} from 'node:crypto';
import {GROQ_MODEL,type AgentCode,type AiModelConfig,type AiModelView,type AiProviderView,type AiRouteView,type AiSettings,
  type Input,type aiPlatformPolicyInput,type aiPolicyInput,type modelRouteInput,type providerInput} from '@atelier/contracts';
import {audit,bindTenant,one,type Tx} from '../db.js';
import {conflict,missing} from '../errors.js';
import {GatewayFault,MockProvider,type Driver} from './gateway.js';
import {groqEnvironment} from './groq-rate.js';

const POLICY='enabled AND platform_enabled AS enabled,inventory_events AS "inventoryEvents",allow_live_aggregates AS "liveAggregates",'
  +'allow_fallback AS fallback,monthly_cost_micros::float8 AS "costLimit",concurrent_limit AS concurrency,retention_days AS retention,version,daily_units AS "dailyUnits"';
const defaults:AiSettings={enabled:true,inventoryEvents:false,liveAggregates:false,fallback:false,costLimit:0,concurrency:2,retention:30,version:0,dailyUnits:null};
export async function shopPolicy(db:Tx) {
  return (await one<AiSettings>(db,'SELECT '+POLICY+' FROM ai_shop_settings'))??defaults;
}
export async function writePolicy(db:Tx,input:Input<typeof aiPolicyInput>) {
  await db.query('INSERT INTO ai_shop_settings(tenant_id) VALUES(current_tenant()) ON CONFLICT DO NOTHING');
  const changed=await db.query(`UPDATE ai_shop_settings SET enabled=$1,inventory_events=$2,version=version+1
    WHERE version=$3 AND platform_enabled`,[input.enabled,input.inventoryEvents,input.version||1]);
  if(!changed.rowCount) throw conflict('Chính sách đã thay đổi hoặc AI đã tạm dừng ở cấp nền tảng.');
  return shopPolicy(db);
}
export async function platformPolicy(db:Tx,tenant:string,input?:Input<typeof aiPlatformPolicyInput>) {
  if(!await one(db,'SELECT id FROM shops WHERE id=$1',[tenant])) throw missing();
  await bindTenant(db,tenant);
  if(input) {
    if(input.costLimit!==0||input.liveAggregates||input.fallback) throw conflict('Chính sách Groq chỉ cho phép 0 đồng và dữ liệu thử nghiệm.');
    await db.query('INSERT INTO ai_shop_settings(tenant_id) VALUES(current_tenant()) ON CONFLICT DO NOTHING');
    const changed=await db.query(`UPDATE ai_shop_settings SET platform_enabled=$1,allow_live_aggregates=$2,
      allow_fallback=$3,monthly_cost_micros=$4,concurrent_limit=$5,retention_days=$6,
      daily_units=CASE WHEN $9 THEN $8::int ELSE daily_units END,version=version+1 WHERE version=$7`,
    [input.enabled,input.liveAggregates,input.fallback,input.costLimit,input.concurrency,input.retention,input.version||1,
      input.dailyUnits??null,input.dailyUnits!==undefined]);
    if(!changed.rowCount) throw conflict('Chính sách đã thay đổi.');
  }
  return {...await shopPolicy(db),enabled:(await one<{enabled:boolean}>(db,'SELECT platform_enabled AS enabled FROM ai_shop_settings'))?.enabled??true};
}

type ProviderRow=Omit<AiProviderView,'credential'>&{secretRef:string|null};
const PROVIDER_FIELDS='key,name,driver,enabled,version,secret_ref AS "secretRef",updated_at AS "updatedAt"';
function secret(ref:string|null) {return ref&&/^ATELIER_AI_KEY_[A-Z0-9_]{1,42}$/.test(ref)?process.env[ref]:undefined;}
function providerView(row:ProviderRow):AiProviderView {
  const {secretRef,...rest}=row;
  const configured=rest.driver==='GROQ'?groqEnvironment().credential:secret(secretRef);
  return {...rest,credential:rest.driver==='MOCK'?'NOT_REQUIRED':configured?'CONFIGURED':'MISSING'};
}
export async function providers(db:Tx) {
  return (await db.query<ProviderRow>('SELECT '+PROVIDER_FIELDS+' FROM ai_providers ORDER BY key')).rows.map(providerView);
}
export async function saveProvider(db:Tx,input:Input<typeof providerInput>,actor:string,trace:string) {
  if(input.driver==='MOCK'&&input.secretRef) throw conflict('Provider mô phỏng không dùng secret.');
  if(input.key==='groq') throw conflict('Cấu hình Groq qua bảng điều khiển Free Plan.');
  if(input.driver==='OPENAI'&&input.enabled) throw conflict('Chính sách hiện tại chỉ cho phép Groq Free Plan.');
  const args=[input.key,input.name,input.driver,input.enabled,input.secretRef];
  const row=input.version===null
    ? await one<ProviderRow>(db,'INSERT INTO ai_providers(key,name,driver,enabled,secret_ref) VALUES($1,$2,$3,$4,$5) RETURNING '+PROVIDER_FIELDS,args)
    : await one<ProviderRow>(db,`UPDATE ai_providers SET name=$2,enabled=$4,secret_ref=$5,version=version+1,updated_at=now()
      WHERE key=$1 AND driver=$3 AND version=$6 RETURNING `+PROVIDER_FIELDS,[...args,input.version]);
  if(!row) throw conflict('Provider đã đổi phiên bản hoặc driver.');
  await audit(db,actor,randomUUID(),'ai_provider.configured',trace,'platform');
  return providerView(row);
}
const MODEL_FIELDS=`m.id,m.model_id AS "modelId",m.provider_key AS "providerKey",m.name,m.enabled,m.capabilities,
 m.context_tokens AS "contextTokens",m.output_tokens AS "outputTokens",m.requests_per_minute AS rpm,
 m.input_price::float8 AS "inputPrice",m.output_price::float8 AS "outputPrice",m.version,m.price_version AS "priceVersion",
 CASE WHEN h.open_until>now() THEN 'OPEN' WHEN h.last_error IS NOT NULL THEN 'ERROR'
   WHEN h.observed_at IS NOT NULL OR p.driver='MOCK' THEN 'READY' ELSE 'UNKNOWN' END AS health,
 h.latency_ms AS "latencyMs",h.last_error AS error`;
const MODEL_FROM=' FROM ai_models m JOIN ai_providers p ON p.key=m.provider_key LEFT JOIN ai_model_health h ON h.model_id=m.id ';
export async function models(db:Tx) {
  return (await db.query<AiModelView>('SELECT '+MODEL_FIELDS+MODEL_FROM+'ORDER BY m.provider_key,m.name LIMIT 200')).rows;
}
export async function saveModel(db:Tx,input:AiModelConfig,id:string|null,actor:string,trace:string) {
  if(input.providerKey==='groq') throw conflict('Model Groq được khóa theo chính sách Free Plan.');
  if(!input.capabilities.includes('TEXT')) throw conflict('Model dùng cho điều phối cần khả năng văn bản.');
  const fields=[input.providerKey,input.modelId,input.name,input.enabled,input.capabilities,input.contextTokens,input.outputTokens,
    input.rpm,input.inputPrice,input.outputPrice];
  const updated=id?await one<{id:string}>(db,`UPDATE ai_models SET name=$3,enabled=$4,capabilities=$5,context_tokens=$6,
    output_tokens=$7,requests_per_minute=$8,input_price=$9,output_price=$10,
    price_version=price_version+CASE WHEN input_price<>$9 OR output_price<>$10 THEN 1 ELSE 0 END,version=version+1,updated_at=now()
    WHERE id=$11 AND version=$12 AND provider_key=$1 AND model_id=$2 RETURNING id`,[...fields,id,input.version]):
    await one<{id:string}>(db,`INSERT INTO ai_models(provider_key,model_id,name,enabled,capabilities,context_tokens,
      output_tokens,requests_per_minute,input_price,output_price) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,fields);
  if(!updated) throw conflict('Model đã đổi phiên bản.');
  await audit(db,actor,updated.id,'ai_model.configured',trace,'platform');
  return one<AiModelView>(db,'SELECT '+MODEL_FIELDS+MODEL_FROM+'WHERE m.id=$1',[updated.id]);
}
const ROUTES='purpose,model_id AS "modelId",fallback_id AS "fallbackId",version';
export async function routes(db:Tx) {
  return (await db.query<AiRouteView>('SELECT '+ROUTES+' FROM ai_model_routes ORDER BY purpose')).rows;
}
export async function saveRoute(db:Tx,purpose:AgentCode,input:Input<typeof modelRouteInput>,actor:string,trace:string) {
  const selected=await candidate(db,input.modelId);
  const fallback=input.fallbackId?await candidate(db,input.fallbackId):null;
  if(!selected||selected.driver!=='MOCK'||input.fallbackId&&fallback?.driver!=='MOCK')
    throw conflict('Phân công model mặc định dùng mock. Groq dùng cổng phê duyệt thử nghiệm riêng.');
  const route=await one<AiRouteView>(db,`UPDATE ai_model_routes SET model_id=$2,fallback_id=$3,version=version+1
    WHERE purpose=$1 AND version=$4 RETURNING `+ROUTES,[purpose,input.modelId,input.fallbackId,input.version]);
  if(!route) throw conflict('Phân công model đã thay đổi.');
  await audit(db,actor,input.modelId,'ai_model_route.configured',trace,'platform');
  return route;
}

export type Candidate=AiModelView&{driver:Driver;providerEnabled:boolean;secretRef:string|null};
export async function candidate(db:Tx,id:string) {
  return one<Candidate>(db,'SELECT '+MODEL_FIELDS+',p.driver,p.enabled AS "providerEnabled",p.secret_ref AS "secretRef"'+MODEL_FROM+'WHERE m.id=$1',[id]);
}
export function groqCandidate(db:Tx) {
  return one<Candidate>(db,'SELECT '+MODEL_FIELDS+',p.driver,p.enabled AS "providerEnabled",p.secret_ref AS "secretRef"'+
    MODEL_FROM+"WHERE m.provider_key='groq' AND m.model_id=$1",[GROQ_MODEL]);
}
export async function assignedModels(db:Tx,purpose:AgentCode) {
  const route=await one<AiRouteView>(db,'SELECT '+ROUTES+' FROM ai_model_routes WHERE purpose=$1',[purpose]);
  if(!route) throw new GatewayFault('AI_UNAVAILABLE');
  const primary=await candidate(db,route.modelId);
  if(!primary) throw new GatewayFault('AI_UNAVAILABLE');
  const fallback=route.fallbackId?await candidate(db,route.fallbackId):undefined;
  return {primary,fallback};
}
export function adapterFor(model:Candidate,_settings:AiSettings,_data:'LOCAL_ONLY'|'AGGREGATE') {
  if(!model.enabled||!model.providerEnabled) throw new GatewayFault('AI_UNAVAILABLE',true);
  if(!model.capabilities.includes('STRUCTURED')) throw new GatewayFault('AI_BAD_OUTPUT');
  if(model.driver==='MOCK') return new MockProvider(process.env.ATELIER_MODE==='local'&&process.env.ATELIER_LOAD_MOCK_LATENCY_MS==='35'?35:0);
  throw new GatewayFault('AI_EGRESS_DISABLED');
}
export async function takeSlot(db:Tx,model:Candidate) {
  await db.query('INSERT INTO ai_model_health(model_id) VALUES($1) ON CONFLICT DO NOTHING',[model.id]);
  const current=await one<{open:boolean;limited:boolean}>(db,`SELECT coalesce(open_until>now(),false) AS open,
    window_start=date_trunc('minute',now()) AND requests >= $2 AS limited
    FROM ai_model_health WHERE model_id=$1 FOR UPDATE`,[model.id,model.rpm]);
  if(current?.open) throw new GatewayFault('AI_CIRCUIT_OPEN',true);
  if(current?.limited) throw new GatewayFault('AI_RATE_LIMIT',true);
  await db.query(`UPDATE ai_model_health SET requests=CASE WHEN window_start=date_trunc('minute',now()) THEN requests+1 ELSE 1 END,
    window_start=date_trunc('minute',now()) WHERE model_id=$1`,[model.id]);
}
export async function recordHealth(db:Tx,id:string,error:string|null,latency:number|null) {
  await db.query(`UPDATE ai_model_health SET last_error=$2,latency_ms=$3,observed_at=now(),
    consecutive_errors=CASE WHEN $2::text IS NULL THEN 0 ELSE consecutive_errors+1 END,
    open_until=CASE WHEN $2::text IS NULL THEN NULL WHEN consecutive_errors>=2 THEN now()+interval '1 minute' ELSE open_until END
    WHERE model_id=$1`,[id,error,latency]);
}
