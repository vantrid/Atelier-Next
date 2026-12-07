import type {Account,ConversationListRow,ConversationMessage,ConversationView,Input,ProductEvidence,KnowledgeCitation,
  aiCartInput,conversationAction,conversationInput,messageInput} from '@atelier/contracts';
import {can} from '../auth.js';
import {contentDigest} from '../ai.js';
import {audit,one,type Tx} from '../db.js';
import {conflict,denied,missing} from '../errors.js';
import {notify} from './notifications.js';
import {shopPolicy} from './registry.js';
import {activeState,actorForRun,agentConfiguration,enqueueRun,lockRun,setRun,type Run} from './runs.js';
import {AGENT_PROFILES,executeTool} from './tools.js';
import {shoppingIntent} from './shopping-intent.js';

const ROW=`c.id,c.state,c.revision,c.updated_at AS "updatedAt",c.reason,c.summary,c.assigned_to AS "assignedTo",
  c.order_id AS "orderId",buyer.name AS customer,assignee.name AS assignee`;
const JOIN=` FROM ai_conversations c JOIN shop_users buyer ON buyer.tenant_id=c.tenant_id AND buyer.id=c.buyer_id
    LEFT JOIN shop_users assignee ON assignee.tenant_id=c.tenant_id AND assignee.id=c.assigned_to `;
