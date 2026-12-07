import {z} from 'zod';
import {cartInput,quoteInput,reportInput,type Account,type AgentCode,type Permission,type ProductEvidence} from '@atelier/contracts';
import {can} from '../auth.js';
import {product} from '../catalog.js';
import {cart,createQuote,updateCart} from '../commerce/checkout.js';
import {finances} from '../commerce/finance.js';
import {inventory,purchase,supplies,suppliers} from '../commerce/inventory.js';
import {order} from '../commerce/orders.js';
import {approvalDetails} from '../commerce/store-catalog.js';
import {one,type Tx} from '../db.js';
import {denied,Failure,missing,parse} from '../errors.js';
import {keywords,normalizeSearch,retrieve} from './knowledge.js';
import {notify} from './notifications.js';
import {comparisonOutput,compareFacts,operationsFacts,operationsOutput,supplierFacts,supplierOutput} from './business-facts.js';
import {quota} from './ledger.js';

const uid=z.uuid();
const nn=z.number().int().nonnegative();
const sku=z.string().min(1).max(50);
const preferId=z.strictObject({variantId:uid});
const publicProduct=z.object({id:uid,name:z.string(),price:nn,sku,variantId:uid,available:nn,assetKey:z.string().nullable(),
  options:z.record(z.string(),z.string()).optional(),attributes:z.array(z.object({label:z.string(),value:z.string()})).optional()});
const citation=z.object({id:uid,title:z.string(),revision:nn,position:nn,excerpt:z.string()});
const stock=z.object({id:uid,sku,productName:z.string(),productId:uid,available:nn,reorderPoint:nn,active:z.boolean()});
const stats=z.object({from:z.iso.date(),to:z.iso.date(),orders:nn,orderValue:z.number(),revenue:z.number(),profit:z.number().nullable(),
  cogs:z.number().nullable(),expenses:z.number(),cod:z.number(),online:z.number(),reconciled:z.number(),refunds:z.number(),
  best:z.array(z.object({name:z.string(),quantity:nn,revenue:z.number()})),
  trend:z.array(z.object({day:z.string(),revenue:z.number()})),unknownCostLines:nn,expenseReviewed:z.boolean()});
type Risk='AUTO'|'APPROVAL_REQUIRED'|'HUMAN_HANDOFF'|'DENY';
type ToolContext={db:Tx;actor:Account;allowed:readonly string[];userGesture?:boolean;approval?:boolean};
type ToolPolicy={
  scope:'PUBLISHED'|'SELF'|'TENANT_ROLE';permission?:Permission;risk:Risk;userGesture?:boolean;
  idempotency:'READ'|'REPLACE'|'WORKFLOW';timeoutMs:number;audit:'TIMELINE';errors:readonly string[];
};
function tool<T extends z.ZodType,V extends z.ZodType>(input:T,output:V,policy:Omit<ToolPolicy,'timeoutMs'|'audit'|'errors'>,
  handler:(ctx:ToolContext,value:z.infer<T>)=>Promise<unknown>) {
  return {input,output,policy:{...policy,timeoutMs:4000,audit:'TIMELINE',
    errors:['INVALID_INPUT','NOT_FOUND','FORBIDDEN','TOOL_OUTPUT','CONFLICT']} satisfies ToolPolicy,
    async execute(ctx:ToolContext,value:unknown):Promise<z.infer<V>> {
      if(policy.scope==='SELF'&&ctx.actor.role!=='CUSTOMER') throw denied();
      if(policy.permission&&!can(ctx.actor,policy.permission)) throw denied();
      if(policy.userGesture&&!ctx.userGesture) throw denied();
      if(policy.risk==='DENY'||(policy.risk==='APPROVAL_REQUIRED'&&!ctx.approval)) throw denied();
      const checked=parse<z.infer<T>>(input as z.ZodType<z.infer<T>>,value);
      const result=output.safeParse(await handler(ctx,checked));
      if(!result.success) throw new Failure(500,'TOOL_OUTPUT','Công cụ trả về dữ liệu ngoài hợp đồng.');
      return result.data;
    }};
}
const read={risk:'AUTO',idempotency:'READ'} as const;
const catalogInput=z.strictObject({query:z.string().trim().max(180),category:z.string().max(45).optional(),
  option:z.strictObject({key:z.string().max(50),value:z.string().max(80)}).optional(),limit:nn.min(1).max(8).optional(),
  maxPrice:nn.max(1000000000).optional(),inStock:z.boolean().optional(),size:z.string().max(4).optional()});
