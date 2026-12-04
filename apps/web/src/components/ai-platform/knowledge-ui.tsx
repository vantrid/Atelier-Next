'use client';

import {useState,type FormEvent} from 'react';
import type {AiSchedule,KnowledgeDoc,KnowledgeRevision} from '@atelier/contracts';
import {call,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '@/components/resources';
import {Dialog} from '@/components/commerce/ui';
import {AiBadge,Section,shopAi} from './common';

const kinds={POLICY:'Chính sách',FAQ:'Câu hỏi thường gặp',PRODUCT_GUIDE:'Hướng dẫn sản phẩm',BRAND:'Thương hiệu',OPERATIONS:'Nghiệp vụ nội bộ'};
const audiences={PUBLIC:'Khách và nhân viên',STAFF:'Nhân viên và chủ shop',OWNER:'Chủ shop'};
const docs=shopAi+'/knowledge';
export function KnowledgePanel() {
  const list=useResource<KnowledgeDoc[]>(docs);
  const [active,setActive]=useState<string>();
  return <Section title="Kho tri thức" detail="Văn bản và Markdown. Chỉ bản được kích hoạt mới có mặt trong kết quả tìm."
    action={<Dialog label="Tạo tài liệu" title="Tạo tài liệu tri thức" triggerClass="button">
      <KnowledgeForm saved={id=>{setActive(id);list.refresh();}}/>
    </Dialog>}>
    <Data resource={list} render={rows=>active&&rows.some(row=>row.id===active)?
      <><div><button className="button secondary" onClick={()=>setActive(undefined)}>Về danh sách tài liệu</button></div>
        <DocumentDetail doc={rows.find(row=>row.id===active)!} refreshed={list.refresh} removed={()=>{setActive(undefined);list.refresh();}}/></>:
      rows.length?<div className="table-wrap" role="region" tabIndex={0} aria-label="Tài liệu tri thức"><table>
        <thead><tr><th>Tài liệu</th><th>Đối tượng</th><th>Phiên bản</th><th>Trạng thái</th><th>Cập nhật</th></tr></thead>
        <tbody>{rows.map(doc=><tr key={doc.id}><td><button className="text-button" onClick={()=>setActive(doc.id)}>{doc.title}</button>
          <small>{kinds[doc.kind]}</small></td><td>{audiences[doc.audience]}</td>
          <td>{doc.revision}{doc.activeRevision&&doc.revision!==doc.activeRevision&&<small>Đang dùng bản {doc.activeRevision}</small>}</td>
          <td><AiBadge state={doc.status}/></td><td>{time(doc.updatedAt)}</td></tr>)}</tbody></table></div>:
        <p className="empty">Chưa có tài liệu trong cửa hàng.</p>}/>
  </Section>;
}
function KnowledgeForm({saved,previous}:{saved:(id:string)=>void;previous?:KnowledgeRevision}) {
  const action=useAction();
  const [text,setText]=useState(previous?.content??'');
  const [fileError,setFileError]=useState('');
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields=Object.fromEntries(new FormData(event.currentTarget));
    void action.run(async()=>{
      const next=await call<KnowledgeDoc>(docs+(previous?'/'+previous.id:''),previous?'PUT':'POST',
        {...fields,content:text,version:previous?.revision});saved(next.id);
    },'Đã lưu bản nháp.');
  }
  return <form className="form-stack" onSubmit={submit}>
    <label>Tiêu đề tài liệu<input name="title" required maxLength={100} defaultValue={previous?.title}/></label>
    <div className="form-grid"><label>Nhóm nội dung<select name="kind" defaultValue={previous?.kind??'FAQ'}>
      {Object.entries(kinds).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label>
      <label>Phạm vi đọc<select name="audience" defaultValue={previous?.audience??'OWNER'}>
        {Object.entries(audiences).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label>
    </div>
    <div className="form-grid"><label>Định dạng<select name="format" defaultValue={previous?.format??'TEXT'}>
      <option value="TEXT">Văn bản</option><option value="MARKDOWN">Markdown</option></select></label>
      <label>Nạp tệp văn bản<input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={async event=>{
        const file=event.target.files?.[0];
        if(!file) return;
        if(!/\.(md|txt)$/i.test(file.name)||file.size>12000) {setFileError('Chọn tệp .txt hoặc .md tối đa 12 KB.');return;}
        try {setText(await file.text());setFileError('');} catch {setFileError('Không đọc được tệp.');}
      }}/></label></div>
    {fileError&&<p className="notice danger" role="alert">{fileError}</p>}
    <label>Nội dung tài liệu<textarea value={text} onChange={e=>setText(e.target.value)} rows={8} maxLength={8000} required/></label>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu bản nháp</button>
  </form>;
}
function DocumentDetail({doc,refreshed,removed}:{doc:KnowledgeDoc;refreshed:()=>void;removed:()=>void}) {
  const values=useResource<KnowledgeRevision[]>(docs+'/'+doc.id);
  const action=useAction();
  const [revision,setRevision]=useState<number>();
  const perform=(type:'PUBLISH'|'REINDEX'|'ARCHIVE')=>void action.run(async()=>{
    await call(docs+'/'+doc.id+'/action','POST',{action:type,version:doc.revision});refreshed();
  },'Đã cập nhật trạng thái tài liệu.');
  return <div className="form-stack">
    <div className="row-between"><div><h3>{doc.title}</h3><p className="muted">Bản mới nhất {doc.revision} · {doc.activeRevision?'Đang dùng bản '+doc.activeRevision:'Chưa kích hoạt'}</p></div>
      <AiBadge state={doc.status}/></div>
    <Data resource={values} render={history=>{
      const visible=history.find(item=>item.revision===revision)??history[0];
      if(!visible) return <p className="empty">Chưa có bản nội dung.</p>;
      return <div className="form-stack"><label>Bản nội dung<select value={visible.revision} onChange={e=>setRevision(Number(e.target.value))}>
        {history.map(item=><option key={item.revision} value={item.revision}>Bản {item.revision} · {time(item.createdAt)}</option>)}</select></label>
        <div className="ai-source"><strong>{visible.title}</strong><p>{visible.content}</p></div>
        <div className="row-wrap"><Dialog label="Sửa bản mới nhất" title="Tạo phiên bản tri thức mới">
          <KnowledgeForm key={history[0].revision} previous={history[0]} saved={()=>{setRevision(undefined);values.refresh();refreshed();}}/>
        </Dialog>
        {doc.activeRevision!==doc.revision&&<Dialog label="Kích hoạt bản mới nhất" title="Duyệt và kích hoạt tri thức">
          <p>Bản {doc.revision} sẽ có thể tìm thấy bởi {audiences[doc.audience].toLowerCase()}.</p>
          <button className="button" disabled={action.pending} onClick={()=>perform('PUBLISH')}>Xác nhận kích hoạt</button>
          <Feedback notice={action.notice}/>
        </Dialog>}
        <button className="button secondary" disabled={action.pending} onClick={()=>perform('REINDEX')}>Lập lại chỉ mục</button>
        {doc.status!=='ARCHIVED'?<button className="button secondary" disabled={action.pending} onClick={()=>perform('ARCHIVE')}>Ngừng sử dụng</button>:
          <Dialog label="Xóa tài liệu" title="Xóa lịch sử tài liệu">
            <p>Xóa tất cả phiên bản và đoạn chỉ mục của tài liệu này.</p>
            <button className="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
              await call(docs+'/'+doc.id,'DELETE',{version:doc.revision});removed();
            },'Đã xóa.')}>Xác nhận xóa tài liệu</button><Feedback notice={action.notice}/>
          </Dialog>}
        </div></div>;
    }}/><Feedback notice={action.notice}/>
  </div>;
}
const schedulePath=shopAi+'/schedules';
const weekdays=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];
const displayTime=(minute:number)=>String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
function ScheduleForm({saved,entry}:{saved:()=>void;entry?:AiSchedule}) {
  const action=useAction();
  const [frequency,setFrequency]=useState(entry?.frequency??'DAILY');
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);
    const [hour,minute]=String(data.get('time')).split(':').map(Number);
    void action.run(async()=>{await call(schedulePath+(entry?'/'+entry.id:''),entry?'PUT':'POST',{
      title:data.get('title'),frequency,weekday:Number(data.get('weekday')??0),minuteOfDay:hour*60+minute,
      timezone:data.get('timezone'),missed:data.get('missed'),enabled:data.has('enabled'),version:entry?.version,kind:data.get('kind'),
    });saved();},'Đã lưu lịch.');
  }}><label>Tên lịch<input name="title" maxLength={80} defaultValue={entry?.title} required/></label>
    <div className="form-grid"><label>Nhiệm vụ<select name="kind" defaultValue={entry?.kind??'REPORT'}>
      <option value="REPORT">Báo cáo kinh doanh</option><option value="OPERATIONS">Kiểm tra tồn kho và đơn</option>
      <option value="SUPPLIER">Đề xuất nhập hàng</option><option value="MARKETING">Đề xuất Facebook mô phỏng khi có sản phẩm mới</option>
    </select></label><label>Tần suất<select value={frequency} onChange={e=>setFrequency(e.target.value as AiSchedule['frequency'])}>
      <option value="DAILY">Hằng ngày</option><option value="WEEKLY">Hằng tuần</option></select></label>
      <label>Giờ chạy<input name="time" type="time" defaultValue={displayTime(entry?.minuteOfDay??480)} required/></label>
      {frequency==='WEEKLY'&&<label>Ngày chạy<select name="weekday" defaultValue={entry?.weekday??1}>{weekdays.map((name,index)=>
        <option value={index} key={name}>{name}</option>)}</select></label>}
      <label>Múi giờ IANA<input name="timezone" defaultValue={entry?.timezone??'Asia/Ho_Chi_Minh'} required maxLength={80}/></label>
      <label>Nếu bỏ lỡ lịch<select name="missed" defaultValue={entry?.missed??'RUN_ONCE'}>
        <option value="RUN_ONCE">Chạy bù một lần</option><option value="SKIP">Bỏ qua sau 5 phút</option></select></label></div>
    <label className="radio-row"><input name="enabled" type="checkbox" defaultChecked={entry?.enabled??true}/> Kích hoạt lịch</label>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu lịch báo cáo</button>
  </form>;
}
export function SchedulesPanel() {
  const resource=useResource<AiSchedule[]>(schedulePath,5000);
  return <Section title="Lịch tự động" detail="Lịch báo cáo, tồn kho, đơn chậm, nhập hàng và đề xuất nội dung theo chứng từ của shop."
    action={<Dialog label="Thêm lịch" title="Tạo lịch báo cáo" triggerClass="button"><ScheduleForm saved={resource.refresh}/></Dialog>}>
    <Data resource={resource} render={rows=>rows.length?<div className="job-list">{rows.map(row=><article key={row.id}>
      <div className="row-between"><h3>{row.title}</h3><span className="status">{row.enabled?'Đang chạy theo lịch':'Đã tắt'}</span></div>
      <p>{displayTime(row.minuteOfDay)} · {row.timezone} · {row.frequency==='DAILY'?'Hằng ngày':weekdays[row.weekday]}</p>
      <p className="muted">Lần trước {row.lastAt?time(row.lastAt):'Chưa chạy'} · Lần tiếp theo {row.enabled?time(row.nextAt):'Đang tắt'} (giờ Việt Nam)</p>
      <Dialog label="Sửa lịch" title={row.title}><ScheduleForm key={row.version} saved={resource.refresh} entry={row}/></Dialog>
    </article>)}</div>:<p className="empty">Chưa có lịch tự động.</p>}/>
  </Section>;
}
