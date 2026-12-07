import {z} from 'zod';
import {reportInput,type Account,type AgentCode,type KnowledgeCitation,type ProductEvidence} from '@atelier/contracts';
import {contentDigest} from '../ai.js';
import {one,type Tx} from '../db.js';
import {denied,Failure,parse} from '../errors.js';
import {productProof} from './approvals.js';
import {receiptFacts} from './business.js';
import {chatContext} from './dialogues.js';
import {commonFixtureQuestions,fixtureDrafts,fixtureQuestions,fixtureReturnPolicy,fixtureShop,type FixtureShop} from './fixture-data.js';
import {GatewayFault} from './gateway.js';
import {agentConfiguration,type Run} from './runs.js';
import {shoppingIntent} from './shopping-intent.js';
import type {ToolNameV3,TOOLS} from './tools.js';

export const runtimeChatInput=z.strictObject({seq:z.number().int().positive(),revision:z.number().int().positive(),
  agent:z.enum(['SUPPORT','SHOPPING']).optional()});
export const runtimeProductInput=z.strictObject({productId:z.uuid(),receiptId:z.uuid().optional(),variantId:z.uuid().optional(),
  campaign:z.object({title:z.string(),publishAt:z.iso.datetime()}).optional()});
const variantInput=z.strictObject({variantId:z.uuid().optional()});
const search=z.string().trim().max(60).regex(/^[\p{L}\p{M}\p{Nd} ,.\-]*$/u);
export const runtimeTools={
  search_products:{description:'Tìm SKU công khai theo từ khóa, giá tối đa và size. Chuỗi rỗng nếu chỉ lọc giá.',
    schema:z.strictObject({query:search,maxPrice:z.number().int().min(1).max(1000000000).optional(),size:z.enum(['s','m','l','xl']).optional(),
      option:z.strictObject({key:z.enum(['size','dung-tich']),value:search}).optional()})},
  check_stock:{description:'Đọc lại giá và tồn cho mã tham chiếu P1 đến P4 hoặc PREVIOUS của hội thoại.',
    schema:z.strictObject({reference:z.enum(['P1','P2','P3','P4','PREVIOUS'])})},
  search_policy:{description:'Đọc đoạn chính sách đổi trả đã công khai của cửa hàng mẫu.',schema:z.strictObject({})},
  read_order:{description:'Đọc trạng thái đơn đã gắn với hội thoại của người mua.',schema:z.strictObject({})},
  read_cart:{description:'Xem số dòng trong giỏ của người mua hiện tại.',schema:z.strictObject({})},
  read_product:{description:'Đọc hồ sơ sản phẩm mẫu gắn với workflow, gồm mô tả và danh mục.',schema:z.strictObject({})},
  read_operations:{description:'Xem tồn thấp, đơn tồn đọng và vấn đề giao nhận được cấp quyền.',schema:z.strictObject({})},
  read_stock:{description:'Xem SKU mục tiêu hoặc danh sách tồn thấp đã được kiểm tra.',schema:z.strictObject({})},
  read_supplier:{description:'Xem tồn, bán ra, hàng đang về và thời gian giao của SKU cần phân tích.',schema:z.strictObject({})},
  read_finance:{description:'Đọc doanh thu, chi phí và chênh lệch kỳ từ báo cáo backend.',schema:z.strictObject({})},
  read_activity:{description:'Xem công việc chờ duyệt, hạn mức và chuyển giao của cửa hàng.',schema:z.strictObject({})},
} as const;
export type RuntimeTool=keyof typeof runtimeTools;
const byAgent={
  SHOPPING:['search_products','check_stock','read_cart','read_order','search_policy'],SUPPORT:['search_policy','read_order'],
  PRODUCT:['read_product'],MARKETING:['read_product','read_finance'],OPERATIONS:['read_operations','read_stock'],
  SUPPLIER:['read_supplier','read_stock'],ANALYTICS:['read_finance'],OWNER:['read_operations','read_finance','read_activity'],
} as const satisfies Record<AgentCode,readonly RuntimeTool[]>;
const canCompare=(kind:Run['kind'])=>kind==='REPORT'||kind==='OWNER';
export type RuntimeInspection={run:Run;actor:Account;agent:AgentCode;
  use:<K extends ToolNameV3>(name:K,input:unknown)=>Promise<Awaited<ReturnType<typeof TOOLS[K]['execute']>>>};
