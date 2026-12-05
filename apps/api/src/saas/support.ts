import type {Account,Input,ServiceTicket,ServiceTicketDetail,ServiceTicketPost,serviceTicketInput,serviceTicketReply} from '@atelier/contracts';
import {actSupport,enterSupportPlatform} from '../ai-platform/support.js';
import {audit,bindTenant,one,type Tx} from '../db.js';
import {conflict,denied,missing} from '../errors.js';
import {localImageStorage,upload} from '../commerce/media.js';

const TICKET=`id,tenant_id AS "tenantId",subject,topic,priority,state,assigned_to AS "assignedTo",version,created_at AS "createdAt"`;
const POST=`id,actor_role AS role,body,asset_key AS "assetKey",created_at AS "createdAt"`;
export async function supportTickets(db:Tx,platform:boolean) {
  if(platform) await enterSupportPlatform(db);
  return (await db.query<ServiceTicket>('SELECT '+TICKET+
    " FROM ai_support_requests WHERE subject IS NOT NULL ORDER BY (priority='HIGH') DESC,created_at DESC LIMIT 100")).rows;
}
async function ticket(db:Tx,id:string,actor:Account,lock=false) {
  const platform=actor.role==='PLATFORM_ADMIN';
  if(platform) await enterSupportPlatform(db);
  const item=await one<ServiceTicket>(db,'SELECT '+TICKET+' FROM ai_support_requests WHERE id=$1 AND subject IS NOT NULL'+
    (lock?' FOR UPDATE':''),[id]);
  if(!item) throw missing();
  if(platform) {
    if(item.assignedTo!==actor.id) throw denied();
    await bindTenant(db,item.tenantId);
  }
  return item;
}
export async function supportDetail(db:Tx,id:string,actor:Account):Promise<ServiceTicketDetail> {
  const row=await ticket(db,id,actor);
  return {...row,posts:(await db.query<ServiceTicketPost>('SELECT '+POST+
    ' FROM saas_support_posts WHERE ticket_id=$1 ORDER BY created_at,id LIMIT 200',[id])).rows};
}
async function storePost(db:Tx,id:string,actor:Account,input:Input<typeof serviceTicketReply>,trace:string) {
  const prior=await one<ServiceTicketPost>(db,'SELECT '+POST+' FROM saas_support_posts WHERE ticket_id=$1 AND request_key=$2',[id,input.key]);
  if(prior) {
    if(prior.body!==input.body||prior.role!==actor.role||!!prior.assetKey!==!!input.image)
      throw conflict('Mã trả lời đã được dùng cho nội dung khác.');
    return prior;
  }
  const file=input.image?await upload(db,input.image,'SERVICE_SUPPORT'):null;
  const saved=(await one<ServiceTicketPost>(db,`INSERT INTO saas_support_posts(tenant_id,ticket_id,request_key,actor_role,actor_id,body,asset_key)
    VALUES(current_tenant(),$1,$2,$3,$4,$5,$6) RETURNING `+POST,[id,input.key,actor.role,actor.id,input.body,file?.key??null]))!;
  await audit(db,actor.id,saved.id,'saas.support_message_added',trace,actor.role==='PLATFORM_ADMIN'?'platform':'shop');
  return saved;
}
export async function openServiceTicket(db:Tx,actor:Account,input:Input<typeof serviceTicketInput>,trace:string) {
  const head=await one<ServiceTicket>(db,`INSERT INTO ai_support_requests(tenant_id,requested_by,topic,subject,priority,open_key)
    VALUES(current_tenant(),$1,$2,$3,$4,$5) ON CONFLICT(tenant_id,open_key) DO NOTHING RETURNING `+TICKET,
  [actor.id,input.topic,input.subject,input.priority,input.key]);
  if(!head) {
    const prior=await one<ServiceTicket>(db,'SELECT '+TICKET+' FROM ai_support_requests WHERE open_key=$1',[input.key]);
    if(!prior||prior.subject!==input.subject||prior.topic!==input.topic||prior.priority!==input.priority)
      throw conflict('Mã yêu cầu đã dùng cho nội dung khác.');
    return supportDetail(db,prior.id,actor);
  }
  await storePost(db,head.id,actor,{key:input.key,body:input.body,image:input.image},trace);
  await audit(db,actor.id,head.id,'saas.support_requested',trace);
  return supportDetail(db,head.id,actor);
}
export async function replyServiceTicket(db:Tx,id:string,actor:Account,input:Input<typeof serviceTicketReply>,trace:string) {
  const head=await ticket(db,id,actor,true);
  if(head.state==='RESOLVED') throw conflict('Yêu cầu đã đóng.');
  return storePost(db,id,actor,input,trace);
}
export async function updateServiceTicket(db:Tx,id:string,actor:Account,action:'CLAIM'|'RESOLVE',version:number,trace:string) {
  await enterSupportPlatform(db);
  if(!await one(db,'SELECT id FROM ai_support_requests WHERE id=$1 AND subject IS NOT NULL',[id])) throw missing();
  return actSupport(db,actor,id,{version,action},trace,true);
}
export async function supportFile(db:Tx,id:string,postId:string,actor:Account) {
  await ticket(db,id,actor);
  const post=await one<{key:string}>(db,'SELECT asset_key AS key FROM saas_support_posts WHERE ticket_id=$1 AND id=$2 AND asset_key IS NOT NULL',[id,postId]);
  if(!post) throw missing();
  const image=await localImageStorage.read(db,post.key);
  if(!image) throw missing();
  return image.bytes;
}
