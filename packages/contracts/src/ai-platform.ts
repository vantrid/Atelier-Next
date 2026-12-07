import {z} from 'zod';

const id=z.uuid();
const text=(max:number)=>z.string().trim().min(1).max(max);
const revision=z.number().int().positive();
const cost=z.number().int().min(0).max(100_000_000_000);
export const AGENT_NAMES={
  SHOPPING:'Bán hàng',SUPPORT:'Chăm sóc khách hàng',PRODUCT:'Sản phẩm',OPERATIONS:'Vận hành',
  ANALYTICS:'Phân tích',MARKETING:'Marketing',SUPPLIER:'Nhà cung cấp',OWNER:'Trợ lý chủ shop',
} as const;
export const agentCode=z.enum(['SHOPPING','SUPPORT','PRODUCT','OPERATIONS','ANALYTICS','MARKETING','SUPPLIER','OWNER']);
export type AgentCode=z.infer<typeof agentCode>;
export const workKind=z.enum(['CHAT','RESTOCK','REPORT','PRODUCT','MARKETING','OPERATIONS','SUPPLIER','OWNER']);
export type WorkKind=z.infer<typeof workKind>;
export const workStates=z.enum(['QUEUED','RUNNING','WAITING_APPROVAL','WAITING_HUMAN','RETRYING','COMPLETED','FAILED','CANCELLED']);
export type WorkState=z.infer<typeof workStates>;
export const workFilter=z.strictObject({state:workStates.optional(),kind:workKind.optional(),tenant:id.optional()});

const capability=z.enum(['TEXT','STRUCTURED','TOOLS','STREAM','EMBEDDINGS']);
export const providerInput=z.strictObject({
  key:z.string().regex(/^[a-z][a-z0-9-]{1,39}$/),driver:z.enum(['MOCK','OPENAI']),name:text(80),
  enabled:z.boolean(),secretRef:z.string().regex(/^ATELIER_AI_KEY_[A-Z0-9_]{1,42}$/).nullable(),version:revision.nullable(),
});
export const modelInput=z.strictObject({
  providerKey:z.string().regex(/^[a-z][a-z0-9-]{1,39}$/),
  modelId:z.string().trim().regex(/^[A-Za-z0-9._:/-]{1,100}$/),name:text(80),enabled:z.boolean(),
  capabilities:z.array(capability).min(1).max(5).refine(list=>new Set(list).size===list.length),
  contextTokens:z.number().int().min(128).max(2_000_000),outputTokens:z.number().int().min(1).max(8192),
  rpm:z.number().int().min(1).max(10000),inputPrice:cost,outputPrice:cost,version:revision.nullable(),
}).refine(x=>x.outputTokens<=x.contextTokens,{path:['outputTokens']});
export const modelRouteInput=z.strictObject({modelId:id,fallbackId:id.nullable(),version:revision})
  .refine(value=>value.modelId!==value.fallbackId,{path:['fallbackId']});
export const aiPolicyInput=z.strictObject({enabled:z.boolean(),inventoryEvents:z.boolean(),version:z.number().int().min(0)});
export const aiPlatformPolicyInput=z.strictObject({
  enabled:z.boolean(),liveAggregates:z.boolean(),fallback:z.boolean(),costLimit:cost,
  concurrency:z.number().int().min(1).max(8),retention:z.number().int().min(7).max(30),version:z.number().int().min(0),
  dailyUnits:z.number().int().min(0).max(160000).nullable().optional(),
});
export const aiAgentInput=z.strictObject({enabled:z.boolean(),maxTools:z.number().int().min(1).max(12),version:z.number().int().min(0),
  dailyUnits:z.number().int().min(0).max(160000).nullable().optional()});
export const usageFilter=z.strictObject({agent:agentCode.optional(),provider:z.string().regex(/^[a-z][a-z0-9-]{1,39}$/).optional(),
  model:id.optional(),tenant:id.optional(),from:z.iso.date().optional(),to:z.iso.date().optional()});

