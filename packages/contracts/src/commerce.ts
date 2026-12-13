import { z } from 'zod';

const text = (length: number) => z.string().trim().min(1).max(length);
const note = (length: number) => z.string().trim().max(length);
const id = z.uuid();
const code = z.string().trim().min(1).max(45).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const requestKey = z.string().min(8).max(80).regex(/^[a-zA-Z0-9_-]+$/);
const vnd = z.number().int().min(0).max(1_000_000_000);
const quantity = z.number().int().min(0).max(100_000);
const uniqueVariants = (lines: { variantId: string }[]) => new Set(lines.map(line => line.variantId)).size === lines.length;

export const DELIVERY_METHODS = ['MANUAL','GHN_MOCK'] as const;
export const PAYMENT_METHODS = ['COD','VNPAY_MOCK'] as const;
export const ORDER_STATES = ['NEW','CONFIRMED','PREPARING','PACKED','HANDED_OVER','IN_TRANSIT','DELIVERED','DELIVERY_FAILED','CANCELLED','COMPLETED'] as const;
export const ORDER_ACTIONS = ['CONFIRM','PREPARE','PACK','DISPATCH','TRANSIT','DELIVER','FAIL','FAILED_RETURN','COMPLETE','CANCEL','RECONCILE'] as const;
export const RETURN_ACTIONS = ['APPROVE','REJECT','RECEIVE','REFUND','CLOSE'] as const;

export const addressInput = z.strictObject({
  recipient:text(80),phone:z.string().trim().min(8).max(18).regex(/^[+0-9 .()-]+$/),street:text(160),ward:text(80),city:text(80),
});
export const itemInput = z.strictObject({variantId:id,quantity:z.number().int().min(0).max(99)});
export const cartInput = itemInput.extend({mode:z.enum(['add','set']).optional()});
export const quoteInput = z.strictObject({addressId:id,delivery:z.enum(DELIVERY_METHODS),payment:z.enum(PAYMENT_METHODS)});
export const checkoutInput = z.strictObject({quoteId:id,key:requestKey});
export const recoverInput = z.strictObject({key:requestKey});
export const paymentChoice = z.strictObject({outcome:z.enum(['SUCCESS','FAILURE'])});
export const paymentNotice = paymentChoice.extend({merchant:text(32),reference:id,amount:z.number().int().min(0).max(500_000_000_000_000),
  eventId:requestKey,signature:z.string().regex(/^[a-fA-F0-9]{128}$/)});
export const orderActionInput = z.strictObject({action:z.enum(ORDER_ACTIONS),note:note(300).optional(),
  settlementDay:z.iso.date().optional(),
  tracking:text(50).regex(/^[a-zA-Z0-9_-]+$/).optional(),reconcileAmount:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
  reference:text(80).optional(), inspected:z.array(z.strictObject({variantId:id,restocked:quantity})).max(40).refine(uniqueVariants).optional(),
});
export const returnInput = z.strictObject({orderId:id,reason:text(300),
  lines:z.array(itemInput.extend({quantity:z.number().int().min(1).max(99)})).min(1).max(40).refine(uniqueVariants)});
