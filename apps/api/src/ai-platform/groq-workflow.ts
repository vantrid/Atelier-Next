import {z} from 'zod';
import {GROQ_MODEL,reportInput,type AgentCode} from '@atelier/contracts';
import {audit,type Database,type Tx} from '../db.js';
import {generate,GatewayFault,type Generation} from './gateway.js';
import {GroqAdapter,GroqFault,groqInputBound,type GroqResult} from './groq.js';
import {activeGroqWorkflow,groqEnvironment,reserveGroq,settleGroq,type GroqWorkflowScope} from './groq-rate.js';
import {settleRunAttempt,reserve} from './ledger.js';
import {groqCandidate,recordHealth,takeSlot} from './registry.js';
import {stepLog,type Run} from './runs.js';
import {TOOLS,type ToolNameV3} from './tools.js';

const evidenceTool={name:'read_workflow_evidence',description:'Đọc số liệu và trạng thái nghiệp vụ đã được cấp quyền cho tác vụ.',
  schema:z.strictObject({})};
const decision=z.strictObject({outcome:z.enum(['SUMMARY_READY','REVIEW_NEEDED'])});
const chatLinks=z.object({orderId:z.uuid().optional(),checkout:z.boolean().optional(),
  products:z.array(z.object({variantId:z.uuid()})).max(8)});
type Phase={run:Run;actorId:string;costLimit:number;
  use:<K extends ToolNameV3>(name:K,args:unknown)=>Promise<Awaited<ReturnType<typeof TOOLS[K]['execute']>>>};

async function readEvidence({run,use}:Phase,agent:AgentCode) {
  const saved=run.working;
  if(agent==='SHOPPING'||agent==='SUPPORT') {
    const source=chatLinks.parse(saved);
    if(source.orderId) {
      const order=await use('order.status',{orderId:source.orderId});
      return {purpose:'ORDER',isDelivered:['DELIVERED','COMPLETED'].includes(order.status),
        isCancelled:order.status==='CANCELLED',hasReturn:order.returns.length>0};
    }
    if(agent==='SHOPPING'&&source.checkout) {
      const cart=await use('cart.read',{});
      return {purpose:'CART',lines:cart.lines.length};
    }
    if(agent==='SHOPPING'&&source.products[0]) {
      const product=await use('inventory.available',source.products[0]);
      return {purpose:'CATALOG',priceVnd:product.price,unitsAvailable:product.available};
    }
    const documents=await use('knowledge.search',{query:'chính sách đổi trả'});
    return {purpose:'POLICY',matches:documents.length};
  }
  if(agent==='PRODUCT'||agent==='MARKETING') {
    const draft=await use('product.draft',{productId:z.uuid().parse(saved.entityId)});
    return {purpose:'PRODUCT',activeVariants:draft.variants.filter(item=>item.active).length,
      descriptionPresent:!!draft.description.trim(),isPublished:draft.status==='PUBLISHED'};
  }
  if(agent==='ANALYTICS') {
    const comparison=reportInput.safeParse(run.input);
    const result=comparison.success?(await use('finance.compare',comparison.data)).current:
      await use('finance.report',reportInput.parse({from:saved.report && (saved.report as {from?:string}).from,
        to:saved.report && (saved.report as {to?:string}).to,bucket:'day'}));
    return {purpose:'FINANCE',orders:result.orders,revenueVnd:result.revenue,expensesVnd:result.expenses,
      profitKnown:result.profit!==null};
  }
  if(agent==='OPERATIONS') {
    if(run.kind==='RESTOCK') {
      const stock=await use('stock.sku',{variantId:z.uuid().parse((run.input as {variantId:unknown}).variantId)});
      return {purpose:'STOCK',available:stock.available,reorderPoint:stock.reorderPoint};
    }
    const operations=await use('operations.snapshot',{});
    return {purpose:'OPERATIONS',orders:operations.openOrders,overdue:operations.overdue,lowStock:operations.low};
  }
  if(agent==='SUPPLIER') {
    if(!saved.sourceVariantId) return {purpose:'SUPPLIER',lowStock:(await use('stock.low',{})).length};
    const supply=await use('supplier.analysis',{variantId:z.uuid().parse(saved.sourceVariantId)});
    return {purpose:'SUPPLIER',units: supply.quantity,existingVendors:supply.vendors.length,
      incoming:supply.inbound,sold30d:supply.sold30d};
  }
  const activity=await use('owner.activity',{});
  return {purpose:'OWNER',active:activity.active,approvals:activity.approvals,handoffs:activity.handoff};
}