export const knowledgeInput=z.strictObject({
  title:text(100),kind:z.enum(['POLICY','FAQ','PRODUCT_GUIDE','BRAND','OPERATIONS']),
  audience:z.enum(['PUBLIC','STAFF','OWNER']),content:text(8000),format:z.enum(['TEXT','MARKDOWN']),
  version:revision.optional(),
}).refine(x=>BufferlessLength(x.content)<=12000&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(x.content),{path:['content']});
function BufferlessLength(value:string) {return new TextEncoder().encode(value).byteLength;}
export const knowledgeAction=z.strictObject({action:z.enum(['PUBLISH','ARCHIVE','REINDEX']),version:revision});
export const searchKnowledgeInput=z.strictObject({q:text(500)});
export const conversationInput=z.strictObject({orderId:id.nullable().optional()});
export const messageInput=z.strictObject({text:text(1000),key:id,human:z.boolean().optional()});
export const conversationAction=z.strictObject({
  action:z.enum(['CLAIM','TRANSFER','REPLY','RETURN','CLOSE','HANDOFF']),text:text(1000).optional(),assignee:id.optional(),key:id.optional(),
});
export const aiCartInput=z.strictObject({variantId:id,quantity:z.number().int().min(1).max(99),key:id});

export const workInput=z.discriminatedUnion('kind',[
  z.strictObject({kind:z.literal('PRODUCT'),productId:id,key:id}),
  z.strictObject({kind:z.literal('MARKETING'),productId:id,key:id}),
  z.strictObject({kind:z.literal('REPORT'),key:id}),
]);
export const approvalAction=z.strictObject({decision:z.enum(['APPROVE','REJECT','CHANGES_REQUESTED','REVOKE']),
  digest:z.string().regex(/^[a-f0-9]{64}$/),reason:text(300)});
export const scheduleInput=z.strictObject({title:text(80),frequency:z.enum(['DAILY','WEEKLY']),weekday:z.number().int().min(0).max(6),
  minuteOfDay:z.number().int().min(0).max(1439),timezone:z.string().regex(/^[A-Za-z0-9_+/-]{2,80}$/),
  missed:z.enum(['SKIP','RUN_ONCE']),enabled:z.boolean(),version:revision.optional(),kind:z.enum(['REPORT','OPERATIONS','SUPPLIER','MARKETING']).optional()});
export const aiSupportInput=z.strictObject({topic:z.enum(['WORKFLOW','USAGE','PROVIDER']),runId:id.nullable(),grantTrace:z.boolean()})
  .refine(item=>!item.grantTrace||!!item.runId,{path:['runId']});
export const aiSupportAction=z.strictObject({action:z.enum(['CLAIM','RESOLVE','REVOKE']),version:revision});

export type AiProviderView={key:string;name:string;driver:'MOCK'|'OPENAI'|'GROQ';enabled:boolean;version:number;credential:'NOT_REQUIRED'|'CONFIGURED'|'MISSING';updatedAt:string};
export type AiModelConfig=z.infer<typeof modelInput>;
export type AiModelView=Omit<AiModelConfig,'version'>&{id:string;version:number;priceVersion:number;health:'READY'|'OPEN'|'UNKNOWN'|'ERROR';latencyMs:number|null;error:string|null};
export type AiRouteView={purpose:AgentCode;modelId:string;fallbackId:string|null;version:number};
export type AiSettings={enabled:boolean;inventoryEvents:boolean;liveAggregates:boolean;fallback:boolean;costLimit:number;
  concurrency:number;retention:number;version:number;dailyUnits:number|null};
export type AiAgentView={code:AgentCode;enabled:boolean;maxTools:number;version:number;promptVersion:string;tools:string[];purpose:string;
  knowledge:'PUBLIC'|'STAFF'|'OWNER';availability:'DEMONSTRATION'|'CONFIGURED';approval:'AUTO'|'APPROVAL_REQUIRED'|'HUMAN_HANDOFF';dailyUnits:number|null};
