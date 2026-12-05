import {Body,Controller,Get,Header,Param,Patch,Post,Query,Req,StreamableFile} from '@nestjs/common';
import type {Request} from 'express';
import {
  activateOwnerInput,adjustmentInput,createPlanInput,domainActionInput,domainCreateInput,planAvailabilityInput,planRevisionInput,
  pricingInput,provisionInput,reconcilePaymentInput,serviceListInput,serviceRequestDecisionInput,serviceRequestInput,
  startPaymentInput,statementInput,subscriptionActionInput,uuidSchema,websiteChangeInput,serviceTicketInput,serviceTicketReply,aiSupportAction,
  type Account,type OwnerServiceView,type ServiceRequest,type ServiceShop,type ServiceSummary,type ReleaseObservations,
} from '@atelier/contracts';
import {Access,must,requestId} from '../auth.js';
import {audit,bindTenant,one,type Tx} from '../db.js';
import {conflict,denied,missing,parse} from '../errors.js';
import {platformSignals} from '../commerce/policy.js';
import {adjustStatement,issueStatement,metering,openPayment,priceVersion,pricing,reconcilePayment,statement,statementCsv,statements} from './billing.js';
import {attachDomain,changeDomain,domains} from './domains.js';
import {activateOwner,issueInvite,provision,setWebsiteLifecycle,websites} from './provisioning.js';
import {changePlanAvailability,createPlan,mutateSubscription,plans,revisePlan,serviceAccess,storageUsed} from './service.js';
import {openServiceTicket,replyServiceTicket,supportDetail,supportFile,supportTickets,updateServiceTicket} from './support.js';
import {groqStatus} from '../ai-platform/groq-rate.js';

const target=(value:string)=>parse(uuidSchema,value);
const tenantSummary=`SELECT s.id,s.name,s.status,d.host FROM shops s JOIN domains d ON d.tenant_id=s.id AND d.primary_host `;
type ControlShop=Omit<ServiceShop,'service'>;
const requestsView='id,kind,note,state,created_at AS "createdAt"';
const byRequest=(db:Tx)=>db.query<ServiceRequest>('SELECT '+requestsView+' FROM saas_service_requests ORDER BY created_at DESC LIMIT 60');

@Controller('v1/platform/saas')
export class SaasPlatformController {
  constructor(private readonly access:Access) {}

