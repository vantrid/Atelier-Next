'use client';

import { useState,type FormEvent } from 'react';
import type { Account,DemoJob } from '@atelier/contracts';
import { Assistant,JobRows } from '@/components/ai-ui';
import { Data,Feedback,useAction,useResource } from '@/components/resources';
import { SignOut } from '@/components/login-form';
import { call } from '@/lib/browser';
import { AddressBook } from './checkout-ui';
import { OrdersPanel } from './order-ui';
import { Inbox } from './support-ui';
import {ShoppingChat} from '@/components/ai-platform/chat';
import {MarketingConsent} from '@/components/ai-platform/business-ui';

type Section='orders'|'addresses'|'profile'|'support'|'ai';
const nav:Record<Section,string>={orders:'Đơn hàng',addresses:'Địa chỉ',profile:'Hồ sơ',support:'Hỗ trợ',ai:'Trợ lý AI'};
export function CustomerAccount({user,view,orderId}:{user:Account;view?:string;orderId?:string}) {
  const [active,setActive]=useState<Section>(view&&Object.hasOwn(nav,view)?view as Section:'orders');
  return <div className="customer-account">
    <div className="commerce-heading"><div><h1>Tài khoản</h1><p>{user.name}</p></div><SignOut/></div>
    <nav className="section-tabs" aria-label="Tài khoản">{(Object.keys(nav) as Section[]).map(key=>
      <button key={key} aria-current={key===active?'page':undefined} onClick={()=>setActive(key)}>{nav[key]}</button>)}</nav>
    {active==='orders'&&<OrdersPanel user={user}/>}
    {active==='addresses'&&<AddressBook/>}
    {active==='profile'&&<div className="form-stack"><Profile user={user}/><MarketingConsent/></div>}
    {active==='support'&&<Inbox user={user} orderId={orderId}/>}
    {active==='ai'&&<><section className="panel form-stack"><h2>Hội thoại tư vấn</h2><ShoppingChat orderId={orderId}/></section><AiHistory/></>}
  </div>;
}
function Profile({user}:{user:Account}) {
  const action=useAction();
  function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    void action.run(async()=>{await call('commerce/profile','PUT',{name:data.get('name')});},'Đã lưu hồ sơ.');
  }
  return <section className="panel"><div className="panel-heading"><h2>Hồ sơ cá nhân</h2></div>
    <form className="form-stack" onSubmit={save}><label>Tên hiển thị<input name="name" defaultValue={user.name} required maxLength={80}/></label>
      <label>Email<input value={user.email} readOnly/></label><Feedback notice={action.notice}/><div><button className="button" disabled={action.pending}>Lưu hồ sơ</button></div></form>
  </section>;
}
function AiHistory() {
  const jobs=useResource<DemoJob[]>('ai/jobs',3500);
  return <div className="form-stack"><Assistant signedIn inPortal onQueue={jobs.refresh}/>
    <section className="panel"><h2>Tác vụ của tôi</h2><Data resource={jobs} render={rows=><JobRows jobs={rows}/>}/></section></div>;
}
