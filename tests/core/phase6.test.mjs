import {afterAll,afterEach,beforeAll,expect,test,vi} from 'vitest';
import {randomUUID,randomBytes,createHmac} from 'node:crypto';
import {sandboxLedger} from '../../apps/api/dist/commerce/settlement.js';
import {sandboxTransport} from '../../apps/api/dist/commerce/sandbox-transport.js';
import {commerceTick} from '../../apps/api/dist/commerce/orders.js';
import {updateCart} from '../../apps/api/dist/commerce/checkout.js';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout} from 'node:timers/promises';
import {Client} from 'pg';
import {GROQ_MODEL} from '@atelier/contracts';
import {startLocalDb,localBase,removeTestDirectory} from '../../scripts/local-db.mjs';
import {seed} from '../../scripts/fixtures.mjs';
import {migrate} from '../../scripts/migrate.mjs';
import {Database} from '../../apps/api/dist/db.js';
import {automationTick,claimAutomation,workClaimed} from '../../apps/api/dist/ai-platform/orchestrator.js';
import {activeGroqWorkflow,configureGroq,groqStatus} from '../../apps/api/dist/ai-platform/groq-rate.js';
import {agentConfiguration,enqueueRun,workDetail,saveAgent} from '../../apps/api/dist/ai-platform/runs.js';
import {cartFromConversation,conversation,conversationCommand,sendMessage,startConversation} from '../../apps/api/dist/ai-platform/dialogues.js';
import {issueStatement,metering} from '../../apps/api/dist/saas/billing.js';
import {brand,writeBrand} from '../../apps/api/dist/catalog.js';
import {saveAddress,createQuote,checkout} from '../../apps/api/dist/commerce/checkout.js';
import {adjust,createPurchase,receive} from '../../apps/api/dist/commerce/inventory.js';
import {order,transition} from '../../apps/api/dist/commerce/orders.js';
import {actReturn,requestReturn} from '../../apps/api/dist/commerce/returns.js';
import {approvalView,decideWorkflow,workflowApprovals} from '../../apps/api/dist/ai-platform/approvals.js';
import {scheduleTick,saveSchedule} from '../../apps/api/dist/ai-platform/triggers.js';
import {saveAutomation,saveFacebookPage,createCampaign} from '../../apps/api/dist/ai-platform/business.js';
import {shopPolicy,writePolicy} from '../../apps/api/dist/ai-platform/registry.js';

async function freePort() {
  const server=createServer().listen(0,'127.0.0.1');
  await once(server,'listening');
  const port=server.address().port;
  await new Promise(resolve=>server.close(resolve));
  return port;
}
let path,instance,app,migrator,database,shops,base,actors,items,legacy;
const platform='atelier.localhost';
async function api(host,route,{method='GET',token,data}={}) {
  const response=await fetch(base+'/v1/'+route,{method,signal:AbortSignal.timeout(6000),headers:{
    'x-atelier-edge-key':instance.edge,'x-atelier-host':host,
    ...(token?{authorization:'Bearer '+token}:{}),...(data?{'content-type':'application/json'}:{})},
    body:data?JSON.stringify(data):undefined});
  return {status:response.status,value:response.headers.get('content-type')?.includes('application/json')?
    await response.json():await response.arrayBuffer()};
}
const json=(value,finish='stop',calls)=>new Response(JSON.stringify({id:'fixture_p6',usage:{prompt_tokens:43,completion_tokens:12},
  choices:[{finish_reason:finish,message:{content:value,tool_calls:calls}}]}),{headers:{'content-type':'application/json'}});
const toolResponse=()=>json(null,'tool_calls',[{id:'fixture_read',type:'function',function:{name:'read_workflow_evidence',arguments:'{}'}}]);
afterEach(()=>vi.unstubAllEnvs());

beforeAll(async()=>{
  await mkdir(localBase,{recursive:true});
  path=await mkdtemp(join(localBase,'test-phase6-'));
  instance=await startLocalDb(path,await freePort(),{through:'016_saas_operational_checks.sql',includeHomeware:true});
  await seed(instance.migrationUrl,instance.accounts,{includeHomeware:true});
  migrator=new Client({connectionString:instance.migrationUrl});
  await migrator.connect();
  shops=Object.fromEntries((await migrator.query('SELECT slug,id FROM shops')).rows.map(row=>[row.slug,row.id]));
  const owner=(await migrator.query("SELECT id FROM shop_users WHERE tenant_id=$1 AND role='OWNER'",[shops.bep])).rows[0].id;
  const media='qa-legacy-support';
  await migrator.query('INSERT INTO tenant_assets(tenant_id,key) VALUES($1,$2)',[shops.bep,media]);
  await migrator.query('INSERT INTO shop_media(tenant_id,key,bytes,width,height) VALUES($1,$2,$3,600,400)',
    [shops.bep,media,await readFile('assets/demo-media/bep-kettle.webp')]);
  const ticket=(await migrator.query("INSERT INTO ai_support_requests(tenant_id,requested_by,topic,subject) VALUES($1,$2,'STORAGE','Hồ sơ kiểm thử nâng cấp') RETURNING id",
    [shops.bep,owner])).rows[0].id;
  const post=(await migrator.query("INSERT INTO saas_support_posts(tenant_id,ticket_id,request_key,actor_role,actor_id,body,asset_key) VALUES($1,$2,$3,'OWNER',$4,'Ảnh kiểm thử', $5) RETURNING id",
    [shops.bep,ticket,randomUUID(),owner,media])).rows[0].id;
  legacy={media,ticket,post};
  const applied=await migrate(instance.migrationUrl,{through:'017_release_boundaries.sql'});
  expect(applied).toEqual(['017_release_boundaries.sql']);
  expect(await migrator.query('SELECT name FROM atelier_migrations')).toMatchObject({rowCount:17});
  expect(await migrate(instance.migrationUrl)).toContain('018_ai_runtime_readiness.sql');
  expect(await migrate(instance.migrationUrl)).toEqual([]);
  const port=await freePort();
  base='http://127.0.0.1:'+port;
  app=spawn(process.execPath,['apps/api/dist/main.js'],{windowsHide:true,stdio:'ignore',
    env:{...process.env,ATELIER_MODE:'local',ATELIER_API_PORT:String(port),ATELIER_PLATFORM_HOST:platform,
      ATELIER_DATABASE_URL:instance.appUrl,ATELIER_EDGE_SECRET:instance.edge,ATELIER_AI_EGRESS:'disabled',GROQ_API_KEY:undefined}});
  for(let attempts=0;attempts<70;attempts++) {
    const ready=await fetch(base+'/health',{signal:AbortSignal.timeout(500)}).catch(()=>null);
    if(ready?.ok) break;
    if(attempts===69||app.exitCode!==null) throw new Error('API phase 6 không thể khởi động.');
    await setTimeout(125);
  }
  vi.stubEnv('ATELIER_DATABASE_URL',instance.appUrl);
  database=new Database();
  vi.unstubAllEnvs();
  actors=await database.inShop(shops.bep,async db=>Object.fromEntries((await db.query(
    'SELECT id,role,name,email,grants FROM shop_users')).rows.map(row=>[row.role,row])));
  items=await database.inShop(shops.bep,async db=>(await db.query(
    "SELECT p.id,p.status,v.id AS variant FROM products p JOIN variants v ON v.tenant_id=p.tenant_id AND v.product_id=p.id WHERE v.legacy ORDER BY p.status")).rows);
});