  private selectShop<T>(req:Request,raw:string,work:(db:Tx,actor:Account,shop:ControlShop)=>Promise<T>) {
    return this.access.platform(req,async(db,actor)=>{
      const shop=await one<ControlShop>(db,tenantSummary+'WHERE s.id=$1',[target(raw)]);
      if(!shop) throw missing();
      await bindTenant(db,shop.id);
      return work(db,actor,shop);
    });
  }
  @Get('summary')
  summary(@Req() req:Request) {
    return this.access.platform(req,async db=>{
      const result:ServiceSummary={active:0,expiring:0,monthlyVnd:0,mockCollectedVnd:0,outstandingVnd:0,
        statements:0,pendingPayments:0,billingMode:'INTERNAL_MOCK'};
      const rows=(await db.query<{id:string}>(`SELECT id FROM shops ORDER BY id`)).rows;
      for(const {id} of rows) {
        await bindTenant(db,id);
        const service=await serviceAccess(db);
        if(service.state==='ACTIVE'||service.state==='TRIAL') {
          result.active++;
          result.monthlyVnd+=service.period?.monthlyVnd??0;
          if(service.period&&new Date(service.period.endsAt).getTime()-Date.now()<7*86400000) result.expiring++;
        }
        const amounts=(await one<{issued:number;gross:number;collected:number;credits:number;pending:number}>(db,`SELECT
          (SELECT count(*)::int FROM saas_statements) AS issued,
          (SELECT coalesce(sum(amount_vnd),0)::float8 FROM saas_statements) AS gross,
          (SELECT coalesce(sum(amount_vnd),0)::float8 FROM saas_service_payments WHERE state='SUCCEEDED') AS collected,
          (SELECT coalesce(sum(amount_vnd),0)::float8 FROM saas_statement_adjustments WHERE kind='CREDIT') AS credits,
          (SELECT count(*)::int FROM saas_service_payments WHERE state='PENDING') AS pending`))!;
        const refund=(await one<{total:number}>(db,"SELECT coalesce(sum(amount_vnd),0)::float8 AS total FROM saas_statement_adjustments WHERE kind='REFUND'"))!.total;
        result.statements+=amounts.issued;
        result.outstandingVnd+=amounts.gross-amounts.credits-amounts.collected;
        result.mockCollectedVnd+=amounts.collected-refund;
        result.pendingPayments+=amounts.pending;
      }
      return result;
    });
  }
  @Get('websites')
  websites(@Req() req:Request) {return this.access.platform(req,websites);}
  @Post('websites')
  provision(@Req() req:Request,@Body() body:unknown) {
    return this.access.platform(req,(db,actor)=>provision(db,parse(provisionInput,body),actor.id,requestId(req)));
  }
  @Post('websites/:id/invite')
  invite(@Req() req:Request,@Param('id') id:string) {
    return this.access.platform(req,(db,actor)=>issueInvite(db,target(id),actor.id,requestId(req)));
  }
  @Patch('websites/:id')
  lifecycle(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.access.platform(req,(db,actor)=>setWebsiteLifecycle(db,target(id),parse(websiteChangeInput,body),actor.id,requestId(req)));
  }
  @Get('domains')
  domains(@Req() req:Request) {return this.access.platform(req,db=>domains(db));}
  @Post('domains')
  attach(@Req() req:Request,@Body() body:unknown) {
    return this.access.platform(req,(db,actor)=>{
      const {tenantId,host}=parse(domainCreateInput,body);
      return attachDomain(db,tenantId,host,actor.id,requestId(req));
    });
  }
  @Post('domains/:id/action')
  domainAction(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.access.platform(req,(db,actor)=>changeDomain(db,target(id),parse(domainActionInput,body),actor.id,requestId(req)));
  }
  @Get('plans')
  plans(@Req() req:Request) {return this.access.platform(req,plans);}
  @Post('plans')
  createPlan(@Req() req:Request,@Body() body:unknown) {
    return this.access.platform(req,(db,actor)=>createPlan(db,parse(createPlanInput,body),actor.id,requestId(req)));
  }
  @Post('plans/:id/versions')
  revise(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.access.platform(req,(db,actor)=>revisePlan(db,target(id),parse(planRevisionInput,body),actor.id,requestId(req)));
  }
  @Patch('plans/:id')
  availability(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.access.platform(req,(db,actor)=>changePlanAvailability(db,target(id),parse(planAvailabilityInput,body).available,actor.id,requestId(req)));
  }
  @Get('shops')
  shops(@Req() req:Request,@Query() query:unknown) {
    return this.access.platform(req,async db=>{
      const {q,page}=parse(serviceListInput,query);
      const rows=(await db.query<ControlShop>(tenantSummary+
        'WHERE ($1::text IS NULL OR position(lower($1) in lower(s.name||\' \'||d.host))>0) ORDER BY s.created_at DESC,s.id LIMIT 21 OFFSET $2',
      [q||null,(page-1)*20])).rows;
      const items:ServiceShop[]=[];
      for(const shop of rows.slice(0,20)) {
        await bindTenant(db,shop.id);
        items.push({...shop,service:await serviceAccess(db)});
      }
      return {items,page,more:rows.length===21};
    });
  }
  @Get('shops/:tenant')
  shop(@Req() req:Request,@Param('tenant') tenant:string) {
    return this.selectShop(req,tenant,async(db,_,shop)=>({shop,service:await serviceAccess(db,true),
      statements:await statements(db),usage:await metering(db),requests:(await byRequest(db)).rows,
      domains:await domains(db,shop.id),storageUsed:await storageUsed(db)}));
  }
  @Post('shops/:tenant/subscription')
  subscription(@Req() req:Request,@Param('tenant') tenant:string,@Body() body:unknown) {
    return this.selectShop(req,tenant,(db,actor,shop)=>mutateSubscription(db,parse(subscriptionActionInput,body),shop.id,actor.id,requestId(req)));
  }
  @Post('shops/:tenant/statements')
  issue(@Req() req:Request,@Param('tenant') tenant:string,@Body() body:unknown) {
    return this.selectShop(req,tenant,(db,actor)=>issueStatement(db,parse(statementInput,body),actor.id,requestId(req)));
  }
  @Get('statements/:tenant/:id')
  readStatement(@Req() req:Request,@Param('tenant') tenant:string,@Param('id') id:string) {
    return this.selectShop(req,tenant,db=>statement(db,target(id)));
  }
  @Get('statements/:tenant/:id/csv')
  @Header('Content-Type','text/csv; charset=utf-8')
  @Header('Content-Disposition','attachment; filename="atelier-service.csv"')
  exportStatement(@Req() req:Request,@Param('tenant') tenant:string,@Param('id') id:string) {
    return this.selectShop(req,tenant,async db=>statementCsv(await statement(db,target(id))));
  }
  @Post('statements/:tenant/:id/adjust')
  adjust(@Req() req:Request,@Param('tenant') tenant:string,@Param('id') id:string,@Body() body:unknown) {
    return this.selectShop(req,tenant,(db,actor)=>adjustStatement(db,target(id),parse(adjustmentInput,body),actor.id,requestId(req)));
  }
  @Post('payments/:tenant/:id/reconcile')
  reconcile(@Req() req:Request,@Param('tenant') tenant:string,@Param('id') id:string,@Body() body:unknown) {
    return this.selectShop(req,tenant,(db,actor)=>reconcilePayment(db,target(id),parse(reconcilePaymentInput,body),actor.id,requestId(req)));
  }
  @Get('pricing')
  pricing(@Req() req:Request) {return this.access.platform(req,pricing);}
  @Post('pricing')
  priceVersion(@Req() req:Request,@Body() body:unknown) {
    return this.access.platform(req,(db,actor)=>priceVersion(db,parse(pricingInput,body),actor.id,requestId(req)));
  }
  @Post('requests/:tenant/:id/decision')
  closeRequest(@Req() req:Request,@Param('tenant') tenant:string,@Param('id') id:string,@Body() body:unknown) {
    return this.selectShop(req,tenant,async(db,actor)=>{
      parse(serviceRequestDecisionInput,body);
      const resolved=await one<ServiceRequest>(db,"UPDATE saas_service_requests SET state='RESOLVED' WHERE id=$1 RETURNING "+requestsView,[target(id)]);
      if(!resolved) throw missing();
      await audit(db,actor.id,resolved.id,'saas.service_request_resolved',requestId(req),'platform');
      return resolved;
    });
  }
  @Get('monitor')
  monitor(@Req() req:Request) {
    return this.access.platform(req,async db=>{
      const schema=(await one<{version:string}>(db,'SELECT max(name) AS version FROM atelier_migrations'))?.version??null;
      const worker=await platformSignals(db);
      const hosts=await domains(db);
      const lastBackup=await one<{scope:string;action:string;checkedAt:Date;tables:number}>(db,`SELECT scope,action,checked_at AS "checkedAt",tables
        FROM saas_backup_checks ORDER BY checked_at DESC LIMIT 1`);
      return {database:'READY',api:'READY',schema,worker,domains:hosts,checkedAt:new Date().toISOString(),lastBackup:lastBackup??null};
    });
  }
  @Get('readiness')
  readiness(@Req() req:Request):Promise<ReleaseObservations> {
    return this.access.platform(req,async db=>{
      const mode=process.env.ATELIER_MODE??'unknown';
      const hosts=await domains(db);
      const validated=hosts.filter(item=>item.kind==='CUSTOM'&&item.verification==='VERIFIED'&&!item.revoked).length;
      const staged=hosts.filter(item=>item.tls==='STAGING').length;
      const last=await one<{at:Date}>(db,"SELECT max(checked_at) AS at FROM saas_backup_checks WHERE action='RESTORE' AND scope='FULL'");
      const groq=await groqStatus(db);
      return {mode,checkedAt:new Date().toISOString(),items:[
        {id:'REL-05',label:'Tên miền đã xác minh',status:validated?'PASS':'BLOCKED',
          detail:validated?validated+' tên miền có xác minh DNS còn hiệu lực trong registry.':'Chưa có tên miền chính thức có xác minh còn hiệu lực.'},
        {id:'REL-06',label:'TLS tại cụm này',status:staged?'PASS':'NOT TESTED',
          detail:staged?staged+' hostname có chứng chỉ staging thử nghiệm còn hiệu lực.':'Chưa có quan sát chứng chỉ TLS tại cụm này.'},
        {id:'REL-07',label:'Merchant thanh toán',status:'BLOCKED',detail:'VNPAY Sandbox chờ merchant, credential và đối soát.'},
        {id:'REL-08',label:'Giao vận GHN',status:'BLOCKED',detail:'Chờ tài khoản GHN thử nghiệm và chính sách giao nhận.'},
        {id:'REL-09',label:'Groq Live',status:'BLOCKED',detail:groq.configuredEgress?
          'Máy chủ có cấu hình thử nghiệm. Xác nhận kết quả bằng đợt đánh giá đã phê duyệt.':'Egress tắt. Chờ xác minh Free Plan, dữ liệu và đợt thử.'},
        {id:'REL-10',label:'Phục hồi dữ liệu',status:last?.at?'PASS':'NOT TESTED',
          detail:last?.at?'Có bản ghi khôi phục toàn cụm tại '+last.at.toISOString()+'.':'Chưa ghi nhận phục hồi toàn cụm tại đây.'},
        {id:'REL-11',label:'Bảo mật và hồi quy',status:'NOT TESTED',detail:'Đối chiếu báo cáo nghiệm thu cùng phiên bản đang triển khai.'},
        {id:'REL-12',label:'Chính sách và pilot',status:'BLOCKED',detail:'Chờ chủ nền tảng xác nhận chính sách, hạ tầng và cửa hàng tham gia.'},
      ]};
    });
  }
  @Get('support')
  support(@Req() req:Request) {return this.access.platform(req,db=>supportTickets(db,true));}
  @Get('support/:id')
  supportDetail(@Req() req:Request,@Param('id') id:string) {
    return this.access.platform(req,(db,actor)=>supportDetail(db,target(id),actor));
  }
  @Post('support/:id/action')
  claim(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.access.platform(req,(db,actor)=>{
      const input=parse(aiSupportAction,body);
      if(input.action==='REVOKE') throw denied();
      return updateServiceTicket(db,target(id),actor,input.action,input.version,requestId(req));
    });
  }
  @Post('support/:id/reply')
  reply(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.access.platform(req,(db,actor)=>replyServiceTicket(db,target(id),actor,parse(serviceTicketReply,body),requestId(req)));
  }
  @Get('support/:id/file/:post')
  file(@Req() req:Request,@Param('id') id:string,@Param('post') post:string) {
    return this.access.platform(req,async(db,actor)=>new StreamableFile(await supportFile(db,target(id),target(post),actor),{type:'image/webp'}));
  }
}