export function groqWorkflowTurn(database:Database,scope:GroqWorkflowScope,
  inspect:(db:Tx)=>Promise<Phase>,transport?:typeof fetch,signal?:AbortSignal) {
  return async(spec:Generation,label:string) => {
    const ready=await database.inShop(scope.tenant,async(db,limit)=>{
      if(signal?.aborted) throw new GatewayFault('AI_CANCELLED');
      const phase=await inspect(db);
      const model=await groqCandidate(db);
      if(!model||!model.enabled||!model.providerEnabled||!model.capabilities.includes('TOOLS')||
        !model.capabilities.includes('STRUCTURED')) throw new GatewayFault('AI_EGRESS_DISABLED');
      const credential=groqEnvironment().credential;
      if(!credential) throw new GatewayFault('AI_EGRESS_DISABLED');
      const input=groqInputBound(spec);
      const global=await reserveGroq(db,phase.run.requestId,input,spec.maxOutput,scope,transport?'TRANSPORT_FIXTURE':'LIVE_FIXTURE');
      const quota=await reserve(db,phase.run,scope.agent,[phase.run.step,phase.run.attempts,scope.approvalId,label].join('/'),
        model,limit,phase.costLimit,input+spec.maxOutput);
      await takeSlot(db,model);
      await db.query('UPDATE ai_runs SET model_id=$2 WHERE id=$1',[phase.run.id,model.id]);
      await stepLog(db,phase.run.id,phase.run.step,'GROQ_FIXTURE_REQUEST',undefined,label);
      await audit(db,phase.actorId,phase.run.id,'ai_groq.workflow_fixture_requested',phase.run.requestId);
      return {global,quota,model,credential};
    });
    let result:GroqResult|null=null;
    let failure:GatewayFault|null=null;
    try {
      await database.inShop(scope.tenant,async db=>{
        await inspect(db);
        if(!await activeGroqWorkflow(db,scope.tenant,scope.agent,scope.approvalId))
          throw new GatewayFault('AI_EGRESS_DISABLED');
      });
      result=await generate(new GroqAdapter(ready.credential,transport),{...spec,signal},3800) as GroqResult;
      return result;
    } catch(error) {
      failure=error instanceof GatewayFault?error:new GroqFault('AI_UNAVAILABLE',true);
      throw failure;
    } finally {
      await database.inShop(scope.tenant,async db=>{
        await settleGroq(db,ready.global,result,failure);
        await settleRunAttempt(db,ready.quota,ready.model,result,!!failure?.dispatched);
        await recordHealth(db,ready.model.id,failure?.code??null,result?.latencyMs??null);
      });
    }
  };
}

export async function groqWorkflow(database:Database,scope:GroqWorkflowScope,
  inspect:(db:Tx)=>Promise<Phase>,transport?:typeof fetch,signal?:AbortSignal) {
  const turn=groqWorkflowTurn(database,scope,inspect,transport,signal);
  const request={model:GROQ_MODEL,maxOutput:256};
  const first=await turn({...request,instructions:'Đọc bằng chứng của tác vụ mẫu bằng một công cụ get đã cấp. Không suy diễn số liệu.',
    input:'Chạy công cụ đọc bằng chứng cho tác vụ '+scope.agent+'.',tools:[evidenceTool]},'EVIDENCE');
  if(first.calls.length!==1||first.calls[0].name!==evidenceTool.name||!evidenceTool.schema.safeParse(first.calls[0].args).success)
    throw new GatewayFault('AI_BAD_OUTPUT');
  const facts=await database.inShop(scope.tenant,async db=>{
    const phase=await inspect(db);
    if(!await activeGroqWorkflow(db,scope.tenant,scope.agent,scope.approvalId)) throw new GatewayFault('AI_EGRESS_DISABLED');
    return readEvidence(phase,scope.agent);
  });
  const final=await turn({...request,schema:decision,
    instructions:'Dựa vào số liệu fixture. Chọn SUMMARY_READY nếu có thể chuyển cho backend trình bày. Chọn REVIEW_NEEDED nếu nguồn thiếu.',
    input:JSON.stringify(facts)},'ASSESS');
  return decision.parse(final.value);
}