afterAll(async()=>{
  if(app?.pid&&app.exitCode===null&&app.signalCode===null) {
    const closed=once(app,'exit');app.kill();await closed;
  }
  await database?.onModuleDestroy();
  await migrator?.end();
  await instance?.stop();
  if(path) await removeTestDirectory(path);
});

async function login(host,key) {
  const res=await api(host,'auth/login',{method:'POST',data:instance.accounts[key]});
  expect(res.status).toBe(201);
  return res.value.token;
}

test('P6-01 · migration 016 → 017 và quyền ảnh hỗ trợ trên ba tenant',async()=>{
  expect(await migrator.query("SELECT name FROM atelier_migrations WHERE name='017_release_boundaries.sql'")).toMatchObject({rowCount:1});
  const permission=await migrator.query('SELECT purpose FROM tenant_assets WHERE tenant_id=$1 AND key=$2',[shops.bep,legacy.media]);
  expect(permission.rows).toEqual([{purpose:'SERVICE_SUPPORT'}]);
  const checks=[];
  for(const [slug,otherSlug] of [['bep','moc'],['nep','bep'],['moc','nep']]) {
    const host=slug+'.localhost';
    const owner=await login(host,slug+'owner');
    const staff=await login(host,slug+'staff');
    const customer=await login(host,slug+'customer');
    const files=await api(host,'commerce/manage/media',{token:staff});
    expect(files.status).toBe(200);
    expect(files.value.some(file=>file.key==='hero')).toBe(true);
    expect(files.value.some(file=>file.key===legacy.media)).toBe(false);
    expect((await api(host,'commerce/manage/media',{token:customer})).status).toBe(403);
    expect((await api(otherSlug+'.localhost','saas/service',{token:owner})).status).toBe(401);
    expect((await api(host,'saas/service',{token:staff})).status).toBe(403);
    const protectedFile='saas/support/'+legacy.ticket+'/file/'+legacy.post;
    expect((await api(host,'media/'+legacy.media,{token:staff})).status).toBe(404);
    expect((await api(host,'media/'+legacy.media,{token:owner})).status).toBe(404);
    expect((await api(host,protectedFile,{token:owner})).status).toBe(slug==='bep'?200:404);
    checks.push({slug,catalogStaff:200,tenantSessionIsolated:true,staffCannotReadBilling:true,privateAttachmentScope:true});
  }
  const admin=await login(platform,'admin');
  expect((await api(platform,'platform/saas/websites',{token:admin})).status).toBe(200);
  expect((await api(platform,'platform/saas/support/'+legacy.ticket,{token:admin})).status).toBe(403);
  if(process.env.ATELIER_RECORD_RELEASE_QA==='1') {
    const directory='docs/ui-ux/evidence/phase-06';
    await mkdir(directory,{recursive:true});
    await writeFile(join(directory,'three-tenant-controls.json'),JSON.stringify({checks,migration:17,restrictedPlatformSupport:true},null,2)+'\n');
  }
});