const LIVE='c.expires_at>now()';
const STAFF_ACCESS=`c.state<>'AI' AND ($2 OR c.state='WAITING' OR c.assigned_to=$1)`;
async function visible(db:Tx,actor:Account,id?:string) {
  const customer=actor.role==='CUSTOMER';
  if(!customer&&!can(actor,'HANDOFF')) throw denied();
  return (await db.query<ConversationListRow>('SELECT '+ROW+JOIN+
    ' WHERE '+LIVE+' AND ($3::uuid IS NULL OR c.id=$3) AND ('+(customer?'c.buyer_id=$1 AND NOT $2':STAFF_ACCESS)+
    ') ORDER BY c.updated_at DESC LIMIT 50',[actor.id,actor.role==='OWNER',id??null])).rows;
}
export function conversationList(db:Tx,actor:Account) {return visible(db,actor);}
export async function conversation(db:Tx,actor:Account,id:string):Promise<ConversationView> {
  const [row]=await visible(db,actor,id);
  if(!row) throw missing();
  const messages=(await db.query<ConversationMessage>(`SELECT * FROM (SELECT seq,role,body,resources,sent_at AS "sentAt"
    FROM ai_messages WHERE conversation_id=$1 ORDER BY seq DESC LIMIT 80) m ORDER BY seq`,[id])).rows;
  const processing=await one<{yes:boolean}>(db,`SELECT EXISTS(SELECT 1 FROM ai_runs WHERE conversation_id=$1
    AND state IN ('RUNNING','QUEUED','RETRYING') AND deadline>now()) AS yes`,[id]);
  return {...row,messages,processing:processing?.yes??false};
}
export async function startConversation(db:Tx,actor:Account,input:Input<typeof conversationInput>,trace:string) {
  if(actor.role!=='CUSTOMER') throw denied();
  if(input.orderId&&!await one(db,'SELECT id FROM orders WHERE id=$1 AND buyer_id=$2',[input.orderId,actor.id])) throw missing();
  const retention=(await shopPolicy(db)).retention;
  const result=await one<{id:string}>(db,`INSERT INTO ai_conversations(tenant_id,buyer_id,order_id,expires_at)
    SELECT current_tenant(),$1,$2,now()+$3*interval '24 hours' WHERE
    (SELECT count(*) FROM ai_conversations WHERE buyer_id=$1 AND expires_at>now())<30 RETURNING id`,
  [actor.id,input.orderId??null,retention]);
  if(!result) throw conflict('Đã đạt giới hạn hội thoại lưu trữ. Có thể xóa hội thoại cũ.');
  await audit(db,actor.id,result.id,'ai_conversation.created',trace);
  return conversation(db,actor,result.id);
}
type Locked={id:string;state:ConversationView['state'];buyerId:string;assignedTo:string|null;revision:number;orderId:string|null};
export async function lockConversation(db:Tx,id:string) {
  return one<Locked>(db,`SELECT id,state,revision,assigned_to AS "assignedTo",buyer_id AS "buyerId",order_id AS "orderId"
     FROM ai_conversations WHERE id=$1 AND expires_at>now() FOR UPDATE`,[id]);
}
async function append(db:Tx,id:string,role:ConversationMessage['role'],text:string,actor:string|null,
  resources:ConversationMessage['resources']={},key:string|null=null) {
  const next=await one<{seq:number;revision:number}>(db,`UPDATE ai_conversations SET next_sequence=next_sequence+1,
    revision=revision+1,updated_at=clock_timestamp() WHERE id=$1 RETURNING next_sequence-1 AS seq,revision`,[id]);
  if(!next) throw missing();
  await db.query(`INSERT INTO ai_messages(tenant_id,conversation_id,seq,role,body,actor_id,resources,idempotency_key)
    VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7)`,[id,next.seq,role,text,actor,JSON.stringify(resources),key]);
  return next;
}
const REASONS:Record<string,string>={
  REQUESTED_HUMAN:'Bạn đã yêu cầu hỗ trợ từ nhân viên.',
  QUOTA_EXCEEDED:'Trợ lý đã hết hạn mức của cửa hàng.',
  NO_RELIABLE_DATA:'Trợ lý chưa tìm thấy thông tin đủ tin cậy.',
  AI_DISABLED:'Trợ lý đang tạm dừng.',
  ACTION_NOT_ALLOWED:'Trợ lý không có quyền thực hiện thao tác đó.',
  AI_FIXTURE_OUT_OF_SCOPE:'Phiên thử chỉ nhận câu hỏi mẫu đã được duyệt.',
  AI_UNGROUNDED:'Trợ lý chưa xác minh được kết quả từ dữ liệu của cửa hàng.',
};
export async function handoffConversation(db:Tx,row:Locked,reason:string,trace:string,summary?:string) {
  if(row.state!=='AI') return false;
  const note=REASONS[reason]??'Trợ lý gặp lỗi khi xử lý.';
  await db.query(`UPDATE ai_conversations SET state='WAITING',reason=$2,summary=$3,assigned_to=NULL
     WHERE id=$1`,[row.id,reason,summary?.slice(0,500)??note]);
  const wait=await append(db,row.id,'SYSTEM',note+' Hội thoại đang chờ nhân viên tiếp nhận.',null);
  await notify(db,{kind:'HUMAN_HANDOFF',resource:'CONVERSATION',entity:row.id,title:'Có hội thoại cần nhân viên',
    permission:'HANDOFF',priority:'IMPORTANT',key:'HANDOFF/'+row.id+'/'+wait.seq});
  await audit(db,null,row.id,'ai_conversation.handed_off',trace);
  return true;
}
async function existingMessage(db:Tx,actor:Account,id:string,key:string,text:string) {
  const saved=await one<{text:string;actor:string}>(db,
    'SELECT body AS text,actor_id AS actor FROM ai_messages WHERE conversation_id=$1 AND idempotency_key=$2',[id,key]);
  if(saved&&(saved.text!==text||saved.actor!==actor.id)) throw conflict('Mã tin nhắn đã dùng cho nội dung khác.');
  return !!saved;
}
export async function sendMessage(db:Tx,actor:Account,id:string,input:Input<typeof messageInput>,trace:string) {
  if(actor.role!=='CUSTOMER') throw denied();
  const row=await lockConversation(db,id);
  if(!row||row.buyerId!==actor.id) throw missing();
  if(await existingMessage(db,actor,id,input.key,input.text)) return conversation(db,actor,id);
  if(row.state==='CLOSED') throw conflict('Hội thoại đã đóng.');
  if(row.state==='AI'&&!input.human && await one(db,`SELECT id FROM ai_runs WHERE conversation_id=$1 AND state IN ('RUNNING','QUEUED','RETRYING')`,[id]))
    throw conflict('Trợ lý đang xử lý tin nhắn trước.');
  const next=await append(db,id,'CUSTOMER',input.text,actor.id,{},input.key);
  if(row.state==='AI'&&input.human) await handoffConversation(db,row,'REQUESTED_HUMAN',trace,input.text);
  else if(row.state==='AI') await enqueueRun(db,actor,{kind:'CHAT',key:input.key,trace,conversationId:id,
    input:{seq:next.seq,revision:next.revision,agent:shoppingIntent(input.text).agent}});
  return conversation(db,actor,id);
}
export async function chatContext(db:Tx,run:Run,actor:Account,expected:number,sequence:number) {
  const row=await lockConversation(db,run.conversationId!);
  if(!row||row.state!=='AI'||row.buyerId!==actor.id||row.revision!==expected) return null;
  const messages=(await db.query<ConversationMessage>(`SELECT seq,role,body,resources,sent_at AS "sentAt" FROM ai_messages
    WHERE conversation_id=$1 AND seq<=$2 ORDER BY seq DESC LIMIT 8`,[row.id,sequence])).rows;
  const question=messages.find(message=>message.seq===sequence&&message.role==='CUSTOMER');
  if(!question) return null;
  return {row,question,previous:messages.find(message=>message.role==='AI'&&message.resources.products?.length)?.resources.products??[],
    previousQuestions:messages.filter(message=>message.role==='CUSTOMER'&&message.seq<sequence).slice(0,2).reverse().map(message=>message.body)};
}
export async function postAiReply(db:Tx,row:Locked,text:string,products:ProductEvidence[],citations:KnowledgeCitation[],
  links:Pick<ConversationMessage['resources'],'checkout'|'orderId'|'source'|'tools'>={}) {
  await append(db,row.id,'AI',text,null,{products,citations,...links});
}
export async function conversationCommand(db:Tx,actor:Account,id:string,input:Input<typeof conversationAction>,trace:string) {
  const row=await lockConversation(db,id);
  if(!row) throw missing();
  if(actor.role==='CUSTOMER') {
    if(row.buyerId!==actor.id) throw missing();
    if(input.action!=='HANDOFF') throw denied();
    if(!await handoffConversation(db,row,'REQUESTED_HUMAN',trace)) throw conflict('Hội thoại đã đổi trạng thái.');
    return conversation(db,actor,id);
  }
  if(!can(actor,'HANDOFF')) throw denied();
  if(row.state==='AI'||row.state==='CLOSED') throw conflict('Hội thoại chưa chuyển giao hoặc đã đóng.');
  if(input.action==='CLAIM') {
    if(row.state!=='WAITING') throw conflict('Hội thoại đã có người tiếp nhận.');
    await db.query("UPDATE ai_conversations SET state='HUMAN',assigned_to=$2 WHERE id=$1",[id,actor.id]);
    await append(db,id,'SYSTEM','Nhân viên cửa hàng đã tiếp nhận.',null);
  } else {
    if(row.state!=='HUMAN'||(row.assignedTo!==actor.id&&actor.role!=='OWNER')) throw denied();
    switch(input.action) {
      case 'REPLY':
        if(row.assignedTo!==actor.id) throw denied();
        if(!input.text||!input.key) throw conflict('Cần nội dung và mã gửi tin.');
        if(!await existingMessage(db,actor,id,input.key,input.text)) await append(db,id,'HUMAN',input.text,actor.id,{},input.key);
        break;
      case 'TRANSFER': {
        const assignee=input.assignee&&await actorForRun(db,input.assignee,true);
        if(!assignee||!can(assignee,'HANDOFF')) throw conflict('Người nhận không có quyền hỗ trợ.');
        await db.query('UPDATE ai_conversations SET assigned_to=$2 WHERE id=$1',[id,assignee.id]);
        await append(db,id,'SYSTEM','Hội thoại đã được chuyển cho nhân viên khác.',null);
        const view=await conversation(db,actor,id).catch(()=>null);
        await audit(db,actor.id,id,'ai_conversation.transfer',trace);
        return view??{transferred:true};
      }
      case 'RETURN':
      case 'CLOSE': {
        const next=input.action==='RETURN'?'AI':'CLOSED';
        await db.query("UPDATE ai_conversations SET state=$2,assigned_to=CASE WHEN $2='AI' THEN NULL ELSE assigned_to END WHERE id=$1",[id,next]);
        await append(db,id,'SYSTEM',next==='AI'?'Trợ lý sẵn sàng cho tin nhắn tiếp theo.':'Nhân viên đã đóng hội thoại.',null);
        const waiting=(await db.query<{id:string}>(
          "SELECT id FROM ai_runs WHERE conversation_id=$1 AND state='WAITING_HUMAN' ORDER BY id LIMIT 30",[id])).rows;
        for(const item of waiting) {
          const task=await lockRun(db,item.id);
          if(task?.state==='WAITING_HUMAN') await setRun(db,task,'COMPLETED',{result:{handledBy:'HUMAN'}});
        }
        await audit(db,actor.id,id,'ai_conversation.'+input.action.toLowerCase(),trace);
        if(next==='AI') return {returned:true};
        break;
      }
      default: throw denied();
    }
  }
  await audit(db,actor.id,id,'ai_conversation.'+input.action.toLowerCase(),trace);
  return conversation(db,actor,id);
}
export async function cartFromConversation(db:Tx,actor:Account,id:string,input:Input<typeof aiCartInput>,trace:string) {
  if(actor.role!=='CUSTOMER') throw denied();
  const row=await lockConversation(db,id);
  if(!row||row.buyerId!==actor.id) throw missing();
  const hash=contentDigest({variantId:input.variantId,quantity:input.quantity});
  const prior=await one<{hash:string;outcome:unknown}>(db,`SELECT input_hash AS hash,outcome FROM ai_cart_actions
    WHERE conversation_id=$1 AND request_key=$2`,[id,input.key]);
  if(prior) {
    if(prior.hash!==hash) throw conflict('Mã yêu cầu đã dùng cho lựa chọn khác.');
    return prior.outcome;
  }
  if(row.state==='CLOSED') throw conflict('Hội thoại đã đóng.');
  const settings=await shopPolicy(db);
  if(!settings.enabled||!(await agentConfiguration(db,'SHOPPING')).enabled)
    throw denied();
  const recommendation=await one(db,`SELECT 1 FROM (SELECT resources FROM ai_messages WHERE conversation_id=$1
      AND role='AI' ORDER BY seq DESC LIMIT 10) m, jsonb_array_elements(coalesce(m.resources->'products','[]')) p
      WHERE p->>'variantId'=$2 LIMIT 1`,[id,input.variantId]);
  if(!recommendation) throw missing();
  const outcome=await executeTool('cart.set',{db,actor,userGesture:true,allowed:AGENT_PROFILES.SHOPPING.tools},
    {variantId:input.variantId,quantity:input.quantity});
  await db.query(`INSERT INTO ai_cart_actions(tenant_id,conversation_id,request_key,input_hash,outcome)
    VALUES(current_tenant(),$1,$2,$3,$4)`,[id,input.key,hash,JSON.stringify(outcome)]);
  await audit(db,actor.id,id,'ai_conversation.cart_set',trace);
  return outcome;
}
export async function eraseConversation(db:Tx,actor:Account,id:string,trace:string) {
  if(actor.role!=='CUSTOMER') throw denied();
  const row=await lockConversation(db,id);
  if(!row||row.buyerId!==actor.id) throw missing();
  const jobs=(await db.query<{state:string}>('SELECT state FROM ai_runs WHERE conversation_id=$1',[id])).rows;
  if(jobs.some(job=>activeState(job.state))) throw conflict('Đợi tác vụ đang chạy kết thúc trước khi xóa.');
  await db.query('DELETE FROM ai_conversations WHERE id=$1',[id]);
  await audit(db,actor.id,id,'ai_conversation.deleted',trace);
  return {deleted:true};
}
