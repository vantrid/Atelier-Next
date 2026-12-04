import type {Account,AiSupportView,AiWorkflowView,Input,aiSupportAction,aiSupportInput} from '@atelier/contracts';
import {audit,bindTenant,one,type Tx} from '../db.js';
import {conflict,denied,missing} from '../errors.js';

const VIEW=`id,topic,run_id AS "runId",trace_until AS "traceUntil",state,created_at AS "createdAt",version,
  coalesce(trace_until>clock_timestamp() AND run_id IS NOT NULL AND state<>'RESOLVED',false) AS "canReadTrace"`;
export async function enterSupportPlatform(db:Tx) {
  await db.query("SELECT set_config('atelier.support_platform','allowed',true)");
}
export async function supportList(db:Tx,platform=false) {
  if(platform) await enterSupportPlatform(db);
  return (await db.query<AiSupportView>('SELECT '+VIEW+(platform?',tenant_id AS tenant':'')+
    ' FROM ai_support_requests WHERE subject IS NULL ORDER BY created_at DESC LIMIT 60')).rows;
}
export async function openSupport(db:Tx,actor:Account,input:Input<typeof aiSupportInput>,trace:string) {
  if(input.runId&&!await one(db,'SELECT id FROM ai_runs WHERE id=$1',[input.runId])) throw missing();
  const row=await one<AiSupportView>(db,`INSERT INTO ai_support_requests(tenant_id,requested_by,topic,run_id,trace_until)
    VALUES(current_tenant(),$1,$2,$3,CASE WHEN $4 THEN now()+interval '1 hour' END) RETURNING `+VIEW,
  [actor.id,input.topic,input.runId,input.grantTrace]);
  await audit(db,actor.id,row!.id,'ai_support.requested',trace);
  return row;
}
export async function actSupport(db:Tx,actor:Account,key:string,input:Input<typeof aiSupportAction>,trace:string,platform=false) {
  if(platform) await enterSupportPlatform(db);
  if(platform===(input.action==='REVOKE')) throw denied();
  const action=input.action==='REVOKE'?"trace_until=NULL":input.action==='CLAIM'?"state='IN_PROGRESS',assigned_to=$3":"state='RESOLVED',trace_until=NULL";
  const condition=input.action==='REVOKE'?'trace_until IS NOT NULL':
    input.action==='CLAIM'?"state='OPEN'":"state='IN_PROGRESS' AND assigned_to=$3";
  const values=input.action==='REVOKE'?[key,input.version]:[key,input.version,actor.id];
  const row=await one<AiSupportView>(db,'UPDATE ai_support_requests SET '+action+',version=version+1,updated_at=now() WHERE id=$1 AND version=$2 AND '+
    condition+' RETURNING '+VIEW,values);
  if(!row) throw conflict('Yêu cầu hỗ trợ đã đổi phiên bản hoặc trạng thái.');
  await audit(db,actor.id,row.id,'ai_support.'+input.action.toLowerCase(),trace,platform?'platform':'shop');
  return row;
}
export async function supportTrace(db:Tx,actor:Account,id:string,trace:string) {
  await enterSupportPlatform(db);
  const ticket=await one<AiSupportView&{assignedTo:string|null;tenant:string}>(db,
    'SELECT '+VIEW+',tenant_id AS tenant,assigned_to AS "assignedTo" FROM ai_support_requests WHERE id=$1 FOR SHARE',[id]);
  if(!ticket) throw missing();
  if(!ticket.canReadTrace||!ticket.runId||ticket.state!=='IN_PROGRESS'||ticket.assignedTo!==actor.id) throw denied();
  await bindTenant(db,ticket.tenant);
  const data=await one(db,'SELECT kind,state,error_code AS "errorCode",request_id AS "requestId" FROM ai_runs WHERE id=$1',[ticket.runId]);
  const timeline=(await db.query<AiWorkflowView['timeline'][number]>(
    'SELECT stage,step,tool,code,created_at AS at FROM ai_run_steps WHERE run_id=$1 ORDER BY seq LIMIT 100',[ticket.runId])).rows;
  await audit(db,actor.id,id,'ai_support.trace_viewed',trace,'platform');
  await audit(db,null,id,'ai_support.trace_viewed',trace);
  return {data,timeline};
}
