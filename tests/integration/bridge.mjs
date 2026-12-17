import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync,realpathSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {join,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {Client} from 'pg';
import dns from 'node:dns';

// Playwright's Node request client does not use Chromium's .localhost resolver.
// Pin only the synthetic hosts in this process. Keep the URL, Host and Origin.
const lookup=dns.promises.lookup.bind(dns.promises);
dns.promises.lookup=(host,options)=>lookup(host==='fashion-lab.localhost'?'127.0.0.1':host,options);
const {chromium}=await import('@playwright/test');

const root=resolve('.atelier/integration-lab'),storage=join(root,'next/.atelier/bridge');
const load=p=>JSON.parse(readFileSync(join(storage,p)));
const accounts=load('lab-accounts.json');
const out=join(root,'checks-'+Date.now());mkdirSync(out);
const evidence={build:JSON.parse(readFileSync(join(root,'build.json'))).sum,checks:[]};
const mark=(check,detail)=>{evidence.checks.push({check,detail});writeFileSync(join(out,'checks.json'),JSON.stringify(evidence,null,2));console.log(check)};
console.log(out);
const mode=process.argv[2]||'read';
const withdraw=process.argv.includes('withdraw');
if(withdraw)assert(mode==='onboard'?/\\integration-lab\\onboard-\d{13}\\\.atelier\\integration-lab$/.test(realpathSync(root)):
 realpathSync(root).endsWith('integration-lab\\withdraw\\.atelier\\integration-lab'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--no-proxy-server']});
const contexts=[];
const store='http://fashion-lab.localhost:3801';
async function login(key,host=['admin','reviewer'].includes(key)?'admin-lab':'shop-lab',user=accounts[key]){
 const baseURL='http://'+host+'.localhost:3800';
 const context=await browser.newContext({baseURL,viewport:{width:1440,height:900}});
 contexts.push(context);
 const page=await context.newPage();page.setDefaultTimeout(10000);
 await page.route('**/*',r=>new URL(r.request().url()).hostname.endsWith('.localhost')?r.continue():r.abort());
 await page.goto('/login');
 const request=(route,input)=>page.evaluate(async ({route,input})=>{
  const res=await fetch('/api/'+route,{method:input?'POST':'GET',headers:input?{'Content-Type':'application/json'}:{},body:input?JSON.stringify(input):undefined});
  return {code:res.status,data:await res.json()};
 },{route,input});
 const result=await request('auth/login',user);
 assert.equal(result.code<300,true,'login '+key+' '+result.code);
 const api=async (path,body,expected)=>{
  const {code,data}=await request('integration/'+path,body);
  if(expected)assert.equal(code,expected,path+' '+code);
  else if(code>=300)throw Error(path+' '+code+' '+data.code+' '+data.message);
  return data;
 };
 return {api,page,request};
}
const catalog=async()=>await (await fetch('http://127.0.0.1:3801/api/products')).json();
const database=new Client({host:'127.0.0.1',port:55480,user:'atelier_app',database:'postgres',password:load('pg-config.json').runtime});
try{
 await database.connect();
 async function demos(){
  const hashes={};
  for(const slug of ['nep','moc','bep']){
   await database.query('BEGIN');
   try{
    const shop=(await database.query('SELECT s.id,s.ai_limit,d.host FROM shops s JOIN domains d ON s.id=d.tenant_id WHERE slug=$1',[slug])).rows[0];
    await database.query("SELECT set_config('atelier.tenant_id',$1,true)",[shop.id]);
    const rows=async sql=>(await database.query(sql)).rows;
    const owner=await rows("SELECT id,active FROM shop_users WHERE role='OWNER' ORDER BY id");
    const prices=await rows('SELECT id,sku,price,on_hand,reserved FROM variants ORDER BY id');
    const products=await rows('SELECT id,price FROM products ORDER BY id');
    assert.equal(products.length,slug==='bep'?2:4);
    assert.equal((await rows('SELECT id FROM orders')).length,1);
    assert(owner.length&&prices.length);
    hashes[slug]=sha(JSON.stringify({shop,owner,prices,products}));
   }finally{await database.query('ROLLBACK')}
  }
  return hashes;
 }
 const beforeDemos=await demos();
 const original=await catalog();
 evidence.fixture=sha(JSON.stringify(original));
 const admin=await login('admin'),review=await login('reviewer'),owner=await login('owner'),staff=await login('staff');
 const source={host:'fashion-lab.localhost',source:'fashion-fixture',prefix:'/',driver:'fashion-v1'};
 let v=await admin.api('admin');
 if(!v.site){
  await admin.api('preview',{...source,prefix:'/wrong'},400);
  await admin.api('preview',{...source,driver:'unknown'},400);
  await admin.api('preview',{...source,source:'wrong'},400);
  await admin.api('preview',{...source,host:'other.localhost'},400);
  if(mode==='onboard'){
   for(const sql of ["created_at=clock_timestamp()-interval '16 minutes'","preview=jsonb_set(preview,'{capabilities,write}','[]')"]){
    const stale=(await admin.api('preview',source)).pending;
    await database.query('BEGIN');
    await database.query("SELECT set_config('atelier.tenant_id',$1,true)",[v.tenant]);
    assert.equal((await database.query('UPDATE integration_runs SET '+sql+' WHERE id=$1',[stale.id])).rowCount,1);
    await database.query('COMMIT');
    await review.api('approve',{id:stale.id,digest:stale.digest},409);
    assert.equal((await review.api('admin')).state,'UNREGISTERED');
   }
   mark('ON13.expired+modified-preview');
  }
  const p=(await admin.api('preview',source)).pending;
  assert.deepEqual(p.capabilities.write,['content']);
  assert.equal(p.capabilities.route,'/shop');
  assert.notEqual(p.capabilities.digest,p.digest);
  mark('ON07.signed',p.capabilities);
  const decision={id:p.id,digest:p.digest};
  await admin.api('approve',decision,409);
  await review.api('approve',{...decision,digest:'0'.repeat(64)},409);
  v=await review.api('approve',decision);
  assert.equal((await review.api('approve',decision)).site,v.site);
  await admin.api('preview',source,409);
  mark('IT01.preview+approve+replay',p.digest);
 }
 async function control(action){
  v=await admin.api('control',{action,epoch:v.epoch,digest:v.digest});
 }
 async function settled(state){
  for(let n=0;n<45;n++){
   v=await admin.api('admin');
   if(v.metrics.failed||v.metrics.unknown)throw Error('Delivery '+v.deliveries[0].last_error);
   if(v.state===state&&!v.metrics.pending)return;
   await delay(400);
  }
  throw Error('Unsettled '+v.state);
 }
 if(v.state==='PAUSED')await control('resume');
 if(v.state==='READ_ONLY')await control('sync');
 const data=v.snapshot.items;
 assert.equal(data.length,original.length);
 for(const p of data){
  const q=original.find(x=>x.id===p.id);
  for(const k of ['name','description','sku','category','price','revision','variants'])assert.deepEqual(p[k],q[k]);
  assert.equal(p.album.length,q.images.length);
  for(const asset of p.album.flatMap(a=>[a.file,a.thumbnail])){
   const res=await fetch('http://127.0.0.1:3801'+asset.url);
   assert.equal(sha(Buffer.from(await res.arrayBuffer())),asset.sha);
  }
 }
 assert.equal(sha(JSON.stringify(await catalog())),evidence.fixture);
 mark('M1.catalog+media+unchanged',{products:data.length,variants:data.flatMap(x=>x.variants).length,tenant:v.tenant,site:v.site});
 const bad=await fetch('http://127.0.0.1:3801/internal/fashion-v1',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
 assert.equal(bad.status,403);
 const customer=await login('customer');
 await customer.api('shop',null,403);
 await owner.api('admin',null,404);
 const count=async()=>Number((await database.query('SELECT count(*) n FROM external_ids')).rows[0].n);
 assert.equal(await count(),0);
 for(const shop of ['nep','moc','bep','shop-lab']){
  await database.query('BEGIN');
  const tenant=(await database.query('select id from shops where slug=$1',[shop])).rows[0].id;
  await database.query("select set_config('atelier.tenant_id',$1,true)",[tenant]);
  if(shop==='shop-lab')assert((await count())>=data.length*4);
  else{
   assert.equal(await count(),0);
   const other=await login('owner',shop,load('demo-accounts.json')[shop+'owner']);
   await other.api('shop',null,404);
  }
  await database.query('ROLLBACK');
 }
 mark('IT20.bind+cross-shop+customer+unsigned');
 await admin.page.goto('/admin');
 await admin.page.getByRole('button',{name:'Website',exact:true}).first().click();
 await admin.page.getByText('Site ID · '+v.site).first().waitFor();
 await admin.page.screenshot({path:join(out,'admin.png'),fullPage:true});
 await owner.page.goto('/owner');
 await owner.page.getByRole('heading',{name:data[0].name,exact:true}).first().waitFor();
 await owner.page.screenshot({path:join(out,'owner.png'),fullPage:true});
 await staff.page.goto('/staff');
 await staff.page.getByRole('heading',{name:data[0].name,exact:true}).first().waitFor();
 mark('IT03+IT04+IT05.portal');
 if(mode==='onboard'){
  const confirm={site:v.site,digest:v.digest,epoch:v.epoch,url:store+'/shop',scope:'READ_ONLY',guide:'stop-resume-v1'};
  await staff.api('handover',confirm,403);
  await customer.api('handover',confirm,403);
  await owner.api('handover',{...confirm,epoch:1},409);
  await owner.api('handover',{...confirm,url:store+'/wrong'},400);
  await owner.page.getByText('Bàn giao kỹ thuật cửa hàng mẫu',{exact:true}).click();
  await owner.page.getByRole('button',{name:/Xác nhận URL/}).click();
  const receipt=(await owner.page.getByText(/^Biên nhận kỹ thuật/).innerText()).split(' · ')[1];
  assert.match(receipt,/^[0-9a-f]{64}$/);
  assert((await admin.api('admin')).history.some(x=>x.event==='integration.handover.'+receipt));
  mark('ON18.synthetic.owner+staff+scope+guide',{receipt,site:v.site,epoch:v.epoch,userAcceptance:false});
 }
 if(mode==='onboard'||mode==='content'){
  const page=admin.page;
  const sourceFilter=page.getByRole('combobox',{name:'Nguồn website',exact:true});
  assert.equal(await sourceFilter.count(),1,'Expected an accessible website source filter');
  const box=page.getByRole('region',{name:'Kết nối Atelier-Fashion'});
  await sourceFilter.selectOption('native');
  await box.waitFor({state:'hidden'});
  await page.getByRole('heading',{name:'Website đã cung cấp'}).waitFor();
  await sourceFilter.selectOption('external');
  await page.getByRole('heading',{name:'Website đã cung cấp'}).waitFor({state:'hidden'});
  await box.getByText('Site ID · '+v.site,{exact:true}).waitFor();
  await box.getByText('Tenant shop-lab · '+v.tenant,{exact:true}).waitFor();
  await box.getByText('Chi tiết đồng bộ website ngoài',{exact:true}).click();
  await box.getByText(/fashion-lab\.localhost\/ · Chỉ đọc/).waitFor();
  for(const [button,state] of [['Tạm dừng','PAUSED'],['Tiếp tục','READ_ONLY']]){
   await box.getByRole('button',{name:button,exact:true}).click();
   const changed=page.waitForResponse(r=>r.url().endsWith('/integration/control'));
   await box.getByRole('group',{name:'Xác nhận thay đổi'}).getByRole('button',{name:'Xác nhận',exact:true}).click();
   const response=await changed;
   assert.equal(response.status(),201);
   v=await admin.api('admin');
   assert.equal(v.state,state);
   assert(v.history.some(row=>row.event==='integration.'+(state==='PAUSED'?'pause':'resume')));
   if(state==='PAUSED'){
    await box.getByText(/Chủ shop và nhân viên không thể đọc/).waitFor();
    for(const user of [owner,staff])assert.deepEqual(await user.api('shop'),{state:'PAUSED'});
    await box.screenshot({path:join(out,'admin-paused.png')});
   }else await box.getByText(/fashion-lab\.localhost\/ · Chỉ đọc/).waitFor();
  }
  mark('IT03.filter+pause+roles+resume+audit',{site:v.site,epoch:v.epoch});
 }
 const p=data[0];
 const body=()=>({product:p.id,name:p.name,description:p.description,category:p.category,epoch:v.epoch,digest:v.digest});
 await staff.api('content',body(),403);
 if(v.state==='READ_ONLY'){
  await owner.api('content',body(),409);
  await control('pause');assert.equal((await owner.api('shop')).snapshot,undefined);
  await control('resume');assert.equal(v.state,'READ_ONLY');
  mark('M1.pause+resume+write-denied');
 }
 if(mode==='identity'){
  await (await import('./subject.mjs')).exercise({v,owner,staff,customer,database,login,mark});
 }
 if(mode==='crash'){
  await (await import('./worker-crash.mjs')).exercise({root,owner,control,settled,current:()=>v,catalog,mark});
 }
 if(mode==='race'){
  assert(realpathSync(root).endsWith('integration-lab\\m2\\.atelier\\integration-lab'));
  assert.equal(v.state,'READ_ONLY');
  assert.equal(v.snapshot.studio.drafts.length,0);
  const {watermark,epoch,snapshot}=v;
  const token=()=>({epoch:v.epoch,digest:v.digest});
  const compete=async(actor,path,inputs)=>{
   const codes=await actor.page.evaluate(async({path,inputs})=>Promise.all(inputs.map(async body=>{
    const res=await fetch('/api/integration/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    await res.text();
    return res.status;
   })),{path,inputs});
   assert.equal(codes.filter(code=>code>=200&&code<300).length,1,JSON.stringify(codes));
   assert.equal(codes.filter(code=>code===409).length,1);
   return codes;
  };
  const duplicate=action=>[1,2].map(()=>({action,...token()}));
  const locks=await (await import('./epoch-race.mjs')).epochRace({root,load,view:v,
   lock:()=>compete(admin,'control',duplicate('lock')),settled,mark});
  assert.equal(v.epoch,epoch+1);
  assert.equal(v.watermark,watermark+1);
  const old=token();
  const edits=['A','B'].map(tag=>({...old,brand:'Fixture '+tag+' '+randomUUID().slice(0,8)}));
  const writes=await compete(owner,'brand',edits);
  await settled('ACTIVE');
  v=await admin.api('admin');
  assert.equal(v.watermark,watermark+2);
  assert.equal(v.snapshot.brand,edits[writes.findIndex(c=>c<300)].brand);
  await owner.api('brand',edits.find((_,i)=>writes[i]===409),409);
  await owner.api('brand',{...token(),brand:snapshot.brand});
  await settled('ACTIVE');
  v=await admin.api('admin');
  assert.equal(v.snapshot.brand,snapshot.brand);
  const prior=token();
  const releases=await compete(admin,'control',duplicate('release'));
  await settled('READ_ONLY');
  await owner.api('brand',{...prior,brand:'Fixture stale'},409);
  v=await admin.api('admin');
  assert.equal(v.epoch,epoch+2);
  assert.equal(v.watermark,watermark+4);
  assert.deepEqual(v.snapshot.items,snapshot.items);
  assert.equal(v.snapshot.brand,snapshot.brand);
  assert.deepEqual(await catalog(),original);
  mark('admin+owner.concurrent+stale+release',{locks,writes,releases,epoch:v.epoch,watermark:v.watermark});
 }
 if(mode==='load'){
  assert(realpathSync(root).endsWith('integration-lab\\m2\\.atelier\\integration-lab'));
  for(const actor of [staff,review,owner])await actor.page.context().close();
  if(process.argv.includes('recover-load')){
   assert.equal(v.state,'ACTIVE');
   assert.equal(v.metrics.pending+v.metrics.failed+v.metrics.unknown,0);
   assert.equal(v.snapshot.studio.drafts.length,0);
   assert.equal(String(v.epoch),process.argv.at(-1));
   await control('release');await settled('READ_ONLY');
   mark('load.recovered',v.epoch);
  }
  await (await import('./adapter-load.mjs')).measure({root,admin,control,settled,current:()=>v,mark,database});
 }
 if(mode==='studio'){
  assert(realpathSync(root).endsWith('integration-lab\\m2\\.atelier\\integration-lab'));
  await (await import('./studio.mjs')).exercise({owner,staff,admin,store,browser,catalog,mark,out,accounts,root,database,login,
   control,settled,current:()=>v});
 }
 if(mode==='content'){
  if(v.state==='READ_ONLY')await control('lock');
  await settled('ACTIVE');
  const brand=v.snapshot.brand;
  if(process.argv.includes('recovery')){
   // Simulate the delivery journal after an ambiguous network failure before the remote commit.
   const event={id:randomUUID(),type:'BRAND',brand,seq:v.watermark+1,epoch:v.epoch};
   await database.query('BEGIN');
   await database.query("SELECT set_config('atelier.tenant_id',$1,true)",[v.tenant]);
   await database.query("INSERT INTO integration_deliveries(tenant_id,site_id,event_id,seq,epoch,payload,state,last_error) VALUES(current_tenant(),$1,$2,$3,$4,$5,'UNKNOWN','OFFLINE')",[v.site,event.id,event.seq,event.epoch,event]);
   const who=(await database.query("SELECT u.id,s.digest FROM shop_users u JOIN shop_sessions s ON u.id=s.user_id AND u.tenant_id=s.tenant_id WHERE u.role='OWNER' ORDER BY s.expires_at DESC LIMIT 1")).rows[0];
   await database.query("UPDATE integration_deliveries SET principal=$2,session_proof=$3 WHERE event_id=$1",[event.id,who.id,sha(who.digest)]);
   const revoke=process.argv.includes('expire');
   if(revoke){
    assert(realpathSync(root).endsWith('integration-lab\\m2\\.atelier\\integration-lab'));
    const removed=await database.query("DELETE FROM shop_sessions WHERE user_id=$1 AND digest=$2 AND host='shop-lab.localhost'",[who.id,who.digest]);
    assert.equal(removed.rowCount,1);
   }
   await database.query('COMMIT');
   if(revoke){
    await control('recover');
    for(let n=0;n<45&&!v.metrics.failed;n++){await delay(400);v=await admin.api('admin')}
    assert.equal(v.metrics.failed,1);
    assert.equal(v.watermark,event.seq-1);
    assert.equal(v.deliveries[0].last_error,'AUTHORITY');
    const region=admin.page.getByRole('region',{name:'Kết nối Atelier-Fashion'});
    await region.getByRole('button',{name:'Làm mới',exact:true}).click();
    await region.getByText('Lệnh #'+event.seq+' · DEAD · AUTHORITY',{exact:true}).waitFor();
    await region.screenshot({path:join(out,'admin-dead.png')});
    mark('T47.epoch+failed-delivery',{seq:event.seq,reason:'AUTHORITY'});
    const decision={id:event.id,digest:v.digest};
    await staff.api('reconfirm',decision,403);
    const fresh=await login('owner');
    await fresh.api('reconfirm',{...decision,digest:'0'.repeat(64)},409);
    await fresh.api('reconfirm',decision);
    owner.api=fresh.api;
    mark('authority.revoked+dead+owner-reconfirm',event.seq);
   }
   await owner.api('brand',{brand,epoch:v.epoch,digest:v.digest},409);
   await control('recover');await settled('ACTIVE');
   assert.equal(v.watermark,event.seq);
   assert.equal(v.snapshot.brand,brand);
   await admin.api('control',{action:'recover',epoch:v.epoch,digest:v.digest},409);
   mark('recover.unknown+receipt+ack',event.seq);
  }
  await owner.api('brand',{brand:'Atelier Lab',epoch:v.epoch,digest:v.digest});
  await settled('ACTIVE');
  const health=async()=>await (await fetch('http://127.0.0.1:3801/api/health')).json();
  assert.equal((await health()).shopName,'Atelier Lab');
  await owner.api('brand',{brand,epoch:v.epoch,digest:v.digest});
  await settled('ACTIVE');
  assert.equal((await health()).shopName,brand);
  mark('M2.brand.reverse');
  const before=v.watermark;
  const edited=p.name+' · Mẫu';
  await owner.api('content',{...body(),price:100},400);
  await owner.api('content',{...body(),epoch:v.epoch-1},409);
  await owner.api('content',{...body(),sku:data[1].sku},409);
  await owner.api('content',{...body(),name:edited,sku:'TEST-'+p.sku,alt:'Ảnh thử',description:'Mô tả mẫu kiểm thử'});
  await settled('ACTIVE');
  assert.equal(v.watermark,before+1);
  const live=(await catalog()).find(q=>q.id===p.id);
  assert.equal(live.name,edited);assert.equal(live.sku,'TEST-'+p.sku);
  assert.equal(live.images.find(i=>i.cover).alt,'Ảnh thử');
  assert.equal(live.description,'Mô tả mẫu kiểm thử');assert.equal(live.price,p.price);assert.deepEqual(live.variants,p.variants);
  const client=await browser.newPage();
  await client.goto(store+'/shop');
  const filter=await (await fetch('http://127.0.0.1:3801/api/products/page?page=1&pageSize=1&q=TEST-'+p.sku)).json();
  assert.equal(filter.items[0].id,p.id);assert.equal(filter.total,1);
  const first=await (await fetch('http://127.0.0.1:3801/api/products/page?page=1&pageSize=2')).json();
  const second=await (await fetch('http://127.0.0.1:3801/api/products/page?page=2&pageSize=2')).json();
  assert.deepEqual([...first.items,...second.items].map(i=>i.id),original.slice(0,4).map(i=>i.id));
  await client.getByText(edited,{exact:true}).first().waitFor({timeout:8000});
  for(const width of [375,768,1024,1440]){
   await client.setViewportSize({width,height:900});
   await client.screenshot({path:join(out,'store-'+width+'.png'),fullPage:true});
  }
  mark('M2.owner+worker+store+epoch+no-price',v.watermark);
  await owner.api('content',{...body(),sku:p.sku,alt:p.album.find(a=>a.cover).alt});await settled('ACTIVE');
  await control('release');await settled('READ_ONLY');
  const after=await catalog();
  assert.deepEqual(after.map(({revision,...q})=>q),original.map(({revision,...q})=>q));
  mark('M2.reverse+release',v.epoch);
 }
 assert.deepEqual(await demos(),beforeDemos);
 mark('IT24.demo-hashes',beforeDemos);
 if(withdraw){
  await control('pause');
  await control('revoke');
  assert.equal(v.state,'REVOKED');
  await admin.api('control',{action:'resume',epoch:v.epoch,digest:v.digest},409);
  await control('detach');
  assert.equal(v.state,'DETACHED');
  assert.deepEqual(await owner.api('shop'),{state:'DETACHED'});
  await owner.api('content',body(),409);
  assert.deepEqual((await catalog()).map(({revision,...q})=>q),original.map(({revision,...q})=>q));
  assert.deepEqual(await demos(),beforeDemos);
  mark('IT22.content.detach',v.state);
 }
}finally{await database.end();await browser.close()}
