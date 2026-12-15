// Only mounted by the transaction-scoped rehearsal. The SPA is unmodified.
// No public port, permanent accounts, assistant text or product recommendations are seeded.
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {realpathSync,mkdtempSync} from 'node:fs';
import {once} from 'node:events';
import {chromium,expect} from '@playwright/test';
import assert from 'node:assert/strict';

export async function chatDrill({lab,db,first,buyer,actors,order,snapshot,p,v,item,variantId,id,sandbox,app,mark}){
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
   if(req.method==='GET'){
    if(path==='/health')return res.json({shopId:id,shopName:snapshot.brand,aiConfigured:true,setupRequired:false});
    if(path==='/me')return res.json(null);
    if(path==='/sales/config')return res.json({configured:true,enabled:true,retentionDays:30});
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
    const start=performance.now();
    res.set('Content-Type','text/event-stream; charset=utf-8');
    const emit=(type,data)=>res.write('event: '+type+'\ndata: '+JSON.stringify(data)+'\n\n');
    if(human){
     const current=await sendMessage(db,buyer,thread.id,{text:req.body.text,key:req.body.requestId,human:false},randomUUID());
     assert.equal(current.state,'HUMAN');
     emit('handoff',{});emit('done',{});return res.end();
    }
    emit('tool',{state:'running'});
    const reply=await gateway(req.body.text,req.body.requestId);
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
  browser=await chromium.launch({channel:'msedge',args:['--no-proxy-server']});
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
  await page.screenshot({path:join(out,'sales.png')});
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
  mark('fashionChat',{runs,latencies,waiting,handoff:end.state,actor:'STAFF',followUpWithoutBot:true,cart:1,images:out.split(/[\\/]/).at(-1),requests:trace.length});
 }catch(err){console.error('Chat trace',trace.slice(-8),runs);throw err}
 finally{if(browser)await browser.close();http.closeAllConnections();http.close()}
}
