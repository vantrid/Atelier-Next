import {Body,Controller,Delete,Get,Param,Post,Put,Query,Req,Res} from '@nestjs/common';
import type {Request,Response} from 'express';
import {setTimeout as delay} from 'node:timers/promises';
import {z} from 'zod';
import {agentCode,aiAgentInput,aiCartInput,aiPlatformPolicyInput,aiPolicyInput,aiSupportInput,aiSupportAction,approvalAction,conversationAction,conversationInput,
  businessAutomationInput,businessTaskInput,campaignInput,facebookPageInput,groqApprovalInput,groqSmokeInput,knowledgeAction,knowledgeInput,marketingPreferenceInput,reportInput,
  messageInput,modelInput,modelRouteInput,providerInput,scheduleInput,searchKnowledgeInput,
  usageFilter,uuidSchema,workFilter,workInput,type Account,type Permission} from '@atelier/contracts';
import {Access,can,requestId} from '../auth.js';
import {platformSignals} from '../commerce/policy.js';
import {audit,one,type Tx} from '../db.js';
import {denied,missing,parse,unauthenticated} from '../errors.js';
import {approvalView,decideWorkflow,productProof,workflowApprovals} from './approvals.js';
import {businessHub,createCampaign,marketingPreference,saveAutomation,saveFacebookPage} from './business.js';
import {cartFromConversation,conversation,conversationCommand,conversationList,eraseConversation,sendMessage,startConversation} from './dialogues.js';
import {generate} from './gateway.js';
import {configureGroq,groqStatus} from './groq-rate.js';
import {runGroqSmoke} from './groq-smoke.js';
import {changeDocument,documents,removeDocument,retrieve,revisions,saveDocument} from './knowledge.js';
import {quota,usage} from './ledger.js';
import {markNoticeRead,notifications} from './notifications.js';
import {cancelRun} from './orchestrator.js';
import {adapterFor,candidate,models,platformPolicy,providers,recordHealth,routes,saveModel,saveProvider,saveRoute,shopPolicy,takeSlot,writePolicy} from './registry.js';
import {agents,enqueueRun,mayInitiate,saveAgent,workDetail,workList} from './runs.js';
import {saveSchedule,schedules} from './triggers.js';
import {actSupport,openSupport,supportList,supportTrace} from './support.js';

