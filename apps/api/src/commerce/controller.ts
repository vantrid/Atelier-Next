import { Body,Controller,Delete,Get,Param,Post,Put,Query,Req } from '@nestjs/common';
import type { Request } from 'express';
import {
  addressInput,adjustInput,attributeInput,cartInput,catalogFilters,categoryTreeInput,checkoutInput,expenseInput,galleryInput,
  listFilters,orderActionInput,paymentChoice,paymentNotice,productStateInput,profileInput,purchaseInput,quoteInput,
  receiptInput,recoverInput,reportInput,returnActionInput,returnInput,settingsInput,shopThemeInput,supplierInput,supplyInput,
  threadActionInput,threadInput,uploadInput,uuidSchema,variantInput,type Account,type Permission,
  supplierIntakeDecision,supplierIntakeInput,assetKey,
} from '@atelier/contracts';
import { Access,can,requestId } from '../auth.js';
import { audit,one,type Scope,type Tx } from '../db.js';
import { conflict,denied,missing,parse,unauthenticated } from '../errors.js';
import { addresses,cart,checkout,createQuote,recoverOrder,removeAddress,saveAddress,updateCart } from './checkout.js';
import { actReturn,requestReturn,returnCase,returns } from './returns.js';
import { adjust,createPurchase,inventory,movements,purchase,purchases,receive,supplier,suppliers,supply,supplies } from './inventory.js';
import { catalogRecord,categories,changeProductState,definitions,saveGallery,saveVariant,storefrontCatalog,storefrontProduct } from './store-catalog.js';
import { listOrders,order,transition } from './orders.js';
import { notice,simulatePayment } from './payments.js';
import { receivePayment } from '../integration/payment-queue.js';
import { settings,theme,writeSettings,writeTheme } from './policy.js';
import { closeExpenses,expense,finances } from './finance.js';
import { actThread,createThread,thread,threads } from './support.js';
import { mediaList,removeUnusedMedia,upload } from './media.js';
import { PAYMENT_ADAPTERS } from './payment-adapters.js';
import { SHIPPING_ADAPTERS } from './shipping.js';
import {requireFeature} from '../saas/service.js';
import {prepareSupplierIntake,reviewSupplierIntake,supplierIntakes} from './supplier-intake.js';

type ShopScope=Extract<Scope,{realm:'shop'}>;
const target=(value:string)=>parse(uuidSchema,value);
@Controller('v1/commerce')
export class CommerceController {
  constructor(private readonly access:Access) {}

  private signed<T>(req:Request,allowed:'customer'|'owner'|Permission[],fn:(db:Tx,actor:Account,scope:ShopScope)=>Promise<T>) {
    return this.access.shop(req,async(db,scope)=>{
      const actor=await this.access.account(db,req,scope);
      if(!actor) throw unauthenticated();
      const accepted=allowed==='customer'?actor.role==='CUSTOMER':
        allowed==='owner'?actor.role==='OWNER':actor.role!=='CUSTOMER'&&allowed.some(key=>can(actor,key));
      if(!accepted) throw denied();
      return fn(db,actor,scope);
    });
  }