export const returnActionInput = z.strictObject({action:z.enum(RETURN_ACTIONS),note:text(300),
  key:id.optional(),
  amount:z.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional(),reference:text(80).optional(),
  lines:z.array(z.strictObject({variantId:id,received:quantity,restocked:quantity}).refine(x=>x.restocked<=x.received))
    .min(1).max(40).refine(uniqueVariants).optional(),
});
export const categoryTreeInput = z.strictObject({name:text(60),slug:code,parentId:id.nullable()});
export const attributeInput = z.strictObject({key:code,label:text(32),choices:z.array(text(80)).max(25),filterable:z.boolean()});
export const variantInput = z.strictObject({
  sku:text(40).regex(/^[a-zA-Z0-9_-]+$/),price:vnd,options:z.record(code,text(80)).refine(x=>Object.keys(x).length<=12),
  assetKey:code.nullable(),active:z.boolean(),reorderPoint:quantity,version:z.number().int().positive(),
});
export const galleryInput = z.strictObject({
  version:z.number().int().positive(),images:z.array(z.strictObject({key:code,alt:text(100)})).max(8),
});
export const productStateInput = z.strictObject({version:z.number().int().positive(),action:z.enum(['DISCONTINUE','REOPEN'])});
export const catalogFilters = z.strictObject({
  q:z.string().trim().max(120).optional(),category:code.optional(),facet:code.optional(),value:text(80).optional(),
  sort:z.enum(['recent','price-asc','price-desc','popular']).optional(),page:z.coerce.number().int().min(1).max(500).optional(),
  soldOnly:z.literal('1').optional(),
});
export const listFilters = z.strictObject({q:z.string().trim().max(120).optional(),page:z.coerce.number().int().min(1).max(500).optional(),
  status:z.enum(ORDER_STATES).optional(),sort:z.enum(['recent','oldest']).optional()});
export const supplierInput = z.strictObject({name:text(100),contact:text(100),email:z.email().max(254).or(z.literal('')),
  note:note(300),active:z.boolean()});
export const supplyInput = z.strictObject({variantId:id,vendorSku:text(60),unitCost:vnd});
export const purchaseInput = z.strictObject({supplierId:id,note:note(300),
  lines:z.array(z.strictObject({variantId:id,quantity:quantity.min(1),unitCost:vnd})).min(1).max(40).refine(uniqueVariants)});
export const receiptInput = z.strictObject({key:requestKey,extraCost:vnd,note:note(300),
  lines:z.array(z.strictObject({variantId:id,accepted:quantity,rejected:quantity}).refine(x=>x.accepted+x.rejected>0)).min(1).max(40).refine(uniqueVariants)});
export const adjustInput = z.strictObject({variantId:id,physical:quantity,expectedPhysical:quantity,reason:text(300),key:id});
export const settingsInput = z.strictObject({cod:z.boolean(),onlineMock:z.boolean(),manualShipping:z.boolean(),ghnMock:z.boolean(),
  manualFee:vnd.max(2000000),ghnFee:vnd.max(2000000)})
  .refine(s=>(s.cod||s.onlineMock) && (s.manualShipping||s.ghnMock));
