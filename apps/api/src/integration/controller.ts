import {Body,Controller,Get,Post,Req} from '@nestjs/common';
import type {Request} from 'express';
import {z} from 'zod';
import {Access,must,requestId,sessionDigest} from '../auth.js';
import {audit,one,type Tx} from '../db.js';
import {conflict,denied,missing,parse} from '../errors.js';
import {authority,bindLab,categories,command,hash,labId,readSnapshot,survey,transport} from './driver.js';
import {approve,enqueue,link,preview,status,sync} from './service.js';
import {identify} from './identity.js';
import {acceptBasket} from './baskets.js';

const principal=(req:Request,id:string)=>({id,proof:hash(sessionDigest(req)!)});
async function lockSession(db:Tx,id:string,req:Request){
 await db.query('SELECT pg_advisory_xact_lock_shared(48026,hashtext($1::text))',[id]);
 if(!await one(db,"SELECT 1 FROM shop_sessions WHERE user_id=$1 AND digest=$2 AND host='shop-lab.localhost' AND expires_at>clock_timestamp()",[id,sessionDigest(req)]))throw denied();
}
const digest=z.string().regex(/^[a-f0-9]{64}$/);
const source=z.object({source:z.literal('fashion-fixture'),host:z.literal('fashion-lab.localhost'),prefix:z.literal('/'),driver:z.literal('fashion-v1')}).strict();
const decision=z.object({id:z.uuid(),digest}).strict();
const management=z.object({action:z.enum(['recover','sync','lock','release','pause','resume','detach','revoke']),digest,epoch:z.int().nonnegative()}).strict();
const edit=z.object({product:z.uuid(),sku:z.string().trim().min(2).max(40).optional(),alt:z.string().trim().min(1).max(200).optional(),name:z.string().trim().min(2).max(120),description:z.string().trim().max(2000),category:categories,epoch:z.int(),digest}).strict();

