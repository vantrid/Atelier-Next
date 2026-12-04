import {randomBytes} from 'node:crypto';
import {authority,WEBSITE_TEMPLATES,type Input,type WebsiteProvisioning,type WebsiteView,type provisionInput,type websiteChangeInput} from '@atelier/contracts';
import {digest,hashPassword} from '../auth.js';
import {writeBrand} from '../catalog.js';
import {initializeShopCommerce} from '../commerce/policy.js';
import {audit,bindTenant,one,type Tx} from '../db.js';
import {conflict,Failure,missing} from '../errors.js';
import {attachDomain,normalizeDomain} from './domains.js';
import {planAt,startSubscription} from './service.js';

async function website(db:Tx,tenant:string) {
  return one<WebsiteView>(db,`SELECT s.id,s.name,s.slug,d.host,s.owner_name AS "ownerName",
    EXISTS(SELECT 1 FROM shop_users u WHERE u.role='OWNER' AND u.active) AS "ownerReady",
    w.template,w.version,w.lifecycle,w.billing_timezone AS timezone,s.ai_limit AS "aiLimit",w.created_at AS "createdAt"
    FROM shops s JOIN saas_websites w ON w.tenant_id=s.id JOIN domains d ON d.tenant_id=s.id AND d.primary_host
    WHERE s.id=$1`,[tenant]);
}
export async function websites(db:Tx) {
  const rows=(await db.query<{id:string}>('SELECT tenant_id AS id FROM saas_provisioning_keys ORDER BY tenant_id LIMIT 200')).rows;
  const result:WebsiteView[]=[];
  for(const {id} of rows) {
    await bindTenant(db,id);
    const entry=await website(db,id);
    if(entry) result.push(entry);
  }
  return result.sort((a,b)=>new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
}
export async function issueInvite(db:Tx,tenant:string,actor:string,trace:string) {
  if(!await one(db,'SELECT id FROM shops WHERE id=$1 FOR SHARE',[tenant])) throw missing();
  await bindTenant(db,tenant);
  const target=await one<{id:string;active:boolean}>(
    db,"SELECT id,active FROM shop_users WHERE role='OWNER' FOR UPDATE");
  if(!target||target.active) throw conflict('Chủ cửa hàng đã kích hoạt tài khoản hoặc tài khoản chưa được tạo.');
  // Local service links remain usable if a custom domain is still waiting for DNS/TLS.
  const hostname=await one<{host:string}>(db,`SELECT host FROM domains WHERE tenant_id=$1 AND revoked_at IS NULL
    AND verification IN ('LOCAL','VERIFIED') ORDER BY (kind='LOCAL') DESC,primary_host DESC,host LIMIT 1`,[tenant]);
  if(!hostname) throw conflict('Cần tên miền truy cập được để bàn giao tài khoản.');
  const code=randomBytes(32).toString('base64url');
  await db.query('DELETE FROM saas_owner_invites WHERE owner_id=$1 AND used_at IS NULL',[target.id]);
  const {expiresAt}=(await one<{expiresAt:Date}>(db,`INSERT INTO saas_owner_invites(tenant_id,digest,owner_id,expires_at)
    VALUES(current_tenant(),$1,$2,now()+interval '24 hours') RETURNING expires_at AS "expiresAt"`,[digest(code),target.id]))!;
  await audit(db,actor,tenant,'saas.owner_invite_issued',trace,'platform');
  return {code,host:hostname.host,expiresAt:expiresAt.toISOString()};
}
export async function activateOwner(db:Tx,code:string,password:string,trace:string) {
  const invalid=()=>new Failure(409,'INVITE_UNAVAILABLE','Liên kết thiết lập đã hết hạn, đã dùng hoặc sai cửa hàng.');
  const candidate=await one<{ownerId:string}>(db,`SELECT owner_id AS "ownerId" FROM saas_owner_invites
    WHERE digest=$1 AND used_at IS NULL AND expires_at>clock_timestamp()`,[digest(code)]);
  if(!candidate) throw invalid();
  const locked=await one<{active:boolean}>(db,"SELECT active FROM shop_users WHERE id=$1 AND role='OWNER' FOR UPDATE",[candidate.ownerId]);
  if(!locked||locked.active) throw invalid();
  const accepted=await db.query(`UPDATE saas_owner_invites SET used_at=now() WHERE digest=$1 AND owner_id=$2
    AND used_at IS NULL AND expires_at>clock_timestamp()`,[digest(code),candidate.ownerId]);
  if(!accepted.rowCount) throw invalid();
  const hash=await hashPassword(password);
  await db.query('UPDATE shop_users SET active=true,password_hash=$2 WHERE id=$1',[candidate.ownerId,hash]);
  await db.query('DELETE FROM saas_owner_invites WHERE owner_id=$1 AND used_at IS NULL',[candidate.ownerId]);
  await audit(db,candidate.ownerId,candidate.ownerId,'saas.owner_activated',trace);
  return {activated:true};
}

export async function provision(db:Tx,data:Input<typeof provisionInput>,actor:string,trace:string):Promise<WebsiteProvisioning> {
  if(!['local','staging'].includes(process.env.ATELIER_MODE??'')) throw conflict('Provisioning ở phiên bản hiện tại chỉ dùng staging và local.');
  const custom=data.domain?normalizeDomain(data.domain):null;
  const hash=digest(JSON.stringify({...data,domain:custom}));
  await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1,91503))',[data.key]);
  const prior=await one<{tenant:string}>(db,'SELECT tenant_id AS tenant FROM saas_provisioning_keys WHERE request_key=$1',[data.key]);
  if(prior) {
    await bindTenant(db,prior.tenant);
    const existing=await one<{hash:string}>(db,'SELECT request_hash AS hash FROM saas_websites');
    if(existing?.hash!==hash) throw conflict('Mã tạo website đã dùng cho cấu hình khác.');
    return {website:(await website(db,prior.tenant))!,replay:true,activation:null,domain:null};
  }
  const host=data.slug+'.localhost';
  if(host===authority(process.env.ATELIER_PLATFORM_HOST||'atelier.localhost')?.host) throw conflict('Hostname đang dành cho quản trị nền tảng.');
  const plan=(await planAt(db,data.planVersionId,true))!;
  if(data.aiLimit>plan.aiUnits) throw conflict('Hạn mức AI vượt mức đi kèm gói.');
  if(custom&&!plan.customDomain) throw conflict('Gói này chưa cấp tên miền riêng.');
  const preset=WEBSITE_TEMPLATES[data.template];
  const {id}=(await one<{id:string}>(db,`INSERT INTO shops(slug,name,industry,ai_limit,owner_name) VALUES($1,$2,$3,$4,$5) RETURNING id`,
    [data.slug,data.name,preset.industry,data.aiLimit,data.owner.name]))!;
  await bindTenant(db,id);
  await db.query("INSERT INTO domains(host,tenant_id,verification) VALUES($1,$2,'LOCAL')",[host,id]);
  await initializeShopCommerce(db);
  await writeBrand(db,{name:data.name,...data.brand,eyebrow:'CỬA HÀNG',theme:preset.theme,heroAsset:null},true);
  await db.query(`UPDATE shop_themes SET config=$1 WHERE tenant_id=current_tenant()`,
    [JSON.stringify({font:data.brand.font,secondary:preset.secondary,cardStyle:preset.cardStyle})]);
  for(const [slug,name] of preset.categories)
    await db.query('INSERT INTO categories(tenant_id,slug,name) VALUES(current_tenant(),$1,$2)',[slug,name]);
  for(const [key,label,choices] of preset.attributes)
    await db.query('INSERT INTO attribute_definitions(tenant_id,key,label,choices) VALUES(current_tenant(),$1,$2,$3)',[key,label,choices]);
  await db.query(`INSERT INTO shop_users(tenant_id,role,name,email,password_hash,active)
    VALUES(current_tenant(),'OWNER',$1,$2,'invite-pending',false)`,[data.owner.name,data.owner.email]);
  await db.query(`INSERT INTO saas_websites(tenant_id,request_key,request_hash,template,locale,currency,billing_timezone)
    VALUES(current_tenant(),$1,$2,$3,$4,$5,$6)`,[data.key,hash,data.template,data.locale,data.currency,data.timezone]);
  await db.query('INSERT INTO saas_provisioning_keys(request_key,tenant_id) VALUES($1,$2)',[data.key,id]);
  await startSubscription(db,data.planVersionId,data.key,data.trialDays);
  const domain=custom?(await attachDomain(db,id,custom,actor,trace)).challenge:null;
  const activation=await issueInvite(db,id,actor,trace);
  await audit(db,actor,id,'saas.website_provisioned',trace,'platform');
  return {website:(await website(db,id))!,replay:false,activation,domain};
}
export async function setWebsiteLifecycle(db:Tx,id:string,data:Input<typeof websiteChangeInput>,actor:string,trace:string) {
  if(!await one(db,'SELECT id FROM shops WHERE id=$1 FOR UPDATE',[id])) throw missing();
  await bindTenant(db,id);
  if(data.lifecycle==='ARCHIVED') {
    if(await one(db,"SELECT id FROM orders WHERE status NOT IN ('CANCELLED','COMPLETED') LIMIT 1")||
      await one(db,"SELECT id FROM return_cases WHERE state IN ('REQUESTED','APPROVED','RECEIVED') LIMIT 1"))
      throw conflict('Hoàn tất đơn hàng và yêu cầu đổi trả trước khi lưu trữ website.');
  }
  const updated=await db.query('UPDATE saas_websites SET lifecycle=$1,version=version+1 WHERE version=$2',[data.lifecycle,data.version]);
  if(!updated.rowCount) throw conflict('Website đã đổi phiên bản.');
  await audit(db,actor,id,'saas.website_'+data.lifecycle.toLowerCase(),trace,'platform');
  return website(db,id);
}