const grants={enabled:true,freePlan:true,fixturesOnly:true,reference:'P6-TRANSPORT-ONLY',rpm:20,rpd:800,tpm:6000,tpd:160000};
async function approve(agent,approvedCalls=2) {
  const owner=(await migrator.query('SELECT id FROM platform_users LIMIT 1')).rows[0].id;
  return database.transaction(async db=>configureGroq(db,owner,randomUUID(),
    {...grants,approvedCalls,workflowAgent:agent,version:(await groqStatus(db)).version}));
}
function armFixtureEnvironment() {
  vi.stubEnv('GROQ_API_KEY',['gsk','x'.repeat(32)].join('_'));
  vi.stubEnv('ATELIER_MODE','local');
  vi.stubEnv('ATELIER_PILOT_FIXTURES','1');
  vi.stubEnv('ATELIER_AI_EGRESS','groq-workflow-fixtures');
  vi.stubEnv('ATELIER_GROQ_WORKFLOW_FIXTURE_TENANT',shops.bep);
}
async function task(agent) {
  return database.inShop(shops.bep,async db=>{
    if(agent==='SHOPPING'||agent==='SUPPORT') {
      const room=await startConversation(db,actors.CUSTOMER,{},randomUUID());
      await sendMessage(db,actors.CUSTOMER,room.id,{key:randomUUID(),
        text:agent==='SHOPPING'?'Tìm ấm điện dưới 700.000 đồng':'Chính sách đổi trả của cửa hàng'},randomUUID());
      const row=(await db.query('SELECT id FROM ai_runs WHERE conversation_id=$1',[room.id])).rows[0];
      return {id:row.id,room:room.id};
    }
    const draft=items.find(row=>row.status==='DRAFT');
    const product=items.find(row=>row.status==='PUBLISHED');
    const input=agent==='PRODUCT'?{productId:draft.id}:agent==='MARKETING'?{productId:product.id}:
      agent==='SUPPLIER'?{variantId:product.variant}:agent==='OWNER'?{question:'Hôm nay cửa hàng có công việc gì?'}:{};
    return enqueueRun(db,actors.OWNER,{kind:agent==='ANALYTICS'?'REPORT':agent,input,key:randomUUID(),trace:randomUUID()});
  });
}
async function work(id,transport) {
  const claim=await database.inShop(shops.bep,claimAutomation);
  expect(claim?.id).toBe(id);
  await workClaimed(database,shops.bep,claim,transport);
}
test('P6-02 · tám Agent đi qua orchestrator, công cụ nghiệp vụ và Groq transport cô lập',async()=>{
  armFixtureEnvironment();
  const results=[];
  try {
    for(const agent of ['SHOPPING','SUPPORT','PRODUCT','MARKETING','OPERATIONS','SUPPLIER','ANALYTICS','OWNER']) {
      const gate=await approve(agent);
      expect(gate).toMatchObject({workflowAvailable:true,canProbe:false,remainingWorkflowRequests:2,admittedBudgetVnd:0});
      expect(await database.inShop(shops.nep,db=>activeGroqWorkflow(db,shops.nep,agent))).toBeNull();
      expect(await database.inShop(shops.moc,db=>activeGroqWorkflow(db,shops.moc,agent))).toBeNull();
      const job=await task(agent);
      let calls=0;
      const transport=async(url,options)=>{
        expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
        const request=JSON.parse(options.body);
        expect(request.model).toBe(GROQ_MODEL);
        expect(options.redirect).toBe('error');
        calls++;
        if(calls===1) {
          expect(request.tools.map(tool=>tool.function.name)).toEqual(['read_workflow_evidence']);
          return toolResponse();
        }
        expect(request.response_format.type).toBe('json_schema');
        const source=JSON.parse(request.messages[1].content);
        expect(Object.values(source).every(value=>typeof value==='number'||typeof value==='boolean'||value===source.purpose)).toBe(true);
        expect(JSON.stringify(request)).not.toMatch(/@|0900000000|Ấm Dáng Mộc|Phường Mẫu/);
        return json(JSON.stringify({outcome:'SUMMARY_READY'}));
      };
      await work(job.id,transport);
      await work(job.id,transport);
      await work(job.id,transport);
      const result=await database.inShop(shops.bep,db=>workDetail(db,job.id));
      expect(result.state).toBe(['PRODUCT','MARKETING'].includes(agent)?'WAITING_APPROVAL':'COMPLETED');
      expect(calls).toBe(2);
      if(job.room) {
        const reply=await database.inShop(shops.bep,db=>conversation(db,actors.CUSTOMER,job.room));
        expect(reply.messages.find(message=>message.role==='AI').resources.source).toBe('GROQ_FIXTURE');
      }
      results.push({agent,state:result.state,transportRequests:calls});
    }
    const usage=await database.inShop(shops.bep,metering);
    expect(usage).toMatchObject({fixture:16,eligible:0});
    const observed=await migrator.query("SELECT purpose,state,count(*)::int AS count FROM ai_groq_calls GROUP BY purpose,state");
    expect(observed.rows).toEqual([{purpose:'WORKFLOW_FIXTURE',state:'REPORTED',count:16}]);
    if(process.env.ATELIER_RECORD_RELEASE_QA==='1') {
      const directory='docs/ui-ux/evidence/phase-06';
      await mkdir(directory,{recursive:true});
      await writeFile(join(directory,'agent-transport.json'),JSON.stringify({mode:'TRANSPORT_FIXTURE',results,grossRequests:16,
        providerCalls:0,fixtureCallsBilled:usage.eligible},null,2)+'\n');
    }
  } finally {vi.unstubAllEnvs();}
});

test('P6-03 · thu hồi Agent giữa hai lượt, giữ giới hạn và chuyển giao hội thoại',async()=>{
  armFixtureEnvironment();
  try {
    await approve('SHOPPING',1);
    const denied=await task('SHOPPING');
    let sent=0;
    const transport=async()=>{sent++;return toolResponse();};
    await work(denied.id,transport);
    await work(denied.id,transport);
    const current=await database.inShop(shops.bep,db=>workDetail(db,denied.id));
    // Rate limiting can requeue the workflow. No continuation may dispatch under the one-call approval.
    expect(current.state).toBe('RETRYING');
    expect(sent).toBe(1);
    for(let retry=0;retry<2;retry++) {
      await migrator.query('UPDATE ai_runs SET available_at=now() WHERE id=$1',[denied.id]);
      await work(denied.id,transport);
    }
    expect((await database.inShop(shops.bep,db=>conversation(db,actors.CUSTOMER,denied.room))).state).toBe('WAITING');
    expect(sent).toBe(1);
    await approve('OWNER');
    const job=await task('OWNER');
    await work(job.id,transport);
    await work(job.id,async()=>{
      sent++;
      await database.inShop(shops.bep,db=>saveAgent(db,'OWNER',{enabled:false,maxTools:4,version:0}));
      return toolResponse();
    });
    const revoked=await database.inShop(shops.bep,db=>workDetail(db,job.id));
    expect(['FAILED','CANCELLED']).toContain(revoked.state);
    expect(sent).toBe(2);
  } finally {vi.unstubAllEnvs();}
});