async function overview(db:Tx,actor:string){
 const current=await status(db);
 const pending=!('site' in current)?await one(db,`SELECT id,digest,preview->'data' as data,preview->'capabilities' as capabilities,actor<>$1 as reviewer FROM integration_runs
 WHERE approved_at IS NULL AND preview ? 'capabilities' AND created_at>now()-interval '15 minutes' ORDER BY created_at DESC LIMIT 1`,[actor]):null;
 return {tenant:labId(),...current,pending};
}
@Controller('v1/integration')
export class IntegrationController {
 constructor(private readonly access:Access){}
 @Get('admin')
 admin(@Req() req:Request){
  return this.access.platform(req,async(db,a)=>{await bindLab(db);return overview(db,a.id)});
 }
 @Post('preview')
 dry(@Req() req:Request,@Body() input:unknown){
  return this.access.platform(req,async(db,a)=>{
   await bindLab(db);parse(source,input);
   if(await link(db))throw conflict('Liên kết đã tồn tại.');
   const item=await preview(db,a.id);
   await audit(db,a.id,item.id,'integration.preview',requestId(req),'platform');
   return overview(db,a.id);
  });
 }
 @Post('approve')
 accept(@Req() req:Request,@Body() input:unknown){
  return this.access.platform(req,async(db,a)=>{
   await bindLab(db);
   const data=parse(decision,input);
   await approve(db,a.id,data.id,data.digest);
   await audit(db,a.id,data.id,'integration.approve',requestId(req),'platform');
   return overview(db,a.id);
  });
 }
 @Post('control')
 manage(@Req() req:Request,@Body() input:unknown){
  return this.access.platform(req,async(db,a)=>{
   await bindLab(db);
   const {action,epoch,digest}=parse(management,input);
   const begin=performance.now();
   // Overlap signed reads only. Recheck the exact site version after acquiring the write lock.
   let checked;
   if(action==='sync'){
    const prior=await one(db,'SELECT state,epoch::int,digest FROM site_links');
    if(!prior||prior.epoch!==epoch||prior.digest!==digest||!['ACTIVE','READ_ONLY'].includes(prior.state))
     throw conflict('Phiên bản không còn hiệu lực.');
    checked=await readSnapshot();
   }
   const read=performance.now();
   const l=await link(db,true);
   const acquired=performance.now();
   if(!l||l.digest!==digest||epoch!==l.epoch)throw conflict('Tải lại phiên bản kết nối.');
   if(action==='recover'){
    const e=await one(db,"SELECT site_id,event_id,epoch,payload FROM integration_deliveries WHERE state IN ('UNKNOWN','DEAD') AND seq=$1 FOR UPDATE",[l.watermark+1]);
    const p=e?.payload;
    const transfer=['LOCK','RELEASE'].includes(p?.type);
    if(!e||!p||e.site_id!==l.site||p.id!==e.event_id||p.seq!==l.watermark+1||Number(e.epoch)!==p.epoch||
       p.epoch!==l.epoch+Number(transfer)||(transfer?l.state!=='TRANSFERRING':l.state!=='ACTIVE'||!['EDIT','BRAND','STUDIO'].includes(p.type)))
     throw conflict('Không có lệnh nội dung phù hợp.');
    const proof=JSON.parse(await transport({action:'receipt',id:p.id}));
    const matched=proof.receipt
      ? proof.receipt.hash===hash(JSON.stringify({action:'deliver',event:p}))&&proof.receipt.seq===p.seq&&proof.seq===p.seq&&proof.epoch===p.epoch
      : proof.receipt===null&&proof.epoch===l.epoch&&proof.seq===l.watermark&&Boolean(proof.locked)===(p.type!=='LOCK');
    if(!proof.receipt&&p.type==='STUDIO'){
    const checked=JSON.parse(await transport({action:'check',change:p.change,expected:p.expected,epoch:p.epoch}));
    if(!checked.valid)throw conflict('Nguồn vẫn từ chối lệnh. Giữ khóa để đối soát.');
   }
   if(proof.id!==p.id||!matched)throw conflict('Không khớp biên nhận. Giữ khóa để đối soát.');
    // The worker reuses this exact immutable event. An existing receipt only returns the prior ACK.
    if(['LOCK','RELEASE'].includes(p.type)){
     await db.query("UPDATE integration_deliveries SET principal=$2,session_proof=$3 WHERE event_id=$1",[p.id,a.id,principal(req,a.id).proof]);
    }
    await db.query("UPDATE integration_deliveries SET state='PENDING',next_at=now() WHERE event_id=$1",[p.id]);
    await audit(db,a.id,l.site,'integration.recover',requestId(req),'platform');
    await audit(db,null,l.site,'integration.recover',requestId(req));
    return overview(db,a.id);
   }
   if(await one(db,"SELECT 1 FROM integration_deliveries WHERE state!='ACK'"))throw conflict('Cần đối soát lệnh đang mở.');
   if(action==='sync'&&['READ_ONLY','ACTIVE'].includes(l.state))await sync(db,l,checked);
   else if(action==='lock'&&l.state==='READ_ONLY'){
    if((await readSnapshot()).digest!==l.digest)throw conflict('Cần đồng bộ lại trước khi khóa.');
    await enqueue(db,l,'LOCK',{expected:l.digest},principal(req,a.id));
   }else if(action==='release'&&l.state==='ACTIVE'&&!l.snapshot.studio?.drafts.length)await enqueue(db,l,'RELEASE',{},principal(req,a.id));
   else if(action==='pause'&&l.state==='READ_ONLY')await db.query("UPDATE site_links SET state='PAUSED'");
   else if(action==='resume'&&l.state==='PAUSED'){
    await sync(db,l);
    await db.query("UPDATE site_links SET state='READ_ONLY'");
   }else if(action==='revoke'&&['READ_ONLY','PAUSED'].includes(l.state)){
    if(JSON.parse(await transport({action:'revoke'})).revoked!==true)throw conflict('Chưa xác nhận thu hồi tại nguồn.');
    await db.query("UPDATE site_links SET state='REVOKED'");
   }
   else if(action==='detach'&&l.state==='REVOKED')await db.query("UPDATE site_links SET state='DETACHED'");
   else throw conflict('Phải trả quyền nội dung và khóa liên kết theo đúng thứ tự.');
   const written=performance.now();
   await audit(db,a.id,l.site,'integration.'+action,requestId(req),'platform');
   await audit(db,null,l.site,'integration.'+action,requestId(req));
   const audited=performance.now();
   const result=await overview(db,a.id);
   if(action==='sync'){
    const end=performance.now();
    return {...result,timingMs:{read:read-begin,lock:acquired-read,write:written-acquired,audits:audited-written,
     view:end-audited,writeAndView:end-acquired,handler:end-begin}};
   }
   return result;
  });
 }
 @Get('shop')
 shop(@Req() req:Request){
  return this.access.shop(req,async(db,scope)=>{
   if(scope.id!==labId())throw missing();
   const actor=await this.access.account(db,req,scope);
   if(!actor||!['OWNER','STAFF'].includes(actor.role))throw denied();
   const l=await link(db);
   if(!l||['DETACHED','REVOKED','PAUSED'].includes(l.state))return {state:l?.state??'UNREGISTERED'};
   return status(db);
  });
 }
 @Post('basket')
 basket(@Req() req:Request,@Body() input:unknown){
  if(process.env.ATELIER_MODE!=='local'||!process.env.ATELIER_DRILL_SCOPE)throw missing();
  return this.access.shop(req,async(db,scope)=>{
   if(scope.host!=='drill.localhost')throw missing();
   const actor=await this.access.account(db,req,scope);
   if(actor?.role!=='CUSTOMER')throw denied();
   await db.query('SELECT pg_advisory_xact_lock_shared(48026,hashtext($1::text))',[actor.id]);
   // The restore installs 026. Session DELETE takes the exclusive counterpart of this advisory lock.
   if(!await one(db,`SELECT 1 FROM shop_sessions WHERE user_id=$1 AND digest=$2 AND host=$3
     AND expires_at>clock_timestamp() AND EXISTS(SELECT 1 FROM pg_trigger
      WHERE tgrelid='shop_sessions'::regclass AND tgname='integration_shop_session' AND tgenabled='O')`,
    [actor.id,sessionDigest(req),scope.host]))throw denied();
   return acceptBasket(db,actor.id,input,requestId(req));
  });
 }
 @Post('identity')
 identity(@Req() req:Request,@Body() input:unknown){
  return this.access.shop(req,async(db,scope)=>{
   if(scope.id!==labId())throw missing();
   await link(db,true);
   const actor=await this.access.account(db,req,scope);
   if(actor)await lockSession(db,actor.id,req);
   return identify(db,actor,input,requestId(req));
  });
 }
 @Post('handover')
 handover(@Req() req:Request,@Body() input:unknown){
  return this.access.shop(req,async(db,scope)=>{
   if(scope.id!==labId())throw missing();
   const a=must(await this.access.account(db,req,scope),'OWNER');
   const dto=parse(z.strictObject({site:z.uuid(),epoch:z.int(),digest,url:z.literal('http://fashion-lab.localhost:3801/shop'),
    scope:z.literal('READ_ONLY'),guide:z.literal('stop-resume-v1')}),input);
   const l=await link(db,true);
   if(!l||dto.site!==l.site||l.digest!==dto.digest||!await authority(db,dto.site,dto.scope,dto.epoch,l.watermark)||
     await one(db,"SELECT 1 FROM integration_deliveries WHERE state!='ACK'"))throw conflict('Cần đối soát trước khi bàn giao.');
   const fresh=await survey(db);
   if(fresh.digest!==l.digest||fresh.data.locked)throw conflict('Dữ liệu nguồn đã thay đổi.');
   const staff=await one(db,`SELECT u.id FROM shop_users u JOIN shop_sessions s ON s.tenant_id=u.tenant_id AND s.user_id=u.id
    WHERE u.active AND u.role='STAFF' AND s.host='shop-lab.localhost' AND s.expires_at>clock_timestamp()
    ORDER BY s.expires_at DESC LIMIT 1 FOR SHARE OF u`);
   if(!staff)throw conflict('Cần phiên Staff đang hoạt động để kiểm tra bàn giao.');
   await lockSession(db,a.id,req);
   await db.query('SELECT pg_advisory_xact_lock_shared(48026,hashtext($1::text))',[staff.id]);
   if(!await one(db,"SELECT 1 FROM shop_sessions WHERE user_id=$1 AND host='shop-lab.localhost' AND expires_at>clock_timestamp()",[staff.id]))
    throw conflict('Phiên Staff đã hết hiệu lực.');
   const receipt=hash(JSON.stringify([l.site,l.epoch,l.watermark,fresh.review,staff.id,dto.url,dto.scope,dto.guide]));
   await audit(db,a.id,l.site,'integration.handover.'+receipt,requestId(req));
   return {...await status(db),receipt};
  });
 }
 @Post('reconfirm')
 reconfirm(@Req() req:Request,@Body() input:unknown){
  return this.access.shop(req,async(db,scope)=>{
   if(scope.id!==labId())throw missing();
   const a=must(await this.access.account(db,req,scope),'OWNER');
   const {id,digest:expected}=parse(decision,input);
   const l=await link(db,true);
   if(!l||l.state!=='ACTIVE'||l.digest!==expected)throw conflict('Tải lại quyền hiện tại.');
   const row=await one(db,"SELECT payload FROM integration_deliveries WHERE event_id=$1 AND state='DEAD' AND last_error='AUTHORITY' AND epoch=$2 AND seq=$3 FOR UPDATE",[id,l.epoch,l.watermark+1]);
   if(!row||!['STUDIO','BRAND','EDIT'].includes(row.payload.type))throw conflict('Lệnh đã đổi.');
   const proof=JSON.parse(await transport({action:'receipt',id}));
   if(proof.receipt!==null||!proof.locked||proof.epoch!==l.epoch||proof.seq!==l.watermark||(await readSnapshot()).digest!==expected)
    throw conflict('Cần đối soát trước khi duyệt lại.');
   await db.query("UPDATE integration_deliveries SET principal=$2,session_proof=$3,last_error='RECONFIRMED' WHERE event_id=$1",[id,a.id,principal(req,a.id).proof]);
   await audit(db,a.id,l.site,'integration.reconfirm',requestId(req));
   return status(db);
  });
 }
 @Post('asset')
 asset(@Req() req:Request,@Body() input:unknown){
  return this.access.shop(req,async(db,scope)=>{
   if(scope.id!==labId())throw missing();
   const a=must(await this.access.account(db,req,scope),'OWNER');
   const dto=parse(z.object({epoch:z.int(),digest,data:z.string().max(1050000),mime:z.enum(['image/png','image/jpeg','image/webp'])}).strict(),input);
   const l=await link(db,true);
   if(!l||l.state!=='ACTIVE'||dto.epoch!==l.epoch||l.digest!==dto.digest)throw conflict('Chưa có quyền nội dung.');
   await lockSession(db,a.id,req);
   if(!await authority(db,l.site,l.state,dto.epoch,l.watermark))throw conflict('Quyền tải ảnh đã thay đổi.');
   const result=JSON.parse(await transport({action:'upload',epoch:dto.epoch,data:dto.data,mime:dto.mime}));
   if(!result.sha||result.url!=='/api/lab-images/'+result.sha+'.webp')throw conflict('Ảnh không hợp lệ hoặc quá lớn.');
   await audit(db,a.id,l.site,'integration.asset',requestId(req));
   return result;
  });
 }
 @Post('studio')
 studio(@Req() req:Request,@Body() input:unknown){
  return this.access.shop(req,async(db,scope)=>{
   if(scope.id!==labId())throw missing();
   const a=must(await this.access.account(db,req,scope),'OWNER');
   const {epoch,digest:expected,change}=parse(z.object({epoch:z.int(),digest,change:command}).strict(),input);
   const l=await link(db,true);
   if(!l||l.state!=='ACTIVE'||l.epoch!==epoch||l.digest!==expected)throw conflict('Tải lại bản đang sở hữu.');
   const ok=JSON.parse(await transport({action:'check',change,epoch,expected}));
   if(!ok.valid)throw conflict('Không thể áp dụng. Kiểm tra nhóm, SKU, ảnh, tồn và phiên bản ('+(ok.error??'INVALID')+').');
   await enqueue(db,l,'STUDIO',{change,expected},principal(req,a.id));
   await audit(db,a.id,l.site,'integration.studio_'+change.op.toLowerCase(),requestId(req));
   return status(db);
  });
 }
 @Post('brand')
 brand(@Req() req:Request,@Body() input:unknown){
  return this.access.shop(req,async(db,scope)=>{
   if(scope.id!==labId())throw missing();
   const a=must(await this.access.account(db,req,scope),'OWNER');
   const {epoch,digest:expected,brand}=parse(z.object({epoch:z.int(),digest,brand:z.string().trim().min(2).max(40)}).strict(),input);
   const l=await link(db,true);
   if(!l||l.state!=='ACTIVE'||l.epoch!==epoch||l.digest!==expected)throw conflict('Hãy tải lại trước khi lưu.');
   await enqueue(db,l,'BRAND',{brand},principal(req,a.id));
   await audit(db,a.id,l.site,'integration.brand',requestId(req));
   return status(db);
  });
 }
 @Post('content')
 write(@Req() req:Request,@Body() input:unknown){
  return this.access.shop(req,async(db,scope)=>{
   if(scope.id!==labId())throw missing();
   const a=must(await this.access.account(db,req,scope),'OWNER');
   const {epoch,digest,...body}=parse(edit,input);
   const l=await link(db,true);
   if(!l||l.state!=='ACTIVE'||l.epoch!==epoch||l.digest!==digest||!l.snapshot.items.some(p=>p.id===body.product))throw conflict('Nội dung chưa được chuyển hoặc đã thay đổi.');
   if(l.snapshot.studio&&(!l.snapshot.studio.groups.includes(body.category)||l.snapshot.studio.drafts.length))throw conflict('Kiểm tra nhóm và xử lý bản nháp trước.');
   if(body.sku&&l.snapshot.items.some(q=>q.variants.some(v=>v.sku?.toUpperCase()===body.sku!.toUpperCase())))throw conflict('Trùng mã biến thể.');
   if(body.sku&&l.snapshot.items.some(p=>p.id!==body.product&&p.sku.toUpperCase()===body.sku!.toUpperCase()))throw conflict('SKU trùng.');
   await enqueue(db,l,'EDIT',body,principal(req,a.id));
   await audit(db,a.id,l.site,'integration.content',requestId(req));
   return status(db);
  });
 }
}
