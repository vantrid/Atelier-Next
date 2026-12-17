// Test-only gateway and browser drill. One guest, one SKU, one COD order.
// The active link and normal Fashion database are never passed to this adapter.
import {createServer} from 'node:http';
import {createHmac,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pathToFileURL} from 'node:url';
import {cpSync,realpathSync,mkdirSync} from 'node:fs';
import {DatabaseSync,backup} from 'node:sqlite';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {fork} from 'node:child_process';
import {Client} from 'pg';
import {chromium,expect} from '@playwright/test';
import assert from 'node:assert/strict';
import environment from '../../scripts/integration/environment.mjs';
import {visible,pause} from './walkthrough.mjs';

export async function prepareSource({lab,database,p,v,mark}){
 const root=fileURLToPath(new URL('../../.atelier/integration-lab/gate47',import.meta.url));
 assert.equal(realpathSync(root),root);
 assert.equal(realpathSync(lab),resolve(root,'../m2/.atelier/integration-lab'));
 assert.match(database,/^atelier_restore_[a-f0-9]{12}$/);
 const cold=join(root,'cold/fashion/work/bridge/shop.sqlite');
 assert.equal(realpathSync(cold),cold);
 const folder=join(root,database+'-checkout');
 mkdirSync(folder);
 const cwd=join(folder,'integration-lab/fashion');
 mkdirSync(join(cwd,'work/bridge'),{recursive:true});
 const file=join(cwd,'work/bridge/shop.sqlite');
 const origin=new DatabaseSync(cold,{readOnly:true});
 try{
  assert.equal(origin.prepare('SELECT locked FROM lab_writer').get().locked,0);
  const local=origin.prepare('SELECT price,variants FROM products WHERE id=? AND active=1').get(p.id);
  assert.equal(local.price,p.price);
  assert.equal(JSON.parse(local.variants).find(x=>x.id===v.id).stock,v.stock);
  await backup(origin,file);
 }finally{origin.close()}
 for(const part of ['dist','public'])cpSync(join(lab,'fashion',part),join(cwd,part),{recursive:true});
 const {freezeCommerceCopy}=await import(pathToFileURL(join(lab,'fashion/server/commerce-lab.mjs')));
 const source=new DatabaseSync(file);
 let history;
 try{
  source.function('lab_applying',()=>0);
  const {migrate}=await import(pathToFileURL(join(lab,'fashion/server/database/migrations.mjs')));
  migrate(source);
  assert.equal(source.prepare('SELECT max(version) v FROM schema_migrations').get().v,18);
  if(process.argv.includes('--history')){
   const {prepareHistory}=await import('./unified-history.mjs');
   history=await prepareHistory({lab,folder,source,scope:database,excluded:p.id,mark});
  }
  const tables=freezeCommerceCopy(source,database,history?.digest,history?.publicKey);
  assert.equal(source.prepare("SELECT count(*) n FROM sqlite_schema WHERE type='trigger' AND name GLOB 'fence_*'").get().n,3*tables);
  assert.throws(()=>source.exec('UPDATE products SET price=price'),/Commerce frozen/);
  assert.throws(()=>source.exec("UPDATE lab_transfer SET state='RETURNED'"),/lab_reverse_scope/);
  mark('sourceFence',{tables,scope:database,opening:v.stock,blocked:true});
 }finally{source.close()}
 return {file,cwd,folder,history};
}

