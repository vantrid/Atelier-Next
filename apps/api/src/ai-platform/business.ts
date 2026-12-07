import type {Account,BusinessAutomation,BusinessHub,CampaignView,FacebookPage,Input,ProductIntakeView,
  businessAutomationInput,campaignInput,facebookPageInput} from '@atelier/contracts';
import {can} from '../auth.js';
import {audit,one,type Tx} from '../db.js';
import {conflict,denied,missing} from '../errors.js';
import {enqueueRun} from './runs.js';
import {requireFeature} from '../saas/service.js';

const automationFields='product_since IS NOT NULL AS product,operations_since IS NOT NULL AS operations,version';
const defaults:BusinessAutomation={version:0,product:false,operations:false};
export async function automation(db:Tx) {
  return (await one<BusinessAutomation>(db,'SELECT '+automationFields+' FROM ai_business_settings'))??defaults;
}
export async function saveAutomation(db:Tx,actor:Account,input:Input<typeof businessAutomationInput>,trace:string) {
  const saved=input.version===0?await one<BusinessAutomation>(db,`INSERT INTO ai_business_settings(tenant_id,product_since,operations_since)
      VALUES(current_tenant(),CASE WHEN $1 THEN now() END,CASE WHEN $2 THEN now() END) ON CONFLICT DO NOTHING RETURNING `+automationFields,
    [input.product,input.operations]):await one<BusinessAutomation>(db,`UPDATE ai_business_settings SET
      product_since=CASE WHEN $1 THEN coalesce(product_since,now()) END,
      operations_since=CASE WHEN $2 THEN coalesce(operations_since,now()) END,version=version+1
      WHERE version=$3 RETURNING `+automationFields,[input.product,input.operations,input.version]);
  if(!saved) throw conflict('Cài đặt tự động đã đổi phiên bản.');
  await audit(db,actor.id,actor.id,'ai_business.configured',trace);
  return saved;
}
export async function businessHub(db:Tx,actor:Account):Promise<BusinessHub> {
  const review=actor.role==='OWNER'||can(actor,'APPROVE');
  const catalog=review||can(actor,'CATALOG_EDIT');
  const campaigns=review?(await db.query<CampaignView>(`SELECT c.id,c.run_id AS "runId",c.product_id AS "productId",p.name AS "productName",
    c.title,c.publish_at AS "publishAt",CASE WHEN r.state='QUEUED' AND r.step=3 THEN 'SCHEDULED' ELSE r.state END AS state,
    pub.id AS "publicationId",pub.created_at AS "publishedAt",
    coalesce(pub.content,a.snapshot->>'prepared') AS content,r.working->'runtime' AS runtime
    FROM ai_campaigns c JOIN products p ON p.tenant_id=c.tenant_id AND p.id=c.product_id
    JOIN ai_runs r ON r.tenant_id=c.tenant_id AND r.id=c.run_id
    LEFT JOIN ai_mock_publications pub ON pub.tenant_id=c.tenant_id AND pub.run_id=c.run_id
    LEFT JOIN ai_workflow_approvals a ON a.tenant_id=c.tenant_id AND a.run_id=c.run_id
    ORDER BY c.publish_at DESC,c.id LIMIT 60`)).rows:[];
  const intakes=catalog?(await db.query<ProductIntakeView>(`SELECT p.id AS "productId",i.receipt_id AS "receiptId",v.sku,p.name,l.accepted,
    r.state,p.status AS "catalogState",r.id AS "runId",coalesce(r.working->'missing','[]') AS missing,pr.received_at AS "receivedAt",
    r.working->'runtime' AS runtime
    FROM ai_product_intakes i JOIN ai_runs r ON r.tenant_id=i.tenant_id AND r.id=i.run_id
    JOIN products p ON p.tenant_id=i.tenant_id AND p.id=i.product_id
    JOIN variants v ON v.tenant_id=i.tenant_id AND v.id=i.variant_id
    JOIN receipt_lines l ON l.tenant_id=i.tenant_id AND l.receipt_id=i.receipt_id AND l.variant_id=i.variant_id
    JOIN purchase_receipts pr ON pr.tenant_id=i.tenant_id AND pr.id=i.receipt_id
    ORDER BY i.created_at DESC LIMIT 60`)).rows:[];
  return {automation:await automation(db),page:review?await facebookPage(db)??null:null,campaigns,intakes,
    consent:actor.role==='OWNER'?(await one<{optedIn:number;optedOut:number}>(db,`SELECT count(*) FILTER(WHERE opted_in)::int AS "optedIn",
      count(*) FILTER(WHERE NOT opted_in)::int AS "optedOut" FROM ai_marketing_preferences`))!:null};
}
export function facebookPage(db:Tx,lock=false) {
  return one<FacebookPage>(db,'SELECT label,enabled,version FROM ai_facebook_pages'+(lock?' FOR SHARE':''));
}
export async function saveFacebookPage(db:Tx,actor:Account,input:Input<typeof facebookPageInput>,trace:string) {
  if(input.enabled) {
    if(process.env.ATELIER_MODE==='production') throw conflict('Facebook mock chỉ dùng cục bộ hoặc staging.');
    await requireFeature(db,'marketing');
  }
  const result=input.version===0?await one<FacebookPage>(db,`INSERT INTO ai_facebook_pages(tenant_id,label,enabled)
      VALUES(current_tenant(),$1,$2) ON CONFLICT DO NOTHING RETURNING label,enabled,version`,[input.label,input.enabled]):
    await one<FacebookPage>(db,'UPDATE ai_facebook_pages SET label=$1,enabled=$2,version=version+1 WHERE version=$3 RETURNING label,enabled,version',
      [input.label,input.enabled,input.version]);
  if(!result) throw conflict('Cấu hình Page đã đổi phiên bản.');
  await audit(db,actor.id,actor.id,'ai_facebook_mock.configured',trace);
  return result;
}
export async function createCampaign(db:Tx,actor:Account,input:Input<typeof campaignInput>,trace:string,trigger?:{scheduleId:string;due:string}) {
  await requireFeature(db,'marketing');
  const target=await one(db,"SELECT id FROM products WHERE id=$1 AND status='PUBLISHED' FOR SHARE",[input.productId]);
  if(!target) throw missing();
  if(!(await facebookPage(db))?.enabled) throw conflict('Bật Page Facebook mô phỏng trước khi tạo chiến dịch.');
  const at=new Date(input.publishAt);
  if(at.getTime()<Date.now()-60000||at.getTime()>Date.now()+30*86400000)
    throw conflict('Chọn thời điểm hiện tại hoặc trong 30 ngày tiếp theo.');
  const run=await enqueueRun(db,actor,{kind:'MARKETING',key:trigger?trigger.scheduleId+'/'+trigger.due:input.key,trace,
    trigger:trigger?'SCHEDULE':undefined,triggerId:trigger?.scheduleId,input:{productId:input.productId,campaign:{title:input.title,publishAt:at.toISOString()}}});
  const campaign=await one<{id:string}>(db,`INSERT INTO ai_campaigns(tenant_id,run_id,product_id,title,publish_at)
      VALUES(current_tenant(),$1,$2,$3,$4) ON CONFLICT(tenant_id,run_id) DO NOTHING RETURNING id`,
    [run.id,input.productId,input.title,at]);
  if(campaign) await audit(db,actor.id,campaign.id,'ai_campaign.created',trace);
  return {runId:run.id,id:campaign?.id??(await one<{id:string}>(db,'SELECT id FROM ai_campaigns WHERE run_id=$1',[run.id]))?.id};
}
export async function campaignProof(db:Tx,runId:string,lock=false) {
  const campaign=await one<{id:string;title:string;publishAt:Date}>(db,
    'SELECT id,title,publish_at AS "publishAt" FROM ai_campaigns WHERE run_id=$1',[runId]);
  if(!campaign) return null;
  const page=await facebookPage(db,lock);
  return {...campaign,publishAt:campaign.publishAt.toISOString(),page:page??null};
}
export async function markProductReceipts(db:Tx,actor:Account,receiptId:string,trace:string) {
  const lines=(await db.query<{productId:string;variantId:string}>(`SELECT DISTINCT ON(p.id) p.id AS "productId",v.id AS "variantId"
    FROM receipt_lines l JOIN variants v ON v.tenant_id=l.tenant_id AND v.id=l.variant_id
    JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id
    WHERE l.receipt_id=$1 AND l.accepted>0 AND p.status='DRAFT' AND v.active
      AND NOT EXISTS(SELECT 1 FROM ai_product_intakes i WHERE i.product_id=p.id)
    ORDER BY p.id,v.sku`,[receiptId])).rows;
  const runs:string[]=[];
  for(const line of lines) {
    const run=await enqueueRun(db,actor,{kind:'PRODUCT',key:'received/'+line.productId,trace,trigger:'EVENT',triggerId:receiptId,
      input:{productId:line.productId,receiptId,variantId:line.variantId}});
    await db.query(`INSERT INTO ai_product_intakes(tenant_id,product_id,receipt_id,variant_id,run_id)
      VALUES(current_tenant(),$1,$2,$3,$4) ON CONFLICT DO NOTHING`,[line.productId,receiptId,line.variantId,run.id]);
    runs.push(run.id);
  }
  return runs;
}
export async function receiptFacts(db:Tx,receiptId:string,variantId:string) {
  return one<{accepted:number;receiptId:string;variantId:string}>(db,`SELECT accepted,receipt_id AS "receiptId",variant_id AS "variantId"
    FROM receipt_lines WHERE receipt_id=$1 AND variant_id=$2 AND accepted>0`,[receiptId,variantId]);
}
export async function marketingPreference(db:Tx,actor:Account,optedIn?:boolean,trace?:string) {
  if(actor.role!=='CUSTOMER') throw denied();
  if(optedIn!==undefined) {
    const change=await db.query(`INSERT INTO ai_marketing_preferences(tenant_id,buyer_id,opted_in) VALUES(current_tenant(),$1,$2)
       ON CONFLICT(tenant_id,buyer_id) DO UPDATE SET opted_in=excluded.opted_in,version=ai_marketing_preferences.version+1,updated_at=now()
       WHERE ai_marketing_preferences.opted_in IS DISTINCT FROM excluded.opted_in`,[actor.id,optedIn]);
    if(change.rowCount&&trace) await audit(db,actor.id,actor.id,optedIn?'marketing.opted_in':'marketing.opted_out',trace);
  }
  return (await one<{optedIn:boolean;updatedAt:string}>(db,
    'SELECT opted_in AS "optedIn",updated_at AS "updatedAt" FROM ai_marketing_preferences WHERE buyer_id=$1',[actor.id]))??
    {optedIn:false,updatedAt:null};
}