const id=(value:string)=>parse(uuidSchema,value);
type Grant='OWNER'|'STAFF'|Permission|null;
@Controller('v1/ai-center')
export class AiCenterController {
  constructor(private readonly access:Access) {}
  private signed<T>(req:Request,grant:Grant,run:(db:Tx,actor:Account,limit:number)=>Promise<T>) {
    return this.access.shop(req,async(db,scope,limit)=>{
      const actor=await this.access.account(db,req,scope);
      if(!actor) throw unauthenticated();
      if((grant==='OWNER'&&actor.role!=='OWNER')||(grant==='STAFF'&&actor.role==='CUSTOMER')||
        (grant&&grant!=='OWNER'&&grant!=='STAFF'&&!can(actor,grant))) throw denied();
      return run(db,actor,limit);
    });
  }
  @Get('overview')
  overview(@Req() req:Request) {
    return this.signed(req,'AI_VIEW',async(db,_actor,limit)=>{
      const counts=await one(db,`SELECT count(*) FILTER(WHERE state IN ('QUEUED','RUNNING','RETRYING'))::int AS active,
        count(*) FILTER(WHERE state='COMPLETED')::int AS completed,
        count(*) FILTER(WHERE state='FAILED')::int AS failed,
        count(*) FILTER(WHERE state='WAITING_HUMAN')::int AS handoff,
        count(*) FILTER(WHERE state='WAITING_APPROVAL')::int AS approvals FROM ai_runs`);
      return {counts,quota:await quota(db,limit),settings:await shopPolicy(db)};
    });
  }
  @Get('settings')
  settings(@Req() req:Request) {return this.signed(req,'OWNER',shopPolicy);}
  @Get('business')
  business(@Req() req:Request) {return this.signed(req,'AI_VIEW',businessHub);}
  @Put('business/automation')
  setAutomation(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>saveAutomation(db,actor,parse(businessAutomationInput,data),requestId(req)));
  }
  @Put('business/facebook')
  setFacebook(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>saveFacebookPage(db,actor,parse(facebookPageInput,data),requestId(req)));
  }
  @Post('business/campaigns')
  newCampaign(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>createCampaign(db,actor,parse(campaignInput,data),requestId(req)));
  }
  @Post('business/tasks')
  businessTask(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,'AI_RUN',async(db,actor)=>{
      const task=parse(businessTaskInput,data);
      const kind=task.kind==='COMPARE'?'REPORT':task.kind;
      if(!mayInitiate(actor,kind)) throw denied();
      if(task.kind==='SUPPLIER'&&task.variantId&&!await one(db,'SELECT id FROM variants WHERE id=$1',[task.variantId]))
        throw missing();
      const input=task.kind==='COMPARE'?parse(reportInput,{from:task.from,to:task.to,bucket:'day'}):
        task.kind==='OWNER'?{question:task.question}:task.kind==='SUPPLIER'&&task.variantId?{variantId:task.variantId}:{};
      return enqueueRun(db,actor,{kind,input,key:task.key,trace:requestId(req)});
    });
  }
  @Get('business/consent')
  consent(@Req() req:Request) {return this.signed(req,null,(db,actor)=>marketingPreference(db,actor));}
  @Put('business/consent')
  setConsent(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,null,(db,actor)=>marketingPreference(db,actor,parse(marketingPreferenceInput,data).optedIn,requestId(req)));
  }
  @Put('settings')
  writeSettings(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,'OWNER',async(db,actor)=>{
      const result=await writePolicy(db,parse(aiPolicyInput,data));
      await audit(db,actor.id,actor.id,'ai_policy.configured',requestId(req));
      return result;
    });
  }
  @Get('agents')
  listAgents(@Req() req:Request) {return this.signed(req,'AI_VIEW',agents);}
  @Put('agents/:code')
  configureAgent(@Req() req:Request,@Param('code') code:string,@Body() data:unknown) {
    return this.signed(req,'OWNER',async(db,actor)=>{
      const input=parse(aiAgentInput,data);
      if(input.dailyUnits!==undefined) throw denied();
      const view=await saveAgent(db,parse(agentCode,code.toUpperCase()),input);
      await audit(db,actor.id,actor.id,'ai_agent.configured',requestId(req));
      return view;
    });
  }
  @Get('usage')
  usage(@Req() req:Request,@Query() query:unknown) {
    return this.signed(req,'AI_VIEW',async(db,_actor,limit)=>{
      const filters=parse(usageFilter,query);
      if(filters.tenant) throw denied();
      return {quota:await quota(db,limit),rows:await usage(db,filters)};
    });
  }
  @Get('workflows')
  listWork(@Req() req:Request,@Query() query:unknown) {
    return this.signed(req,'AI_VIEW',(db,actor)=>workList(db,parse(workFilter,query),false,actor));
  }
  @Get('workflows/:id')
  detailWork(@Req() req:Request,@Param('id') key:string) {return this.signed(req,'AI_VIEW',(db,actor)=>workDetail(db,id(key),actor));}
  @Post('workflows')
  newWork(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,'AI_RUN',async(db,actor)=>{
      const input=parse(workInput,data);
      if(input.kind!=='REPORT'&&!can(actor,'CATALOG_EDIT')) throw denied();
      if(input.kind!=='REPORT'&&!await productProof(db,input.productId,input.kind)) throw missing();
      return enqueueRun(db,actor,{kind:input.kind,key:input.key,trace:requestId(req),
        input:input.kind==='REPORT'?{}:{productId:input.productId}});
    });
  }
  @Post('workflows/:id/cancel')
  cancel(@Req() req:Request,@Param('id') key:string) {return this.signed(req,'STAFF',(db,actor)=>cancelRun(db,actor,id(key),requestId(req)));}
  @Get('approvals')
  approvals(@Req() req:Request) {return this.signed(req,'APPROVE',workflowApprovals);}
  @Post('approvals/:id/decision')
  approve(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.signed(req,'APPROVE',async(db,actor)=>approvalView(actor,await decideWorkflow(db,actor,id(key),parse(approvalAction,data),requestId(req))));
  }
  @Get('schedules')
  listSchedule(@Req() req:Request) {return this.signed(req,'OWNER',schedules);}
  @Post('schedules')
  createSchedule(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>saveSchedule(db,actor,parse(scheduleInput,data),undefined,requestId(req)));
  }
  @Put('schedules/:id')
  updateSchedule(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>saveSchedule(db,actor,parse(scheduleInput,data),id(key),requestId(req)));
  }
  @Get('knowledge')
  knowledge(@Req() req:Request) {return this.signed(req,'OWNER',documents);}
  @Get('knowledge/search')
  search(@Req() req:Request,@Query() query:unknown) {
    return this.signed(req,null,(db,actor)=>retrieve(db,parse(searchKnowledgeInput,query).q,actor.role));
  }
  @Get('knowledge/:id')
  versions(@Req() req:Request,@Param('id') key:string) {return this.signed(req,'OWNER',db=>revisions(db,id(key)));}
  @Post('knowledge')
  addDoc(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>saveDocument(db,actor,parse(knowledgeInput,data),undefined,requestId(req)));
  }
  @Put('knowledge/:id')
  updateDoc(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>saveDocument(db,actor,parse(knowledgeInput,data),id(key),requestId(req)));
  }
  @Post('knowledge/:id/action')
  changeDoc(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>changeDocument(db,actor,id(key),parse(knowledgeAction,data),requestId(req)));
  }
  @Delete('knowledge/:id')
  deleteDoc(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>removeDocument(db,actor,id(key),parse(z.strictObject({version:z.number().int().positive()}),data).version,requestId(req)));
  }
  @Get('notifications')
  notices(@Req() req:Request) {return this.signed(req,'STAFF',notifications);}
  @Post('notifications/:id/read')
  read(@Req() req:Request,@Param('id') key:string) {return this.signed(req,'STAFF',(db,actor)=>markNoticeRead(db,actor,id(key)));}
  @Get('support')
  support(@Req() req:Request) {return this.signed(req,'OWNER',db=>supportList(db));}
  @Post('support')
  requestSupport(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>openSupport(db,actor,parse(aiSupportInput,data),requestId(req)));
  }
  @Post('support/:id/action')
  revokeSupport(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.signed(req,'OWNER',(db,actor)=>actSupport(db,actor,id(key),parse(aiSupportAction,data),requestId(req)));
  }
  @Get('conversations')
  threads(@Req() req:Request) {return this.signed(req,null,conversationList);}
  @Get('assignees')
  assignees(@Req() req:Request) {
    return this.signed(req,'HANDOFF',async db=>(await db.query<{id:string;name:string}>(`SELECT id,name FROM shop_users
      WHERE active AND (role='OWNER' OR (role='STAFF' AND 'HANDOFF'=ANY(grants))) ORDER BY name,id LIMIT 50`)).rows);
  }
  @Post('conversations')
  open(@Req() req:Request,@Body() data:unknown) {
    return this.signed(req,null,(db,actor)=>startConversation(db,actor,parse(conversationInput,data),requestId(req)));
  }
  @Get('conversations/:id')
  thread(@Req() req:Request,@Param('id') key:string) {return this.signed(req,null,(db,actor)=>conversation(db,actor,id(key)));}
  @Post('conversations/:id/messages')
  message(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.signed(req,null,(db,actor)=>sendMessage(db,actor,id(key),parse(messageInput,data),requestId(req)));
  }
  @Post('conversations/:id/actions')
  action(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.signed(req,null,(db,actor)=>conversationCommand(db,actor,id(key),parse(conversationAction,data),requestId(req)));
  }
  @Post('conversations/:id/cart')
  cart(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.signed(req,null,(db,actor)=>cartFromConversation(db,actor,id(key),parse(aiCartInput,data),requestId(req)));
  }
  @Delete('conversations/:id')
  erase(@Req() req:Request,@Param('id') key:string) {
    return this.signed(req,null,(db,actor)=>eraseConversation(db,actor,id(key),requestId(req)));
  }
  @Get('conversations/:id/events')
  async updates(@Req() req:Request,@Res() res:Response,@Param('id') key:string) {
    const initial=await this.thread(req,key);
    const disconnect=new AbortController();
    res.once('close',()=>disconnect.abort());
    res.status(200).type('text/event-stream');
    res.set('Cache-Control','no-store');
    res.set('X-Accel-Buffering','no');
    res.flushHeaders();
    res.write('retry: 1200\nevent: snapshot\ndata: '+JSON.stringify(initial)+'\n\n');
    let signature=initial.revision+'/'+initial.processing;
    for(let check=0;check<4&&!disconnect.signal.aborted;check++) {
      try {
        await delay(900,undefined,{signal:disconnect.signal});
        const current=await this.thread(req,key);
        if(disconnect.signal.aborted||res.destroyed) break;
        const next=current.revision+'/'+current.processing;
        if(next!==signature) {res.write('event: snapshot\ndata: '+JSON.stringify(current)+'\n\n');signature=next;}
        else res.write(': heartbeat\n\n');
      } catch {
        if(!disconnect.signal.aborted&&!res.destroyed) res.write('event: session-check\ndata: {}\n\n');
        break;
      }
    }
    if(!res.destroyed) res.end('event: window-end\ndata: {}\n\n');
  }
}

