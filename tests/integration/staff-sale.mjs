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
export async function pack({browser,lab,folder,order,staff,conn,database,observe,mark}){
 assert.match(database,/^atelier_restore_[a-f0-9]{12}$/);
 assert.equal(conn.user,'atelier_app');
 const next=join(lab,'next');
 const api=await port(),web=await port();
 const origin='http://drill.localhost:'+web;
 const env={...environment(),ATELIER_MODE:'local',ATELIER_PLATFORM_HOST:'admin-lab.localhost',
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
  const steps=[];
  for(const [label,text,state] of [['Xác nhận đơn','Đã xác nhận','CONFIRMED'],['Bắt đầu chuẩn bị','Đang chuẩn bị','PREPARING'],['Xác nhận đóng gói','Đã đóng gói','PACKED']]){
   await staffPage.getByRole('button',{name:label,exact:true}).click();
   await staffPage.getByRole('dialog',{name:label,exact:true}).getByRole('button',{name:'Xác nhận thao tác'}).click();
   await expect(staffPage.locator('.order-hero .panel-heading').getByText(text,{exact:true})).toBeVisible();
   const result=await observe();
   assert.equal(result.length,1);assert.equal(result[0].id,order.id);assert.equal(result[0].status,state);
   steps.push(state);
  }
  assert.equal(await attempt('TRANSIT'),403);
  await staffPage.screenshot({path:join(folder,'staff-sale.png')});
  await pause(staffPage,'Nhân viên đã xác nhận, chuẩn bị và đóng gói đúng đơn khách vừa đặt trên Fashion.');
  mark('staffSale',{order:order.id,login:true,wrongStep:409,shippingDenied:403,guestSaw:steps});
 }finally{
  await staffPage.close();
  for(const [child,finished] of children.reverse()){if(child.exitCode===null)child.kill();await finished}
 }
}
