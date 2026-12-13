import {z} from 'zod';

export const WEBSITE_TEMPLATES = {
  FASHION_EDITORIAL:{name:'Thời trang biên tập',industry:'fashion',theme:'olive',layout:'split',accent:'#46513b',
    secondary:'#f2eadb',font:'editorial',cardStyle:'image',categories:[['bo-suu-tap','Bộ sưu tập'],['phu-kien','Phụ kiện']],
    attributes:[['size','Kích cỡ',['S','M','L']],['mau','Màu sắc',[]],['chat-lieu','Chất liệu',[]]]},
  BEAUTY_ATELIER:{name:'Mỹ phẩm và chăm sóc',industry:'beauty',theme:'clay',layout:'cover',accent:'#874333',
    secondary:'#f1e1de',font:'modern',cardStyle:'image',categories:[['cham-soc-da','Chăm sóc da'],['lam-sach','Làm sạch']],
    attributes:[['dung-tich','Dung tích',[]],['thanh-phan','Thành phần',[]],['cong-dung','Công dụng đã xác minh',[]],['han-dung','Hạn dùng',[]]]},
  HOMEWARE_SPEC:{name:'Đồ gia dụng và thông số',industry:'homeware',theme:'ink',layout:'split',accent:'#32465d',
    secondary:'#e6eef5',font:'modern',cardStyle:'specs',categories:[['thiet-bi-bep','Thiết bị bếp'],['gia-dung','Đồ gia dụng']],
    attributes:[['cong-suat','Công suất',[]],['kich-thuoc','Kích thước',[]],['chat-lieu','Chất liệu',[]],['bao-hanh','Bảo hành',[]]]},
} as const;
export type WebsiteTemplate=keyof typeof WEBSITE_TEMPLATES;
export const SERVICE_AGENTS=['SHOPPING','SUPPORT','PRODUCT','MARKETING','OPERATIONS','SUPPLIER','ANALYTICS','OWNER'] as const;
export type ServiceAgent=typeof SERVICE_AGENTS[number];
const id=z.uuid();
const text=(max:number)=>z.string().trim().min(1).max(max);
const code=z.string().min(2).max(32).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const rev=z.number().int().positive();
const money=z.number().int().min(0).max(5_000_000_000);
const optionalText=(max:number)=>z.string().trim().max(max);
const timezone=z.enum(['Asia/Ho_Chi_Minh','UTC']);

export const planTermsInput=z.strictObject({
  monthlyVnd:money.max(1_000_000_000),staffLimit:z.number().int().min(0).max(1000),
  storageBytes:z.number().int().min(0).max(1099511627776),aiUnits:z.number().int().min(0).max(10_000_000),
  agents:z.array(z.enum(SERVICE_AGENTS)).max(8).refine(value=>new Set(value).size===value.length),
  customDomain:z.boolean(),marketing:z.boolean(),reports:z.boolean(),integrations:z.boolean(),
  supportLevel:z.enum(['STANDARD','PRIORITY']),graceDays:z.number().int().min(0).max(30),
});
export const createPlanInput=z.strictObject({code,name:text(80),description:optionalText(320),terms:planTermsInput});
export const planRevisionInput=z.strictObject({version:rev,terms:planTermsInput});
export const planAvailabilityInput=z.strictObject({available:z.boolean()});
export type PlanTerms=z.infer<typeof planTermsInput>;
export type ServicePlan=PlanTerms&{
  id:string;planId:string;code:string;name:string;description:string;version:number;fixture:true;
  currency:'VND';effectiveAt:string;available:boolean;
};