@Controller('v1/platform/ai-center')
export class AiPlatformController {
  constructor(private readonly access:Access) {}
  @Get('groq')
  groq(@Req() req:Request) {return this.access.platform(req,groqStatus);}
  @Put('groq')
  groqPolicy(@Req() req:Request,@Body() data:unknown) {
    return this.access.platform(req,(db,actor)=>configureGroq(db,actor.id,requestId(req),parse(groqApprovalInput,data)));
  }
  @Post('groq/probe')
  async groqProbe(@Req() req:Request,@Body() data:unknown) {
    const input=await this.access.platform(req,async()=>parse(groqSmokeInput,data));
    const signal=new AbortController();
    req.res?.once('close',()=>signal.abort());
    return runGroqSmoke(fn=>this.access.platform(req,fn),fn=>this.access.db.transaction(fn),requestId(req),input.fixture,signal.signal);
  }
  @Get('overview')
  overview(@Req() req:Request) {
    return this.access.platform(req,async db=>{
      const workflows=await one(db,`SELECT count(*)::int AS total,count(DISTINCT tenant_id)::int AS shops,
        count(*) FILTER(WHERE state='COMPLETED')::int AS completed,count(*) FILTER(WHERE state='FAILED')::int AS failed,
        count(*) FILTER(WHERE state IN ('QUEUED','RETRYING'))::int AS queued,count(*) FILTER(WHERE state='RUNNING')::int AS running,
        count(*) FILTER(WHERE state='WAITING_HUMAN')::int AS handoff,count(*) FILTER(WHERE state='WAITING_APPROVAL')::int AS approvals
        FROM ai_run_signals`);
      return {workflows,worker:await platformSignals(db),providers:await providers(db),models:await models(db)};
    });
  }
  @Get('providers')
  providers(@Req() req:Request) {return this.access.platform(req,providers);}
  @Put('providers')
  provider(@Req() req:Request,@Body() data:unknown) {
    return this.access.platform(req,(db,actor)=>saveProvider(db,parse(providerInput,data),actor.id,requestId(req)));
  }
  @Get('models')
  models(@Req() req:Request) {return this.access.platform(req,models);}
  @Post('models')
  addModel(@Req() req:Request,@Body() data:unknown) {
    return this.access.platform(req,(db,actor)=>saveModel(db,parse(modelInput,data),null,actor.id,requestId(req)));
  }
  @Put('models/:id')
  editModel(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.access.platform(req,(db,actor)=>saveModel(db,parse(modelInput,data),id(key),actor.id,requestId(req)));
  }
  @Post('models/:id/probe')
  probe(@Req() req:Request,@Param('id') key:string) {
    return this.access.platform(req,async(db,actor)=>{
      const model=await candidate(db,id(key));
      if(!model) throw missing();
      if(model.driver!=='MOCK') throw denied();
      const adapter=adapterFor(model,await shopPolicy(db),'LOCAL_ONLY');
      await takeSlot(db,model);
      const out=await generate(adapter,{model:model.modelId,instructions:'Kiểm tra adapter cục bộ.',input:'Ping',maxOutput:24,mock:'Pong'});
      await recordHealth(db,model.id,null,out.latencyMs);
      await audit(db,actor.id,model.id,'ai_model.mock_probe',requestId(req),'platform');
      return {mode:out.source,latencyMs:out.latencyMs};
    });
  }
  @Get('model-routes')
  routes(@Req() req:Request) {return this.access.platform(req,routes);}
  @Put('model-routes/:code')
  route(@Req() req:Request,@Param('code') code:string,@Body() data:unknown) {
    return this.access.platform(req,(db,actor)=>saveRoute(db,parse(agentCode,code.toUpperCase()),parse(modelRouteInput,data),actor.id,requestId(req)));
  }
  @Get('shops/:id/policy')
  policy(@Req() req:Request,@Param('id') key:string) {return this.access.platform(req,db=>platformPolicy(db,id(key)));}
  @Put('shops/:id/policy')
  setPolicy(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.access.platform(req,async(db,actor)=>{
      const result=await platformPolicy(db,id(key),parse(aiPlatformPolicyInput,data));
      await audit(db,actor.id,id(key),'ai_platform_policy.configured',requestId(req),'platform');
      return result;
    });
  }
  @Get('shops/:id/agents')
  listAgents(@Req() req:Request,@Param('id') key:string) {
    return this.access.platform(req,async db=>{await platformPolicy(db,id(key));return agents(db);});
  }
  @Put('shops/:id/agents/:code')
  configureAgent(@Req() req:Request,@Param('id') key:string,@Param('code') code:string,@Body() data:unknown) {
    return this.access.platform(req,async(db,actor)=>{
      await platformPolicy(db,id(key));
      const result=await saveAgent(db,parse(agentCode,code.toUpperCase()),parse(aiAgentInput,data));
      await audit(db,actor.id,id(key),'ai_platform_agent.configured',requestId(req),'platform');
      return result;
    });
  }
  @Get('usage')
  usage(@Req() req:Request,@Query() query:unknown) {
    return this.access.platform(req,db=>usage(db,parse(usageFilter,query),true));
  }
  @Get('workflows')
  work(@Req() req:Request,@Query() query:unknown) {
    return this.access.platform(req,db=>workList(db,parse(workFilter,query),true));
  }
  @Get('support')
  support(@Req() req:Request) {return this.access.platform(req,db=>supportList(db,true));}
  @Post('support/:id/action')
  supportAction(@Req() req:Request,@Param('id') key:string,@Body() data:unknown) {
    return this.access.platform(req,(db,actor)=>actSupport(db,actor,id(key),parse(aiSupportAction,data),requestId(req),true));
  }
  @Get('support/:id/trace')
  trace(@Req() req:Request,@Param('id') key:string) {
    return this.access.platform(req,(db,actor)=>supportTrace(db,actor,id(key),requestId(req)));
  }
}
