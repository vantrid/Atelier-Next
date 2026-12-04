'use client';

import {useState} from 'react';
import type {ServiceTicket,ServiceTicketDetail} from '@atelier/contracts';
import {ApiIssue,call,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '../resources';
import {Dialog} from '../commerce/ui';
import {Empty} from '../workspace';

const topics={DOMAIN:'Tên miền',BILLING:'Chứng từ và thanh toán',WEBSITE:'Website',STORAGE:'Lưu trữ',OTHER:'Khác'};
const states={OPEN:'Đang chờ',IN_PROGRESS:'Đang xử lý',RESOLVED:'Đã đóng'};
async function imagePayload(entry:FormDataEntryValue|null) {
  if(!(entry instanceof File)||!entry.size) return undefined;
  if(entry.size>1_125_000) throw new ApiIssue('Tệp ảnh vượt 1,1 MB.','UPLOAD_SIZE');
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result).split(',')[1]);
    reader.onerror=()=>reject(new ApiIssue('Không đọc được ảnh.','UPLOAD_READ'));
    reader.readAsDataURL(entry);
  });
}
export function SupportDesk({platform=false,userId}:{platform?:boolean;userId:string}) {
  const path=(platform?'platform/':'')+'saas/support';
  const tickets=useResource<ServiceTicket[]>(path);
  const action=useAction();
  const [selected,setSelected]=useState<string>();
  const [key,setKey]=useState(()=>crypto.randomUUID());
  return <section className="panel saas-section">
    <div className="panel-heading"><div><h2>Hỗ trợ dịch vụ</h2>
      <p>{platform?'Tiếp nhận yêu cầu và trao đổi theo ticket.':'Gửi câu hỏi về website, chứng từ hoặc tên miền.'}</p></div>
      {!platform&&<Dialog label="Tạo yêu cầu hỗ trợ" title="Gửi yêu cầu hỗ trợ">
        <form className="form-stack" onSubmit={event=>{
          event.preventDefault();const form=event.currentTarget;const data=new FormData(form);
          void action.run(async()=>{
            const row=await call<ServiceTicketDetail>(path,'POST',{key,subject:data.get('subject'),topic:data.get('topic'),
              priority:data.get('priority'),body:data.get('body'),image:await imagePayload(data.get('image'))});
            form.reset();setKey(crypto.randomUUID());setSelected(row.id);tickets.refresh();
          },'Đã mở yêu cầu hỗ trợ.');
        }}>
          <label>Chủ đề<input name="subject" required maxLength={120}/></label>
          <div className="form-grid"><label>Loại sự cố<select name="topic">{Object.entries(topics).map(([key,label])=>
            <option key={key} value={key}>{label}</option>)}</select></label>
          <label>Mức ưu tiên<select name="priority"><option value="NORMAL">Bình thường</option><option value="HIGH">Cao</option></select></label></div>
          <label>Nội dung<textarea name="body" maxLength={1200} required/></label>
          <label>Ảnh đính kèm (tối đa 1,1 MB)<input name="image" type="file" accept="image/jpeg,image/png,image/webp"/></label>
          <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Gửi hỗ trợ</button>
        </form>
      </Dialog>}
    </div>
    <Feedback notice={action.notice}/>
    <Data resource={tickets} render={items=>items.length?<div className="saas-list">{items.map(row=><article className="saas-list-row" key={row.id}>
      <div><strong>{row.subject}</strong><small>{topics[row.topic as keyof typeof topics]??row.topic} · {time(row.createdAt)}</small></div>
      <span className="saas-status">{states[row.state]}{row.priority==='HIGH'?' · Ưu tiên cao':''}</span>
      <div className="row-wrap">
        {platform&&row.state==='OPEN'&&<button className="button secondary" type="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
          await call(path+'/'+row.id+'/action','POST',{action:'CLAIM',version:row.version});setSelected(row.id);tickets.refresh();
        },'Đã tiếp nhận hỗ trợ.')}>Tiếp nhận yêu cầu</button>}
        {(!platform||row.assignedTo===userId)&&<button className="text-button" type="button" aria-pressed={selected===row.id}
          onClick={()=>setSelected(row.id)}>Đọc trao đổi</button>}
        {platform&&row.assignedTo&&row.assignedTo!==userId&&<small>Đã phân công</small>}
      </div>
    </article>)}</div>:<Empty>Chưa có yêu cầu hỗ trợ dịch vụ.</Empty>}/>
    {selected&&<TicketConversation key={selected} path={path} id={selected} platform={platform} changed={tickets.refresh}/>}
  </section>;
}
function TicketConversation({path,id,platform,changed}:{path:string;id:string;platform:boolean;changed:()=>void}) {
  const resource=useResource<ServiceTicketDetail>(path+'/'+id);
  const action=useAction();
  const [key,setKey]=useState(()=>crypto.randomUUID());
  return <Data resource={resource} render={row=><article className="form-stack saas-payment">
    <div className="row-between"><h3>{row.subject}</h3><span>{states[row.state]}</span></div>
    <div className="saas-ticket-history" aria-label="Lịch sử trao đổi">{row.posts.map(item=><div key={item.id}>
      <small>{item.role==='OWNER'?'Chủ cửa hàng':'Hỗ trợ nền tảng'} · {time(item.createdAt)}</small><p>{item.body}</p>
      {item.assetKey&&<a href={'/api/'+path+'/'+id+'/file/'+item.id} target="_blank" rel="noreferrer">Xem ảnh đính kèm</a>}
    </div>)}</div>
    {row.state!=='RESOLVED'&&<form className="form-stack" onSubmit={event=>{
      event.preventDefault();const form=event.currentTarget;const values=new FormData(form);
      void action.run(async()=>{
        await call(path+'/'+id+'/reply','POST',{key,body:values.get('body'),image:await imagePayload(values.get('image'))});
        form.reset();setKey(crypto.randomUUID());resource.refresh();changed();
      },'Đã gửi phản hồi.');
    }}><label>Phản hồi hỗ trợ<textarea name="body" maxLength={1200} required/></label>
      <label>Ảnh đính kèm<input name="image" type="file" accept="image/jpeg,image/png,image/webp"/></label>
      <div className="row-wrap"><button className="button" disabled={action.pending}>Gửi phản hồi</button>
        {platform&&row.state==='IN_PROGRESS'&&<button className="text-button" type="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
          await call(path+'/'+id+'/action','POST',{action:'RESOLVE',version:row.version});resource.refresh();changed();
        },'Đã đóng yêu cầu.')}>Đóng yêu cầu hỗ trợ</button>}</div></form>}
    <Feedback notice={action.notice}/>
  </article>}/>;
}