export const provisionInput=z.strictObject({
  key:id,slug:code,name:text(80),template:z.enum(['FASHION_EDITORIAL','BEAUTY_ATELIER','HOMEWARE_SPEC']),
  owner:z.strictObject({name:text(80),email:z.email().max(254).transform(value=>value.toLowerCase())}),
  brand:z.strictObject({logo:text(24),headline:text(100),description:text(240),accent:z.string().regex(/^#[0-9a-f]{6}$/i),
    font:z.enum(['modern','editorial']),layout:z.enum(['split','cover'])}),
  domain:optionalText(253).optional(),planVersionId:id,timezone:timezone.default('Asia/Ho_Chi_Minh'),
  locale:z.literal('vi-VN').default('vi-VN'),currency:z.literal('VND').default('VND'),
  aiLimit:z.number().int().min(0).max(10_000_000),trialDays:z.number().int().min(0).max(30).default(0),
});
export const activateOwnerInput=z.strictObject({code:z.string().regex(/^[a-zA-Z0-9_-]{43}$/),password:z.string().min(12).max(128)});
export const websiteChangeInput=z.strictObject({version:rev,lifecycle:z.enum(['READY','MAINTENANCE','ARCHIVED'])});
export const domainCreateInput=z.strictObject({tenantId:id,host:text(253)});
export const domainActionInput=z.strictObject({version:rev,action:z.enum(['VERIFY','REISSUE','PRIMARY','REVOKE','REMOVE'])});
export type DomainView={
  id:string;tenantId:string;shop:string;host:string;kind:'LOCAL'|'CUSTOM';primary:boolean;version:number;
  verification:'LOCAL'|'PENDING'|'VERIFIED';revoked:boolean;dnsResult:string|null;checkedAt:string|null;
  expiresAt:string|null;verifiedUntil:string|null;tls:'LOCAL_ONLY'|'UNCHECKED'|'STAGING'|'VERIFIED';tlsExpiresAt:string|null;
};
export type DomainChallenge={name:string;value:string;expiresAt:string};
export type WebsiteView={
  id:string;name:string;slug:string;host:string;ownerName:string|null;ownerReady:boolean;template:WebsiteTemplate;
  timezone:string;version:number;lifecycle:'READY'|'MAINTENANCE'|'ARCHIVED';aiLimit:number;createdAt:string;
};
export type WebsiteProvisioning={website:WebsiteView;replay:boolean;activation:{code:string;host:string;expiresAt:string}|null;domain:DomainChallenge|null};

export const subscriptionActionInput=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('START'),planVersionId:id,key:id,trialDays:z.number().int().min(0).max(30).default(0)}),
  z.strictObject({action:z.literal('SCHEDULE_PLAN'),version:rev,planVersionId:id}),
  z.strictObject({action:z.literal('RENEW'),version:rev,key:id}),
  z.strictObject({action:z.enum(['SUSPEND','RESUME','CANCEL']),version:rev}),
]);
export const serviceRequestInput=z.strictObject({key:id,kind:z.enum(['RENEWAL','CHANGE_PLAN']),note:text(500)});
export const serviceRequestDecisionInput=z.strictObject({state:z.literal('RESOLVED')});
export type ServiceRequest={id:string;kind:'RENEWAL'|'CHANGE_PLAN';note:string;state:'OPEN'|'RESOLVED';createdAt:string};
export type ServiceState='UNMANAGED'|'TRIAL'|'ACTIVE'|'GRACE'|'RESTRICTED'|'SUSPENDED'|'CANCELLED';
export type ServicePeriod={
  id:string;planVersionId:string;planName:string;planVersion:number;monthlyVnd:number;
  kind:'TRIAL'|'PAID';startedOn:string;endedOn:string;startsAt:string;endsAt:string;
};
export type ServiceAccess={
  managed:boolean;state:ServiceState;websiteState:'READY'|'MAINTENANCE'|'ARCHIVED';salesAllowed:boolean;
  aiUnits:number|null;agents:ServiceAgent[];customDomain:boolean;marketing:boolean;reports:boolean;
  integrations:boolean;staffLimit:number|null;storageBytes:number|null;supportLevel:string|null;
  revision:number;nextPlanVersionId:string|null;plan:ServicePlan|null;period:ServicePeriod|null;periods:ServicePeriod[];
};
export type ServiceShop={id:string;name:string;host:string;status:'ACTIVE'|'SUSPENDED';service:ServiceAccess};

export const pricingInput=z.strictObject({
  meter:z.enum(['TOKENS','REQUEST','TASK']),rateMicrosVnd:z.number().int().min(0).max(1_000_000_000_000),
  includedUnits:z.number().int().min(0).max(10_000_000),allowOverage:z.boolean(),effectiveAt:z.iso.datetime(),
});
export type PricingVersion=z.infer<typeof pricingInput>&{id:string;version:number};
export const statementInput=z.strictObject({periodId:id,dueDays:z.number().int().min(0).max(60),
  items:z.array(z.strictObject({kind:z.enum(['SURCHARGE','DISCOUNT','TAX']),amountVnd:money.min(1),reason:text(150)})).max(8)});