test.each([
  ['P6-06 · diễn tập Bếp An',false],
  ['E2-02 · diễn tập từ chính cửa hàng vừa cấp',true],
])('%s',async(_name,fresh)=>{
  vi.stubEnv('ATELIER_MODE','local');
  vi.stubEnv('ATELIER_AI_EGRESS','disabled');
  const stages=[];
  let {OWNER:owner,STAFF:staff,CUSTOMER:buyer}=actors;
  let tenant=shops.bep,host='bep.localhost',ownerToken,adminToken,vendorId;
  const scope=fn=>database.inShop(tenant,fn);
  let item=items.find(row=>row.status==='PUBLISHED');
  let draft=items.find(row=>row.status==='DRAFT');
  let orderId,productRun,marketingRun;
  const workflows=new Set();
  async function stage(name,perform) {
    const start=performance.now();
    await perform();
    stages.push({name,ms:Math.round(performance.now()-start),status:'PASS'});
  }
  async function until(check) {
    for(let count=0;count<18;count++) {
      const result=await scope(check);
      if(result) return result;
      await automationTick(database);
    }
    expect.fail('Workflow chưa đến trạng thái mong đợi.');
  }
  async function matchingRun(kind,trigger,status) {
    return until(async db=>(await db.query('SELECT id FROM ai_runs WHERE kind=$1 AND trigger_id=$2 AND state=$3',
      [kind,trigger,status])).rows[0]?.id);
  }
  async function approveOne(id) {
    const actual=await scope(async db=>(await workflowApprovals(db,owner)).find(row=>row.runId===id&&row.state==='PENDING'));
    expect(actual?.digest).toMatch(/^[a-f0-9]{64}$/);
    await scope(db=>decideWorkflow(db,staff,actual.id,{decision:'APPROVE',digest:actual.digest,reason:'Đã đối chiếu dữ liệu fixture.'},randomUUID()));
    await until(async db=>(await workDetail(db,id)).state==='COMPLETED');
  }
  async function post(hostname,route,data,token) {
    const result=await api(hostname,route,{method:'POST',data,token});
    expect(result.status,route+' '+(result.value?.code??'')).toBe(201);
    return result.value;
  }
  if(fresh) await stage('Tạo tenant sạch, kích hoạt owner, cấp quyền nhân viên và đăng ký khách',async()=>{
    adminToken=await login(platform,'admin');
    const slug='qa-day-'+randomUUID().slice(0,8);
    host=slug+'.localhost';
    const plans=await api(platform,'platform/saas/plans',{token:adminToken});
    const password=randomUUID();
    const email=role=>role+'@'+slug+'.test';
    const setup={key:randomUUID(),slug,name:'Gian hàng ngày thử',template:'HOMEWARE_SPEC',
      planVersionId:plans.value.find(plan=>plan.code==='professional').id,aiLimit:2000,
      owner:{name:'Chủ shop thử',email:email('owner')},
      brand:{logo:'Ngày thử',headline:'Cửa hàng mới',description:'Dữ liệu diễn tập',accent:'#46513b',font:'editorial',layout:'split'}};
    const created=await post(platform,'platform/saas/websites',setup,adminToken);
    tenant=created.website.id;
    expect(Object.values(shops)).not.toContain(tenant);
    expect((await post(platform,'platform/saas/websites',setup,adminToken)).website.id).toBe(tenant);
    expect((await scope(db=>db.query('SELECT id FROM products'))).rows).toEqual([]);
    await post(host,'saas/activate-owner',{code:created.activation.code,password});
    ownerToken=(await post(host,'auth/login',{email:email('owner'),password})).token;
    await post(host,'shop/staff',{name:'Nhân viên thử',email:email('staff'),password,grants:actors.STAFF.grants},ownerToken);
    const staffToken=(await post(host,'auth/login',{email:email('staff'),password})).token;
    await post(host,'auth/register',{name:'Khách thử',email:email('buyer'),password});
    ({OWNER:owner,STAFF:staff,CUSTOMER:buyer}=await scope(async db=>Object.fromEntries((await db.query(
      'SELECT id,role,name,email,grants FROM shop_users')).rows.map(row=>[row.role,row]))));
    const categoryId=(await scope(db=>db.query('SELECT id FROM categories ORDER BY slug LIMIT 1'))).rows[0].id;
    draft=await post(host,'shop/products',{name:'Ấm điện thử nghiệm',sku:'QA-DAY-01',description:'Ấm điện tổng hợp dùng để kiểm thử',
      categoryId,price:280000,stock:0,assetKey:null,attributes:[{label:'Dung tích',value:'1 lít'}]},staffToken);
    draft.variant=(await scope(db=>db.query('SELECT id FROM variants WHERE product_id=$1',[draft.id]))).rows[0].id;
    vendorId=(await post(host,'commerce/manage/suppliers',{name:'Nhà cung cấp thử',contact:'Người thử',email:email('supplier'),
      note:'Dữ liệu tổng hợp',active:true},staffToken)).id;
    expect((await api(host,'commerce/manage/suppliers/'+vendorId+'/items',{method:'PUT',token:staffToken,
      data:{variantId:draft.variant,vendorSku:'QA-SUPPLY-01',unitCost:45000}})).status).toBe(200);
    expect((await api(host,'shop/staff',{token:staffToken})).status).toBe(403);
    expect((await database.inShop(shops.bep,db=>db.query('SELECT id FROM products WHERE id=$1',[draft.id]))).rowCount).toBe(0);
    await scope(async db=>{
      const policy=await shopPolicy(db);
      await writePolicy(db,{enabled:true,inventoryEvents:true,version:policy.version});
      await saveAutomation(db,owner,{product:true,operations:true,version:0},randomUUID());
    });
  });
  await stage('Chủ cửa hàng cập nhật thương hiệu đã bàn giao',async()=>{
    const desired={...await scope(brand),headline:fresh?'Ngày thử · thương hiệu riêng':'Bếp An · diễn tập một ngày'};
    const changed=fresh?(await api(host,'shop/brand',{method:'PUT',data:desired,token:ownerToken})).value:
      await scope(db=>writeBrand(db,desired));
    expect(changed.headline).toBe(desired.headline);
    const readback=await scope(brand);
    expect(readback).toEqual(changed);
    expect((await database.inShop(shops.moc,brand)).headline).not.toBe(changed.headline);
  });
  const checkOperations=()=>stage('Tồn thấp, đề xuất nhập và đơn tồn đọng theo lịch',async()=>{
    const {lowEvent,schedule}=await scope(async db=>{
      if(!fresh) {
        const policy=await shopPolicy(db);
        await writePolicy(db,{enabled:true,inventoryEvents:true,version:policy.version});
        await saveAutomation(db,owner,{product:true,operations:true,version:0},randomUUID());
      }
      const stock=(await db.query('SELECT on_hand,reserved FROM variants WHERE id=$1',[item.variant])).rows[0];
      await adjust(db,{variantId:item.variant,physical:stock.reserved+1,expectedPhysical:stock.on_hand,
        key:randomUUID(),reason:'Kiểm kê đầu ngày fixture'},staff.id);
      const low=(await db.query("SELECT id FROM domain_outbox WHERE name='InventoryLow' AND entity_id=$1 ORDER BY occurred_at DESC LIMIT 1",[item.variant])).rows[0];
      await db.query("UPDATE orders SET placed_at=now()-interval '25 hours' WHERE status='NEW' AND ($1::uuid IS NULL OR id=$1)",[orderId??null]);
      const schedule=await saveSchedule(db,owner,{title:'Kiểm hàng và đơn buổi sáng',frequency:'DAILY',weekday:1,minuteOfDay:480,
        timezone:'Asia/Ho_Chi_Minh',missed:'RUN_ONCE',enabled:true,kind:'OPERATIONS'},undefined,randomUUID());
      await db.query("UPDATE ai_schedules SET next_at=now()-interval '1 second' WHERE id=$1",[schedule.id]);
      await scheduleTick(db);
      return {lowEvent:low?.id,schedule:schedule.id};
    });
    expect(lowEvent).toBeTruthy();
    workflows.add(await matchingRun('RESTOCK',lowEvent,'COMPLETED'));
    const id=await matchingRun('OPERATIONS',schedule,'COMPLETED');
    workflows.add(id);
    const details=await scope(db=>workDetail(db,id));
    expect(details.result.operations.overdue).toBeGreaterThan(0);
    if(fresh) {
      const supply=await scope(db=>enqueueRun(db,owner,{kind:'SUPPLIER',input:{variantId:item.variant},key:randomUUID(),trace:randomUUID()}));
      workflows.add(supply.id);
      const result=await until(async db=>{
        const work=await workDetail(db,supply.id);
        return work.state==='COMPLETED'?work.result:null;
      });
      expect(result.sourceVariantId).toBe(item.variant);
      expect(result.supplier.vendors).toContainEqual(expect.objectContaining({vendorSku:'QA-SUPPLY-01'}));
    }
  });
  const receiveAndPublish=()=>stage('Nhập hàng, tạo bản chuẩn bị và duyệt đăng',async()=>{
    const receiptId=await scope(async db=>{
      const vendor=vendorId??(await db.query('SELECT id FROM suppliers LIMIT 1')).rows[0].id;
      const purchase=await createPurchase(db,{supplierId:vendor,note:'Diễn tập nhập hàng',
        lines:[{variantId:draft.variant,quantity:fresh?8:2,unitCost:45000}]},staff.id);
      const receipt=await receive(db,purchase.id,{key:randomUUID(),extraCost:0,note:'Kiểm nhận mẫu',
        lines:[{variantId:draft.variant,accepted:fresh?8:2,rejected:0}]},staff.id);
      return receipt.receipts[0].id;
    });
    productRun=await matchingRun('PRODUCT',receiptId,'WAITING_APPROVAL');
    workflows.add(productRun);
    await approveOne(productRun);
    const published=await scope(async db=>(await db.query('SELECT status FROM products WHERE id=$1',[draft.id])).rows[0]);
    expect(published.status).toBe('PUBLISHED');
  });
  if(fresh) {
    await receiveAndPublish();
    item=draft;
  } else await checkOperations();
  await stage('Tư vấn, người mua chọn SKU và xác nhận COD',async()=>{
    const room=await scope(db=>startConversation(db,buyer,{},randomUUID()));
    await scope(db=>sendMessage(db,buyer,room.id,{text:'Tìm ấm điện dưới 700.000 đồng',key:randomUUID()},randomUUID()));
    const reply=await until(async db=>(await conversation(db,buyer,room.id)).messages.find(row=>row.role==='AI'));
    expect(reply.resources.products?.length).toBeGreaterThan(0);
    const chosen=reply.resources.products[0];
    expect(chosen.price).toBeLessThanOrEqual(700000);
    if(fresh) expect(chosen.variantId).toBe(draft.variant);
    orderId=await scope(async db=>{
      await cartFromConversation(db,buyer,room.id,{variantId:chosen.variantId,quantity:1,key:randomUUID()},randomUUID());
      const address=await saveAddress(db,buyer.id,{recipient:'Khách diễn tập',phone:'0900000000',street:'12 Đường Mẫu',
        ward:'Phường Mẫu',city:'TP. Hồ Chí Minh'});
      const quote=await createQuote(db,buyer.id,{addressId:address.id,payment:'COD',delivery:'MANUAL'});
      const placed=await checkout(db,buyer.id,{quoteId:quote.id,key:randomUUID()});
      const record=(await db.query('SELECT id FROM ai_runs WHERE conversation_id=$1 ORDER BY created_at DESC LIMIT 1',[room.id])).rows[0];
      workflows.add(record.id);
      return placed.id;
    });
  });
  if(fresh) await checkOperations();
  await stage('Nhân viên giao hàng, AI đọc trạng thái và bàn giao ngoại lệ',async()=>{
    await scope(async db=>{
      for(const action of ['CONFIRM','PREPARE','PACK','DISPATCH','DELIVER'])
        await transition(db,orderId,{action,...(action==='DISPATCH'?{tracking:'QA-DAY-COD'}:{})},staff);
    });
    const room=await scope(db=>startConversation(db,buyer,{orderId},randomUUID()));
    await scope(db=>sendMessage(db,buyer,room.id,{text:'Đơn hàng của tôi tới đâu rồi?',key:randomUUID()},randomUUID()));
    await until(async db=>(await conversation(db,buyer,room.id)).messages.find(row=>row.role==='AI'&&row.resources.orderId===orderId));
    await scope(db=>sendMessage(db,buyer,room.id,{text:'Tôi muốn gặp nhân viên vì có khiếu nại',key:randomUUID()},randomUUID()));
    await until(async db=>(await conversation(db,buyer,room.id)).state==='WAITING');
    await scope(async db=>{
      const history=await db.query('SELECT id FROM ai_runs WHERE conversation_id=$1',[room.id]);
      for(const row of history.rows) workflows.add(row.id);
      await conversationCommand(db,staff,room.id,{action:'CLAIM'},randomUUID());
      await conversationCommand(db,staff,room.id,{action:'REPLY',text:'Cửa hàng đã ghi nhận và sẽ kiểm tra.',key:randomUUID()},randomUUID());
      const thread=await conversation(db,buyer,room.id);
      expect(thread.messages.some(message=>message.role==='HUMAN')).toBe(true);
      await conversationCommand(db,staff,room.id,{action:'CLOSE'},randomUUID());
    });
  });
  if(!fresh) await receiveAndPublish();
  await stage('Đổi trả và hoàn một phần trên cùng đơn COD',async()=>{
    const line=await scope(async db=>(await order(db,orderId,buyer.id)).lines[0]);
    const opened=await scope(db=>requestReturn(db,buyer.id,{orderId,reason:'Đổi trả trong diễn tập',
      lines:[{variantId:line.id,quantity:1}]}));
    const id=opened.id;
    await scope(async db=>{
      await actReturn(db,id,{action:'APPROVE',note:'Đã kiểm điều kiện'},staff);
      await actReturn(db,id,{action:'RECEIVE',note:'Đã kiểm nhận',lines:[{variantId:line.id,received:1,restocked:1}]},staff);
    });
    const action={action:'REFUND',note:'Đối chiếu chứng từ COD',amount:10000,reference:'DAY-COD-REFUND'};
    await expect(scope(db=>actReturn(db,id,action,staff))).rejects.toMatchObject({status:403});
    expect(await scope(db=>actReturn(db,id,action,owner))).toMatchObject({state:'REFUNDED',orderId});
    const payment=await scope(async db=>(await db.query('SELECT status FROM order_payments WHERE order_id=$1',[orderId])).rows[0]);
    expect(payment.status).toBe('PARTIAL_REFUND');
  });
  await stage('Lập nội dung, phê duyệt và ghi nhận Facebook mock',async()=>{
    const campaign=await scope(async db=>{
      await saveFacebookPage(db,owner,{label:'Trang diễn tập',enabled:true,version:0},randomUUID());
      return createCampaign(db,owner,{productId:item.id,key:randomUUID(),title:'Một vật dụng cho căn bếp',
        publishAt:new Date().toISOString()},randomUUID());
    });
    marketingRun=campaign.runId;
    await until(async db=>(await workDetail(db,marketingRun)).state==='WAITING_APPROVAL');
    const plan=(await scope(db=>workflowApprovals(db,owner))).find(row=>row.runId===marketingRun);
    expect(plan.snapshot.prepared).toContain('Trang diễn tập');
    expect(plan.snapshot.source.audiencePlan).toContain('đồng ý');
    expect(plan.snapshot.source.followUp).toContain('số đơn');
    const limited=approvalView({role:'STAFF',grants:['FINANCE']},plan).snapshot.source;
    expect(limited).not.toHaveProperty('optedIn');
    expect(limited).not.toHaveProperty('audiencePlan');
    await approveOne(marketingRun);
    workflows.add(marketingRun);
    expect((await scope(db=>db.query('SELECT channel FROM ai_mock_publications WHERE run_id=$1',[marketingRun]))).rows)
      .toEqual([{channel:'FACEBOOK_MOCK'}]);
  });
  await stage('Cuối ngày tổng hợp và đề xuất bước tiếp theo',async()=>{
    const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const report=await scope(db=>enqueueRun(db,owner,{kind:'REPORT',input:{from:day,to:day,bucket:'day'},key:randomUUID(),trace:randomUUID()}));
    workflows.add(report.id);
    const result=await until(async db=>{
      const row=await workDetail(db,report.id);
      return row.state==='COMPLETED'?row.result:null;
    });
    expect(result.analysis.current.revenue).toBeGreaterThan(0);
    const assistant=await scope(async db=>{
      const current=await agentConfiguration(db,'OWNER');
      await saveAgent(db,'OWNER',{enabled:true,maxTools:4,version:current.version});
      return enqueueRun(db,owner,{kind:'OWNER',input:{question:'Hôm nay nên ưu tiên tồn kho hay công việc gì?'},key:randomUUID(),trace:randomUUID()});
    });
    workflows.add(assistant.id);
    await until(async db=>(await workDetail(db,assistant.id)).state==='COMPLETED');
  });
  await stage('Nền tảng lập chứng từ SaaS riêng với tiền bán hàng',async()=>{
    const admin=(await migrator.query('SELECT id FROM platform_users LIMIT 1')).rows[0].id;
    await scope(async db=>{
      const period=(await db.query('SELECT id FROM saas_periods WHERE starts_at<=now() ORDER BY starts_at DESC LIMIT 1')).rows[0];
      const input={periodId:period.id,dueDays:10,items:[]};
      const before=await order(db,orderId,buyer.id);
      const statement=await issueStatement(db,input,admin,randomUUID());
      expect(statement.lines).toContainEqual(expect.objectContaining({kind:'AI',amountVnd:0}));
      expect(statement.usage).toMatchObject({eligible:0});
      expect((await issueStatement(db,input,admin,randomUUID())).id).toBe(statement.id);
      expect(await order(db,orderId,buyer.id)).toEqual(before);
    });
  });
  if(fresh) await stage('Đối soát SaaS, tồn và audit cùng tenant',async()=>{
    const statement=await scope(async db=>(await db.query('SELECT id FROM saas_statements')).rows[0]);
    const before=await scope(db=>order(db,orderId,buyer.id));
    const attempt={statementId:statement.id,key:randomUUID()};
    const failed=await post(host,'saas/payments',attempt,ownerToken);
    const secondKey={...attempt,key:randomUUID()};
    expect((await post(host,'saas/payments',secondKey,ownerToken)).id).toBe(failed.id);
    await post(platform,'platform/saas/payments/'+tenant+'/'+failed.id+'/reconcile',
      {eventId:randomUUID(),result:'FAILED',amountVnd:failed.amountVnd},adminToken);
    expect(await post(host,'saas/payments',secondKey,ownerToken)).toMatchObject({id:failed.id,state:'FAILED'});
    expect((await scope(db=>db.query('SELECT id FROM saas_service_payments'))).rowCount).toBe(1);
    expect((await database.inShop(shops.nep,db=>db.query('SELECT payment_id FROM saas_payment_replays WHERE request_key=$1',[secondKey.key]))).rowCount).toBe(0);
    const bill=await post(host,'saas/payments',{statementId:statement.id,key:randomUUID()},ownerToken);
    expect(bill.id).not.toBe(failed.id);
    const path='platform/saas/payments/'+tenant+'/'+bill.id+'/reconcile';
    const input={eventId:randomUUID(),result:'SUCCEEDED',amountVnd:bill.amountVnd};
    expect((await api(platform,path,{method:'POST',token:adminToken,data:{...input,amountVnd:bill.amountVnd+1}})).status).toBe(409);
    for(let i=0;i<2;i++) expect(await post(platform,path,input,adminToken)).toMatchObject({id:bill.id,state:'SUCCEEDED'});
    expect(await scope(db=>order(db,orderId,buyer.id))).toEqual(before);
    await scope(async db=>{
      const stock=(await db.query('SELECT on_hand,reserved FROM variants WHERE id=$1',[item.variant])).rows[0];
      expect(stock).toMatchObject({on_hand:2,reserved:0});
      expect((await db.query("SELECT event FROM tenant_audit WHERE event IN ('brand.updated','staff.created','product.draft_created','saas.mock_payment_opened')")).rows
        .map(row=>row.event).sort()).toEqual(['brand.updated','product.draft_created','saas.mock_payment_opened','saas.mock_payment_opened','staff.created']);
    });
    expect((await migrator.query("SELECT id FROM platform_audit WHERE event='saas.mock_payment_reconciled' AND entity_id=$1",[bill.id])).rowCount).toBe(1);
  });
  const proof=await scope(async db=>{
    const ids=[...workflows];
    const {rows:[counters]}=await db.query(`SELECT count(*)::int AS total,count(*) FILTER(WHERE state='COMPLETED')::int AS completed,
      (SELECT count(*)::int FROM ai_workflow_approvals WHERE run_id=ANY($1::uuid[]) AND state='EXECUTED') AS approvals,
      (SELECT count(*)::int FROM ai_run_steps WHERE run_id=ANY($1::uuid[]) AND stage='WAITING_HUMAN') AS handoffs
      FROM ai_runs WHERE id=ANY($1::uuid[])`,[ids]);
    return counters;
  });
  expect(proof).toMatchObject({approvals:2,handoffs:1});
  expect(proof.completed).toBe(proof.total);
  if(process.env.ATELIER_COMPLETION_EVIDENCE||process.env.ATELIER_RECORD_RELEASE_QA==='1') {
    const folder=process.env.ATELIER_COMPLETION_EVIDENCE||'docs/ui-ux/evidence/phase-06';
    await mkdir(folder,{recursive:true});
    await writeFile(join(folder,fresh?'fresh-tenant-drill.json':'day-drill.json'),JSON.stringify({mode:'MOCK',fresh,stages,...proof,
      measuredMs:stages.reduce((sum,row)=>sum+row.ms,0)},null,2)+'\n');
  }
},50000);