export async function runCheckout({lab,database,conn,tenant,buyer,variantId,p,v,actions,staff,mark,finish,source,reprice}){
 assert.equal(conn.user,'atelier_app');assert.equal(conn.host,'127.0.0.1');assert.equal(conn.port,55480);
 const {file,cwd,folder}=source;
 const key=randomBytes(32).toString('hex');
 const mac=raw=>createHmac('sha256',key).update(raw).digest('hex');
 // Persist replay protection separately from the guest's transactional database.
 const journal=join(folder,'transport.sqlite');
 const seen=new DatabaseSync(journal);
 seen.exec('CREATE TABLE receipts(scope TEXT NOT NULL,nonce TEXT NOT NULL,PRIMARY KEY(scope,nonce))');
 const claim=seen.prepare('INSERT INTO receipts VALUES(?,?) ON CONFLICT DO NOTHING');
 let principal,orderKey,quoteId,charged,frozen=false,beforeCommit=true,afterCommit=true;
 const metrics={quotes:0,commits:0,lostResponse:0,recovered:0,reviewReasons:[]};
 const amounts=[];
 let unexpected;
 const command=async(subject,action,body)=>{
  assert(frozen);
  const db=new Client({...conn,database});
  await db.connect();
  const q=async(s,a)=>(await db.query(s,a)).rows;
  try{
   await q('BEGIN');
   await q("SELECT set_config('atelier.tenant_id',$1,true)",[tenant]);
   if(action==='basket'&&staff.buyers){
    const {guestBasket}=await import(pathToFileURL(join(lab,'next/apps/api/dist/integration/baskets.js')));
    const result=await guestBasket(db,database,subject,body);
    await q('COMMIT');return result;
   }
   const [row]=await q("SELECT v.price,p.version,v.on_hand-v.reserved AS available FROM variants v JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id WHERE v.id=$1 AND p.status='PUBLISHED'",[variantId]);
   assert(row);
   const line={productId:p.id,variantId:v.id,quantity:1,name:p.name,image:p.album[0].file.url,
    thumbnail:p.album[0].thumbnail.url,color:v.color,size:v.size,price:Number(row.price)};
   if(action==='catalog'){
    amounts.push(row.available);
    return {id:p.id,name:p.name,description:p.description,category:p.category,sku:p.sku,price:line.price,
     image:line.image,active:true,revision:p.revision+row.version-1,variants:[{...v,stock:row.available}],
     images:p.album.map((a,i)=>({id:a.file.sha,url:a.file.url,thumbnail:a.thumbnail.url,cover:i===0,alt:a.alt,color:a.color}))};
   }
   assert(/^[0-9a-f]{64}$/.test(subject));
   if(principal&&principal!==subject)throw Error('SUBJECT');
   if(action==='quote'){
    assert.equal(body.items?.length,1);
    assert.equal(body.items[0].productId,p.id);assert.equal(body.items[0].variantId,v.id);
    assert.equal(body.items[0].quantity,1);
    assert(!orderKey&&!charged);
    principal=subject;
    const addr=await actions.saveAddress(db,buyer,{recipient:'Khách thử',phone:'0900000000',street:'Địa chỉ giao thử nghiệm',ward:'Phường Mẫu',city:'Thành phố Mẫu'});
    await actions.updateCart(db,buyer,{variantId,quantity:1,mode:'set'});
    const quote=await actions.createQuote(db,buyer,{addressId:addr.id,payment:'COD',delivery:'MANUAL'});
    if(metrics.quotes===1){
     // Represent an already expired quote arriving late. Never update an immutable quote.
     const [late]=await q(`INSERT INTO checkout_quotes(tenant_id,buyer_id,cart_revision,payload,created_at,expires_at)
       SELECT tenant_id,buyer_id,cart_revision,payload,now()-interval '11 minutes',now()-interval '1 minute'
       FROM checkout_quotes WHERE buyer_id=$1 AND id=$2 AND expires_at>now()
       RETURNING id,expires_at AS "expiresAt"`,[buyer,quote.id]);
     assert(late);
     quote.id=late.id;
     quote.expiresAt=late.expiresAt;
    }
    quoteId=quote.id;
    assert.equal(quote.total,line.price+quote.fee);
    await q('COMMIT');metrics.quotes++;
    return {id:quoteId,token:mac(subject+quoteId),expires:quote.expiresAt,shippingFee:quote.fee,items:[line],subtotal:line.price,total:quote.total};
   }
   if(action==='history'&&!principal)return [];
   assert.equal(subject,principal);
   if(action==='history'){
    // Read the committed snapshot, even if the live catalog or address has since changed.
    return await q(`SELECT o.id,o.status,o.total,o.placed_at AS created,
      concat_ws(', ',o.address->>'street',o.address->>'ward',o.address->>'city') AS address,
      p.captured,p.refunded,s.status AS shipment,s.tracking,s.provider,s.updated_at AS updated,
      (SELECT jsonb_agg(jsonb_build_object('name',l.snapshot->>'name','quantity',l.quantity,
        'price',l.unit_price,'size',l.snapshot#>>'{options,size}','color',l.snapshot#>>'{options,mau}')
        ORDER BY l.variant_id) FROM order_lines l WHERE l.tenant_id=o.tenant_id AND l.order_id=o.id) AS items
      FROM orders o JOIN order_payments p ON o.tenant_id=p.tenant_id AND o.id=p.order_id
      LEFT JOIN shipments s ON o.tenant_id=s.tenant_id AND o.id=s.order_id
      WHERE o.buyer_id=$1 AND o.request_key=$2`,[buyer,orderKey]);
   }
   if(action==='lookup'){
    assert.equal(body.key,orderKey);
    if(!charged){
     assert.equal((await q("SELECT id FROM orders WHERE buyer_id=$1 AND request_key=$2",[buyer,orderKey])).length,0);
     metrics.missingBeforeRetry=true;
     throw Error('NO_COMMIT');
    }
    const result=await actions.recoverOrder(db,buyer,body.key);
    metrics.recovered++;
    return {id:result.id,total:Number(result.total)};
   }
   assert.equal(action,'order');
   assert.equal(body.confirmed,true);
   assert.equal(body.quoteId,quoteId);assert.equal(body.quoteToken,mac(subject+quoteId));
   assert.equal(body.items?.length,1);assert.equal(body.items[0].variantId,v.id);
   assert.equal(body.items[0].productId,p.id);
   if(body.items[0].quantity!==1&&orderKey&&body.idempotencyKey===orderKey)throw Error('REPLAY_CONFLICT');
   assert.equal(body.items[0].quantity,1);
   assert.equal(body.name,'Khách thử');assert.equal(body.phone,'0900000000');assert.equal(body.address,'Địa chỉ giao thử nghiệm');
   assert.match(body.idempotencyKey,/^[0-9a-f-]{36}$/);
   if(orderKey)assert.equal(body.idempotencyKey,orderKey);
   const result=await actions.checkout(db,buyer,{quoteId,key:body.idempotencyKey});
   orderKey=body.idempotencyKey;
   if(beforeCommit){
    beforeCommit=false;
    await q('ROLLBACK');metrics.rolledBackBeforeCommit=true;
    return null;
   }
   assert(metrics.missingBeforeRetry);
   await q('COMMIT');
   if(charged)assert.equal(charged.id,result.id);
   else {metrics.commits++;charged=result}
   return {id:result.id,total:Number(result.total)};
  }finally{await db.end()}
 };
 const gateway=createServer(async(req,res)=>{
  if(req.method!=='POST'||req.url!=='/internal/fixture/v1'||req.headers.origin){res.writeHead(403).end();return}
  const chunks=[];
  let length=0;
  for await(const part of req){length+=part.length;if(length>16384){res.writeHead(413).end();return}chunks.push(part)}
  const raw=Buffer.concat(chunks);
  const sig=req.headers['x-proof']||'';
  const expected=mac(Buffer.concat([Buffer.from('POST /internal/fixture/v1\n'),raw]));
  if(typeof sig!=='string'||!/^[a-f0-9]{64}$/.test(sig)||!timingSafeEqual(Buffer.from(sig),Buffer.from(expected))){res.writeHead(403).end();return}
  let msg;
  try{msg=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))}
  catch{res.writeHead(400).end();return}
  if(msg?.scope!==database||!Number.isSafeInteger(msg.time)||Math.abs(Date.now()-msg.time)>15000||
    typeof msg.nonce!=='string'||!/^[0-9a-f-]{36}$/.test(msg.nonce)||!['catalog','order','history','quote','lookup',...(staff.buyers?['basket']:[])].includes(msg.action)){
   res.writeHead(403).end();return;
  }
  try{if(claim.run(database,msg.nonce).changes!==1){res.writeHead(403).end();return}}
  catch{res.writeHead(503).end();return}
  let code=200,data;
  try{
   data=await command(msg.subject,msg.action,msg.input);
   if(msg.action==='order'&&data===null){res.destroy();return}
   if(msg.action==='order'&&afterCommit){
    afterCommit=false;
    metrics.lostResponse++;
    res.destroy();return;
   }
  }catch(e){
   code=e.message==='SUBJECT'?403:e.message==='NO_COMMIT'?404:409;
   if(['QUOTE_CHANGED','OUT_OF_STOCK','QUOTE_EXPIRED'].includes(e.code)){
    metrics.reviewReasons.push(e.code);
    data={error:'Giá hoặc số lượng đã đổi. Hãy xem lại báo giá.',code:'REVIEW_REQUIRED'};
   }
   else if(msg.action==='basket'&&[400,403,409].includes(e.status)){code=e.status;data={error:e.message,code:e.code}}
   else if(e.message==='REPLAY_CONFLICT')data={error:'Khóa đã được dùng cho nội dung khác.',code:'REPLAY_CONFLICT'};
   else if(code===403||code===404)data={error:'Fixture conflict'};
   else{
    unexpected??=e;
    code=500;data={error:'Unexpected fixture failure'};
   }
   if(code===409)console.log('DRILL',msg.action,e.code||data.code,e.stack?.split('\n').find(s=>s.includes('checkout-browser'))?.trim());
  }
  const payload=JSON.stringify(data);
  res.writeHead(code,{'x-proof':mac(msg.nonce+'\n'+code+'\n'+payload),'content-type':'application/json'}).end(payload);
 });
 gateway.listen(0,'127.0.0.1');await once(gateway,'listening');
 const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');
 const port=probe.address().port;await new Promise(done=>probe.close(done));
 const base='http://127.0.0.1:'+port;
 const proc=fork(join(lab,'fashion/server/index.mjs'),[],{cwd,windowsHide:true,silent:true,env:{...environment(),HOST:'127.0.0.1',PORT:String(port),
  ...(source.history?{ATELIER_DRILL_HISTORY:source.history.digest,ATELIER_DRILL_ISSUER:source.history.publicKey.export({format:'pem',type:'spki'})}:{}),
  ...(staff.buyers?{ATELIER_DRILL_CLUSTER:'1'}:{}),
  NODE_ENV:'test',AI_TEST_PROVIDER:'fixture',DB_PATH:file,ATELIER_DRILL_SCOPE:database,ATELIER_DRILL_PORT:String(gateway.address().port),ATELIER_DRILL_SECRET:key}});
 proc.on('message',m=>{if(m.type==='frozen'&&m.scope===database)frozen=true});
 const closed=once(proc,'exit');
 let browser;

 try{
  let ready=false;
  for(let i=0;i<80&&!ready;i++){
   if(proc.exitCode!==null)throw Error('Fixture server exited '+proc.exitCode);
   try{ready=(await fetch(base+'/api/health')).ok}catch{await delay(250)}
  }
  assert(ready&&frozen);
  // Claim in another process, exit, then send the signed read to this gateway.
  const nonce=randomUUID();
  const other=fork(join(import.meta.dirname,'nonce-writer.mjs'),[database,nonce],{cwd:folder,windowsHide:true,env:environment()});
  assert.equal((await once(other,'exit'))[0],0);
  const packet={scope:database,nonce,time:Date.now(),action:'catalog',input:{},subject:'public'};
  const test=async(data,signature)=>{
   const body=JSON.stringify(data);
   const result=await fetch('http://127.0.0.1:'+gateway.address().port+'/internal/fixture/v1',{
    method:'POST',body,redirect:'error',headers:{'x-proof':signature??mac('POST /internal/fixture/v1\n'+body)}});
   await result.arrayBuffer();return result.status;
  };
  assert.equal(await test(packet),403);
  const fresh={...packet,nonce:randomUUID()};
  assert.equal(await test(fresh,'0'.repeat(64)),403);
  assert.equal(await test({...fresh,scope:'other'}),403);
  assert.equal(await test({...fresh,time:Date.now()-30000}),403);
  assert.equal(await test({...fresh,time:null}),403);
  assert.deepEqual((await Promise.all([test(fresh),test(fresh)])).sort(),[200,403]);
  metrics.transport={afterExit:403,badSignature:403,wrongScope:403,expired:403,missingTime:403,concurrent:[200,403]};
  browser=await chromium.launch({channel:'msedge',headless:!visible,args:['--no-proxy-server']});
  const page=await browser.newPage();
  page.setDefaultTimeout(9000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.goto(base+'/my-orders');
  await expect(page.getByText('Phiên này chưa có đơn hàng',{exact:true})).toBeVisible();
  await page.goto(base+'/shop');
  await page.getByRole('button',{name:'Xem '+p.name,exact:true}).click();
  await page.getByRole('radio',{name:v.size+' · '+v.color,exact:true}).check();
  await page.getByRole('button',{name:'Thêm vào giỏ',exact:true}).click();
  await page.getByRole('link',{name:'Xem giỏ hàng',exact:true}).click();
  for(const [name,value] of Object.entries({name:'Khách thử',phone:'0900000000',address:'Địa chỉ giao thử nghiệm'}))
   await page.locator('[name="'+name+'"]').fill(value);
  await page.getByRole('button',{name:'Xem trước đơn COD'}).click();
  const submit=page.getByRole('button',{name:/Xác nhận đặt đơn COD/});
  await expect(submit).toBeVisible({timeout:9000});
  const product=async()=>(await (await page.request.get(base+'/api/products')).json())[0];
  const old=await product(),firstQuote=quoteId;
  await reprice();
  const conflictResponse=page.waitForResponse(r=>r.url()===base+'/api/orders');
  await submit.click();
  assert.equal((await conflictResponse).status(),409);
  assert.equal((await (await conflictResponse).json()).code,'REVIEW_REQUIRED');
  await expect(submit).toHaveCount(0);
  const current=await product();
  assert.equal(current.revision,old.revision+1);
  assert.equal(current.price,old.price-1000);
  const opening=current.variants[0].stock;
  assert.equal(opening,old.variants[0].stock+1);
  assert.equal(metrics.commits,0);
  for(const [name,value] of Object.entries({name:'Khách thử',phone:'0900000000',address:'Địa chỉ giao thử nghiệm'}))
   await page.locator('[name="'+name+'"]').fill(value);
  await page.getByRole('button',{name:'Xem trước đơn COD'}).click();
  await expect(submit).toBeVisible();
  assert.notEqual(quoteId,firstQuote);
  // The second response carries a late quote from the isolated restore.
  const expiredId=quoteId;
  const expired=page.waitForResponse(r=>r.url()===base+'/api/orders');
  await submit.click();
  assert.equal((await expired).status(),409);
  assert.equal((await (await expired).json()).code,'REVIEW_REQUIRED');
  await expect(submit).toHaveCount(0);
  assert.deepEqual(metrics.reviewReasons,['QUOTE_CHANGED','QUOTE_EXPIRED']);
  assert.equal(metrics.commits,0);
  assert.deepEqual(await (await page.request.get(base+'/api/guest/orders')).json(),[]);
  assert.equal((await product()).variants[0].stock,opening);
  for(const [name,value] of Object.entries({name:'Khách thử',phone:'0900000000',address:'Địa chỉ giao thử nghiệm'}))
   await page.locator('[name="'+name+'"]').fill(value);
  await page.getByRole('button',{name:'Xem trước đơn COD'}).click();
  await expect(submit).toBeVisible();
  assert.equal(new Set([firstQuote,expiredId,quoteId]).size,3);
  assert.equal(metrics.quotes,3);
  mark('requote',{price:[old.price,current.price],revision:[old.revision,current.revision],available:[amounts[0],opening],
   stale:409,staleCommits:metrics.commits,newQuote:true});
  await pause(page,'Xem báo giá COD. Để trình diễn tự gửi và tra cứu khi mất phản hồi.');
  const posted=page.waitForRequest(r=>r.url()===base+'/api/orders');
  const lost=page.waitForResponse(r=>r.url()===base+'/api/orders');
  await submit.click();
  const body=(await posted).postDataJSON();
  assert.equal((await lost).status(),503);
  await expect(page.getByText(/Chưa xác nhận kết quả/).first()).toBeVisible();
  const missing=page.waitForResponse(r=>r.url().includes('/api/checkout/requests/'));
  const second=page.waitForResponse(r=>r.url()===base+'/api/orders');
  await submit.click();
  assert.equal((await missing).status(),404);
  assert.equal((await second).status(),503);
  await expect(page.getByText(/Chưa xác nhận kết quả/).first()).toBeVisible();
  await submit.click();
  await expect(page.locator('.success-card')).toContainText(charged.id);
  assert.equal(metrics.recovered,1);
  const history=await page.request.get(base+'/api/guest/orders');
  assert.equal((await history.json())[0].id,charged.id);
  const stranger=await browser.newPage();
  assert.equal((await stranger.request.get(base+'/api/guest/orders')).status(),403);
  const headers={origin:base,'x-atelier-client':'1'};
  const duplicate=await Promise.all([1,2].map(()=>page.request.post(base+'/api/orders',{headers,data:body})));
  for(const r of duplicate){assert.equal(r.status(),200);assert.equal((await r.json()).id,charged.id)}
  const conflict=await page.request.post(base+'/api/orders',{headers,data:{...body,items:body.items.map(x=>({...x,quantity:2}))}});
  assert.equal(conflict.status(),409);
  assert.equal((await conflict.json()).code,'REPLAY_CONFLICT');
  metrics.conflictingReplay=409;
  const stock=(await (await page.request.get(base+'/api/products')).json())[0].variants[0].stock;
  assert.equal(stock,opening-1);
  assert.equal(metrics.commits,1);
  await page.screenshot({path:join(folder,'order.png')});
  await pause(page,'Đơn đã ghi một lần. Tiếp theo là giao, thu COD và nhận trả.');
  const {pack}=await import('./staff-sale.mjs');
  const tracking=id=>base+'/api/guest/orders/'+id+'/shipment';
  assert.equal((await stranger.request.get(tracking(charged.id))).status(),403);
  assert.equal((await page.request.get(tracking(randomUUID()))).status(),404);
  const views=[];
  const observe=async()=>{
   const historyResponse=page.waitForResponse(r=>r.url()===base+'/api/guest/orders');
   const shipmentResponse=page.waitForResponse(r=>r.url()===tracking(charged.id));
   await page.goto(base+'/my-orders');
   const result=await historyResponse;
   assert.equal(result.status(),200);
   const rows=await result.json(),[row]=rows;
   assert.equal(rows.length,1);assert.equal(row.id,charged.id);
   const card=page.locator('.orders-grid article');
   await expect(card).toHaveCount(1);
   await expect(card.getByRole('heading',{name:charged.id,exact:true})).toBeVisible();
   const labels={NEW:'Chờ xác nhận',CONFIRMED:'Đã xác nhận',PREPARING:'Đang chuẩn bị',PACKED:'Đã đóng gói',
    HANDED_OVER:'Đã bàn giao',IN_TRANSIT:'Đang giao',DELIVERED:'Đã giao',COMPLETED:'Hoàn tất'};
   assert(Object.hasOwn(labels,row.status));
   await expect(card.locator('.badge')).toHaveText(labels[row.status]);
   await expect(card).toContainText(p.name+' · '+v.size+'/'+v.color+' × 1');
   await expect(card).toContainText('Địa chỉ giao thử nghiệm, Phường Mẫu, Thành phố Mẫu');
   await expect(card.locator('strong')).toHaveText(new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(charged.total));
   const detail=await shipmentResponse;
   assert.equal(detail.status(),200);
   const shipping=await detail.json();
   assert.equal(shipping.state,({PACKED:'packed',HANDED_OVER:'dispatched',IN_TRANSIT:'dispatched',DELIVERED:'delivered',COMPLETED:'delivered'})[row.status]??'waiting');
   await expect(card.locator('.shipment-tracking')).toContainText({waiting:'Chờ đóng gói',packed:'Đã đóng gói',dispatched:'Đã bàn giao',delivered:'Đã giao'}[shipping.state]);
   if(row.shipment){
    await expect(card.locator('.shipment-tracking')).toContainText('FIXTURE001');
    const denied=await stranger.request.get(tracking(charged.id));
    assert.equal(denied.status(),403);
    assert(!(await denied.text()).includes('FIXTURE001'));
    await page.screenshot({path:join(folder,'guest-'+row.status+'.png')});
   }
   views.push({status:row.status,shipping:shipping.state});
   return rows;
  };
  assert.equal((await observe())[0].status,'NEW');
  await pack({browser,lab,folder,order:charged,staff,conn,database,observe,mark,store:base});
  await finish(charged,observe);
  const observed=await observe();
  assert.equal(observed.length,1);
  const [record]=observed;
  assert.equal(record.id,charged.id);assert.equal(record.status,'COMPLETED');
  assert.equal(record.shipment,'DELIVERED');
  assert.equal(Number(record.captured),Number(charged.total));
  assert.equal(Number(record.refunded),p.price);
  const returned=(await (await page.request.get(base+'/api/products')).json())[0].variants[0].stock;
  assert.equal(returned,opening);
  await page.screenshot({path:join(folder,'guest-tracking.png')});
  await pause(page,'Khách xem lại đơn đã giao, mã vận đơn và số tiền trên Fashion.');
  mark('myOrders',{views,wrongGuest:403,unknownOrder:404,tracking:true});
  mark('reflected',{id:record.id,status:record.status,total:record.total,shipment:record.shipment,captured:record.captured,refunded:record.refunded,available:returned});
  mark('browser',{...metrics,order:charged.id,initial:opening,available:stock,otherGuestDenied:true,replayed:2});
  return charged;
 }finally{
  await browser?.close();
  if(proc.exitCode===null)proc.kill();
  await closed;
  gateway.closeAllConnections();gateway.close();seen.close();
  if(unexpected)throw unexpected;
  const check=new DatabaseSync(file,{readOnly:true});
  try{
   assert.equal(check.prepare('SELECT count(*) n FROM orders').get().n,source.history?8:0);
   if(source.history){
    const {historyHash}=await import(pathToFileURL(join(lab,'fashion/server/lab-settlement.mjs')));
    assert.equal(historyHash(check,database,source.history.publicKey),source.history.digest);
   }
  }finally{check.close()}
 }
}
