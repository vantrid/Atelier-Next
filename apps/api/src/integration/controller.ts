import {Body,Controller,Get,Post,Req} from '@nestjs/common';
import type {Request} from 'express';
import {z} from 'zod';
import {Access,must,requestId} from '../auth.js';
import {audit,one,type Tx} from '../db.js';
import {conflict,denied,missing,parse} from '../errors.js';
import {bindLab,categories,hash,labId,readSnapshot,transport} from './driver.js';
import {approve,enqueue,link,preview,status,sync} from './service.js';

const digest=z.string().regex(/^[a-f0-9]{64}$/);
const source=z.object({source:z.literal('fashion-fixture'),host:z.literal('fashion-lab.localhost'),prefix:z.literal('/'),driver:z.literal('fashion-v1')}).strict();
const decision=z.object({id:z.uuid(),digest}).strict();
const management=z.object({action:z.enum(['recover','sync','lock','release','pause','resume','detach','revoke']),digest,epoch:z.int().nonnegative()}).strict();
const edit=z.object({product:z.uuid(),sku:z.string().trim().min(2).max(40).optional(),alt:z.string().trim().min(1).max(200).optional(),name:z.string().trim().min(2).max(120),description:z.string().trim().max(2000),category:categories,epoch:z.int(),digest}).strict();

async function overview(db:Tx,actor:string){
 const current=await status(db);
 const pending=!('site' in current)?await one(db,`SELECT id,digest,preview as data,actor<>$1 as reviewer FROM integration_runs
 WHERE approved_at IS NULL AND created_at>now()-interval '15 minutes' ORDER BY created_at DESC LIMIT 1`,[actor]):null;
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
   const l=await link(db,true);
   if(!l||l.digest!==digest||epoch!==l.epoch)throw conflict('Tải lại phiên bản kết nối.');
   if(action==='recover'){
    const e=await one(db,"SELECT payload FROM integration_deliveries WHERE state='UNKNOWN' AND seq=$1 FOR UPDATE",[l.watermark+1]);
    const p=e?.payload;
    if(!p||!['LOCK','RELEASE','EDIT','BRAND'].includes(p.type)||!['ACTIVE','TRANSFERRING'].includes(l.state))
     throw conflict('Không có lệnh nội dung phù hợp.');
    const proof=JSON.parse(await transport({action:'receipt',id:p.id}));
    const matched=proof.receipt
      ? proof.receipt.hash===hash(JSON.stringify({action:'deliver',event:p}))&&proof.receipt.seq===p.seq&&proof.seq===p.seq&&proof.epoch===p.epoch
      : proof.receipt===null&&proof.epoch===l.epoch&&proof.seq===l.watermark&&Boolean(proof.locked)===(p.type!=='LOCK');
    if(proof.id!==p.id||!matched)throw conflict('Không khớp biên nhận. Giữ khóa để đối soát.');
    // The worker reuses this exact immutable event. An existing receipt only returns the prior ACK.
    await db.query("UPDATE integration_deliveries SET state='PENDING',next_at=now() WHERE event_id=$1",[p.id]);
    await audit(db,a.id,l.site,'integration.recover',requestId(req),'platform');
    await audit(db,null,l.site,'integration.recover',requestId(req));
    return overview(db,a.id);
   }
   if(await one(db,"SELECT 1 FROM integration_deliveries WHERE state!='ACK'"))throw conflict('Cần đối soát lệnh đang mở.');
   if(action==='sync'&&['READ_ONLY','ACTIVE'].includes(l.state))await sync(db,l);
   else if(action==='lock'&&l.state==='READ_ONLY'){
    if((await readSnapshot()).digest!==l.digest)throw conflict('Cần đồng bộ lại trước khi khóa.');
    await enqueue(db,l,'LOCK',{expected:l.digest});
   }else if(action==='release'&&l.state==='ACTIVE')await enqueue(db,l,'RELEASE');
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
   await audit(db,a.id,l.site,'integration.'+action,requestId(req),'platform');
   await audit(db,null,l.site,'integration.'+action,requestId(req));
   return overview(db,a.id);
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
 @Post('brand')
 brand(@Req() req:Request,@Body() input:unknown){
  return this.access.shop(req,async(db,scope)=>{
   if(scope.id!==labId())throw missing();
   const a=must(await this.access.account(db,req,scope),'OWNER');
   const {epoch,digest:expected,brand}=parse(z.object({epoch:z.int(),digest,brand:z.string().trim().min(2).max(40)}).strict(),input);
   const l=await link(db,true);
   if(!l||l.state!=='ACTIVE'||l.epoch!==epoch||l.digest!==expected)throw conflict('Hãy tải lại trước khi lưu.');
   await enqueue(db,l,'BRAND',{brand});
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
   if(body.sku&&l.snapshot.items.some(p=>p.id!==body.product&&p.sku.toUpperCase()===body.sku!.toUpperCase()))throw conflict('SKU trùng.');
   await enqueue(db,l,'EDIT',body);
   await audit(db,a.id,l.site,'integration.content',requestId(req));
   return status(db);
  });
 }
}