async function settlementFixture(payment,delivery,wire) {
  vi.stubEnv('ATELIER_MODE','local');
  const tenant=shops.bep, buyer=actors.CUSTOMER.id, owner=actors.OWNER;
  const scope=fn=>database.inShop(tenant,fn);
  const merchant={code:'TEST1234',secret:randomBytes(24).toString('hex'),returnUrl:'https://bep.invalid/result'};
  const shop={id:812,token:randomBytes(24).toString('hex')};
  const route={tenant,host:'bep.invalid',merchantCode:merchant.code,shopId:shop.id,credentialRef:'fixture'};
  const bind=(routes,entry)=>sandboxLedger(database,tenant,route.host,routes,()=>entry,sandboxTransport(wire,()=>true));
  const entry={tenant,merchant,shop};
  expect(()=>bind([route,route],entry)).toThrow();
  expect(()=>bind([route],{...entry,tenant:shops.nep})).toThrow();
  expect(()=>bind([{...route,shopId:999}],entry)).toThrow();
  expect(()=>bind([{...route,merchantCode:'TEST1235'}],entry)).toThrow();
  expect(()=>bind([route],{...entry,merchant:{...merchant,returnUrl:'https://nep.invalid/result'}})).toThrow();
  const ledger=bind([route],entry);
  const placed=await scope(async db=>{
    const address=await saveAddress(db,buyer,{recipient:'Khách kiểm thử',phone:'0900000000',street:'12 Đường Mẫu',
      ward:'Phường Mẫu',city:'TP. Hồ Chí Minh'});
    const variantId=items.find(row=>row.status==='PUBLISHED').variant;
    const stock=(await db.query('SELECT on_hand,reserved FROM variants WHERE id=$1',[variantId])).rows[0];
    if(stock.on_hand===stock.reserved) await adjust(db,{variantId,physical:stock.reserved+1,
      expectedPhysical:stock.on_hand,key:randomUUID(),reason:'Kiểm kê fixture đối soát'},owner.id);
    await updateCart(db,buyer,{variantId,quantity:1});
    const quote=await createQuote(db,buyer,{addressId:address.id,payment,delivery});
    return checkout(db,buyer,{quoteId:quote.id,key:randomUUID()});
  });
  const advance=(...actions)=>scope(async db=>{
    for(const action of actions) await transition(db,placed.id,{action,tracking:'QA-'+placed.id},owner);
  });
  return {placed,ledger,merchant,scope,advance,owner,buyer,tenant};
}

