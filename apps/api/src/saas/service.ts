import {SERVICE_AGENTS,type Input,type PlanTerms,type ServiceAccess,type ServicePlan,type ServicePeriod,type ServiceState,
  type ServiceAgent,type createPlanInput,type planRevisionInput,type subscriptionActionInput} from '@atelier/contracts';
import {audit,one,type Tx} from '../db.js';
import {conflict,Failure,missing} from '../errors.js';

export const PLAN_FIELDS=`v.id,v.plan_id AS "planId",p.code,p.name,p.description,v.version,v.monthly_vnd::float8 AS "monthlyVnd",
  v.currency,v.staff_limit AS "staffLimit",v.storage_bytes::float8 AS "storageBytes",v.ai_units AS "aiUnits",
  v.agents,v.custom_domain AS "customDomain",v.marketing,v.reports,v.integrations,v.support_level AS "supportLevel",
  v.grace_days AS "graceDays",v.fixture,v.effective_at AS "effectiveAt",p.available`;
const PLAN_FROM=' FROM saas_plan_versions v JOIN saas_plans p ON p.id=v.plan_id ';
export const PERIOD_FIELDS=`b.id,b.version_id AS "planVersionId",p.name AS "planName",v.version AS "planVersion",
  CASE WHEN b.kind='TRIAL' THEN 0 ELSE v.monthly_vnd END::float8 AS "monthlyVnd",
  b.kind,b.started_on::text AS "startedOn",b.ended_on::text AS "endedOn",b.starts_at AS "startsAt",b.ends_at AS "endsAt"`;
export const PERIOD_FROM=' FROM saas_periods b JOIN saas_plan_versions v ON v.id=b.version_id JOIN saas_plans p ON p.id=v.plan_id ';

export async function plans(db:Tx) {
  return (await db.query<ServicePlan>('SELECT '+PLAN_FIELDS+PLAN_FROM+'ORDER BY p.name,p.id,v.version DESC LIMIT 240')).rows;
}