@Controller('v1/saas')
export class SaasShopController {
  constructor(private readonly access:Access) {}
  private owner<T>(req:Request,work:(db:Tx,actor:Account,tenant:string,limit:number)=>Promise<T>) {
    return this.access.shop(req,async(db,scope,limit)=>work(db,must(await this.access.account(db,req,scope),'OWNER'),scope.id,limit));
  }
  @Post('activate-owner')
  activate(@Req() req:Request,@Body() body:unknown) {
    return this.access.shop(req,db=>{
      const {code,password}=parse(activateOwnerInput,body);
      return activateOwner(db,code,password,requestId(req));
    });
  }
  @Get('service')
  service(@Req() req:Request):Promise<OwnerServiceView> {
    return this.owner(req,async(db,_,tenant,limit)=>({service:await serviceAccess(db,true),domains:await domains(db,tenant),
      statements:await statements(db),usage:await metering(db),requests:(await byRequest(db)).rows,
      storageUsed:await storageUsed(db),aiLimit:limit}));
  }
  @Get('statements/:id')
  statement(@Req() req:Request,@Param('id') id:string) {return this.owner(req,db=>statement(db,target(id)));}
  @Get('statements/:id/csv')
  @Header('Content-Type','text/csv; charset=utf-8')
  @Header('Content-Disposition','attachment; filename="atelier-service.csv"')
  export(@Req() req:Request,@Param('id') id:string) {
    return this.owner(req,async db=>statementCsv(await statement(db,target(id))));
  }
  @Post('payments')
  payment(@Req() req:Request,@Body() body:unknown) {
    return this.owner(req,(db,actor)=>{
      const input=parse(startPaymentInput,body);
      return openPayment(db,input.statementId,input.key,actor.id,requestId(req));
    });
  }
  @Post('requests')
  renewal(@Req() req:Request,@Body() body:unknown) {
    return this.owner(req,async(db,actor)=>{
      const input=parse(serviceRequestInput,body);
      const created=await one<ServiceRequest>(db,`INSERT INTO saas_service_requests(tenant_id,request_key,requested_by,kind,note)
        VALUES(current_tenant(),$1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING `+requestsView,[input.key,actor.id,input.kind,input.note]);
      if(created) {
        await audit(db,actor.id,created.id,'saas.service_request_opened',requestId(req));
        return created;
      }
      const prior=await one<ServiceRequest>(db,'SELECT '+requestsView+' FROM saas_service_requests WHERE request_key=$1',[input.key]);
      if(!prior||prior.kind!==input.kind||prior.note!==input.note) throw conflict('Mã yêu cầu đã dùng cho nội dung khác.');
      return prior;
    });
  }
  @Get('support')
  support(@Req() req:Request) {return this.owner(req,db=>supportTickets(db,false));}
  @Post('support')
  ticket(@Req() req:Request,@Body() body:unknown) {
    return this.owner(req,(db,actor)=>openServiceTicket(db,actor,parse(serviceTicketInput,body),requestId(req)));
  }
  @Get('support/:id')
  supportDetail(@Req() req:Request,@Param('id') id:string) {
    return this.owner(req,(db,actor)=>supportDetail(db,target(id),actor));
  }
  @Post('support/:id/reply')
  reply(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.owner(req,(db,actor)=>replyServiceTicket(db,target(id),actor,parse(serviceTicketReply,body),requestId(req)));
  }
  @Get('support/:id/file/:post')
  file(@Req() req:Request,@Param('id') id:string,@Param('post') post:string) {
    return this.owner(req,async(db,actor)=>new StreamableFile(await supportFile(db,target(id),target(post),actor),{type:'image/webp'}));
  }
}
