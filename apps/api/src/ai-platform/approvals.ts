import type {Account,Input,WorkflowApproval,approvalAction} from '@atelier/contracts';
import {can} from '../auth.js';
import {contentDigest} from '../ai.js';
import {product} from '../catalog.js';
import {event} from '../commerce/policy.js';
import {approvalDetails} from '../commerce/store-catalog.js';
import {audit,one,type Tx} from '../db.js';
import {conflict,denied,missing} from '../errors.js';
import {notify} from './notifications.js';
import {campaignProof} from './business.js';
import {facebookPublisher} from './facebook.js';
import {actorForRun,lockRun,setRun,type Run} from './runs.js';

const FIELDS=`id,run_id AS "runId",kind,state,entity_id AS "entityId",requested_by AS "requestedBy",
  decided_by AS "decidedBy",digest,snapshot,expires_at AS "expiresAt",reason`;
export function approvalView(actor:Account,item:WorkflowApproval) {
  if(item.kind!=='MARKETING'||actor.role==='OWNER') return item;
  const source=item.snapshot.source as Record<string,unknown>|null;
  if(!source) return item;
  const visible={goal:source.goal,imageBrief:source.imageBrief,followUp:source.followUp,
    ...(can(actor,'FINANCE')?{date:source.date,orders:source.orders,revenue:source.revenue}:{})};
  return {...item,snapshot:{...item.snapshot,source:visible}};
}
export async function workflowApprovals(db:Tx,actor:Account) {
  const rows=(await db.query<WorkflowApproval>('SELECT '+FIELDS+' FROM ai_workflow_approvals ORDER BY created_at DESC LIMIT 60')).rows;
  return rows.map(item=>approvalView(actor,item));
}
export async function productProof(db:Tx,id:string,kind:'PRODUCT'|'MARKETING',lock=false) {
  const record=await product(db,id,lock);
  if(!record||(kind==='PRODUCT'?record.status!=='DRAFT':record.status!=='PUBLISHED')) return null;
  const related=await approvalDetails(db,id);
  if(!related.variants.some(variant=>variant.active)) return null;
  return {...record,...related};
}
export async function requestWorkflowApproval(db:Tx,run:Run,entityId:string,brief:string,source:unknown) {
  if(run.kind!=='PRODUCT'&&run.kind!=='MARKETING') throw denied();
  const data=await productProof(db,entityId,run.kind,true);
  if(!data||run.working.proof!==contentDigest(data)) return setRun(db,run,'FAILED',{code:'SOURCE_CHANGED'});
  const campaign=run.kind==='MARKETING'?await campaignProof(db,run.id,true):null;
  if(campaign&&!campaign.page?.enabled) return setRun(db,run,'FAILED',{code:'SOURCE_CHANGED'});
  const snapshot={product:data,prepared:brief,source,productDigest:contentDigest(data),
    ...(campaign?{campaign,campaignDigest:contentDigest(campaign)}:{}),
    ...(run.working.runtime?{runtime:run.working.runtime}:{}),
    ...(run.working.draftProposal?{draftProposal:run.working.draftProposal}:{}),
    ...(typeof run.working.proposedDescription==='string'?{proposedDescription:run.working.proposedDescription}:{}),
    action:run.kind==='PRODUCT'?'PUBLISH_PRODUCT':'PUBLISH_FACEBOOK_MOCK',
    impact:run.kind==='PRODUCT'?'Sản phẩm sẽ được hiển thị trên storefront.':'Tạo chứng từ phát hành mô phỏng trong shop.',
    estimatedCostMicros:0,requiredPermission:'APPROVE'};
  const item=await one<{id:string}>(db,`INSERT INTO ai_workflow_approvals(tenant_id,run_id,kind,entity_id,snapshot,digest,
    requested_by,expires_at) VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,now()+interval '24 hours') RETURNING id`,
  [run.id,run.kind,entityId,JSON.stringify(snapshot),contentDigest(snapshot),run.actorId]);
  const id=item!.id;
  await notify(db,{kind:'APPROVAL_REQUESTED',resource:'APPROVAL',entity:id,title:'Nội dung AI chờ duyệt',priority:'IMPORTANT',permission:'APPROVE'});
  await audit(db,run.actorId,id,'ai_approval.requested',run.requestId);
  await setRun(db,run,'WAITING_APPROVAL',{result:{approvalId:id},nextStep:3});
}
type LockedApproval=WorkflowApproval&{expired:boolean};
async function lockApproval(db:Tx,id:string) {
  return one<LockedApproval>(db,'SELECT '+FIELDS+',expires_at<=clock_timestamp() AS expired FROM ai_workflow_approvals WHERE id=$1 FOR UPDATE',[id]);
}
async function disposition(db:Tx,run:Run,item:LockedApproval,state:string,actor:string|null,reason:string,trace:string) {
  const campaign=item.snapshot.campaign as {publishAt?:string}|undefined;
  const availableAt=state==='APPROVED'?campaign?.publishAt:undefined;
  const record=await one<WorkflowApproval>(db,`UPDATE ai_workflow_approvals SET state=$2,decided_by=$3,reason=$4,decided_at=now(),
    expires_at=greatest(expires_at,$5::timestamptz+interval '10 minutes')
    WHERE id=$1 RETURNING `+FIELDS,[item.id,state,actor,reason,availableAt??null]);
  if(state==='APPROVED') {
    await db.query("UPDATE ai_runs SET deadline=least(greatest(now(),$3::timestamptz)+interval '3 minutes',$2::timestamptz) WHERE id=$1",
      [run.id,record!.expiresAt,availableAt??null]);
    await setRun(db,run,'QUEUED',{nextStep:3,result:{approvalId:item.id},availableAt});
  } else await setRun(db,run,'CANCELLED',{code:'APPROVAL_'+state,result:{approvalId:item.id}});
  await audit(db,actor,item.id,'ai_approval.'+state.toLowerCase(),trace);
  return record!;
}
async function currentSource(db:Tx,item:LockedApproval) {
  const proof=await productProof(db,item.entityId,item.kind,true);
  if(!proof||contentDigest(proof)!==item.snapshot.productDigest) return null;
  if(item.snapshot.campaignDigest) {
    const campaign=await campaignProof(db,item.runId,true);
    if(!campaign?.page?.enabled||contentDigest(campaign)!==item.snapshot.campaignDigest) return null;
  }
  return proof;
}
export async function decideWorkflow(db:Tx,actor:Account,id:string,input:Input<typeof approvalAction>,trace:string) {
  if(!can(actor,'APPROVE')) throw denied();
  const link=await one<{runId:string}>(db,'SELECT run_id AS "runId" FROM ai_workflow_approvals WHERE id=$1',[id]);
  if(!link) throw missing();
  const run=await lockRun(db,link.runId);
  const item=await lockApproval(db,id);
  if(!run||!item) throw missing();
  if(item.digest!==input.digest||contentDigest(item.snapshot)!==item.digest) throw conflict('Nội dung duyệt không trùng bản đã xem.');
  if(['APPROVED','EXECUTED'].includes(item.state)&&input.decision==='APPROVE') return item;
  if(item.state!=='PENDING'&&!(input.decision==='REVOKE'&&item.state==='APPROVED'))
    throw conflict('Yêu cầu đã được xử lý.');
  if(item.expired) return disposition(db,run,item,'EXPIRED',actor.id,'Đã hết thời hạn duyệt.',trace);
  if(input.decision!=='APPROVE') return disposition(db,run,item,{REVOKE:'REVOKED',REJECT:'REJECTED',CHANGES_REQUESTED:'CHANGES_REQUESTED'}[input.decision],
    actor.id,input.reason,trace);
  const proof=await currentSource(db,item);
  if(!proof)
    return disposition(db,run,item,'STALE',actor.id,'Dữ liệu nguồn đã thay đổi.',trace);
  return disposition(db,run,item,'APPROVED',actor.id,input.reason,trace);
}
export async function performApproved(db:Tx,run:Run) {
  const ref=await one<{id:string}>(db,'SELECT id FROM ai_workflow_approvals WHERE run_id=$1',[run.id]);
  const item=ref&&await lockApproval(db,ref.id);
  if(!item||item.state!=='APPROVED') return setRun(db,run,'CANCELLED',{code:'APPROVAL_NOT_READY'});
  const reviewer=item.decidedBy&&await actorForRun(db,item.decidedBy,true);
  if(item.expired) return disposition(db,run,item,'EXPIRED',null,'Đã hết thời hạn duyệt.',run.requestId);
  if(!reviewer||!can(reviewer,'APPROVE')) return disposition(db,run,item,'REVOKED',null,'Quyền duyệt đã thay đổi.',run.requestId);
  const proof=await currentSource(db,item);
  if(!proof||item.digest!==contentDigest(item.snapshot))
    return disposition(db,run,item,'STALE',null,'Dữ liệu nguồn đã thay đổi.',run.requestId);
  let result:Record<string,unknown>;
  if(item.kind==='PRODUCT') {
    const desc=typeof item.snapshot.proposedDescription==='string'?item.snapshot.proposedDescription:null;
    const published=await one<{id:string;version:number;status:string}>(db,`UPDATE products SET status='PUBLISHED',version=version+1,
      description=coalesce($3,description) WHERE id=$1 AND version=$2 AND status='DRAFT' RETURNING id,version,status`,[proof.id,proof.version,desc]);
    if(!published) throw conflict('Chưa xác thực được trạng thái đăng.');
    await event(db,'ProductApproved',proof.id,proof.id+'/'+published.version,{productId:proof.id,version:published.version});
    result=published;
  } else {
    const content=item.snapshot.prepared;
    if(typeof content!=='string'||!content) throw conflict('Nội dung mô phỏng không hợp lệ.');
    const campaign=item.snapshot.campaign as {publishAt?:string}|undefined;
    if(campaign?.publishAt&&new Date(campaign.publishAt).getTime()>Date.now())
      return setRun(db,run,'QUEUED',{nextStep:3,result:{approvalId:item.id},availableAt:campaign.publishAt});
    result=await facebookPublisher.publish(db,run.id,content);
  }
  await db.query("UPDATE ai_workflow_approvals SET state='EXECUTED' WHERE id=$1",[item.id]);
  await audit(db,reviewer.id,item.id,'ai_approval.executed',run.requestId);
  await setRun(db,run,'COMPLETED',{result:{...result,...(item.snapshot.runtime?{runtime:item.snapshot.runtime}:{})},
    tool:item.kind==='PRODUCT'?'product.publish':'marketing.publish_mock'});
  await notify(db,{kind:'WORKFLOW_COMPLETED',resource:'WORKFLOW',entity:run.id,title:'Tác vụ đã thực hiện theo phê duyệt',permission:'AI_VIEW'});
}
export async function expireWorkflowApprovals(db:Tx) {
  const rows=(await db.query<{id:string;runId:string}>(`SELECT id,run_id AS "runId" FROM ai_workflow_approvals
    WHERE state IN ('PENDING','APPROVED') AND expires_at<=now() ORDER BY expires_at LIMIT 5`)).rows;
  for(const row of rows) {
    const run=await lockRun(db,row.runId);
    const item=await lockApproval(db,row.id);
    if(run&&item?.expired&&['PENDING','APPROVED'].includes(item.state))
      await disposition(db,run,item,'EXPIRED',null,'Đã hết thời hạn duyệt.',run.requestId);
  }
}