type FixtureContext={shop:FixtureShop;question:string;history:string[];previous:ProductEvidence|null;orderId:string|null;maxPrice?:number};
type Proof=NonNullable<Awaited<ReturnType<typeof productProof>>>;
type RuntimeEvidence={id:string;kind:string;focus:readonly string[];wire:Record<string,unknown>;
  checkpoint?:Record<string,unknown>;product?:ProductEvidence;citation?:KnowledgeCitation;proof?:Proof};
export type EvidenceBook=Map<string,RuntimeEvidence>;

function outOfScope():never {throw new Failure(409,'AI_FIXTURE_OUT_OF_SCOPE','Yêu cầu nằm ngoài bộ dữ liệu thử nghiệm đã duyệt.');}
export function ungrounded():never {throw new Failure(409,'AI_UNGROUNDED','Kết quả chưa khớp căn cứ nghiệp vụ.');}
const tasks:Partial<Record<Run['kind'],string>>={
  PRODUCT:'Soạn tiêu đề và mô tả bản nháp theo hồ sơ sản phẩm mẫu.',
  MARKETING:'Đề xuất nội dung giới thiệu sản phẩm mẫu theo phong cách thương hiệu để người có quyền duyệt.',
  OPERATIONS:'Chọn vấn đề vận hành cần ưu tiên dựa trên dữ liệu có thẩm quyền.',
  RESTOCK:'Đọc mức tồn và xem có cần đề xuất nhập thêm cho SKU được giao hay không.',
  SUPPLIER:'Giải thích đề xuất nhập hàng dựa trên tồn, bán ra, hàng đang về và nhà cung cấp.',
  REPORT:'So sánh kết quả kinh doanh, chọn điểm cần chú ý và bước kiểm tiếp theo.',
};

export async function syntheticContext(db:Tx,work:RuntimeInspection):Promise<FixtureContext> {
  const {run,actor}=work;
  const shop=fixtureShop((await one<{slug:string}>(db,'SELECT slug FROM shops WHERE id=current_tenant()'))?.slug??'');
  if(!shop) return outOfScope();
  const approved=fixtureQuestions[shop.slug];
  const base={shop,history:[],previous:null,orderId:null};
  if(run.kind==='OWNER') {
    const question=z.strictObject({question:z.string()}).parse(run.input).question;
    if(question!==approved.owner) return outOfScope();
    return {...base,question:approved.owner};
  }
  if(run.kind!=='CHAT') return {...base,question:tasks[run.kind]!};
  const input=parse(runtimeChatInput,run.input);
  const context=await chatContext(db,run,actor,input.revision,input.seq);
  if(!context) throw new GatewayFault('AI_CANCELLED');
  const candidates=work.agent==='SUPPORT'?[commonFixtureQuestions.policy,commonFixtureQuestions.order]:
    [approved.find,approved.compare,commonFixtureQuestions.followup,commonFixtureQuestions.clarify,commonFixtureQuestions.checkout];
  const question=candidates.find(value=>value===context.question.body);
  if(!question) return outOfScope();
  const known=[...candidates,commonFixtureQuestions.policy,commonFixtureQuestions.order];
  const history=context.previousQuestions.flatMap(body=>known.find(value=>value===body)??[]);
  const previous=context.previous.find(item=>fixtureItem(shop,item.sku,item.name))??null;
  const bounds=history.concat(question).map(text=>shoppingIntent(text).maxPrice).filter((value):value is number=>value!==undefined);
  return {...base,question,history,previous,orderId:context.row.orderId,maxPrice:bounds.at(-1)};
}

