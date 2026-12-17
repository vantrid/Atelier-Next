// Mount the shop's actual forms on loopback against its controller in the rehearsal transaction.
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {realpathSync,mkdtempSync,writeFileSync} from 'node:fs';
import {once} from 'node:events';
import {randomUUID,createHash} from 'node:crypto';
import {chromium,expect} from '@playwright/test';
import assert from 'node:assert/strict';
import {visible,pause} from './walkthrough.mjs';

export async function portalDrill({lab,db,first,q,owner,actors,item,id,sandbox,app,mark,extended,draft,thread}){
 assert.equal(realpathSync(lab),resolve(import.meta.dirname,'../../.atelier/integration-lab/m2/.atelier/integration-lab'));
 assert.equal(process.env.ATELIER_AI_EGRESS,'disabled');
 assert.equal((await first('SELECT current_tenant() id')).id,id);
 const {AiCenterController}=await app('ai-platform/controller');
 const {claimAutomation,workClaimed}=await app('ai-platform/orchestrator');
 const express=createRequire(join(lab,'fashion/package.json'))('express');
 const {build}=await import(pathToFileURL(join(lab,'fashion/node_modules/vite/dist/node/index.js')));
 const out=mkdtempSync(join(lab,'next/portal-'));
 const entry=join(out,'forms.tsx');
 writeFileSync(entry,[
  "import {createRoot} from 'react-dom/client'",
  "import {WorkForm,ApprovalPanel} from '@/components/ai-platform/shop-center'",
  "import {BusinessTasks} from '@/components/ai-platform/business-tasks'",
  "import {StaffAiInbox} from '@/components/ai-platform/chat'",
  "const actor=window.fixtureActor, done=()=>location.reload()",
  "createRoot(document.querySelector('main')).render(actor.inbox?<StaffAiInbox actor={actor}/>:<>{actor.role==='OWNER'&&<><WorkForm saved={()=>{}}/><ApprovalPanel/><BusinessTasks actor={actor} assistant open={done}/></>}<BusinessTasks actor={actor} open={done}/></>)"
 ].join('\n'),{flag:'wx'});
 const result=await build({configFile:false,envFile:false,root:join(lab,'next'),publicDir:false,logLevel:'error',
  define:{'process.env.NODE_ENV':'"production"'},
  resolve:{alias:{'@':join(lab,'next/apps/web/src').replaceAll('\\','/')}},
  plugins:[{name:'expose-forms',enforce:'pre',transform(code,path){
   if(path.endsWith('/ai-platform/shop-center.tsx'))return code+'\nexport {WorkForm,ApprovalPanel}\n';
  }}],build:{write:false,lib:{entry,formats:['iife'],name:'Forms'},minify:false}});
 const script=(Array.isArray(result)?result[0]:result).output[0].code;
 const proof={images:out.split(/[\\/]/).at(-1),plan:extended?'professional':'business',bundle:createHash('sha256').update(script).digest('hex'),runs:[],decisions:[]};
 writeFileSync(join(out,'forms.js'),script,{flag:'wx'});
 const staff=await first("UPDATE shop_users SET grants=ARRAY['AI_VIEW','AI_RUN','INVENTORY','ORDERS','HANDOFF'] WHERE tenant_id=current_tenant() AND role='STAFF' AND id=$1 RETURNING id,role,grants",[actors.find(x=>x.role==='STAFF').id]);
 assert(staff);
 const api=express(),session='portal_fixture='+randomUUID();
 let actor=thread?staff:owner,browser,origin,unexpected;
 const controller=new AiCenterController({shop:(_req,work)=>work(db,{id},25000),account:async()=>actor});
 api.use((req,res,next)=>{
  if('http://'+req.headers.host!==origin||req.headers.cookie!==session||(req.method==='POST'&&req.headers.origin!==origin))return res.sendStatus(403);
  res.locals.requestId=randomUUID();next();
 });
 // One PostgreSQL connection per rollback drill. Serialize requests sharing the transaction.
 let last=Promise.resolve();
 api.use('/api',async(req,res,next)=>{
  const pending=last;
  let release;
  last=new Promise(done=>{release=done});
  await pending;
  if(res.destroyed){release();return}
  res.once('finish',release);res.once('close',release);next();
 });
 api.use(express.json({limit:'10kb'}));
 api.get('/',(_,res)=>res.type('html').send('<!doctype html><meta charset="utf-8"><main></main><script>window.fixtureActor='+JSON.stringify({id:actor.id,role:actor.role,grants:actor.grants,inbox:!!thread})+'</script><script src="/forms.js"></script>'));
 api.get('/forms.js',(_,res)=>res.type('js').send(script));
 api.get('/api/shop/catalog',async(_,res)=>res.json({products:await q('SELECT id,name,status FROM products WHERE tenant_id=current_tenant()')}));
 const root='/api/ai-center';
 api.get(root+'/conversations',async(req,res)=>res.json(await controller.threads(req)));
 api.get(root+'/assignees',async(req,res)=>res.json(await controller.assignees(req)));
 api.get(root+'/conversations/:id',async(req,res)=>res.json(await controller.thread(req,req.params.id)));
 api.get(root+'/conversations/:id/events',(_req,res)=>res.sendStatus(204));
 api.post(root+'/conversations/:id/actions',async(req,res)=>res.json(await controller.action(req,req.params.id,req.body)));
 api.get(root+'/workflows',async(req,res)=>res.json(await controller.listWork(req,req.query)));
 api.get(root+'/workflows/:id',async(req,res)=>res.json(await controller.detailWork(req,req.params.id)));
 api.get(root+'/approvals',async(req,res)=>res.json(await controller.approvals(req)));
 const drain=async()=>{
  for(let n=0;n<10;n++){
   const task=await claimAutomation(db);
   if(!task)return;
   await workClaimed(sandbox,id,task);
  }
  throw Error('QUEUE');
 };
 api.post([root+'/workflows',root+'/business/tasks'],async(req,res)=>{
  const kind=req.body.kind;
  let job;
  try{job=await controller[req.path.endsWith('tasks')?'businessTask':'newWork'](req,req.body)}
  catch(e){
   if(!extended&&kind==='MARKETING'&&(e.code??e.response?.code)==='FORBIDDEN'){
    assert.equal(await first('SELECT id FROM ai_runs WHERE request_id=$1',[res.locals.requestId])??null,null);
    proof.runs.push({kind,state:'DENIED_PLAN'});return res.status(403).json({code:'FORBIDDEN'});
   }
   throw e;
  }
  await drain();
  const run=await first('SELECT state,error_code,tool_calls,step FROM ai_runs WHERE id=$1 AND request_id=$2 AND tenant_id=current_tenant()',[job.id,res.locals.requestId]);
  assert.equal(run.state,['PRODUCT','MARKETING'].includes(kind)?'WAITING_APPROVAL':'COMPLETED');
  assert(run.tool_calls>0);assert.equal(run.error_code,null);
  proof.runs.push({kind,role:actor.role,...run});
  res.json(job);
 });
 api.post(root+'/approvals/:id/decision',async(req,res)=>{
  const decision=await controller.approve(req,req.params.id,req.body);
  await drain();
  const updated=(await controller.approvals(req)).find(x=>x.id===req.params.id);
  assert.equal(updated.state,req.body.decision==='REJECT'?'REJECTED':'EXECUTED');
  proof.decisions.push({kind:updated.kind,state:updated.state});
  res.json(decision);
 });
 api.use((err,req,res,_next)=>{unexpected=err;console.log('portal',req.path,err.code??err.response?.code??err.name);res.status(500).json({code:'TEST_FAILED'})});
 const server=api.listen(0,'127.0.0.1');
 try{
  await once(server,'listening');origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({channel:'msedge',headless:!visible,args:['--disable-background-networking']});
  const context=await browser.newContext({serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await context.addCookies([{name:'portal_fixture',value:session.split('=')[1],url:origin,httpOnly:true,sameSite:'Strict'}]);
  const page=await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>{unexpected=e;console.log(e.name,e.message.slice(0,90))});
  const button=name=>page.getByRole('button',{name,exact:true});
  const submit=async(name,expected=200)=>{
   const [response]=await Promise.all([page.waitForResponse(r=>r.request().method()==='POST'),button(name).click()]);
   if(unexpected)throw unexpected;
   assert.equal(response.status(),expected);await response.finished();
  };
  if(thread){
   await page.goto(origin);
   await page.locator('.thread-list button').first().click();
   await submit('Tiếp nhận hội thoại AI');
   await assert.rejects(controller.action({res:{locals:{requestId:randomUUID()}}},thread.id,{action:'CLAIM'}),e=>e.status===409);
   await page.getByLabel('Tin nhắn',{exact:true}).fill('Đã tiếp nhận yêu cầu thử');
   await submit('Gửi tin nhắn');
   await expect(page.getByRole('log')).toContainText('Đã tiếp nhận yêu cầu thử');
   await page.screenshot({path:join(out,'staff.png'),fullPage:true});
   await pause(page,'Nhân viên đã nhận hội thoại. Có thể gửi thêm phản hồi thử.');
   proof.staff='CLAIM, duplicate denied, REPLY';proof.complete=true;mark('inbox',proof);
   return;
  }
  for(const kind of ['PRODUCT','MARKETING','REPORT','OPERATIONS','SUPPLIER','OWNER']){
   await page.goto(origin);
   if(['PRODUCT','MARKETING','REPORT'].includes(kind)){
    await page.getByLabel('Loại công việc').selectOption(kind);
    if(kind!=='REPORT')await page.getByLabel('Sản phẩm nguồn').selectOption(kind==='PRODUCT'?draft.id:item.id);
    await submit('Tạo quy trình AI',kind==='MARKETING'&&!extended?403:200);
   }else{
    if(kind==='OWNER')await page.getByLabel('Câu hỏi').fill('Tình hình cửa hàng hôm nay?');
    await submit({OPERATIONS:'Kiểm tra vận hành',SUPPLIER:'Đề xuất nhập SKU tồn thấp',OWNER:'Hỏi trợ lý chủ shop'}[kind]);
   }
   assert.equal(proof.runs.at(-1).kind,kind);
   if(proof.runs.at(-1).state==='WAITING_APPROVAL'){
    await page.reload();
    // All inserts in this transaction can have the same created_at. Never
    // depend on the order of approval cards when selecting a pending decision.
    const title=kind==='PRODUCT'?'Duyệt đăng sản phẩm':'Bản nháp Facebook';
    const pending=page.getByRole('article').filter({hasText:title}).filter({hasText:'Chờ duyệt'});
    await expect(pending).toHaveCount(1);
    await pending.getByRole('button',{name:'Xem và xử lý',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:title,exact:true});
    await dialog.locator('select').selectOption(kind==='PRODUCT'?'APPROVE':'REJECT');
    await dialog.getByLabel('Lý do quyết định').fill('Đối chiếu chứng từ thử nghiệm');
    await submit('Xác nhận quyết định');
    assert.equal(proof.decisions.at(-1).kind,kind);
   }
   await page.screenshot({path:join(out,kind+'.png'),fullPage:true});
   await pause(page,proof.plan+' · '+kind+' · '+proof.runs.at(-1).state);
   mark('portal',proof);
  }
  await page.goto('about:blank');
  actor=staff;
  await page.goto(origin);
  if(actor.grants.includes('AI_RUN'))await submit('Kiểm tra vận hành');
  else{await expect(page.getByText('Vận hành cửa hàng',{exact:true})).toBeVisible();await expect(button('Kiểm tra vận hành')).toHaveCount(0);proof.staff='NO_AI_RUN'}
  if(unexpected)throw unexpected;
  proof.complete=true;mark('portal',proof);
  console.log(out);
 }finally{await browser?.close();server.closeAllConnections();server.close()}
}