type CatalogRow=ProductEvidence&{search:string};
const PRESENT=`p.id,p.name,v.price,v.sku,v.id AS "variantId",v.on_hand-v.reserved AS available,
 coalesce(v.asset_key,p.asset_key) AS "assetKey",v.options,p.attributes`;
const PUBLISHED=` FROM variants v JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id
  JOIN categories c ON c.tenant_id=p.tenant_id AND c.id=p.category_id WHERE v.active AND p.status='PUBLISHED'`;
async function catalogSearch(db:Tx,input:z.infer<typeof catalogInput>) {
  const terms=keywords(input.query);
  if(input.query&&!terms.length) return [];
  // The SQL threshold bounds candidates. Final multiword accent-insensitive ranking uses trusted catalog fields.
  const rows=(await db.query<CatalogRow>(`SELECT ${PRESENT},p.name || ' ' || p.description || ' ' || c.name ||
    ' ' || v.sku || ' ' || v.options::text || ' ' || p.attributes::text AS search ${PUBLISHED}
    AND ($1::text IS NULL OR c.slug=$1) AND ($2::text IS NULL OR lower(v.options->>$2)=lower($3))
    AND ($4::int IS NULL OR v.price<=$4) AND (NOT $5::boolean OR v.on_hand>v.reserved)
    AND ($6::text IS NULL OR EXISTS(SELECT 1 FROM jsonb_each_text(v.options) o WHERE lower(o.value)=$6))
    ORDER BY p.created_at DESC,v.id LIMIT 300`,[input.category??null,input.option?.key??null,input.option?.value??null,
    input.maxPrice??null,input.inStock??false,input.size??null])).rows;
  return rows.map(row=>{
    const words=new Set(normalizeSearch(row.search).split(' '));
    const score=terms.filter(term=>words.has(term)).length;
    return {row,score};
  }).filter(hit=>!terms.length||hit.score>0)
    .sort((a,b)=>b.score-a.score||b.row.available-a.row.available).slice(0,input.limit??4).map(hit=>hit.row);
}
async function publishedSku(db:Tx,id:string) {
  const found=await one<ProductEvidence>(db,'SELECT '+PRESENT+PUBLISHED+' AND v.id=$1',[id]);
  if(!found) throw missing();
  return found;
}
async function stockSku(db:Tx,id:string) {
  const found=await one(db,`SELECT v.id,v.sku,v.product_id AS "productId",p.name AS "productName",v.on_hand-v.reserved AS available,
    v.reorder_point AS "reorderPoint",v.active FROM variants v JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id
    WHERE v.id=$1`,[id]);
  if(!found) throw missing();
  return found;
}
const draftInput=z.strictObject({productId:uid});