async function permitted(db:Tx,work:RuntimeInspection,name:RuntimeTool) {
  if(!(byAgent[work.agent] as readonly RuntimeTool[]).includes(name)) return false;
  if(work.run.kind==='RESTOCK') return name==='read_stock';
  if(work.run.kind==='SUPPLIER'&&name==='read_stock'&&variantInput.parse(work.run.input).variantId) return false;
  if(work.agent==='OWNER'&&name==='read_finance'&&!(await agentConfiguration(db,'ANALYTICS')).enabled) return false;
  if(work.agent==='OWNER'&&name==='read_operations'&&!(await agentConfiguration(db,'OPERATIONS')).enabled) return false;
  return true;
}
export async function declaredRuntimeTools(db:Tx,work:RuntimeInspection) {
  const result=[];
  for(const name of byAgent[work.agent]) if(await permitted(db,work,name)) result.push({name,...runtimeTools[name]});
  return result;
}
function fixtureItem(shop:FixtureShop,sku:string,name:string) {
  return shop.products.find(row=>(sku===row[1]||sku===row[1]+'-B')&&name===row[2]);
}
function add(book:EvidenceBook,fact:RuntimeEvidence) {book.set(fact.id,fact);return fact;}
function productFacts(context:FixtureContext,book:EvidenceBook,items:ProductEvidence[]) {
  const facts:RuntimeEvidence[]=[];
  for(const item of items) {
    const known=fixtureItem(context.shop,item.sku,item.name);
    if(!known||context.maxPrice!==undefined&&(item.price>context.maxPrice||!item.available)) continue;
    const previous=[...book.values()].find(entry=>entry.product?.variantId===item.variantId);
    const id=previous?.id??'P'+(1+[...book.keys()].filter(key=>key.startsWith('P')).length);
    if(Number(id.slice(1))>4) continue;
    const options=item.options??{};
    const safeOptions=Object.fromEntries(Object.entries(options).filter(([key,value])=>key==='size'&&['M','L'].includes(value)||
      key==='dung-tich'&&['1,2 lít','1,7 lít','30 ml','50 ml'].includes(value)));
    const attributes=known[7].filter(([label,value])=>item.attributes?.some(attribute=>attribute.label===label&&attribute.value===value));
    facts.push(add(book,{id,kind:'CATALOG',focus:['PRODUCT','COMPARE','STOCK'],product:item,
      wire:{name:known[2],priceVnd:item.price,available:item.available,options:safeOptions,attributes}}));
  }
  return facts;
}
function dateRange(run:Run) {
  const parsed=reportInput.safeParse(run.input);
  if(parsed.success) return parsed.data;
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short'}).format(new Date());
  return {from:day,to:day,bucket:'day' as const};
}
const statusList=['NEW','CONFIRMED','PREPARING','PACKED','HANDED_OVER','IN_TRANSIT','DELIVERED','COMPLETED','CANCELLED','DELIVERY_FAILED'];
const factView=({id,kind,focus,wire}:RuntimeEvidence)=>({id,kind,focus,...wire});
export const runtimeFacts=(book:EvidenceBook)=>[...book.values()].map(factView);

