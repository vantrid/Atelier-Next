'use client';

import {useState} from 'react';
import type {AiSupportView,AiWorkflowRow,AiWorkflowView} from '@atelier/contracts';
import {call,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '@/components/resources';
import {Dialog,Timeline} from '@/components/commerce/ui';
import {AiBadge,label,platformAi,Section,shopAi,workLabels} from './common';

const topicNames={WORKFLOW:'Quy trình',USAGE:'Mức sử dụng',PROVIDER:'Kết nối AI'};
const stateNames={OPEN:'Chờ hỗ trợ',IN_PROGRESS:'Đang xử lý',RESOLVED:'Đã đóng'};
export function TechnicalSupport({platform=false,shops=[]}:{platform?:boolean;shops?:{id:string;name:string}[]}) {
  const base=(platform?platformAi:shopAi)+'/support';
  const resource=useResource<AiSupportView[]>(base,4000);
  return <Section title="Hỗ trợ kỹ thuật AI" detail="Trace kỹ thuật được cấp quyền riêng cho từng yêu cầu."
    action={!platform&&<Dialog label="Gửi yêu cầu hỗ trợ AI" title="Yêu cầu hỗ trợ AI" triggerClass="button"><NewTicket saved={resource.refresh}/></Dialog>}>
    <Data resource={resource} render={rows=>rows.length?<div className="job-list">{rows.map(ticket=>
      <article key={ticket.id}><div className="row-between"><strong>{topicNames[ticket.topic]}</strong><span className="status">{stateNames[ticket.state]}</span></div>
        <p className="muted">{platform&&ticket.tenant?(shops.find(shop=>shop.id===ticket.tenant)?.name??ticket.tenant)+' · ':''}{time(ticket.createdAt)}</p>
        <p>{ticket.canReadTrace&&ticket.traceUntil?'Quyền xem trace đến '+time(ticket.traceUntil):'Chưa có quyền xem trace'}</p>
        <TicketActions base={base} ticket={ticket} platform={platform} saved={resource.refresh}/>
      </article>)}</div>:<p className="empty">Chưa có yêu cầu hỗ trợ kỹ thuật.</p>}/>
  </Section>;
}
function NewTicket({saved}:{saved:()=>void}) {
  const jobs=useResource<AiWorkflowRow[]>(shopAi+'/workflows');
  const [run,setRun]=useState('');
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    void action.run(async()=>{
      await call(shopAi+'/support','POST',{topic:data.get('topic'),runId:run||null,grantTrace:!!run&&data.has('grant')});saved();
    },'Đã gửi yêu cầu hỗ trợ.');
  }}>
    <label>Chủ đề<select name="topic">{Object.entries(topicNames).map(([key,name])=><option value={key} key={key}>{name}</option>)}</select></label>
    <Data resource={jobs} render={rows=><label>Workflow liên quan<select value={run} onChange={e=>setRun(e.target.value)}>
      <option value="">Chọn nếu cần gửi tham chiếu</option>{rows.map(row=><option value={row.id} key={row.id}>
        {workLabels[row.kind]} · {time(row.updatedAt)}</option>)}</select></label>}/>
    <label className="radio-row"><input name="grant" type="checkbox" disabled={!run}/> Cho phép người xử lý xem trace kỹ thuật trong 1 giờ</label>
    <p className="muted">Quyền này chỉ gồm bước xử lý, mã công cụ và mã lỗi. Có thể thu hồi sau khi gửi.</p>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Gửi hỗ trợ AI</button>
  </form>;
}
function TicketActions({base,ticket,platform,saved}:{base:string;ticket:AiSupportView;platform:boolean;saved:()=>void}) {
  const action=useAction();
  const [read,setRead]=useState<{data:{requestId:string;state:string};timeline:AiWorkflowView['timeline']}>();
  const doAction=(type:'CLAIM'|'RESOLVE'|'REVOKE')=>void action.run(async()=>{
    await call(base+'/'+ticket.id+'/action','POST',{action:type,version:ticket.version});saved();
  },'Đã cập nhật yêu cầu.');
  return <div className="row-wrap">
    {!platform&&ticket.canReadTrace&&<button className="button secondary" disabled={action.pending} onClick={()=>doAction('REVOKE')}>Thu hồi quyền xem trace</button>}
    {platform&&ticket.state==='OPEN'&&<button className="button" disabled={action.pending} onClick={()=>doAction('CLAIM')}>Tiếp nhận hỗ trợ</button>}
    {platform&&ticket.state==='IN_PROGRESS'&&<>
      {ticket.canReadTrace&&<Dialog label="Xem trace kỹ thuật" title="Trace đã được chia sẻ" onOpen={()=>void action.run(async()=>{
        setRead(undefined);setRead(await call(base+'/'+ticket.id+'/trace'));
      },'Đã ghi nhật ký truy cập.')}>
        {read&&ticket.canReadTrace&&<><div className="row-between"><code>{read.data.requestId}</code><AiBadge state={read.data.state}/></div>
          <Timeline>{read.timeline.map((row,index)=><li key={index}><span>{label(row.stage)} {row.tool&&'· '+row.tool}</span><time>{time(row.at)}</time></li>)}</Timeline></>}
        <Feedback notice={action.notice}/>
      </Dialog>}
      <button className="button secondary" disabled={action.pending} onClick={()=>doAction('RESOLVE')}>Đóng yêu cầu</button>
    </>}
    <Feedback notice={action.notice}/>
  </div>;
}