export const TOOLS={
  'catalog.search':tool(catalogInput,z.array(publicProduct).max(8),{...read,scope:'PUBLISHED'},({db},input)=>catalogSearch(db,input)),
  'catalog.price':tool(preferId,publicProduct,{...read,scope:'PUBLISHED'},({db},input)=>publishedSku(db,input.variantId)),
  'inventory.available':tool(preferId,publicProduct,{...read,scope:'PUBLISHED'},({db},input)=>publishedSku(db,input.variantId)),
  'knowledge.search':tool(z.strictObject({query:z.string().min(1).max(1000)}),z.array(citation).max(4),
    {...read,scope:'PUBLISHED'},({db,actor},input)=>retrieve(db,input.query,actor.role)),
  'cart.read':tool(z.strictObject({}),z.object({version:nn,subtotal:nn,lines:z.array(z.object({id:uid,quantity:nn,name:z.string()}))}),
    {...read,scope:'SELF'},({db,actor})=>cart(db,actor.id)),
  'cart.set':tool(cartInput.pick({variantId:true,quantity:true}),z.object({version:nn,subtotal:nn}),
    {scope:'SELF',risk:'AUTO',idempotency:'REPLACE',userGesture:true},
    ({db,actor},input)=>updateCart(db,actor.id,{...input,mode:'set'})),
  'order.prepare':tool(quoteInput,z.object({id:uid,total:nn,fee:nn,currency:z.literal('VND'),expiresAt:z.coerce.date()}),
    {scope:'SELF',risk:'AUTO',idempotency:'WORKFLOW',userGesture:true},
    ({db,actor},input)=>createQuote(db,actor.id,input)),
  'order.status':tool(z.strictObject({orderId:uid}),z.object({id:uid,number:z.string(),status:z.string(),
    paymentStatus:z.string(),shipmentStatus:z.string().nullable(),tracking:z.string().nullable(),
    returns:z.array(z.object({state:z.string()})).max(60)}),{...read,scope:'SELF'},async({db,actor},input)=>{
      const found=await order(db,input.orderId,actor.id);
      return {...found,tracking:found.shipment?.tracking??null};
    }),
  'stock.sku':tool(preferId,stock,{...read,scope:'TENANT_ROLE',permission:'INVENTORY'},({db},input)=>stockSku(db,input.variantId)),
  'stock.low':tool(z.strictObject({}),z.array(stock).max(20),{...read,scope:'TENANT_ROLE',permission:'INVENTORY'},
    async({db})=>(await inventory(db,'',1,true)).rows),
  'purchases.read':tool(z.strictObject({id:uid}),z.object({id:uid,state:z.string(),supplier:z.string()}),
    {...read,scope:'TENANT_ROLE',permission:'PURCHASE'},({db},input)=>purchase(db,input.id)),
  'suppliers.read':tool(z.strictObject({}),z.array(z.object({id:uid,name:z.string(),active:z.boolean()})).max(30),
    {...read,scope:'TENANT_ROLE',permission:'PURCHASE'},async({db})=>(await suppliers(db)).slice(0,30)),
  'purchases.suggest':tool(preferId,stock.extend({quantity:nn,supplier:z.string().nullable()}),
    {...read,scope:'TENANT_ROLE',permission:'PURCHASE'},async({db},input)=>{
      const balance=stock.parse(await stockSku(db,input.variantId));
      const vendor=await one<{name:string}>(db,`SELECT s.name FROM supplier_items i JOIN suppliers s
        ON s.tenant_id=i.tenant_id AND s.id=i.supplier_id WHERE i.variant_id=$1 AND s.active
        ORDER BY i.unit_cost,s.id LIMIT 1`,[input.variantId]);
      const quantity=balance.active&&balance.available<=balance.reorderPoint?Math.max(1,balance.reorderPoint*2-balance.available):0;
      return {...balance,quantity,supplier:vendor?.name??null};
    }),
  'orders.pending':tool(z.strictObject({}),z.array(z.object({id:uid,number:z.string(),status:z.string()})).max(20),
    {...read,scope:'TENANT_ROLE',permission:'ORDERS'},async({db})=>(await db.query(
      "SELECT id,number,status FROM orders WHERE status IN ('NEW','CONFIRMED','PREPARING','PACKED') ORDER BY placed_at LIMIT 20")).rows),
  'finance.report':tool(reportInput,stats,{...read,scope:'TENANT_ROLE',permission:'FINANCE'},({db},input)=>finances(db,input)),
  'finance.compare':tool(reportInput,comparisonOutput,{...read,scope:'TENANT_ROLE',permission:'FINANCE'},({db},input)=>compareFacts(db,input)),
  'operations.snapshot':tool(z.strictObject({}),operationsOutput,{...read,scope:'TENANT_ROLE',permission:'INVENTORY'},({db,actor})=>{
    if(!can(actor,'ORDERS')) throw denied();
    return operationsFacts(db,actor);
  }),
  'supplier.analysis':tool(preferId,supplierOutput,{...read,scope:'TENANT_ROLE',permission:'PURCHASE'},({db,actor},input)=>{
    if(!can(actor,'INVENTORY')) throw denied();
    return supplierFacts(db,input.variantId);
  }),
  'owner.activity':tool(z.strictObject({}),z.object({active:nn,approvals:nn,handoff:nn,used:nn,reserved:nn,limit:nn}),
    {...read,scope:'TENANT_ROLE',permission:'AI_VIEW'},async({db,actor})=>{
      if(actor.role!=='OWNER') throw denied();
      const shop=await one<{limit:number}>(db,'SELECT ai_limit AS limit FROM shops WHERE id=current_tenant()');
      const meter=await quota(db,shop?.limit??0);
      return {...meter,...await one(db,`SELECT count(*) FILTER(WHERE state IN ('QUEUED','RUNNING','RETRYING'))::int AS active,
        count(*) FILTER(WHERE state='WAITING_APPROVAL')::int AS approvals,
        (SELECT count(*)::int FROM ai_conversations WHERE state IN ('WAITING','HUMAN') AND expires_at>now()) AS handoff FROM ai_runs`)};
    }),
  'product.draft':tool(draftInput,z.object({id:uid,name:z.string(),description:z.string(),status:z.string(),version:nn,
    variants:z.array(z.object({id:uid,sku,price:nn,active:z.boolean()}))}),
    {...read,scope:'TENANT_ROLE',permission:'CATALOG_EDIT'},async({db},input)=>{
      const found=await product(db,input.productId);
      if(!found) throw missing();
      return {...found,...await approvalDetails(db,input.productId)};
    }),
  'notifications.internal':tool(z.strictObject({id:uid}),z.object({created:z.literal(true)}),
    {risk:'AUTO',idempotency:'WORKFLOW',scope:'TENANT_ROLE',permission:'AI_VIEW'},async({db},input)=>{
      await notify(db,{kind:'RESULT_READY',resource:'WORKFLOW',entity:input.id,title:'Kết quả AI đã sẵn sàng',permission:'AI_VIEW'});
      return {created:true};
    }),
} as const;
export type ToolNameV3=keyof typeof TOOLS;
export async function executeTool<K extends ToolNameV3>(name:K,context:ToolContext,input:unknown):Promise<Awaited<ReturnType<typeof TOOLS[K]['execute']>>>;
export async function executeTool(name:string,context:ToolContext,input:unknown):Promise<unknown>;
export async function executeTool(name:string,context:ToolContext,input:unknown) {
  if(!Object.hasOwn(TOOLS,name)||!context.allowed.includes(name)||!can(context.actor,'AI_RUN')) throw denied();
  const selected=TOOLS[name as ToolNameV3];
  await context.db.query("SELECT set_config('statement_timeout',$1,true)",[String(selected.policy.timeoutMs)]);
  return selected.execute(context,input);
}
export const AGENT_PROFILES={
  SHOPPING:{purpose:'Tư vấn danh mục và hỗ trợ giỏ',knowledge:'PUBLIC',availability:'DEMONSTRATION',approval:'AUTO',
    tools:['knowledge.search','catalog.search','catalog.price','inventory.available','cart.read','cart.set','order.prepare','order.status']},
  SUPPORT:{purpose:'Câu hỏi chính sách và chuyển nhân viên',knowledge:'PUBLIC',availability:'DEMONSTRATION',approval:'HUMAN_HANDOFF',
    tools:['knowledge.search','order.status']},
  PRODUCT:{purpose:'Chuẩn bị bản nháp để duyệt đăng',knowledge:'STAFF',availability:'DEMONSTRATION',approval:'APPROVAL_REQUIRED',tools:['product.draft']},
  OPERATIONS:{purpose:'Theo dõi tồn, đơn, giao nhận và đổi trả',knowledge:'STAFF',availability:'DEMONSTRATION',approval:'AUTO',
    tools:['stock.sku','stock.low','purchases.suggest','purchases.read','suppliers.read','orders.pending','operations.snapshot','notifications.internal']},
  ANALYTICS:{purpose:'So sánh kỳ và báo cáo theo chứng từ',knowledge:'OWNER',availability:'DEMONSTRATION',approval:'AUTO',
    tools:['finance.report','finance.compare','notifications.internal']},
  MARKETING:{purpose:'Soạn bài Facebook để duyệt mô phỏng',knowledge:'STAFF',availability:'DEMONSTRATION',approval:'APPROVAL_REQUIRED',tools:['product.draft','finance.report']},
  SUPPLIER:{purpose:'Đề xuất nhập dựa trên bán ra, hàng đang về và thời gian nhận',knowledge:'STAFF',availability:'DEMONSTRATION',
    approval:'APPROVAL_REQUIRED',tools:['suppliers.read','purchases.read','stock.low','supplier.analysis','notifications.internal']},
  OWNER:{purpose:'Tổng hợp vận hành, doanh số và công việc theo yêu cầu chủ shop',knowledge:'OWNER',availability:'DEMONSTRATION',
    approval:'AUTO',tools:['finance.report','finance.compare','operations.snapshot','owner.activity','notifications.internal']},
} as const satisfies Record<AgentCode,{purpose:string;knowledge:'PUBLIC'|'STAFF'|'OWNER';availability:'DEMONSTRATION'|'CONFIGURED';
  approval:'AUTO'|'APPROVAL_REQUIRED'|'HUMAN_HANDOFF';tools:readonly ToolNameV3[]}>;