export const startPaymentInput=z.strictObject({statementId:id,key:id});
export const reconcilePaymentInput=z.strictObject({eventId:id,result:z.enum(['SUCCEEDED','FAILED','UNCERTAIN']),amountVnd:money.min(1)});
export const adjustmentInput=z.discriminatedUnion('kind',[
  z.strictObject({kind:z.literal('CREDIT'),key:id,amountVnd:money.min(1),reason:z.string().trim().min(5).max(320)}),
  z.strictObject({kind:z.literal('REFUND'),paymentId:id,key:id,amountVnd:money.min(1),reason:z.string().trim().min(5).max(320)}),
]);
export const serviceListInput=z.strictObject({
  q:optionalText(100).optional(),page:z.coerce.number().int().min(1).max(500).default(1),
});
export type UsageSummary={mock:number;unknown:number;unreconciled:number;legacyMock:number;eligible:number;fixture?:number};
export type ReadinessStatus='PASS'|'FAIL'|'BLOCKED'|'NOT TESTED'|'NOT APPLICABLE';
export type ReleaseObservations={mode:string;checkedAt:string;items:{id:string;label:string;status:ReadinessStatus;detail:string}[]};
export type StatementLine={kind:'SUBSCRIPTION'|'AI'|'SURCHARGE'|'DISCOUNT'|'TAX';label:string;amountVnd:number;source:string};
export type ServicePayment={id:string;state:'PENDING'|'SUCCEEDED'|'FAILED';amountVnd:number;adapter:'SERVICE_MOCK';
  recordedAt:string;settledAt:string|null;reviewStartedAt:string|null};
export type StatementAdjustment={id:string;kind:'CREDIT'|'REFUND';amountVnd:number;reason:string;createdAt:string};
export type ServiceStatement={
  id:string;number:string;periodId:string;payerName:string;amountVnd:number;currency:'VND';issuedAt:string;dueAt:string;
  pricingId:string|null;lines:StatementLine[];usage:UsageSummary;period:ServicePeriod;settledVnd:number;
  creditVnd:number;refundVnd:number;balanceVnd:number;state:'ISSUED'|'OVERDUE'|'SETTLED';
};
export type StatementDetail=ServiceStatement&{payments:ServicePayment[];adjustments:StatementAdjustment[]};
export type ServiceSummary={
  active:number;expiring:number;monthlyVnd:number;mockCollectedVnd:number;outstandingVnd:number;
  statements:number;pendingPayments:number;billingMode:'INTERNAL_MOCK';
};
export type OwnerServiceView={
  service:ServiceAccess;domains:DomainView[];statements:ServiceStatement[];usage:UsageSummary;
  requests:ServiceRequest[];storageUsed:number;aiLimit:number;
};

export const serviceTicketInput=z.strictObject({key:id,topic:z.enum(['DOMAIN','BILLING','WEBSITE','STORAGE','OTHER']),
  subject:text(120),priority:z.enum(['NORMAL','HIGH']),body:text(1200),
  image:z.string().min(4).max(1500000).optional()});
export const serviceTicketReply=z.strictObject({key:id,body:text(1200),image:z.string().min(4).max(1500000).optional()});
export type ServiceTicket={
  id:string;tenantId:string;subject:string;topic:string;priority:'NORMAL'|'HIGH';state:'OPEN'|'IN_PROGRESS'|'RESOLVED';
  assignedTo:string|null;version:number;createdAt:string;
};
export type ServiceTicketPost={id:string;role:'OWNER'|'PLATFORM_ADMIN';body:string;assetKey:string|null;createdAt:string};
export type ServiceTicketDetail=ServiceTicket&{posts:ServiceTicketPost[]};

export const supplierIntakeInput=z.strictObject({key:id,supplierId:id,vendorSku:text(60),sourceRef:text(120),
  sku:text(40).regex(/^[0-9A-Za-z_-]+$/).transform(value=>value.toUpperCase()),unitCost:money.max(1000000000),
  name:optionalText(100),description:optionalText(1000),price:money.max(1000000000).nullable(),
  productId:id.nullable(),categoryId:id.nullable(),
  options:z.record(z.string().min(1).max(32).regex(/^[a-z0-9-]+$/),text(80)).refine(value=>Object.keys(value).length<=12),
});
export const supplierIntakeDecision=z.strictObject({version:rev,digest:z.string().regex(/^[a-f0-9]{64}$/),
  decision:z.enum(['APPROVE','REJECT']),reason:text(300)});
export type SupplierIntake={
  id:string;kind:'EXISTING'|'NEW_VARIANT'|'NEW_PRODUCT';state:'REVIEW'|'APPROVED'|'REJECTED';
  input:z.infer<typeof supplierIntakeInput>;digest:string;targetVariant:string|null;targetProduct:string|null;version:number;
  reason:string|null;createdAt:string;
};