export const shopThemeInput = z.strictObject({
  version:z.number().int().nonnegative(),logoAsset:code.nullable(),secondary:z.string().regex(/^#[a-fA-F0-9]{6}$/),
  font:z.enum(['editorial','modern']),cardStyle:z.enum(['image','specs']),
  featured:z.array(code).max(6),about:note(1400),footer:note(240),contact:note(180),
  social:z.url({protocol:/^https?$/}).max(300).or(z.literal('')),
  policy:note(1200),returnDays:z.number().int().min(0).max(90),refundFreight:z.boolean().default(false),
  returnRules:z.array(z.strictObject({categoryId:id,days:z.number().int().min(0).max(90)})).max(50)
    .refine(list=>new Set(list.map(r=>r.categoryId)).size===list.length),
});
export const uploadInput = z.strictObject({data:z.string().min(16).max(1500000).regex(/^[a-zA-Z0-9+/]+={0,2}$/)});
export const reportInput = z.strictObject({from:z.iso.date(),to:z.iso.date(),bucket:z.enum(['day','week','month']).optional()})
  .refine(value=>value.to>=value.from && (Date.parse(value.to)-Date.parse(value.from))/86400000<=366);
export const expenseInput = z.strictObject({day:z.iso.date(),amount:vnd.min(1),note:text(240)});
export const threadInput = z.strictObject({subject:text(100),text:text(1000),orderId:id.nullable()});
export const threadActionInput = z.strictObject({action:z.enum(['CLAIM','REPLY','CLOSE']),text:text(1000).optional()});
export const profileInput = z.strictObject({name:text(80)});
export type Input<T extends z.ZodType> = z.infer<T>;

export type AddressInput = Input<typeof addressInput>;
export type Address = AddressInput & {id:string};
export type StoreTheme = Input<typeof shopThemeInput>;
export type ShopSettings = Input<typeof settingsInput> & { mode:'MOCK_LOCAL' };
export type DeliveryMethod = typeof DELIVERY_METHODS[number];
export type PaymentMethod = typeof PAYMENT_METHODS[number];
export type OrderState = typeof ORDER_STATES[number];
export type OrderAction = typeof ORDER_ACTIONS[number];
export type Variant = {id:string; sku:string; price:number; available:number; options:Record<string,string>; assetKey:string|null; active:boolean};
export type StockVariant = Variant & {productId:string;productName:string;physical:number;held:number;reorderPoint:number;avgCost:string|null};
export type CatalogItem = {id:string;name:string;description:string;assetKey:string|null;category:string;categoryId:string;price:number;
  available:number;attributes:{label:string;value:string}[];version:number;variants:Variant[];images:{key:string;alt:string}[]};
export type CartLine = Variant & {productId:string;name:string;quantity:number;savedPrice:number;lineTotal:number;sellable:boolean;returnDays:number};
export type CartView = {version:number;lines:CartLine[];subtotal:number};
export type Quote = {id:string;expiresAt:string;address:AddressInput;cart:CartView;delivery:DeliveryMethod;payment:PaymentMethod;
  fee:number;total:number;currency:'VND';refundFreight:boolean};
export type OrderListRow = {id:string;number:string;customer:string;status:OrderState;total:number;placedAt:string;paymentStatus:string;shipmentStatus:string|null};
export type OrderView = OrderListRow & {
  subtotal:number;fee:number;deliveredAt:string|null;holdUntil:string|null;stockState:string;address:AddressInput;
  payment:{provider:PaymentMethod;status:string;captured:number;refunded:number;reconciledAt:string|null;reference:string};
  pendingOperation?:'PAY'|'SHIP'|'REFUND'|null;
  shipment:{provider:DeliveryMethod;tracking:string;status:string;dueAt:string}|null;
  lines:(CartLine & {cogs?:string|null})[];
  timeline:{id:string;event:string;status:string;note:string|null;createdAt:string}[];
  returns:{id:string;state:string;reason:string;createdAt:string}[];
};
export type Page<T> = {rows:T[];page:number;pages:number;total:number};
export type CategoryNode = {id:string;name:string;slug:string;parentId:string|null};
export type AttributeDefinition = Input<typeof attributeInput>;
export type CatalogPage = Page<CatalogItem> & { categories:CategoryNode[];facets:AttributeDefinition[] };
export type Supplier = Input<typeof supplierInput> & {id:string};
export type Purchase = {id:string;supplierId:string;supplier:string;state:string;note:string;createdAt:string;
  lines:{variantId:string;sku:string;ordered:number;accepted:number;rejected:number;unitCost:number}[];
  receipts:{id:string;extraCost:number;note:string;receivedAt:string}[]};
export type ReturnView = {id:string;orderId:string;number:string;state:string;reason:string;decisionNote:string|null;createdAt:string;refundMaximum:number;
  pendingRefund?:boolean;
  lines:{variantId:string;name:string;quantity:number;received:number;restocked:number;price:number}[]};
export type Thread = {id:string;subject:string;status:string;customer:string;orderId:string|null;assignedTo:string|null;updatedAt:string;
  messages?:{id:string;actor:string;text:string;createdAt:string}[]};
export type Report = {
  from:string;to:string;orders:number;orderValue:number;revenue:number;cod:number;online:number;reconciled:number;refunds:number;
  cogs:number|null;expenses:number;profit:number|null;unknownCostLines:number;expenseReviewed:boolean;
  trend:{day:string;revenue:number}[];best:{name:string;quantity:number;revenue:number}[];
};
export type PlatformSignals = {queued:number;running:number;exceptions:number;used:number;lastSeen:string|null;shops:number};