test('B1-04 · IPN ký đúng, giữ hạn mức, mất phản hồi hoàn và đối soát duy nhất',async()=>{
  let sends=0;
  const {placed,ledger,merchant,scope,advance,owner,buyer}=await settlementFixture('VNPAY_MOCK','MANUAL',async()=>{
    sends++;throw new Error('Lost reply');
  });
  const pay={key:randomUUID(),kind:'PAY',orderId:placed.id,actor:owner.id,amountVnd:placed.total,transactionDate:'20261210090000',
    ip:'127.0.0.1',expiresAt:'20261210091500',orderType:'other'};
  await expect(ledger.approve({...pay,actor:buyer})).rejects.toMatchObject({status:403});
  await ledger.approve(pay);
  const link=new URL((await ledger.dispatch(pay)).paymentUrl);
  expect(link.searchParams.get('vnp_TxnRef')).toBe(placed.payment.reference);
  expect(link.searchParams.get('vnp_ReturnUrl')).toBe(merchant.returnUrl);
  expect(await ledger.dispatch(pay)).not.toHaveProperty('paymentUrl');
  expect((await scope(db=>order(db,placed.id))).pendingOperation).toBe('PAY');
  const packet=new URLSearchParams({vnp_TmnCode:merchant.code,vnp_TxnRef:placed.payment.reference,
    vnp_Amount:String(placed.total*100),vnp_ResponseCode:'00',vnp_TransactionStatus:'00',vnp_TransactionNo:'123456'});
  packet.sort();
  packet.set('vnp_SecureHash',createHmac('sha512',merchant.secret).update(packet.toString()).digest('hex'));
  await expect(ledger.notice(pay.key,new URLSearchParams())).rejects.toMatchObject({status:400});
  await Promise.all([ledger.notice(pay.key,packet),ledger.notice(pay.key,packet)]);
  expect(await scope(db=>db.query("SELECT 1 FROM order_history WHERE order_id=$1 AND event='payment.paid'",[placed.id]))).toMatchObject({rowCount:1});
  await advance('CONFIRM','PREPARE','PACK','DISPATCH','DELIVER');
  const variantId=placed.lines[0].id;
  const opened=await scope(db=>requestReturn(db,buyer,{orderId:placed.id,reason:'Đổi trả mẫu',lines:[{variantId,quantity:1}]}));
  const act=input=>scope(db=>actReturn(db,opened.id,{note:'Đã kiểm chứng',...input},owner));
  await act({action:'APPROVE'});
  const receipt=await act({action:'RECEIVE',lines:[{variantId,received:1,restocked:0}]});
  const refund={...pay,key:randomUUID(),kind:'REFUND',amountVnd:10000,returnId:opened.id,ip:'127.0.0.1',createdAt:'20261210100000'};
  await expect(ledger.approve({...refund,amountVnd:receipt.refundMaximum+1})).rejects.toMatchObject({status:400});
  await ledger.approve(refund);
  await expect(ledger.dispatch({...refund,amountVnd:9999})).rejects.toMatchObject({status:409});
  await expect(database.inShop(shops.nep,db=>db.query('SELECT 1 FROM settlement_operations'))).resolves.toMatchObject({rowCount:0});
  await Promise.all([ledger.dispatch(refund),ledger.dispatch(refund)]);
  expect((await ledger.dispatch(refund)).state).toBe('PENDING_RECONCILIATION');
  expect(sends).toBe(1);
  await expect(act({action:'CLOSE'})).rejects.toMatchObject({status:409});
  await expect(act({action:'REFUND',amount:10000,reference:'OTHER'})).rejects.toMatchObject({status:409});
  await expect(ledger.queryPayment(refund.key,{})).rejects.toMatchObject({status:409});
  const proof={account:merchant.code,orderId:placed.id,requestId:refund.key.replaceAll('-',''),amountVnd:10000,
    evidence:'REFUND-LINE-9',outcome:'REFUNDED',refundRef:'R9001'};
  await expect(ledger.review(refund.key,owner.id,{...proof,amountVnd:1})).rejects.toMatchObject({status:409});
  await expect(ledger.review(refund.key,buyer,proof)).rejects.toMatchObject({status:403});
  await Promise.all([ledger.review(refund.key,owner.id,proof),ledger.review(refund.key,owner.id,proof)]);
  await expect(ledger.review(refund.key,buyer,proof)).rejects.toMatchObject({status:403});
  expect((await scope(db=>order(db,placed.id))).payment.refunded).toBe(10000);
  expect((await scope(db=>order(db,placed.id))).pendingOperation).toBeNull();
  expect((await ledger.dispatch(refund)).state).toBe('CONFIRMED');
  expect(sends).toBe(1);
});

