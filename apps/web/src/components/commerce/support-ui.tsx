'use client';

import { useState,type FormEvent } from 'react';
import type { Account } from '@atelier/contracts';
import { call,time } from '@/lib/browser';
import { Data,Feedback,useAction,useResource } from '@/components/resources';
import { Badge,Dialog } from './ui';

type ThreadRow={id:string;subject:string;status:string;buyerId:string;assignedTo:string|null;customer:string;
  orderId:string|null;orderNumber:string|null;updatedAt:string};
type Thread=ThreadRow&{messages:{id:string;body:string;author:string;role:string;createdAt:string}[]};
export function Inbox({user,management=false,orderId}:{user:Account;management?:boolean;orderId?:string}) {
  const path=management?'commerce/manage/threads':'commerce/threads';
  const rows=useResource<ThreadRow[]>(path,6000);
  const [active,setActive]=useState<string>();
  return <section className="panel inbox"><div className="panel-heading"><h2>Hội thoại hỗ trợ</h2>
    {!management&&<Dialog label="Tạo yêu cầu hỗ trợ" title="Yêu cầu hỗ trợ"><NewThread orderId={orderId} saved={id=>{setActive(id);rows.refresh();}}/></Dialog>}</div>
    <div className="inbox-grid">
      <div className={'thread-list'+(active?' active-thread':'')}><Data resource={rows} render={data=>data.length?data.map(row=>
        <button type="button" key={row.id} aria-current={active===row.id?'true':undefined} onClick={()=>setActive(row.id)}>
          <strong>{row.subject}</strong><span>{row.customer} · {time(row.updatedAt)}</span><Badge state={row.status}/>
        </button>):<p className="empty">Chưa có hội thoại.</p>}/></div>
      {active?<ThreadBody key={active} path={path} id={active} user={user} management={management} reset={()=>setActive(undefined)} refresh={rows.refresh}/>:
        <p className="empty inbox-empty">Chọn hội thoại để xem nội dung.</p>}
    </div>
  </section>;
}
function NewThread({orderId,saved}:{orderId?:string;saved:(id:string)=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();
    const form=event.currentTarget;
    const data=new FormData(form);
    void action.run(async()=>{
      const created=await call<Thread>('commerce/threads','POST',{subject:data.get('subject'),text:data.get('text'),orderId:orderId??null});
      form.reset();saved(created.id);
    },'Đã gửi cho cửa hàng.');
  }}>
    <label>Chủ đề<input name="subject" maxLength={100} required/></label><label>Nội dung<textarea name="text" maxLength={1000} required/></label>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Gửi yêu cầu hỗ trợ</button>
  </form>;
}
function ThreadBody({path,id,user,management,reset,refresh}:{path:string;id:string;user:Account;management:boolean;reset:()=>void;refresh:()=>void}) {
  const item=useResource<Thread>(path+'/'+id,3500);
  const action=useAction();
  function send(type:string,text?:string,form?:HTMLFormElement) {
    void action.run(async()=>{await call(path+'/'+id+'/action','POST',{action:type,...(text?{text}:{})});item.refresh();refresh();form?.reset();},'Đã cập nhật hội thoại.');
  }
  return <Data resource={item} render={thread=>{
    const mine=thread.assignedTo===user.id;
    const canReply=thread.status!=='CLOSED'&&(!management||mine);
    return <>
      <div className="thread-content">
        <button className="text-button thread-back" onClick={reset}>Về danh sách hội thoại</button>
        <div className="row-between"><h3>{thread.subject}</h3><Badge state={thread.status}/></div>
        <ul className="messages">{thread.messages.map(message=><li key={message.id} data-role={message.role}>
          <div className="row-wrap"><strong>{message.author}</strong><time>{time(message.createdAt)}</time></div><p>{message.body}</p>
        </li>)}</ul>
        {canReply&&<form className="form-stack" onSubmit={(event:FormEvent<HTMLFormElement>)=>{
          event.preventDefault();const form=event.currentTarget;send('REPLY',String(new FormData(form).get('reply')),form);
        }}><label>Tin nhắn<textarea name="reply" maxLength={1000} required/></label>
          <button className="button" disabled={action.pending}>Gửi tin nhắn</button></form>}
        <Feedback notice={action.notice}/>
      </div>
      <aside className="thread-meta"><strong>{thread.customer}</strong>
        {thread.orderNumber&&<p>Đơn {thread.orderNumber}</p>}
        {thread.assignedTo&&<p>{mine?'Bạn đang phụ trách':'Đã có nhân viên phụ trách'}</p>}
        {management&&thread.status==='WAITING'&&<button className="button" disabled={action.pending} onClick={()=>send('CLAIM')}>Tiếp nhận hội thoại</button>}
        {management&&mine&&thread.status==='HUMAN'&&<Dialog label="Đóng hội thoại" title="Kết thúc hỗ trợ"><button className="button"
          disabled={action.pending} onClick={()=>send('CLOSE')}>Xác nhận đóng</button></Dialog>}
      </aside>
    </>;
  }}/>;
}
