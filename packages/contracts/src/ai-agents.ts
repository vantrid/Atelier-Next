import {z} from 'zod';
import {agentCode,type AgentCode,type AiRuntimeReceipt} from './ai-platform.js';

export const GROQ_MODEL='openai/gpt-oss-20b';
export const GROQ_INTERNAL={rpm:20,rpd:800,tpm:6000,tpd:160000,concurrent:2} as const;
const count=(max:number)=>z.number().int().min(1).max(max);
export const groqApprovalInput=z.strictObject({
  enabled:z.boolean(),version:z.number().int().positive(),
  freePlan:z.literal(true).optional(),fixturesOnly:z.literal(true).optional(),
  reference:z.string().trim().regex(/^[A-Za-z0-9_./-]{4,64}$/).optional(),
  rpm:count(30).optional(),rpd:count(1000).optional(),tpm:count(8000).optional(),tpd:count(200000).optional(),
  itpm:count(8000).nullable().optional(),otpm:count(8000).nullable().optional(),
  workflowAgent:agentCode.optional(),approvedCalls:count(10).optional(),
  dataControls:z.literal(true).optional(),processingRegion:z.literal(true).optional(),
  evaluationApproved:z.literal(true).optional(),
}).refine(value=>!value.enabled||!!(value.freePlan&&value.fixturesOnly&&value.reference&&value.rpm&&value.rpd&&value.tpm&&value.tpd));
export const groqSmokeInput=z.strictObject({fixture:z.enum(['TEXT','TOOLS','STRUCTURED','STREAM']),acknowledge:z.literal(true)});
export type GroqSmokeResult={
  fixture:z.infer<typeof groqSmokeInput>['fixture'];source:'LIVE_FIXTURE'|'TRANSPORT_FIXTURE';
  requestedModel:typeof GROQ_MODEL;responseModel:string|null;sample:string|null;
  calls:number;usedTool:boolean;latencyMs:number;elapsedMs:number;hasOutput:boolean;reportedTokens:number|null;
  rate:{requestLimit?:number;tokenLimit?:number;requestsLeft?:number;tokensLeft?:number};
};
export type GroqLimitView={
  model:string;credentialConfigured:boolean;configuredEgress:boolean;canProbe:boolean;enabled:boolean;
  fixtureTenant:string|null;workflowAgent:AgentCode|null;workflowAvailable:boolean;remainingWorkflowRequests:number;
  fixtureMode:'EVIDENCE'|'RUNTIME'|null;smokeVerified:boolean;liveResponses:number;transportResponses:number;
  approvedUntil:string|null;version:number;remainingSmokeRequests:number;blockedUntil:string|null;
  limits:{rpm:number;rpd:number;tpm:number;tpd:number;concurrent:number};
  usage:{rpm:number;rpd:number;tpm:number;tpd:number;inFlight:number;reported:number;unknown:number;rateErrors:number};
  admittedBudgetVnd:0;verifiedSpendVnd:null;health:string|null;
  referenceEstimateMicrosUsd:number|null;
};

export const businessAutomationInput=z.strictObject({product:z.boolean(),operations:z.boolean(),version:z.number().int().nonnegative()});
export const facebookPageInput=z.strictObject({label:z.string().trim().min(1).max(80),enabled:z.boolean(),version:z.number().int().nonnegative()});
export const campaignInput=z.strictObject({title:z.string().trim().min(1).max(100),productId:z.uuid(),publishAt:z.iso.datetime({offset:true}),key:z.uuid()});
export const marketingPreferenceInput=z.strictObject({optedIn:z.boolean()});
export const businessTaskInput=z.discriminatedUnion('kind',[
  z.strictObject({kind:z.literal('OPERATIONS'),key:z.uuid()}),
  z.strictObject({kind:z.literal('SUPPLIER'),key:z.uuid(),variantId:z.uuid().optional()}),
  z.strictObject({kind:z.literal('OWNER'),key:z.uuid(),question:z.string().trim().min(4).max(320)}),
  z.strictObject({kind:z.literal('COMPARE'),key:z.uuid(),from:z.iso.date(),to:z.iso.date()}),
]);
export type BusinessAutomation=z.infer<typeof businessAutomationInput>;
export type FacebookPage=z.infer<typeof facebookPageInput>;
export type CampaignView={id:string;runId:string;productId:string;productName:string;title:string;publishAt:string;
  state:string;publicationId:string|null;publishedAt:string|null;content:string|null;runtime?:AiRuntimeReceipt|null};
export type ProductIntakeView={productId:string;receiptId:string;sku:string;name:string;accepted:number;
  state:string;catalogState:string;runId:string;missing:string[];receivedAt:string;runtime?:AiRuntimeReceipt|null};
export type BusinessHub={automation:BusinessAutomation;page:FacebookPage|null;campaigns:CampaignView[];
  intakes:ProductIntakeView[];consent:{optedIn:number;optedOut:number}|null};
