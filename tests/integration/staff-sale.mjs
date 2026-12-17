import {spawn} from 'node:child_process';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {createServer} from 'node:net';
import assert from 'node:assert/strict';
import {expect} from '@playwright/test';
import environment from '../../scripts/integration/environment.mjs';
import {pause} from './walkthrough.mjs';

async function port(){
 const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');
 const number=listener.address().port;
 await new Promise(done=>listener.close(done));return number;
}
export async function pack({browser,lab,folder,order,staff,conn,database,observe,mark,store}){
 assert.match(database,/^atelier_restore_[a-f0-9]{12}$/);
 assert.equal(conn.user,'atelier_app');
 const next=join(lab,'next');
 const api=await port(),web=await port();
 const origin='http://drill.localhost:'+web;
 const env={...environment(),ATELIER_MODE:'local',ATELIER_PLATFORM_HOST:'admin-lab.localhost',
  ...(staff.buyers?{ATELIER_LAB_TENANT:staff.tenant,ATELIER_DRILL_SCOPE:database,PGOPTIONS:conn.options}:{}),
  ATELIER_API_URL:'http://127.0.0.1:'+api,ATELIER_API_PORT:String(api),ATELIER_WEB_PORT:String(web),
  ATELIER_EDGE_SECRET:randomBytes(32).toString('hex')};
 const children=[];
 async function run(cwd,args,extra,port,path){
  const child=spawn(process.execPath,args,{cwd,env:{...env,...extra},windowsHide:true,stdio:'ignore'});
  children.push([child,once(child,'exit')]);
  for(let i=0;i<60;i++){
   assert.equal(child.exitCode,null);
   if(await fetch('http://127.0.0.1:'+port+path).then(r=>r.ok,()=>false))return;
   await delay(200);
  }
  throw Error('Not ready '+path);
 }
 const staffPage=await browser.newPage();
 const roles=[];
 // Use the actual same-origin browser cookie jar and Chromium's loopback host resolver.
 const call=(page,path,method='GET',body)=>page.evaluate(async({path,method,body})=>{
  const response=await fetch('/api/'+path,{method,headers:{'content-type':'application/json'},
   body:JSON.stringify(body),redirect:'error'});
  return {status:response.status,text:await response.text()};
 },{path,method,body});
 async function login({email,password}){
  const page=await browser.newPage();
  roles.push(page);
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(origin+'/login');
  const response=await call(page,'auth/login','POST',{email,password});
  assert.equal(response.status,201,'Fixture role login');
  return page;
 }
 const access=async(page,path,data)=>{
  const response=await call(page,'commerce/manage/'+path,data?'POST':'GET',data);
  if(response.status>=400){
   const error=response.text;
   for(const text of [order.id,order.number,'0900000000','Địa chỉ giao','FIXTURE001'])assert(!error.includes(text));
  }
  return response.status;
 };
 try{
  await run(next,['apps/api/dist/main.js'],{ATELIER_DATABASE_URL:'postgresql://atelier_app:'+encodeURIComponent(conn.password)+'@127.0.0.1:55480/'+database},api,'/health');
  await run(join(next,'apps/web'),[join(next,'node_modules/next/dist/bin/next'),'start','-H','127.0.0.1','-p',String(web)],{},web,'/healthz');
  await staffPage.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await staffPage.goto(origin+'/login');
  await staffPage.getByLabel('Email',{exact:true}).fill(staff.email);
  await staffPage.getByLabel('Mật khẩu',{exact:true}).fill(staff.password);
  await staffPage.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(staffPage).toHaveURL(origin+'/staff');
  await expect(staffPage.getByRole('heading',{name:'Công việc đang chờ'})).toBeVisible();
  const loaded=staffPage.waitForResponse(r=>r.url().startsWith(origin+'/api/commerce/manage/orders?'));
  await staffPage.getByRole('navigation',{name:'Điều hướng quản lý'}).getByRole('button',{name:'Đơn hàng',exact:true}).click();
  const list=await loaded;
  assert.equal(list.status(),200);
  const rows=(await list.json()).rows;
  assert.equal(rows.filter(row=>row.id===order.id&&row.number===order.number).length,1);
  console.log('STAFF matched committed order in list',rows.length);
  await expect(staffPage.getByRole('heading',{name:'Danh sách đơn hàng'})).toBeVisible();
  await staffPage.getByRole('button',{name:order.number,exact:true}).click();
  await expect(staffPage.getByRole('heading',{name:'Đơn '+order.number})).toBeVisible();
  const attempt=action=>staffPage.evaluate(async({id,action})=>(await fetch('/api/commerce/manage/orders/'+id+'/action',{
   method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action})})).status,{id:order.id,action});
  assert.equal(await attempt('PACK'),409);
  const stock=await login(staff.INVENTORY),support=await login(staff.HANDOFF),owner=await login(staff.owner);
  if(staff.buyers)await (await import('./cluster-sale.mjs')).multiSale({staff,owner,stock,support,staffPage,login,call,store,browser,mark,folder,roles,
    paymentWorker:{conn,database,tenant:staff.tenant,next,env,checkExit:staff.checkExit}});
  const permissions={};
  const path='orders/'+order.id;
  for(const [role,page,allow] of [['INVENTORY',stock,'inventory'],['HANDOFF',support,'threads'],['ORDERS',staffPage,path]]){
   const row={};
   for(const target of ['inventory','threads',path,'finance']){
    const code=await access(page,target);
    assert.equal(code,target===allow?200:403,role+' '+target);
    row[target===path?'order':target]=code;
   }
   if(role!=='ORDERS'){
    row.confirm=await access(page,path+'/action',{action:'CONFIRM'});
    assert.equal(row.confirm,403);
   }
   permissions[role]=row;
  }
  const change=async(member,active,grants)=>{
   const response=await call(owner,'shop/staff/'+member.id,'PATCH',{active,grants});
   assert.equal(response.status,200);
   const result=JSON.parse(response.text);
   assert.equal(result.active,active);assert.deepEqual(result.grants,grants);
  };
  const steps=[];
  for(const [label,text,state] of [['Xác nhận đơn','Đã xác nhận','CONFIRMED'],['Bắt đầu chuẩn bị','Đang chuẩn bị','PREPARING'],['Xác nhận đóng gói','Đã đóng gói','PACKED']]){
   await staffPage.getByRole('button',{name:label,exact:true}).click();
   await staffPage.getByRole('dialog',{name:label,exact:true}).getByRole('button',{name:'Xác nhận thao tác'}).click();
   await expect(staffPage.locator('.order-hero .panel-heading').getByText(text,{exact:true})).toBeVisible();
   const result=await observe();
   assert.equal(result.length,1);assert.equal(result[0].id,order.id);assert.equal(result[0].status,state);
   steps.push(state);
   if(state==='CONFIRMED'){
    await change(staff.INVENTORY,true,[]);
    assert.equal(await access(stock,'inventory'),403);
    await change(staff.HANDOFF,false,[]);
    assert.equal(await access(support,'threads'),401);
    assert.equal(await access(support,path+'/action',{action:'PREPARE'}),401);
    assert.equal(await access(staffPage,path),200);
    mark('staffAccess',{order:order.id,permissions,at:state,grantRemoved:403,sessionRevoked:401,writeDenied:401,packer:200});
   }
  }
  assert.equal(await attempt('TRANSIT'),403);
  const windowReady=staffPage.waitForEvent('popup');
  await staffPage.getByRole('button',{name:'In phiếu đóng gói'}).click();
  const slip=await windowReady;
  try{
   await expect(slip.getByRole('heading',{name:'Phiếu đóng gói'})).toBeVisible();
   await expect(slip.locator('body')).toContainText(order.number);
   await expect(slip.locator('body')).not.toContainText('0900000000');
   await slip.screenshot({path:join(folder,'packing.png')});
   mark('packingSlip',{order:order.id,staff:true,phone:false});
  }finally{await slip.close()}
  await staffPage.screenshot({path:join(folder,'staff-sale.png')});
  await pause(staffPage,'Nhân viên đã xác nhận, chuẩn bị và đóng gói đúng đơn khách vừa đặt trên Fashion.');
  mark('staffSale',{order:order.id,login:true,wrongStep:409,shippingDenied:403,guestSaw:steps});
 }finally{
  for(const page of roles)await page.close();
  await staffPage.close();
  for(const [child,finished] of children.reverse()){if(child.exitCode===null)child.kill();await finished}
 }
}
