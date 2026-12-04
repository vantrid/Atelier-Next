import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import type {Account,AiSchedule,Input,scheduleInput} from '@atelier/contracts';
import {audit,one,type Tx} from '../db.js';
import {conflict} from '../errors.js';
import {shopPolicy} from './registry.js';
import {actorForRun,agentConfiguration,enqueueRun,mayInitiate,RUN_AGENT} from './runs.js';
import {createCampaign,facebookPage,markProductReceipts} from './business.js';
import {abandonAttempts} from './ledger.js';

const SCHEDULE=`id,title,frequency,weekday,minute_of_day AS "minuteOfDay",timezone,missed,enabled,version,kind,
  last_at AS "lastAt",next_at AS "nextAt"`;
export async function schedules(db:Tx) {
  return (await db.query<AiSchedule>('SELECT '+SCHEDULE+' FROM ai_schedules ORDER BY next_at,id LIMIT 60')).rows;
}
async function nextTime(db:Tx,input:Pick<AiSchedule,'timezone'|'frequency'|'weekday'|'minuteOfDay'>,after:Date) {
  const next=await one<{time:Date}>(db,`SELECT min(due) AS time FROM (
    SELECT (((($1::timestamptz AT TIME ZONE $2)::date+day_offset)+make_interval(mins=>$3::int)) AT TIME ZONE $2) AS due,
      extract(dow FROM ($1::timestamptz AT TIME ZONE $2)::date+day_offset)::int AS weekday
    FROM generate_series(0,7) AS days(day_offset)
  ) times WHERE due>$1 AND ($4='DAILY' OR weekday=$5)`,
  [after,input.timezone,input.minuteOfDay,input.frequency,input.weekday]);
  if(!next?.time) throw conflict('Không tính được thời điểm chạy tiếp theo.');
  return next.time;
}
export async function saveSchedule(db:Tx,actor:Account,input:Input<typeof scheduleInput>,id:string|undefined,trace:string) {
  if(!await one(db,'SELECT 1 FROM pg_timezone_names WHERE name=$1',[input.timezone]))
    throw conflict('Múi giờ cần là tên IANA hợp lệ.');
  const next=await nextTime(db,input,new Date());
  const values=[actor.id,input.title,input.frequency,input.weekday,input.minuteOfDay,input.timezone,input.missed,input.enabled,next,input.kind??'REPORT'];
  const row=id?await one<AiSchedule>(db,`UPDATE ai_schedules SET actor_id=$1,title=$2,frequency=$3,weekday=$4,minute_of_day=$5,
     timezone=$6,missed=$7,enabled=$8,next_at=$9,kind=$10,version=version+1 WHERE id=$11 AND version=$12 RETURNING `+SCHEDULE,
  [...values,id,input.version??null]):await one<AiSchedule>(db,`INSERT INTO ai_schedules(tenant_id,actor_id,title,frequency,weekday,minute_of_day,
    timezone,missed,enabled,next_at,kind) VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING `+SCHEDULE,values);
  if(!row) throw conflict('Lịch đã đổi phiên bản.');
  await audit(db,actor.id,row.id,'ai_schedule.configured',trace);
  return row;
}
export async function scheduleTick(db:Tx) {
  const found=(await db.query<AiSchedule&{actorId:string;due:Date;late:boolean}>(`SELECT ${SCHEDULE},actor_id AS "actorId",
    next_at AS due,next_at<now()-interval '5 minutes' AS late FROM ai_schedules WHERE enabled AND next_at<=now()
    ORDER BY next_at,id LIMIT 4 FOR UPDATE SKIP LOCKED`)).rows;
  if(!found.length) return;
  const enabled=(await shopPolicy(db)).enabled;
  for(const entry of found) {
    const kind=entry.kind??'REPORT';
    const actor=await actorForRun(db,entry.actorId,true);
    if(!actor||!mayInitiate(actor,kind)) {
      await db.query('UPDATE ai_schedules SET enabled=false,version=version+1 WHERE id=$1',[entry.id]);
      await audit(db,null,entry.id,'ai_schedule.permission_revoked',randomUUID());
      continue;
    }
    const next=await nextTime(db,entry,new Date());
    const shouldRun=enabled&&(!entry.late||entry.missed==='RUN_ONCE')&&(await agentConfiguration(db,RUN_AGENT[kind])).enabled;
    await db.query('UPDATE ai_schedules SET next_at=$2 WHERE id=$1',[entry.id,next]);
    if(!shouldRun) continue;
    if(kind==='MARKETING') {
      const candidate=(await facebookPage(db))?.enabled?await one<{id:string}>(db,`SELECT p.id FROM products p WHERE p.status='PUBLISHED'
        AND p.updated_at>coalesce($1::timestamptz,now()-interval '7 days')
        AND EXISTS(SELECT 1 FROM variants v WHERE v.product_id=p.id AND v.active AND v.on_hand>v.reserved)
        ORDER BY p.updated_at DESC,p.id LIMIT 1`,[entry.lastAt]):null;
      if(!candidate) continue;
      await createCampaign(db,actor,{key:randomUUID(),title:entry.title,productId:candidate.id,
        publishAt:new Date(Date.now()+3600000).toISOString()},randomUUID(),{scheduleId:entry.id,due:entry.due.toISOString()});
    } else {
      await enqueueRun(db,actor,{kind,key:entry.id+'/'+entry.due.toISOString(),trace:randomUUID(),
        trigger:'SCHEDULE',triggerId:entry.id,input:{}});
    }
    await db.query('UPDATE ai_schedules SET last_at=now() WHERE id=$1',[entry.id]);
  }
}
export const EVENT_HANDLERS={
  InventoryLow:{key:'inventory-low-v1',schema:z.strictObject({
    version:z.literal(1),variantId:z.uuid(),available:z.number().int().nonnegative(),
  })},
  InventoryReceived:{key:'inventory-received-v1',schema:z.strictObject({version:z.literal(1),purchaseId:z.uuid(),
    lines:z.array(z.strictObject({variantId:z.uuid(),accepted:z.number().int().nonnegative(),rejected:z.number().int().nonnegative()})).min(1).max(80)})},
  OrderCreated:{key:'new-order-v1',schema:z.strictObject({version:z.literal(1),orderId:z.uuid(),total:z.number().int().nonnegative(),currency:z.literal('VND')})},
  ShipmentDelayed:{key:'shipment-delay-v1',schema:z.strictObject({version:z.literal(1),orderId:z.uuid()})},
  ShipmentFailed:{key:'shipment-failed-v1',schema:z.strictObject({version:z.literal(1),orderId:z.uuid()})},
  ReturnRequested:{key:'return-requested-v1',schema:z.strictObject({version:z.literal(1),orderId:z.uuid(),returnId:z.uuid()})},
} as const;
export async function eventTick(db:Tx) {
  const lock=await one<{ok:boolean}>(db,"SELECT pg_try_advisory_xact_lock(hashtextextended(current_tenant()::text,65102)) AS ok");
  if(!lock?.ok) return;
  const events=(await db.query<{id:string;entityId:string;name:keyof typeof EVENT_HANDLERS;payload:unknown;fresh:boolean}>(`SELECT e.id,
    e.entity_id AS "entityId",e.name,e.payload,coalesce(e.occurred_at>=(SELECT
      CASE WHEN e.name='InventoryReceived' THEN product_since ELSE operations_since END FROM ai_business_settings),false) AS fresh
    FROM domain_outbox e WHERE e.name=ANY($1::text[]) AND NOT EXISTS(SELECT 1 FROM ai_event_deliveries d
      WHERE d.event_id=e.id) ORDER BY e.occurred_at,e.id LIMIT 6`,[Object.keys(EVENT_HANDLERS)])).rows;
  if(!events.length) return;
  const settings=await shopPolicy(db);
  const agent=await agentConfiguration(db,'OPERATIONS');
  const productAgent=await agentConfiguration(db,'PRODUCT');
  const owner=settings.enabled
    ? await one<Account>(db,"SELECT id,role,grants,name,email FROM shop_users WHERE role='OWNER' AND active ORDER BY id LIMIT 1 FOR SHARE"):undefined;
  for(const row of events) {
    const handler=EVENT_HANDLERS[row.name];
    let runId:string|null=null;
    let valid=false;
    if(row.name==='InventoryLow') {
      const data=EVENT_HANDLERS.InventoryLow.schema.safeParse(row.payload);
      valid=data.success&&data.data.variantId===row.entityId;
      if(valid&&owner&&settings.inventoryEvents&&agent.enabled) runId=(await enqueueRun(db,owner,{kind:'RESTOCK',key:handler.key+'/'+row.id,
        trace:randomUUID(),trigger:'EVENT',triggerId:row.id,input:{variantId:row.entityId}})).id;
    } else if(row.name==='InventoryReceived') {
      const data=EVENT_HANDLERS.InventoryReceived.schema.safeParse(row.payload);
      valid=data.success&&!!await one(db,'SELECT 1 FROM purchase_receipts WHERE id=$1 AND purchase_id=$2',[row.entityId,data.data.purchaseId]);
      if(valid&&row.fresh&&owner&&productAgent.enabled) runId=(await markProductReceipts(db,owner,row.entityId,randomUUID()))[0]??null;
    } else {
      const data=handler.schema.safeParse(row.payload);
      if(data.success&&'orderId' in data.data) {
        const entity='returnId' in data.data?data.data.returnId:data.data.orderId;
        valid=entity===row.entityId;
        if(valid&&owner&&row.fresh&&agent.enabled) runId=(await enqueueRun(db,owner,{kind:'OPERATIONS',
          key:handler.key+'/'+row.id,trace:randomUUID(),trigger:'EVENT',triggerId:row.id,
          input:{event:row.name,orderId:data.data.orderId}})).id;
      }
    }
    await db.query(`INSERT INTO ai_event_deliveries(tenant_id,event_id,handler,run_id,status,code)
      VALUES(current_tenant(),$1,$2,$3,$4,$5) ON CONFLICT DO NOTHING`,
    [row.id,handler.key,runId,runId?'ENQUEUED':valid?'IGNORED':'FAILED',valid?null:'EVENT_SCHEMA_INVALID']);
  }
}
export async function retentionTick(db:Tx) {
  const expired=(await db.query<{id:string}>(`SELECT id FROM ai_conversations WHERE expires_at<=now()
    ORDER BY expires_at,id LIMIT 20 FOR UPDATE SKIP LOCKED`)).rows;
  for(const row of expired) {
    const runs=(await db.query<{id:string}>(`SELECT id FROM ai_runs WHERE conversation_id=$1 ORDER BY id FOR UPDATE SKIP LOCKED`,[row.id])).rows;
    const found=await one<{total:number}>(db,'SELECT count(*)::int AS total FROM ai_runs WHERE conversation_id=$1',[row.id]);
    if(runs.length!==found?.total) continue;
    for(const run of runs) await abandonAttempts(db,run.id);
    const result=await db.query('DELETE FROM ai_conversations WHERE id=$1 AND expires_at<=now()',[row.id]);
    if(result.rowCount) await audit(db,null,row.id,'ai_conversation.retention_deleted',randomUUID());
  }
}
