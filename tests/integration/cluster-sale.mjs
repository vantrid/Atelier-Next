import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {pause} from './walkthrough.mjs';

export async function multiSale({staff,owner,stock,support,staffPage,login,call,store,browser,mark,roles}){
 const {skus,buyers}=staff;
 const lines=skus.map(({variantId})=>({variantId,quantity:1}));
 const api=async(page,path,body,expected=body?201:200,method=body?'POST':'GET')=>{
  const r=await call(page,path,method,body);
  const data=JSON.parse(r.text);
  assert.equal(r.status,expected,path+' '+r.status+' '+(data.code??''));
  return data;
 };
 const manage=(path,body,expected,method)=>api(owner,'commerce/manage/'+path,body,expected,method);
 const vendor=await manage('suppliers',{name:'Nguồn hàng nhiều mẫu',contact:'Kho mẫu',email:'',note:'Synthetic',active:true});
 for(const [i,l] of lines.entries())await manage('suppliers/'+vendor.id+'/items',{variantId:l.variantId,vendorSku:'SUP-'+i,unitCost:12000+i},200,'PUT');
 const po=await manage('purchases',{supplierId:vendor.id,note:'Nhiều SKU',lines:lines.map((l,i)=>({...l,quantity:4,unitCost:12000+i}))});
 const receipt={key:randomUUID(),extraCost:0,note:'Nhận từng dòng',lines:lines.map(({variantId})=>({variantId,accepted:3,rejected:1}))};
 const receive=(r,status)=>manage('purchases/'+po.id+'/receive',r,status);
 const incoming=await Promise.all([receive(receipt),receive(receipt)]);
 assert.equal(incoming[0].receipts[0].id,incoming[1].receipts[0].id);
 await receive({...receipt,note:'Khác'},409);
 const adjustments=skus.slice(0,2).map(x=>({key:randomUUID(),variantId:x.variantId,expectedPhysical:x.stock+3,physical:x.stock+2,reason:'Kiểm lại số thực nhận'}));
 await Promise.all(adjustments.map((a,i)=>api(i?owner:stock,'commerce/manage/inventory',a)));
 for(const a of adjustments){
  await api(stock,'commerce/manage/inventory',a);
  await api(stock,'commerce/manage/inventory',{...a,key:randomUUID()},409);
 }
 const balances=async()=>Promise.all(skus.map(async x=>{
  const r=await manage('inventory?q='+encodeURIComponent(x.sku));
  const row=r.rows.find(i=>i.variantId===x.variantId||i.id===x.variantId);
  assert(row);return [row.physical,row.held];
 }));
 const opening=skus.map((x,i)=>[x.stock+(i<2?2:3),0]);
 assert.deepEqual(await balances(),opening);
 mark('purchase',{skus:skus.length,accepted:12,rejected:4,receipts:1,adjustments:2,conflict:409,opening});
 const guests=[];
 for(let i=0;i<2;i++){
  const page=await browser.newPage();roles.push(page);guests.push(page);
  await page.route('**/*',r=>new URL(r.request().url()).origin===store?r.continue():r.abort());
  await page.goto(store+'/shop');
 }
 const basket=async(page,input,expected=200)=>{
  const r=await page.request.post(store+'/api/bridge/basket',{headers:{origin:store,'x-atelier-client':'1'},data:input});
  assert.equal(r.status(),expected,'basket '+input.action+' '+r.status());
  return r.json();
 };
 const item=i=>({productId:skus[i].source,variantId:skus[i].external,quantity:1});
 const save=(lane,items,revision=0)=>({action:'save',lane,items,revision});
 const read=lane=>({action:'read',lane});
 for(const guest of guests){
  const r=await basket(guest,read('SHOP'));assert.equal(r.revision,0);
  assert.equal((await guest.request.post(store+'/api/bridge/basket',{headers:{origin:'https://other.invalid','x-atelier-client':'1'},data:read('CHAT')})).status(),403);
 }
 const [a,b]=guests;
 await basket(a,save('SHOP',[item(0)]));
 assert.deepEqual((await basket(b,read('SHOP'))).items,[]);
 await Promise.all([basket(a,save('CHAT',[item(3)])),basket(a,save('SHOP',[item(1),item(2)],1))]);
 await basket(a,save('SHOP',[item(0)],1),409);
 await basket(b,save('SHOP',[item(0),item(3)]));
 const pages=await Promise.all(buyers.map(login));
 await a.reload();
 assert.deepEqual((await basket(a,read('CHAT'))).items,[item(3)]);
 assert.deepEqual((await basket(a,read('SHOP'))).items,[item(1),item(2)]);
 for(const n of [40,41,50]){
  const items=Array.from({length:n},(_,i)=>({...item(i%4),variantId:randomUUID()}));
  const check=await basket(a,save('SHOP',items,2),n===40?409:422);
  assert.equal(check.code,n===40?'CONFLICT':'CART_LIMIT');
  assert.equal((await basket(a,read('SHOP'))).revision,2);
 }
 const orders=await Promise.all(pages.map(async(page,i)=>{
  const prior=await api(page,'commerce/cart');
  assert.equal(prior.lines.length,0);
  const ticket=await basket(guests[i],{action:'offer',lane:'SHOP',revision:i?1:2,buyer:buyers[i].id});
  const input={ticket:ticket.ticket,version:prior.version,consent:true};
  await api(page,'integration/basket',{...input,consent:false},400);
  await api(pages[1-i],'integration/basket',input,409);
  await api(staffPage,'integration/basket',input,403);
  await api(page,'integration/basket',{...input,version:999},409);
  const cart=await api(page,'integration/basket',input);
  assert.equal(cart.lines.length,2);
  await api(page,'integration/basket',input,409);
  assert.equal((await basket(guests[i],read('SHOP'))).items.length,0);
  const addr=await api(page,'commerce/addresses',{recipient:'Khách mẫu '+i,phone:'0900000000',street:'Địa chỉ mẫu '+i,ward:'Phường Mẫu',city:'Thành phố Mẫu'});
  const quote=await api(page,'commerce/quotes',{addressId:addr.id,payment:i?'VNPAY_MOCK':'COD',delivery:i?'GHN_MOCK':'MANUAL'});
  assert.equal(quote.total,cart.subtotal+quote.fee);
  const body={quoteId:quote.id,key:randomUUID()};
  const [one,two]=await Promise.all([api(page,'commerce/checkout',body),api(page,'commerce/checkout',body)]);
  assert.equal(one.id,two.id);
  assert.equal((await api(page,'commerce/recovery?key='+body.key)).id,one.id);
  await api(pages[1-i],'commerce/orders/'+one.id,undefined,404);
  return one;
 }));
 assert.notEqual(orders[0].id,orders[1].id);
 assert.deepEqual((await basket(a,read('CHAT'))).items,[item(3)]);
 assert.deepEqual(await balances(),opening.map(([physical])=>[physical,1]));
 mark('baskets',{guests:2,customers:2,orders:orders.map(x=>x.id),lanes:['SHOP','CHAT'],stale:409,consent:400,wrongBuyer:409,replay:409,afterReload:true,unmapped40:409,over40:[422,422],crossOrder:404});
 const dashboard=await owner.goto(new URL('/owner',owner.url()).href);
 assert.equal(dashboard.status(),200);
 assert.equal(new URL(owner.url()).pathname,'/owner');
 await pause(owner,'Hai khách đã chốt đơn nhiều dòng, mỗi SKU giữ một sản phẩm. Có thể xem danh sách đơn và kho bằng tài khoản Owner.');
 const payment='commerce/orders/'+orders[1].id+'/mock-payment';
 assert.deepEqual(await api(pages[1],payment,{outcome:'SUCCESS'}),{outcome:'SUCCESS',replayed:false});
 assert.deepEqual(await api(pages[1],payment,{outcome:'SUCCESS'}),{outcome:'SUCCESS',replayed:true});
 await api(pages[1],payment,{outcome:'FAILURE'},409);
 await Promise.all(orders.map(async(o,i)=>{
  const path='commerce/manage/orders/'+o.id+'/action';
  for(const action of ['CONFIRM','PREPARE','PACK'])await api(staffPage,path,{action});
  await api(support,path,{action:'DISPATCH'},403);
  for(const action of ['DISPATCH','TRANSIT','DELIVER','COMPLETE'])await api(owner,path,{action,tracking:'CLUSTER'+i});
  const reconcile={action:'RECONCILE',reference:'CLUSTER-'+i,reconcileAmount:Number(o.total)};
  await api(owner,path,reconcile);await api(owner,path,reconcile);
  assert.equal((await api(pages[i],'commerce/orders/'+o.id)).status,'COMPLETED');
 }));
 const id=orders[0].id;
 for(const index of [1,2]){
  const variantId=skus[index].variantId;
  const request={orderId:id,reason:'Trả từng đợt',lines:[{variantId,quantity:1}]};
  const ret=await api(pages[0],'commerce/returns',request);
  const path='returns/'+ret.id+'/action';
  await manage(path,{action:'APPROVE',note:'Duyệt'});
  const receive={action:'RECEIVE',note:'Kiểm nhận',lines:[{variantId,received:1,restocked:index===1?1:0}]};
  await manage(path,receive);await manage(path,receive,409);
  const refund={action:'REFUND',note:'Có phiếu',amount:skus[index].price,key:randomUUID(),reference:'REF-'+index};
  await manage(path,{...refund,amount:Number(orders[0].total)+1},409);
  await manage(path,refund);await manage(path,refund);
  await api(pages[0],'commerce/returns',request,409);
 }
 const closing=await balances();
 assert.deepEqual(closing,opening.map(([physical],i)=>[physical-(i===1?0:1),0]));
 const customer=pages[0];
 const prior=await api(customer,'commerce/cart');
 assert.equal(prior.lines.length,0);
 const rev=(await basket(a,read('SHOP'))).revision;
 const full=await basket(a,save('SHOP',staff.boundary,rev));
 assert.equal(full.items.length,40);
 const offer=await basket(a,{action:'offer',lane:'SHOP',buyer:buyers[0].id,revision:full.revision});
 const large=await api(customer,'integration/basket',{ticket:offer.ticket,version:prior.version,consent:true});
 assert.equal(large.lines.length,40);
 assert.equal(large.subtotal,400820);
 const addr=await api(customer,'commerce/addresses',{recipient:'Mẫu giới hạn',phone:'0900000000',street:'Địa chỉ mẫu',ward:'Phường Mẫu',city:'Thành phố Mẫu'});
 const options={addressId:addr.id,payment:'COD',delivery:'MANUAL'};
 const quote=await api(customer,'commerce/quotes',options);
 assert.equal(quote.cart.lines.length,40);
 assert.equal(quote.total,large.subtotal+quote.fee);
 const {mode,...settings}=await api(customer,'commerce/settings');
 assert.equal(mode,'MOCK_LOCAL');
 const configure=fee=>manage('settings',{...settings,manualFee:fee},200,'PUT');
 await configure(quote.fee+1000);
 const stale=await api(customer,'commerce/checkout',{quoteId:quote.id,key:randomUUID()},409);
 assert.equal(stale.code,'QUOTE_CHANGED');
 const fresh=await api(customer,'commerce/quotes',options);
 assert.equal(fresh.total,quote.total+1000);assert.equal(fresh.cart.lines.length,40);
 await configure(quote.fee);
 for(const line of large.lines)await api(customer,'commerce/cart',{variantId:line.id,quantity:0,mode:'set'},200,'PUT');
 assert.equal((await api(customer,'commerce/cart')).lines.length,0);
 mark('quoteBoundary',{mapped:40,subtotal:large.subtotal,old:quote.total,replaced:fresh.total,stale:stale.code,orders:0});
 mark('committedSales',{parallel:2,lines:4,held:4,payments:['COD','VNPAY_MOCK'],shipments:['MANUAL','GHN_MOCK'],latePayment:409,refunds:2,restocked:1,damaged:1,closing});
}
