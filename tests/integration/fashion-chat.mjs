// Only mounted by the transaction-scoped rehearsal. The SPA is unmodified.
// No public port, permanent accounts, assistant text or product recommendations are seeded.
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {realpathSync,mkdtempSync} from 'node:fs';
import {once} from 'node:events';
import {chromium,expect} from '@playwright/test';
import assert from 'node:assert/strict';
import {visible,pause} from './walkthrough.mjs';
import {messageInput} from '@atelier/contracts';

export async function chatDrill({lab,db,first,buyer,actors,order,snapshot,p,v,item,variantId,id,sandbox,app,mark,chatCart}){
 assert.equal(realpathSync(lab),resolve(import.meta.dirname,'../../.atelier/integration-lab/m2/.atelier/integration-lab'));
 assert.equal(process.env.ATELIER_AI_EGRESS,'disabled');
 assert.equal((await first('SELECT current_tenant() id')).id,id);
 const {startConversation,sendMessage,conversation}=await app('ai-platform/dialogues');
 const {claimAutomation,workClaimed}=await app('ai-platform/orchestrator');
 const {executeTool,AGENT_PROFILES}=await app('ai-platform/tools');
 const express=createRequire(join(lab,'fashion/package.json'))('express');
 const adapter=express(),dist=join(lab,'fashion/dist');
 const session=randomUUID(),cookie='fashion_chat_test='+session;
 const out=mkdtempSync(join(lab,'chat-'));
 const trace=[],runs=[],latencies=[];
 let thread,origin,browser,human=false;
 const replies=new Map();
 let streams=0;
 const card=async()=>{
  const args={db,actor:buyer,allowed:AGENT_PROFILES.SHOPPING.tools};
  const quote=await executeTool('catalog.price',args,{variantId});
  const row=await first("SELECT p.id,p.name,p.description,p.price,v.on_hand-v.reserved AS available FROM products p JOIN variants v ON v.tenant_id=p.tenant_id AND v.product_id=p.id WHERE p.status='PUBLISHED' AND v.id=$1 AND p.tenant_id=current_tenant()",[variantId]);
  assert.equal(row.id,item.id);
  assert.equal(quote.price,row.price);
  return {id:p.id,name:row.name,description:row.description,sku:p.sku,price:row.price,active:true,revision:p.revision,
   category:p.category,image:p.album[0].file.url,variants:[{...v,stock:row.available}],
   images:p.album.map((x,i)=>({id:x.file.sha,url:x.file.url,thumbnail:x.thumbnail.url,alt:x.alt,color:x.color,position:i,cover:i===0}))};
 };
 const view=()=>({id:thread.id,title:'Hội thoại thử',human});
 const gateway=async(text,key)=>{
  assert.equal((await first('SELECT current_tenant() id')).id,id);
  const request=randomUUID();
  await sendMessage(db,buyer,thread.id,{text,key,human:false},request);
  for(let i=0;i<8;i++){
   const job=await claimAutomation(db);
   if(!job)break;
   await workClaimed(sandbox,id,job);
  }
  const r=await first('SELECT state,tool_calls,step,input FROM ai_runs WHERE request_id=$1 AND conversation_id=$2',[request,thread.id]);
  const latest=await first("SELECT body,resources FROM ai_messages WHERE conversation_id=$1 AND role='AI' ORDER BY seq DESC LIMIT 1",[thread.id]);
  assert.equal(r.state,'COMPLETED');
  assert(r.tool_calls>0&&latest.body);
  const refs=latest.resources.products??[];
  const cards=refs.some(x=>x.variantId===variantId)?[await card()]:[];
  runs.push({agent:r.input.agent,calls:r.tool_calls,step:r.step,state:r.state,cards:cards.length,replyHash:createHash('sha256').update(latest.body).digest('hex')});
  return {text:latest.body,cards};
 };
 adapter.use((req,res,next)=>{
  if(req.get('host')!==new URL(origin).host)return res.sendStatus(403);
  if(req.method!=='GET'&&(req.get('origin')!==origin||req.get('x-atelier-client')!=='1'))return res.sendStatus(403);
  res.set('Cache-Control','no-store');
  if(!req.headers.cookie?.split('; ').includes(cookie))return res.sendStatus(403);
  next();
 });
 adapter.use(express.json({limit:'12kb'}));
 adapter.use('/api',async(req,res)=>{
  const path=req.path;
  try{
   if(chatCart&&thread&&!human&&req.method==='POST'&&['prepare','confirm'].some(a=>path==='/sales/conversations/'+thread.id+'/'+a+'-order')){
    const checkout=path.endsWith('/prepare-order')?'prepare':'confirm';
    const result=await chatCart({checkout,conversation:thread.id,body:req.body});
    return res.json(result);
   }
   if(chatCart&&thread&&path==='/sales/conversations/'+thread.id+'/cart'&&['GET','PUT'].includes(req.method)){
    const input=req.method==='GET'?{action:'read'}:{action:'save',revision:req.body.revision,items:req.body.items};
    const cart=await chatCart({...input,lane:'CHAT'});
    return res.json({...cart,valid:true,errors:[]});
   }
   if(req.method==='GET'){
    if(path==='/health')return res.json({shopId:id,shopName:snapshot.brand,aiConfigured:true,setupRequired:false});
    if(path==='/me')return res.json(null);
    if(path==='/sales/config')return res.json({configured:true,enabled:true,retentionDays:30,orderEnabled:!!chatCart});
    if(path==='/products')return res.json([await card()]);
    if(path==='/products/page')return res.json({items:[await card()],page:1,pageSize:20,total:1,totalPages:1});
    if(path==='/sales/catalog/'+p.id)return res.json(await card());
    if(path==='/sales/conversations')return res.json(thread?[view()]:[]);
    if(thread&&path==='/sales/conversations/'+thread.id+'/cart')return res.json({items:[],valid:true,revision:0,errors:[]});
    if(thread&&path==='/sales/conversations/'+thread.id){
     const current=await conversation(db,buyer,thread.id);
     return res.json({conversation:view(),messages:current.messages.map(m=>({id:String(m.seq),content:m.body,role:m.role==='AI'?'assistant':m.role==='CUSTOMER'?'user':'human',status:'complete'}))});
    }
   }
   if(req.method==='POST'&&path==='/sales/conversations'&&!thread){
    thread=await startConversation(db,buyer,{orderId:order.id},randomUUID());
    return res.json(view());
   }
   if(thread&&req.method==='POST'&&path==='/sales/conversations/'+thread.id+'/handoff'){
    await sendMessage(db,buyer,thread.id,{key:randomUUID(),text:'Nhờ nhân viên',human:true},randomUUID());
    human=true;return res.json(view());
   }
   if(thread&&req.method==='POST'&&path==='/sales/chat'&&req.body.conversationId===thread.id){
    const input=messageInput.safeParse({text:req.body.text,key:req.body.requestId});
    if(!input.success)return res.sendStatus(400);
    const {text,key}=input.data;
    const id=thread.id+'/'+key;
    const prior=replies.get(id);
    if(prior&&prior.text!==text)return res.sendStatus(409);
    if(streams>=2||(!prior&&replies.size>=30))return res.sendStatus(429);
    streams++;
    res.once('close',()=>{streams--});
    const start=performance.now();
    res.set('Content-Type','text/event-stream; charset=utf-8');
    const emit=(type,data)=>res.write('event: '+type+'\ndata: '+JSON.stringify(data)+'\n\n');
    if(human){
     const current=await sendMessage(db,buyer,thread.id,{text,key,human:false},randomUUID());
     assert.equal(current.state,'HUMAN');
     emit('handoff',{});emit('done',{});return res.end();
    }
    emit('tool',{state:'running'});
    // One read-only assistant turn per request key even if the stream breaks.
    // Retain a rejected promise too. Never dispatch a second ambiguous turn.
    if(!prior)replies.set(id,{text,result:gateway(text,key)});
    const reply=await replies.get(id).result;
    if(res.destroyed)return;
    if(human){emit('handoff',{});emit('done',{});return res.end()}
    emit('delta',{text:reply.text});
    if(reply.cards.length)emit('cards',{cards:reply.cards});
    emit('done',{});
    latencies.push(Math.round(performance.now()-start));
    return res.end();
   }
   return res.status(404).json({error:'Outside rehearsal'});
  }catch(err){
   console.error('Chat fixture',err.code??err.name,err.stack?.split('\n').find(l=>l.includes('fashion-chat.mjs')));
   if(res.headersSent)return res.end();
   return res.status(409).json({error:'Fixture failed'});
  }
 });
 adapter.use(express.static(dist,{index:false}));
 adapter.get('/shop',(req,res)=>res.sendFile('index.html',{root:dist}));
 const http=adapter.listen(0,'127.0.0.1');
 await once(http,'listening');
 origin='http://127.0.0.1:'+http.address().port;
 try{
  browser=await chromium.launch({channel:'msedge',headless:!visible,args:['--no-proxy-server']});
  const page=await browser.newPage({baseURL:origin});
  page.setDefaultTimeout(11000);
  await page.context().addCookies([{name:'fashion_chat_test',value:session,url:origin,httpOnly:true,sameSite:'Strict'}]);
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  page.on('response',r=>{if(r.url().startsWith(origin+'/api/'))trace.push([new URL(r.url()).pathname,r.status()])});
  assert.equal((await fetch(origin+'/api/sales/conversations')).status,403);
  await page.goto('/shop');
  await page.getByRole('button',{name:'Mở tư vấn mua sắm'}).click();
  const input=page.locator('#sales-input');
  const ask=async text=>{
   const done=page.waitForResponse(r=>r.url()===origin+'/api/sales/chat');
   await input.fill(text);await input.press('Enter');
   const response=await done;
   assert(response.headers()['content-type'].includes('text/event-stream'));
   assert((await response.text()).includes('event: done'));
   await expect(page.locator('.sales-dialog .message.assistant').last()).toBeVisible();
  };
  await ask('Tôi muốn tìm áo còn hàng dưới 800.000 đồng.');
  const tile=page.locator('.sales-product').first();
  await expect(tile).toContainText(p.name);
  await tile.locator('select').selectOption(v.id);
  await tile.getByRole('button',{name:'Thêm vào giỏ'}).click();
  await expect(page.locator('.sales-dialog')).toContainText('Giỏ hàng (1)');
  if(chatCart){
   const panel=page.locator('.sales-dialog details').filter({hasText:'Cập nhật giỏ cho tư vấn'});
   if(!(await panel.evaluate(x=>x.open)))await panel.locator('summary').click();
   const sync=async(method,label)=>{
    const response=page.waitForResponse(r=>r.url().endsWith('/'+thread.id+'/cart')&&r.request().method()===method);
    await panel.getByRole('button',{name:label}).click();
    const r=await response;assert.equal(r.status(),200);return r.json();
   };
   const saved=await sync('PUT','Cập nhật giỏ cho tư vấn');
   assert.deepEqual(saved.items,[{productId:p.id,variantId:v.id,quantity:1}]);
   assert.equal(saved.revision,1);
   assert.deepEqual(await sync('GET','Tải giỏ tư vấn mới nhất'),saved);
   assert.deepEqual((await chatCart({action:'read',lane:'SHOP'})).items,[]);
   mark('chatCart',{revision:1,committed:true,reopened:true,separate:true});
  }
  await page.screenshot({path:join(out,'sales.png')});
  await pause(page,'Xem thẻ sản phẩm và giỏ. Đợi bàn giao trước khi gửi thêm.');
  if(chatCart){
   const dialog=page.locator('.sales-dialog');
   await dialog.getByRole('button',{name:'Chuẩn bị đơn COD'}).click();
   await dialog.getByLabel('Họ tên nhận hàng').fill('Khách thử');
   await dialog.getByLabel('Điện thoại nhận hàng').fill('0900000000');
   await dialog.getByLabel('Địa chỉ giao hàng').fill('Địa chỉ thử');
   const preparing=page.waitForResponse(r=>r.url().endsWith('/prepare-order'));
   await dialog.getByRole('button',{name:'Xem trước đơn COD'}).click();
   const review=await preparing;assert.equal(review.status(),200);
   const draft=await review.json();
   assert.equal(draft.total,draft.shippingFee+p.price);
   const url=origin+'/api/sales/conversations/'+thread.id+'/confirm-order';
   const send=data=>page.request.post(url,{headers:{origin,'x-atelier-client':'1'},data});
   const confirm={draftId:draft.id,token:draft.token,confirmed:true};
   assert.equal((await send({...confirm,confirmed:false})).status(),409);
   assert.equal((await send({...confirm,token:'0'.repeat(64)})).status(),409);
   const count=async()=>Number((await first('SELECT count(*) n FROM orders WHERE quote_id=$1',[draft.id])).n);
   assert.equal(await count(),0);
   await pause(page,'Xem báo giá COD từ giỏ tư vấn. Để trình diễn xác nhận bằng nút của khách.');
   const confirming=page.waitForResponse(r=>r.url()===url);
   await dialog.getByRole('button',{name:/Xác nhận đặt đơn COD/}).click();
   const response=await confirming;assert.equal(response.status(),200);
   const receipt=await response.json();
   await expect(dialog).toContainText(receipt.id);
   assert.equal(receipt.total,draft.total);assert.equal(receipt.status,'NEW');
   assert.deepEqual(await (await send(confirm)).json(),receipt);
   assert.equal(await count(),1);
   assert.deepEqual((await chatCart({action:'read',lane:'CHAT'})).items,[]);
   await page.screenshot({path:join(out,'chat-checkout.png')});
   mark('chatCheckout',{quote:draft.id,order:receipt.id,total:receipt.total,explicit:true,replayed:0,missingConsent:409,wrongToken:409});
   await dialog.getByRole('button',{name:'Quay lại tư vấn'}).click();
  }
  await ask('Chính sách đổi trả của cửa hàng là gì?');
  assert.deepEqual(runs.map(x=>x.agent),['SHOPPING','SUPPORT']);
  await page.getByRole('button',{name:'Nhờ nhân viên'}).click();
  await expect(page.locator('.sales-dialog')).toContainText('Đã chuyển cho nhân viên');
  const waiting=await first("SELECT state,expires_at=now()+interval '30 days' AS ttl FROM ai_conversations WHERE id=$1",[thread.id]);
  assert.equal(waiting.state,'WAITING');assert(waiting.ttl);
  await (await import('./portal.mjs')).portalDrill({lab,db,first,actors,id,app,mark,thread});
  await expect(page.locator('.sales-dialog')).toContainText('Đã tiếp nhận yêu cầu thử',{timeout:15500});
  const follow='Cảm ơn nhân viên, kiểm tra giúp tôi đơn trên.';
  const posted=page.waitForResponse(r=>r.url()===origin+'/api/sales/chat');
  await input.fill(follow);await input.press('Enter');
  assert((await (await posted).text()).includes('event: handoff'));
  const last=await first('SELECT role,body FROM ai_messages WHERE conversation_id=$1 ORDER BY seq DESC LIMIT 1',[thread.id]);
  assert.equal(last.role,'CUSTOMER');assert.equal(last.body,follow);
  await page.screenshot({path:join(out,'human.png')});
  const end=await first('SELECT state FROM ai_conversations WHERE id=$1',[thread.id]);
  assert.equal(end.state,'HUMAN');
  assert.equal((await first('SELECT count(*) n FROM ai_runs WHERE conversation_id=$1',[thread.id])).n,'2');
  await pause(page,'Có thể gửi thêm tin cho nhân viên. Bot đã dừng.');
  mark('fashionChat',{runs:[...runs],latencies:[...latencies],waiting,handoff:end.state,actor:'STAFF',followUpWithoutBot:true,cart:1,images:out.split(/[\\/]/).at(-1),requests:trace.length});
  await browser.close();browser=null;
  // Separate buyer thread. No previous message or bot output may cross over.
  const handled=thread.id;
  thread=await startConversation(db,buyer,{orderId:null},randomUUID());
  assert.notEqual(thread.id,handled);
  human=false;
  const payload={conversationId:thread.id,requestId:randomUUID(),text:'Tôi muốn tìm áo còn hàng dưới 800.000 đồng.'};
  const retry=(data=payload,from=origin)=>fetch(origin+'/api/sales/chat',{method:'POST',redirect:'error',
   headers:{cookie,origin:from,'x-atelier-client':'1','content-type':'application/json'},body:JSON.stringify(data)});
  assert.equal((await retry(payload,'http://other.invalid')).status,403);
  assert.equal((await retry({...payload,text:'x'.repeat(1001)})).status,400);
  const interrupted=await retry();
  const reader=interrupted.body.getReader();
  assert.match(new TextDecoder().decode((await reader.read()).value),/event: tool/);
  await reader.cancel();
  const replay=await retry();
  assert.equal(replay.status,200);
  const body=await replay.text();
  for(const event of ['delta','cards','done'])assert(body.includes('event: '+event));
  assert.equal((await retry({...payload,text:'Khác'})).status,409);
  const saved=await conversation(db,buyer,thread.id);
  assert.deepEqual(saved.messages.map(m=>m.role),['CUSTOMER','AI']);
  assert.equal((await first('SELECT count(*) n FROM ai_runs WHERE conversation_id=$1',[thread.id])).n,'1');
  assert.equal((await first('SELECT count(*) n FROM ai_runs WHERE conversation_id=$1',[handled])).n,'2');
  mark('streamRecovery',{afterTool:true,sameKeyRuns:1,conflict:409,origin:403,oversize:400,isolatedThreads:2});
 }catch(err){console.error('Chat trace',trace.slice(-8),runs);throw err}
 finally{if(browser)await browser.close();http.closeAllConnections();http.close()}
}