  @Get('manage/intakes')
  intakes(@Req() req:Request) {return this.signed(req,['PURCHASE','APPROVE'],supplierIntakes);}
  @Post('manage/intakes')
  prepareIntake(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,['PURCHASE'],(db,actor)=>prepareSupplierIntake(db,actor,parse(supplierIntakeInput,body),requestId(req)));
  }
  @Post('manage/intakes/:id/review')
  reviewIntake(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.signed(req,['APPROVE'],(db,actor)=>reviewSupplierIntake(db,actor,target(id),parse(supplierIntakeDecision,body),requestId(req)));
  }
  @Delete('manage/media/:key')
  deleteMedia(@Req() req:Request,@Param('key') key:string) {
    return this.signed(req,'owner',async(db,actor,scope)=>{
      const removed=await removeUnusedMedia(db,parse(assetKey,key));
      await audit(db,actor.id,scope.id,'storage.media_removed',requestId(req));
      return removed;
    });
  }

  @Get('catalog')
  publicCatalog(@Req() req:Request,@Query() query:unknown) {
    return this.access.shop(req,db=>storefrontCatalog(db,parse(catalogFilters,query)));
  }
  @Get('products/:id')
  publicProduct(@Req() req:Request,@Param('id') id:string) {
    return this.access.shop(req,db=>storefrontProduct(db,target(id)));
  }
  @Get('theme')
  publicTheme(@Req() req:Request) { return this.access.shop(req,(db,scope)=>theme(db,scope.industry)); }
  @Get('settings')
  methods(@Req() req:Request) { return this.access.shop(req,settingsForCustomer); }

  @Put('profile')
  profile(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,'customer',async(db,actor)=>{
      const {name}=parse(profileInput,body);
      await db.query('UPDATE shop_users SET name=$1 WHERE id=$2',[name,actor.id]);
      await audit(db,actor.id,actor.id,'customer.profile_updated',requestId(req));
      return {name};
    });
  }
  @Get('addresses')
  addresses(@Req() req:Request) {return this.signed(req,'customer',(db,actor)=>addresses(db,actor.id));}
  @Post('addresses')
  addAddress(@Req() req:Request,@Body() payload:unknown) {
    return this.signed(req,'customer',(db,actor)=>saveAddress(db,actor.id,parse(addressInput,payload)));
  }
  @Put('addresses/:id')
  updateAddress(@Req() req:Request,@Param('id') id:string,@Body() payload:unknown) {
    return this.signed(req,'customer',(db,actor)=>saveAddress(db,actor.id,parse(addressInput,payload),target(id)));
  }
  @Delete('addresses/:id')
  removeAddress(@Req() req:Request,@Param('id') id:string) {
    return this.signed(req,'customer',(db,actor)=>removeAddress(db,actor.id,target(id)));
  }
  @Get('cart')
  cart(@Req() req:Request) { return this.signed(req,'customer',(db,actor)=>cart(db,actor.id)); }
  @Put('cart')
  updateCart(@Req() req:Request,@Body() payload:unknown) {
    return this.signed(req,'customer',(db,actor)=>updateCart(db,actor.id,parse(cartInput,payload)));
  }
  @Post('quotes')
  quote(@Req() req:Request,@Body() payload:unknown) {
    return this.signed(req,'customer',(db,actor)=>createQuote(db,actor.id,parse(quoteInput,payload)));
  }
  @Post('checkout')
  checkout(@Req() req:Request,@Body() payload:unknown) {
    return this.signed(req,'customer',(db,actor)=>checkout(db,actor.id,parse(checkoutInput,payload)));
  }
  @Get('recovery')
  recovery(@Req() req:Request,@Query() query:unknown) {
    return this.signed(req,'customer',(db,actor)=>recoverOrder(db,actor.id,parse(recoverInput,query).key));
  }
  @Get('orders')
  orders(@Req() req:Request,@Query() query:unknown) {
    return this.signed(req,'customer',(db,actor)=>listOrders(db,parse(listFilters,query),actor.id));
  }
  @Get('orders/:id')
  order(@Req() req:Request,@Param('id') id:string) {
    return this.signed(req,'customer',(db,actor)=>order(db,target(id),actor.id));
  }
  @Post('orders/:id/action')
  customerAction(@Req() req:Request,@Param('id') id:string,@Body() payload:unknown) {
    return this.signed(req,'customer',(db,actor)=>transition(db,target(id),parse(orderActionInput,payload),actor));
  }
  @Post('orders/:id/mock-payment')
  mockPayment(@Req() req:Request,@Param('id') id:string,@Body() payload:unknown) {
    return this.signed(req,'customer',(db,actor)=>simulatePayment(db,actor.id,target(id),parse(paymentChoice,payload).outcome));
  }
  @Post('payment-notices/fixture')
  fixtureNotice(@Req() req:Request,@Body() payload:unknown) {
    if(process.env.ATELIER_MODE!=='local'||!process.env.ATELIER_DRILL_SCOPE)throw missing();
    return this.access.shop(req,(db,scope)=>{
      if(scope.host!=='drill.localhost')throw missing();
      return receivePayment(db,scope.id,payload,requestId(req));
    });
  }
  @Post('payment-notices/mock')
  mockNotice(@Req() req:Request,@Body() payload:unknown) {
    if(!['local','staging'].includes(process.env.ATELIER_MODE??'')) throw missing();
    return this.access.shop(req,db=>notice(db,parse(paymentNotice,payload)));
  }
  @Post('returns')
  requestReturn(@Req() req:Request,@Body() payload:unknown) {
    return this.signed(req,'customer',(db,actor)=>requestReturn(db,actor.id,parse(returnInput,payload)));
  }
  @Get('returns/:id')
  buyerReturn(@Req() req:Request,@Param('id') id:string) {
    return this.signed(req,'customer',(db,actor)=>returnCase(db,target(id),actor.id));
  }
  @Get('threads')
  buyerThreads(@Req() req:Request) {return this.signed(req,'customer',(db,actor)=>threads(db,actor.id));}
  @Get('threads/:id')
  buyerThread(@Req() req:Request,@Param('id') id:string) {return this.signed(req,'customer',(db,a)=>thread(db,target(id),a.id));}
  @Post('threads')
  newThread(@Req() req:Request,@Body() payload:unknown) {
    return this.signed(req,'customer',(db,a)=>createThread(db,a.id,parse(threadInput,payload)));
  }
  @Post('threads/:id/action')
  replyThread(@Req() req:Request,@Param('id') id:string,@Body() payload:unknown) {
    return this.signed(req,'customer',(db,a)=>actThread(db,target(id),parse(threadActionInput,payload),a));
  }

  @Get('manage/work')
  work(@Req() req:Request) {
    return this.signed(req,['ORDERS','SHIPPING','PURCHASE','RETURNS','HANDOFF','APPROVE'],async(db,actor)=>{
      const mayPack=can(actor,'ORDERS');
      const mayShip=can(actor,'SHIPPING');
      const orderCounts=mayPack||mayShip
        ? await one(db,`SELECT count(*) FILTER(WHERE status='NEW')::int AS fresh,
          count(*) FILTER(WHERE status IN ('CONFIRMED','PREPARING'))::int AS pack,
          count(*) FILTER(WHERE status='PACKED')::int AS ship FROM orders`):null;
      const pendingReturns=can(actor,'RETURNS')?await one(db,"SELECT count(*)::int AS count FROM return_cases WHERE state IN ('REQUESTED','APPROVED','RECEIVED')"):null;
      const incoming=can(actor,'PURCHASE')?await one(db,"SELECT count(*)::int AS count FROM purchase_orders WHERE state IN ('ORDERED','PARTIAL')"):null;
      const waiting=can(actor,'HANDOFF')?await one(db,"SELECT count(*)::int AS count FROM support_threads WHERE status='WAITING'"):null;
      const handoffs=can(actor,'HANDOFF')?await one(db,"SELECT count(*)::int AS count FROM handoffs WHERE status='OPEN'"):null;
      const approvals=can(actor,'APPROVE')?await one(db,"SELECT count(*)::int AS count FROM approvals WHERE status='PENDING' AND expires_at>now()"):null;
      return {orders:orderCounts,mayPack,mayShip,returns:pendingReturns,incoming,waiting,handoffs,approvals};
    });
  }
  @Get('manage/orders')
  manageOrders(@Req() req:Request,@Query() query:unknown) {
    return this.signed(req,['ORDERS','SHIPPING','RETURNS','REFUNDS','FINANCE'],db=>listOrders(db,parse(listFilters,query)));
  }
  @Get('manage/orders/:id/documents/:kind')
  document(@Req() req:Request,@Param('id') id:string,@Param('kind') kind:string) {
    if(!['packing','label'].includes(kind))throw missing();
    return this.signed(req,kind==='packing'?['ORDERS','SHIPPING']:['SHIPPING'],async db=>{
      const current=await order(db,target(id));
      if(!['PREPARING','PACKED','HANDED_OVER','IN_TRANSIT'].includes(current.status))
        throw conflict('Đơn không còn trong giai đoạn chuẩn bị hoặc giao hàng.');
      const number=current.number;
      if(kind==='packing')return {v:1,number,kind,lines:current.lines.map(({sku,name,options,quantity})=>({sku,name,options,quantity}))};
      if(!current.shipment||!['DISPATCHED','IN_TRANSIT'].includes(current.shipment.status))
        throw conflict('Chưa có vận đơn đang giao.');
      return {v:1,number,kind,address:current.address,tracking:current.shipment.tracking,
        provider:current.shipment.provider,cod:current.payment.provider==='COD'?Number(current.total):0};
    });
  }
  @Get('manage/orders/:id')
  manageOrder(@Req() req:Request,@Param('id') id:string) {
    return this.signed(req,['ORDERS','SHIPPING','RETURNS','REFUNDS','FINANCE'],(db,actor)=>order(db,target(id),undefined,can(actor,'FINANCE')));
  }
  @Post('manage/orders/:id/action')
  orderAction(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.signed(req,['ORDERS','SHIPPING','FINANCE'],(db,a)=>transition(db,target(id),parse(orderActionInput,body),a));
  }
  @Get('manage/returns')
  returnList(@Req() req:Request) {return this.signed(req,['RETURNS','REFUNDS'],returns);}
  @Get('manage/returns/:id')
  returnDetail(@Req() req:Request,@Param('id') id:string) {
    return this.signed(req,['RETURNS','REFUNDS'],db=>returnCase(db,target(id)));
  }
  @Post('manage/returns/:id/action')
  returnAction(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.signed(req,['RETURNS','REFUNDS'],(db,a)=>actReturn(db,target(id),parse(returnActionInput,body),a));
  }

  @Get('manage/inventory')
  inventory(@Req() req:Request,@Query() query:unknown) {
    return this.signed(req,['INVENTORY','PURCHASE'],db=>{
      const input=parse(listFilters,query);
      return inventory(db,input.q??'',input.page??1);
    });
  }
  @Get('manage/inventory/:id')
  ledger(@Req() req:Request,@Param('id') id:string) {
    return this.signed(req,['INVENTORY'],db=>movements(db,target(id)));
  }
  @Post('manage/inventory')
  adjustment(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,['INVENTORY'],async(db,a)=>{
      const input=parse(adjustInput,body);
      const result=await adjust(db,input,a.id);
      await audit(db,a.id,input.variantId,'inventory.adjusted',requestId(req));
      return result;
    });
  }
  @Get('manage/suppliers')
  vendorList(@Req() req:Request) {return this.signed(req,['PURCHASE'],suppliers);}
  @Post('manage/suppliers')
  vendorCreate(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,['PURCHASE'],async(db,a)=>{
      const result=await supplier(db,parse(supplierInput,body));
      await audit(db,a.id,result.id,'supplier.created',requestId(req));
      return result;
    });
  }
  @Put('manage/suppliers/:id')
  vendorUpdate(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.signed(req,['PURCHASE'],async(db,a)=>{
      const result=await supplier(db,parse(supplierInput,body),target(id));
      await audit(db,a.id,result.id,'supplier.updated',requestId(req));
      return result;
    });
  }
  @Get('manage/suppliers/:id/items')
  vendorItems(@Req() req:Request,@Param('id') id:string) {
    return this.signed(req,['PURCHASE'],db=>supplies(db,target(id)));
  }
  @Put('manage/suppliers/:id/items')
  vendorSupply(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.signed(req,['PURCHASE'],async(db,a)=>{
      const result=await supply(db,target(id),parse(supplyInput,body));
      await audit(db,a.id,target(id),'supplier.items_updated',requestId(req));
      return result;
    });
  }
  @Get('manage/purchases')
  purchaseList(@Req() req:Request) {return this.signed(req,['PURCHASE'],purchases);}
  @Get('manage/purchases/:id')
  purchaseDetail(@Req() req:Request,@Param('id') id:string) {
    return this.signed(req,['PURCHASE'],db=>purchase(db,target(id)));
  }
  @Post('manage/purchases')
  purchaseCreate(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,['PURCHASE'],async(db,a)=>{
      const result=await createPurchase(db,parse(purchaseInput,body),a.id);
      await audit(db,a.id,result.id,'purchase.ordered',requestId(req));
      return result;
    });
  }
  @Post('manage/purchases/:id/receive')
  purchaseReceipt(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.signed(req,['PURCHASE'],async(db,a)=>{
      const result=await receive(db,target(id),parse(receiptInput,body),a.id);
      await audit(db,a.id,result.id,'purchase.received',requestId(req));
      return result;
    });
  }

  @Get('manage/categories')
  categoryList(@Req() req:Request) {return this.signed(req,['CATALOG_EDIT'],categories);}
  @Post('manage/categories')
  addCategory(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,['CATALOG_EDIT'],async(db,a)=>{
      const c=parse(categoryTreeInput,body);
      const row=await one<{id:string}>(db,`INSERT INTO categories(tenant_id,name,slug,parent_id) VALUES(current_tenant(),$1,$2,$3)
        RETURNING id,name,slug,parent_id AS "parentId"`,[c.name,c.slug,c.parentId]);
      await audit(db,a.id,row!.id,'category.created',requestId(req));
      return row!;
    });
  }
  @Get('manage/attributes')
  attributes(@Req() req:Request) {return this.signed(req,['CATALOG_EDIT'],definitions);}
  @Put('manage/attributes')
  attribute(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,['CATALOG_EDIT'],async(db,a,scope)=>{
      const data=parse(attributeInput,body);
      await db.query(`INSERT INTO attribute_definitions(tenant_id,key,label,choices,filterable) VALUES(current_tenant(),$1,$2,$3,$4)
        ON CONFLICT(tenant_id,key) DO UPDATE SET label=excluded.label,choices=excluded.choices,filterable=excluded.filterable`,
        [data.key,data.label,data.choices,data.filterable]);
      await audit(db,a.id,scope.id,'catalog.attribute_updated',requestId(req));
      return definitions(db);
    });
  }
  @Get('manage/products/:id')
  product(@Req() req:Request,@Param('id') id:string) {
    return this.signed(req,['CATALOG_EDIT'],db=>catalogRecord(db,target(id)));
  }
  @Post('manage/products/:id/variants')
  newVariant(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.signed(req,['CATALOG_EDIT'],async(db,a)=>{
      const row=await saveVariant(db,target(id),parse(variantInput,body),a);
      await audit(db,a.id,row.id,'catalog.variant_added',requestId(req));
      return row;
    });
  }
  @Put('manage/products/:id/variants/:variant')
  editVariant(@Req() req:Request,@Param('id') id:string,@Param('variant') variant:string,@Body() body:unknown) {
    return this.signed(req,['CATALOG_EDIT'],async(db,a)=>{
      const row=await saveVariant(db,target(id),parse(variantInput,body),a,target(variant));
      await audit(db,a.id,row.id,'catalog.variant_updated',requestId(req));
      return row;
    });
  }
  @Put('manage/products/:id/gallery')
  gallery(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.signed(req,['CATALOG_EDIT'],async(db,a)=>{
      const row=await saveGallery(db,target(id),parse(galleryInput,body),a);
      await audit(db,a.id,row.id,'catalog.gallery_updated',requestId(req));
      return row;
    });
  }
  @Post('manage/products/:id/state')
  state(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    return this.signed(req,'owner',async(db,a)=>{
      const row=await changeProductState(db,target(id),parse(productStateInput,body),a);
      await audit(db,a.id,row.id,'catalog.status_updated',requestId(req));
      return row;
    });
  }
  @Get('manage/media')
  images(@Req() req:Request) {
    return this.signed(req,['CATALOG_EDIT'],mediaList);
  }
  @Post('manage/media')
  upload(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,['CATALOG_EDIT'],async(db,a,scope)=>{
      const file=await upload(db,parse(uploadInput,body).data);
      await audit(db,a.id,scope.id,'catalog.asset_uploaded',requestId(req));
      return file;
    });
  }
  @Put('manage/theme')
  saveTheme(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,'owner',async(db,a,scope)=>{
      const result=await writeTheme(db,scope.industry,parse(shopThemeInput,body));
      await audit(db,a.id,scope.id,'brand.theme_published',requestId(req));
      return result;
    });
  }
  @Put('manage/settings')
  configure(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,'owner',async(db,a,scope)=>{
      await requireFeature(db,'integrations');
      const input=parse(settingsInput,body);
      if(process.env.ATELIER_MODE==='production'&&(input.onlineMock||input.ghnMock)) throw denied();
      const result=await writeSettings(db,input);
      await audit(db,a.id,scope.id,'commerce.settings_changed',requestId(req));
      return result;
    });
  }
  @Get('manage/finance')
  report(@Req() req:Request,@Query() query:unknown) {
    return this.signed(req,['FINANCE'],async db=>{
      await requireFeature(db,'reports');
      return finances(db,parse(reportInput,query));
    });
  }
  @Post('manage/expenses')
  expense(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,['FINANCE'],async(db,a)=>{
      const result=await expense(db,parse(expenseInput,body),a.id);
      await audit(db,a.id,result.id,'finance.expense_posted',requestId(req));
      return result;
    });
  }
  @Post('manage/finance/review')
  review(@Req() req:Request,@Body() body:unknown) {
    return this.signed(req,'owner',async(db,a,scope)=>{
      const result=await closeExpenses(db,parse(reportInput,body),a.id);
      await audit(db,a.id,scope.id,'finance.expenses_reviewed',requestId(req));
      return result;
    });
  }
  @Get('manage/customers')
  customers(@Req() req:Request,@Query() query:unknown) {
    return this.signed(req,['CUSTOMERS'],async db=>{
      const {q='',page=1}=parse(listFilters,query);
      const cond="u.role='CUSTOMER' AND strpos(lower(u.name || ' ' || u.email),lower($1))>0";
      const total=Number((await one<{total:string}>(db,'SELECT count(*) AS total FROM shop_users u WHERE '+cond,[q]))!.total);
      const rows=(await db.query(`SELECT u.id,u.name,u.email,u.active,
        (SELECT count(*)::int FROM orders o WHERE o.buyer_id=u.id) AS orders FROM shop_users u
        WHERE ${cond} ORDER BY u.name,u.id LIMIT 15 OFFSET $2`,[q,(page-1)*15])).rows;
      return {rows,total,page,pages:Math.max(1,Math.ceil(total/15))};
    });
  }
  @Get('manage/threads')
  inbox(@Req() req:Request) {return this.signed(req,['HANDOFF'],db=>threads(db));}
  @Get('manage/threads/:id')
  inboxThread(@Req() req:Request,@Param('id') id:string) {return this.signed(req,['HANDOFF'],db=>thread(db,target(id)));}
  @Post('manage/threads/:id/action')
  inboxAction(@Req() req:Request,@Param('id') id:string,@Body() payload:unknown) {
    return this.signed(req,['HANDOFF'],(db,a)=>actThread(db,target(id),parse(threadActionInput,payload),a));
  }
  @Get('manage/events')
  events(@Req() req:Request) {
    return this.signed(req,'owner',async db=>(await db.query(
      'SELECT id,name,entity_id AS "entityId",payload,occurred_at AS "occurredAt" FROM domain_outbox ORDER BY occurred_at DESC LIMIT 50')).rows);
  }
}
async function settingsForCustomer(db:Tx) {
  const config=await settings(db);
  return {...config,onlineMock:PAYMENT_ADAPTERS.VNPAY_MOCK.enabled(config),ghnMock:SHIPPING_ADAPTERS.GHN_MOCK.enabled(config)};
}