async function addVersion(db:Tx,planId:string,version:number,t:PlanTerms) {
  const {id}= (await one<{id:string}>(db,`INSERT INTO saas_plan_versions(plan_id,version,monthly_vnd,staff_limit,
    storage_bytes,ai_units,agents,custom_domain,marketing,reports,integrations,support_level,grace_days)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
  [planId,version,t.monthlyVnd,t.staffLimit,t.storageBytes,t.aiUnits,t.agents,t.customDomain,t.marketing,t.reports,t.integrations,t.supportLevel,t.graceDays]))!;
  return (await planAt(db,id))!;
}
export async function createPlan(db:Tx,data:Input<typeof createPlanInput>,actor:string,trace:string) {
  const {id}=(await one<{id:string}>(db,'INSERT INTO saas_plans(code,name,description) VALUES($1,$2,$3) RETURNING id',
    [data.code,data.name,data.description]))!;
  const made=await addVersion(db,id,1,data.terms);
  await audit(db,actor,id,'saas.plan_created',trace,'platform');
  return made;
}
export async function revisePlan(db:Tx,plan:string,data:Input<typeof planRevisionInput>,actor:string,trace:string) {
  if(!await one(db,'SELECT id FROM saas_plans WHERE id=$1 FOR UPDATE',[plan])) throw missing();
  const latest=await one<{version:number}>(db,'SELECT max(version)::int AS version FROM saas_plan_versions WHERE plan_id=$1',[plan]);
  if(latest?.version!==data.version) throw conflict('Gói đã có phiên bản mới. Tải lại trước khi lưu.');
  const made=await addVersion(db,plan,data.version+1,data.terms);
  await audit(db,actor,made.id,'saas.plan_version_created',trace,'platform');
  return made;
}
export async function changePlanAvailability(db:Tx,id:string,available:boolean,actor:string,trace:string) {
  const updated=await db.query('UPDATE saas_plans SET available=$2 WHERE id=$1',[id,available]);
  if(!updated.rowCount) throw missing();
  await audit(db,actor,id,available?'saas.plan_open':'saas.plan_closed',trace,'platform');
  return {available};
}
export async function planAt(db:Tx,id:string,selectable=false) {
  const row=await one<ServicePlan>(db,'SELECT '+PLAN_FIELDS+PLAN_FROM+'WHERE v.id=$1'+
    (selectable?' AND p.available AND v.effective_at<=now() AND v.version=(SELECT max(x.version) FROM saas_plan_versions x WHERE x.plan_id=p.id)':''),[id]);
  if(!row&&selectable) throw conflict('Chọn phiên bản hiện hành của gói đang mở bán thử nghiệm.');
  return row;
}

type Subscription={standing:'OPEN'|'SUSPENDED'|'CANCELLED';revision:number;anchor:number;nextPlanVersionId:string|null};
async function subscription(db:Tx,lock?:'SHARE'|'UPDATE') {
  return one<Subscription>(db,`SELECT standing,revision,anchor_day AS anchor,next_plan_version AS "nextPlanVersionId" FROM saas_subscriptions`
    +(lock?' FOR '+lock:''));
}
async function clock(db:Tx) {
  return (await one<{day:string;zone:string}>(db,`SELECT (now() AT TIME ZONE zone)::date::text AS day,zone FROM
    (SELECT coalesce((SELECT billing_timezone FROM saas_websites),'Asia/Ho_Chi_Minh') AS zone) x`))!;
}
function dayString(date:Date) {return date.toISOString().slice(0,10);}
export function addDays(day:string,delta:number) {
  const date=new Date(day+'T00:00:00Z');
  date.setUTCDate(date.getUTCDate()+delta);
  return dayString(date);
}
export function monthlyEnd(day:string,anchor:number) {
  const [year,month]=day.split('-').map(Number);
  const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  return dayString(new Date(Date.UTC(year,month,Math.min(last,anchor))));
}
async function addPeriod(db:Tx,opts:{versionId:string;previous:string|null;key:string;start:string;end:string;zone:string;kind:'TRIAL'|'PAID'}) {
  return (await one<{id:string}>(db,`INSERT INTO saas_periods(tenant_id,version_id,previous_id,request_key,started_on,ended_on,starts_at,ends_at,kind)
    VALUES(current_tenant(),$1,$2,$3,$4::date,$5::date,$4::date::timestamp AT TIME ZONE $6,$5::date::timestamp AT TIME ZONE $6,$7) RETURNING id`,
  [opts.versionId,opts.previous,opts.key,opts.start,opts.end,opts.zone,opts.kind]))!;
}
export async function startSubscription(db:Tx,versionId:string,key:string,trialDays:number) {
  await planAt(db,versionId,true);
  const {day,zone}=await clock(db);
  const anchor=Number((trialDays?addDays(day,trialDays):day).slice(-2));
  const created=await db.query('INSERT INTO saas_subscriptions(tenant_id,anchor_day) VALUES(current_tenant(),$1) ON CONFLICT DO NOTHING',[anchor]);
  if(!created.rowCount) {
    const prior=await one<{id:string}>(db,'SELECT id FROM saas_periods WHERE request_key=$1 AND version_id=$2 AND previous_id IS NULL',[key,versionId]);
    if(prior) return prior;
    throw conflict('Cửa hàng đã có thuê bao.');
  }
  return addPeriod(db,{versionId,previous:null,key,start:day,end:trialDays?addDays(day,trialDays):monthlyEnd(day,anchor),
    zone,kind:trialDays?'TRIAL':'PAID'});
}
export async function serviceAccess(db:Tx,history=false,lock=false):Promise<ServiceAccess> {
  const site=await one<{lifecycle:ServiceAccess['websiteState']}>(db,'SELECT lifecycle FROM saas_websites'+(lock?' FOR SHARE':''));
  const sub=await subscription(db,lock?'SHARE':undefined);
  const websiteState=site?.lifecycle??'READY';
  if(!sub&&process.env.ATELIER_MODE==='local'&&process.env.ATELIER_DRILL_SCOPE)
    return {managed:false,state:'RESTRICTED',websiteState,salesAllowed:false,aiUnits:0,agents:[],customDomain:false,
      marketing:false,reports:false,integrations:false,staffLimit:0,storageBytes:0,supportLevel:null,revision:0,
      nextPlanVersionId:null,plan:null,period:null,periods:[]};
  if(!sub) return {managed:false,state:site?'RESTRICTED':'UNMANAGED',websiteState,salesAllowed:!site,aiUnits:site?0:null,
    agents:site?[]:[...SERVICE_AGENTS],customDomain:false,marketing:!site,reports:!site,integrations:!site,
    staffLimit:site?0:null,storageBytes:site?0:null,supportLevel:null,revision:0,nextPlanVersionId:null,plan:null,period:null,periods:[]};
  const period=await one<ServicePeriod&{current:boolean;grace:boolean}>(db,'SELECT '+PERIOD_FIELDS+
    `,b.ends_at>now() AS current,b.ends_at+v.grace_days*interval '24 hours'>now() AS grace`+PERIOD_FROM+
    'WHERE b.starts_at<=now() ORDER BY b.starts_at DESC LIMIT 1');
  const plan=period?await planAt(db,period.planVersionId):undefined;
  let state:ServiceState;
  if(sub.standing!=='OPEN') state=sub.standing;
  else if(period?.current) state=period.kind==='TRIAL'?'TRIAL':'ACTIVE';
  else state=period?.grace?'GRACE':'RESTRICTED';
  const canOperate=state==='ACTIVE'||state==='TRIAL';
  const salesAllowed=websiteState==='READY'&&(canOperate||state==='GRACE');
  return {managed:true,state,websiteState,salesAllowed,aiUnits:canOperate&&websiteState==='READY'?plan?.aiUnits??0:0,
    agents:canOperate&&websiteState==='READY'?plan?.agents??[]:[],customDomain:canOperate&&!!plan?.customDomain,
    marketing:canOperate&&!!plan?.marketing,reports:canOperate&&!!plan?.reports,integrations:canOperate&&!!plan?.integrations,
    staffLimit:canOperate?plan?.staffLimit??0:0,storageBytes:canOperate?plan?.storageBytes??0:0,supportLevel:plan?.supportLevel??null,
    revision:sub.revision,nextPlanVersionId:sub.nextPlanVersionId,plan:plan??null,period:period??null,
    periods:history?(await db.query<ServicePeriod>('SELECT '+PERIOD_FIELDS+PERIOD_FROM+'ORDER BY b.started_on DESC LIMIT 36')).rows:[]};
}
export async function mutateSubscription(db:Tx,input:Input<typeof subscriptionActionInput>,tenant:string,actor:string,trace:string) {
  if(input.action==='START') await startSubscription(db,input.planVersionId,input.key,input.trialDays);
  else {
    const sub=await subscription(db,'UPDATE');
    if(!sub) throw missing();
    if(input.action==='RENEW'&&await one(db,'SELECT id FROM saas_periods WHERE request_key=$1',[input.key])) return serviceAccess(db,true);
    if(sub.revision!==input.version) throw conflict('Thuê bao đã thay đổi. Tải lại trước khi kiểm tra.');
    switch(input.action) {
      case 'SCHEDULE_PLAN':
        if(sub.standing==='CANCELLED') throw conflict('Khôi phục thuê bao trước khi đổi gói.');
        await planAt(db,input.planVersionId,true);
        await db.query('UPDATE saas_subscriptions SET next_plan_version=$1',[input.planVersionId]);
        break;
      case 'RENEW': {
        if(sub.standing!=='OPEN') throw conflict('Khôi phục thuê bao trước khi gia hạn.');
        const {day,zone}=await clock(db);
        const latest=await one<ServicePeriod>(db,'SELECT '+PERIOD_FIELDS+PERIOD_FROM+'ORDER BY b.started_on DESC LIMIT 1');
        if(!latest||latest.startedOn>day) throw conflict('Đã có kỳ tiếp theo. Xem lại lịch thuê bao.');
        const start=latest.endedOn>day?latest.endedOn:day;
        await addPeriod(db,{versionId:sub.nextPlanVersionId??latest.planVersionId,previous:latest.id,key:input.key,zone,
          start,end:monthlyEnd(start,sub.anchor),kind:'PAID'});
        await db.query('UPDATE saas_subscriptions SET next_plan_version=NULL');
        break;
      }
      default:
        await db.query('UPDATE saas_subscriptions SET standing=$1',[
          input.action==='SUSPEND'?'SUSPENDED':input.action==='CANCEL'?'CANCELLED':'OPEN']);
    }
    await db.query('UPDATE saas_subscriptions SET revision=revision+1,changed_at=now()');
  }
  await audit(db,actor,tenant,'saas.subscription_'+input.action.toLowerCase(),trace,'platform');
  return serviceAccess(db,true);
}

const unavailable=(message:string)=>new Failure(409,'SERVICE_RESTRICTED',message);
export async function requireSales(db:Tx) {
  if(!(await serviceAccess(db,false,true)).salesAllowed) throw unavailable('Cửa hàng đang tạm dừng nhận đơn mới.');
}
export async function requireFeature(db:Tx,feature:'customDomain'|'marketing'|'reports'|'integrations') {
  if(!(await serviceAccess(db,false,true))[feature]) throw unavailable('Tính năng này cần gói dịch vụ còn hiệu lực.');
}
export async function agentAllowed(db:Tx,code:ServiceAgent) {
  const access=await serviceAccess(db,false,true);
  return access.agents.includes(code)&&(code!=='MARKETING'||access.marketing)&&(code!=='ANALYTICS'||access.reports);
}
export async function capacity(db:Tx,type:'staff'|'storage',next:number) {
  // Serialize increases independently of inventory and checkout locks.
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended(current_tenant()::text,$1))",[type==='staff'?91501:91502]);
  const access=await serviceAccess(db,false,true);
  const max=type==='staff'?access.staffLimit:access.storageBytes;
  if(max===null) return;
  const used=type==='staff'?(await one<{used:number}>(db,"SELECT count(*)::int AS used FROM shop_users WHERE role='STAFF' AND active"))!.used:
    await storageUsed(db);
  if(used+next>max) throw unavailable(type==='staff'?'Đã đạt số tài khoản nhân viên của gói.':'Đã đạt dung lượng lưu trữ của gói.');
}
export async function storageUsed(db:Tx) {
  return (await one<{used:number}>(db,'SELECT coalesce(sum(octet_length(bytes)),0)::float8 AS used FROM shop_media'))!.used;
}