export type AiUsageRow={tenant?:string;agent:AgentCode;model:string;provider:string;kind:'MOCK'|'UNKNOWN'|'RELEASED'|'REPORTED'|'FIXTURE';
  month:string;calls:number;units:number;input:number|null;output:number|null;cost:number|null};
export type AiQuota={limit:number;used:number;reserved:number;cost:number;costReserved:number;costLimit:number};
export type KnowledgeDoc={id:string;title:string;kind:z.infer<typeof knowledgeInput>['kind'];audience:z.infer<typeof knowledgeInput>['audience'];
  revision:number;activeRevision:number|null;status:'DRAFT'|'ACTIVE'|'ARCHIVED';updatedAt:string};
export type KnowledgeRevision=Omit<KnowledgeDoc,'revision'|'activeRevision'|'status'|'updatedAt'>&{
  revision:number;content:string;format:'TEXT'|'MARKDOWN';createdAt:string};
export type KnowledgeCitation={id:string;title:string;revision:number;position:number;excerpt:string};
export type ProductEvidence={id:string;name:string;price:number;sku:string;variantId:string;available:number;assetKey:string|null;
  options?:Record<string,string>;attributes?:{label:string;value:string}[]};
export type AiResultSource='BACKEND'|'GROQ_FIXTURE'|'GROQ_TRANSPORT'|'GROQ_LIVE_FIXTURE';
export type AiRuntimeReceipt={source:'GROQ_TRANSPORT'|'GROQ_LIVE_FIXTURE';tools:string[];focus:string;recommendation:string};
export type ConversationMessage={seq:number;role:'CUSTOMER'|'HUMAN'|'AI'|'SYSTEM';body:string;sentAt:string;
  resources:{products?:ProductEvidence[];citations?:KnowledgeCitation[];checkout?:boolean;orderId?:string;source?:AiResultSource;tools?:string[]}};
export type ConversationListRow={id:string;state:'AI'|'WAITING'|'HUMAN'|'CLOSED';revision:number;
  updatedAt:string;reason:string|null;customer:string;assignee:string|null;assignedTo:string|null;orderId:string|null;summary:string|null};
export type ConversationView=ConversationListRow&{messages:ConversationMessage[];processing:boolean};
export type AiWorkflowRow={id:string;kind:WorkKind;state:WorkState;step:number;attempts:number;errorCode:string|null;
  requestId:string;modelId:string|null;updatedAt:string;createdAt?:string;trigger?:'USER'|'EVENT'|'SCHEDULE';triggerId?:string|null;tenant?:string};
export type AiWorkflowView=AiWorkflowRow&{result:Record<string,unknown>|null;timeline:{stage:string;step:number;tool:string|null;code:string|null;at:string}[]};
export type WorkflowApproval={id:string;runId:string;kind:'PRODUCT'|'MARKETING';state:string;entityId:string;
  requestedBy:string;decidedBy:string|null;digest:string;snapshot:Record<string,unknown>;expiresAt:string;reason:string|null};
export type AiSchedule=z.infer<typeof scheduleInput>&{id:string;version:number;lastAt:string|null;nextAt:string};
export type AiNotification={id:string;kind:string;priority:'INFO'|'IMPORTANT'|'URGENT';resource:'WORKFLOW'|'APPROVAL'|'CONVERSATION'|'USAGE';
  entityId:string;title:string;createdAt:string;read:boolean};
export type AiSupportView={id:string;tenant?:string;topic:z.infer<typeof aiSupportInput>['topic'];runId:string|null;state:'OPEN'|'IN_PROGRESS'|'RESOLVED';
  traceUntil:string|null;canReadTrace:boolean;createdAt:string;version:number};