test('B2-04 · GHN không tạo lại vận đơn, thu COD, chuyển tiền và sao kê tách biệt',async()=>{
  let sends=0,transferred=false;
  const {ledger,scope,advance,owner,placed}=await settlementFixture('COD','GHN_MOCK',async url=>{
    if(url.endsWith('/create')) {sends++;throw new Error('Timeout');}
    return Response.json({code:200,data:{shop_id:812,order_code:'WAY123',client_order_code:placed.id,status:'delivered',
      cod_amount:placed.total,is_cod_collected:true,is_cod_transferred:transferred}});
  });
  await advance('CONFIRM','PREPARE','PACK');
  const ship={orderId:placed.id,actor:owner.id,kind:'SHIP',key:randomUUID(),amountVnd:placed.total,
    parcel:{recipient:'Khách mẫu',phone:'0900000000',address:'12 Đường Mẫu',ward:'Phường Mẫu',province:'TP. Hồ Chí Minh',
      location:'TWO_LEVEL',contents:'Đồ dùng mẫu',payer:'SHOP',size:{weight:400,length:20,width:10,height:10}}};
  await ledger.approve(ship);
  await Promise.all([ledger.dispatch(ship),ledger.dispatch(ship)]);
  expect(sends).toBe(1);
  await expect(advance('DISPATCH')).rejects.toMatchObject({status:409});
  await scope(async db=>{
    await db.query("UPDATE settlement_operations SET state='SENDING',updated_at=now()-interval '3 minutes' WHERE request_key=$1",[ship.key]);
    await commerceTick(db);
  });
  expect((await ledger.dispatch(ship)).state).toBe('PENDING_RECONCILIATION');
  await expect(ledger.findShipment(ship.key,'WRONG')).rejects.toMatchObject({status:400});
  await ledger.findShipment(ship.key,'WAY123');
  await expect(ledger.shipmentHint({shopId:813,orderCode:'WAY123'})).rejects.toMatchObject({status:409});
  await expect(ledger.shipmentHint({shopId:812,orderCode:'OTHER'})).rejects.toMatchObject({status:404});
  await expect(ledger.shipmentHint({shopId:812,orderCode:'WAY123',transferred:true})).resolves.toMatchObject({transferred:false});
  await advance('DELIVER');
  const input={action:'RECONCILE',reconcileAmount:placed.total,tracking:'WAY123',reference:'STMT-1',
    settlementDay:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())};
  const reconcile=data=>scope(db=>transition(db,placed.id,data,owner));
  await expect(ledger.verifyTransfer(ship.key)).rejects.toMatchObject({status:409});
  await expect(reconcile(input)).rejects.toMatchObject({status:409});
  transferred=true;
  await ledger.verifyTransfer(ship.key);
  for(const delta of [{tracking:'OTHER'},{settlementDay:'2000-01-01'},{reconcileAmount:1}])
    await expect(reconcile({...input,...delta})).rejects.toMatchObject({status:409});
  await Promise.all([reconcile(input),reconcile(input)]);
  await expect(reconcile({...input,reference:'OTHER'})).rejects.toMatchObject({status:409});
  expect((await scope(db=>order(db,placed.id))).timeline.filter(x=>x.event==='payment.reconciled')).toHaveLength(1);
  expect(sends).toBe(1);
});