export async function readRuntimeTool(db:Tx,work:RuntimeInspection,context:FixtureContext,book:EvidenceBook,name:RuntimeTool,args:unknown) {
  if(!await permitted(db,work,name)) throw denied();
  const {run,use}=work;
  const {shop}=context;
  const save=(fact:RuntimeEvidence)=>factView(add(book,fact));
  switch(name) {
    case 'search_products': {
      const request=parse(runtimeTools.search_products.schema,args);
      const maxPrice=context.maxPrice&&request.maxPrice?Math.min(context.maxPrice,request.maxPrice):context.maxPrice??request.maxPrice;
      const items=await use('catalog.search',{...request,maxPrice,inStock:maxPrice!==undefined,limit:3});
      return productFacts({...context,maxPrice},book,items).map(factView);
    }
    case 'check_stock': {
      const {reference}=parse(runtimeTools.check_stock.schema,args);
      const item=reference==='PREVIOUS'?context.previous:book.get(reference)?.product;
      if(!item) return [];
      const latest=await use('inventory.available',{variantId:item.variantId});
      return productFacts(context,book,[latest]).map(factView);
    }
    case 'search_policy': {
      const sources=await use('knowledge.search',{query:'chính sách đổi trả'});
      const source=sources.find(item=>item.title==='Chính sách đổi trả '+shop.name&&item.excerpt===fixtureReturnPolicy);
      return source?save({id:'POLICY',kind:'POLICY',focus:['POLICY'],citation:source,wire:{excerpt:fixtureReturnPolicy}}):null;
    }
    case 'read_order': {
      if(!context.orderId) return null;
      const order=await use('order.status',{orderId:context.orderId});
      if(!statusList.includes(order.status)) return ungrounded();
      return save({id:'ORDER',kind:'ORDER',focus:['ORDER'],wire:{status:order.status,hasReturn:order.returns.length>0},
        checkpoint:{orderId:order.id}});
    }
    case 'read_cart': {
      const cart=await use('cart.read',{});
      return save({id:'CART',kind:'CART',focus:['CHECKOUT'],wire:{lines:cart.lines.length},checkpoint:{checkout:cart.lines.length>0}});
    }
    case 'read_product': {
      if(run.kind!=='PRODUCT'&&run.kind!=='MARKETING') throw denied();
      const {productId,receiptId,variantId}=parse(runtimeProductInput,run.input);
      const draft=await use('product.draft',{productId});
      const proof=await productProof(db,productId,run.kind,true);
      if(!proof||proof.version!==draft.version) return ungrounded();
      const fixture=fixtureDrafts[shop.slug];
      const catalog=fixtureItem(shop,proof.sku,proof.name);
      const expected=run.kind==='PRODUCT'&&proof.sku===shop.draft[1]&&proof.name===shop.draft[2]?
        {slug:shop.draft[0],description:fixture.description,attributes:fixture.attributes}:
        run.kind==='MARKETING'&&catalog?{slug:catalog[0],description:catalog[6],attributes:catalog[7]}:null;
      if(!expected||proof.description!==expected.description) return outOfScope();
      const category=shop.categories.find(row=>row[0]===expected.slug&&row[1]===proof.category);
      if(!category) return outOfScope();
      const attributes=expected.attributes.filter(([label,value])=>proof.attributes.some(item=>item.label===label&&item.value===value));
      const receipt=receiptId&&variantId?await receiptFacts(db,receiptId,variantId):null;
      if(receiptId&&!receipt) return ungrounded();
      const checkpoint={entityId:proof.id,proof:contentDigest(proof),missing:[...(!attributes.length?['Thuộc tính đã xác minh']:[]),
        ...(!proof.assetKey&&!proof.images.length?['Ảnh đã được phép sử dụng']:[])],source:receipt};
      return save({id:'DRAFT',kind:'DRAFT',focus:['DRAFT'],wire:{name:proof.name,description:expected.description,
        category:category[1],attributes,style:shop.eyebrow},proof,checkpoint});
    }
    case 'read_operations': {
      const operations=await use('operations.snapshot',{});
      const {low,slow,openOrders,overdue,delayed,failed,returns}=operations;
      return save({id:'OPERATIONS',kind:'OPERATIONS',focus:['OPERATIONS',...(overdue?['OVERDUE']:[]),...(low?['LOW_STOCK']:[]),
        ...(delayed||failed?['DELIVERY']:[])],wire:{low,slow,openOrders,overdue,delayed,failed,returns},checkpoint:{operations}});
    }
    case 'read_stock': {
      const {variantId}=variantInput.parse(run.kind==='RESTOCK'||run.kind==='SUPPLIER'?run.input:{});
      if(!variantId) {
        const rows=await use('stock.low',{});
        return save({id:'STOCK',kind:'STOCK',focus:['LOW_STOCK'],wire:{low:rows.length},checkpoint:{lowStockCount:rows.length}});
      }
      const stock=await use('stock.sku',{variantId});
      if(!fixtureItem(shop,stock.sku,stock.productName)) return outOfScope();
      return save({id:'STOCK',kind:'STOCK',focus:['LOW_STOCK'],wire:{available:stock.available,minimum:stock.reorderPoint,active:stock.active},
        checkpoint:{stock}});
    }
    case 'read_supplier': {
      const initial=parse(variantInput,run.input).variantId;
      let variant=initial;
      if(!variant) variant=(await use('stock.low',{})).find(row=>row.active&&fixtureItem(shop,row.sku,row.productName))?.id;
      if(!variant) return null;
      const supplier=await use('supplier.analysis',{variantId:variant});
      if(!fixtureItem(shop,supplier.sku,supplier.name)) return outOfScope();
      const {available,inbound,sold30d,quantity,horizonDays}=supplier;
      const suppliers=supplier.vendors.slice(0,2).map(({leadDays,unitCost})=>({leadDays,unitCost}));
      return save({id:'SUPPLIER',kind:'SUPPLIER',focus:['SUPPLIER',...(quantity?['REPLENISH']:[])],
        wire:{available,inbound,sold30d,quantity,horizonDays,suppliers},checkpoint:{supplier,sourceVariantId:variant}});
    }
    case 'read_finance': {
      const range=dateRange(run);
      if(canCompare(run.kind)) {
        const analysis=await use('finance.compare',range);
        const {from,to,orders,revenue,expenses,profit}=analysis.current;
        return save({id:'FINANCE',kind:'FINANCE',focus:['FINANCE',...(profit===null?['REVIEW_COSTS']:[]),
          ...(analysis.changes.revenue<0?['VERIFY_DECLINE']:[])],wire:{from,to,orders,revenue,expenses,profitKnown:profit!==null,changes:analysis.changes},
          checkpoint:{analysis}});
      }
      const report=await use('finance.report',range);
      return save({id:'FINANCE',kind:'FINANCE',focus:['FINANCE'],wire:{orders:report.orders,revenue:report.revenue,expenses:report.expenses},
        checkpoint:{report}});
    }
    case 'read_activity': {
      const activity=await use('owner.activity',{});
      return save({id:'TASKS',kind:'TASKS',focus:['TASKS',...(activity.approvals?['APPROVALS']:[])],wire:activity,checkpoint:{activity}});
    }
  }
}
