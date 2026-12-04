import type {Account,AiNotification,Permission} from '@atelier/contracts';
import {one,type Tx} from '../db.js';
import {missing} from '../errors.js';

type Audience=Extract<Permission,'AI_VIEW'|'APPROVE'|'HANDOFF'|'INVENTORY'|'FINANCE'>;
export async function notify(db:Tx,info:{
  kind:string;resource:AiNotification['resource'];entity:string;title:string;permission:Audience;
  priority?:AiNotification['priority'];key?:string;
}) {
  await db.query(`INSERT INTO ai_notifications(tenant_id,kind,resource,entity_id,title,permission,priority,dedupe_key)
    VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7) ON CONFLICT(tenant_id,dedupe_key) DO NOTHING`,
  [info.kind,info.resource,info.entity,info.title,info.permission,info.priority??'INFO',info.key??info.kind+'/'+info.entity]);
}
export async function notifications(db:Tx,actor:Account) {
  return (await db.query<AiNotification>(`SELECT n.id,n.kind,n.priority,n.resource,n.entity_id AS "entityId",n.title,
    n.created_at AS "createdAt",r.actor_id IS NOT NULL AS read FROM ai_notifications n
    LEFT JOIN ai_notification_reads r ON r.tenant_id=n.tenant_id AND r.notification_id=n.id AND r.actor_id=$1
    WHERE ($2 OR n.permission=ANY($3::text[])) ORDER BY n.created_at DESC,n.id LIMIT 80`,
  [actor.id,actor.role==='OWNER',actor.grants])).rows;
}
export async function markNoticeRead(db:Tx,actor:Account,id:string) {
  const available=await one(db,'SELECT id FROM ai_notifications WHERE id=$1 AND ($2 OR permission=ANY($3::text[]))',
    [id,actor.role==='OWNER',actor.grants]);
  if(!available) throw missing();
  await db.query('INSERT INTO ai_notification_reads(tenant_id,notification_id,actor_id) VALUES(current_tenant(),$1,$2) ON CONFLICT DO NOTHING',
    [id,actor.id]);
  return {read:true};
}
