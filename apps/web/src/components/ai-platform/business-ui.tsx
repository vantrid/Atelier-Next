'use client';

import {useState} from 'react';
import {ArrowLeft,ArrowRight,CalendarDays,PackageCheck} from 'lucide-react';
import type {BusinessAutomation,BusinessHub,CampaignView,Catalog,FacebookPage} from '@atelier/contracts';
import {call,number,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '@/components/resources';
import {Dialog} from '@/components/commerce/ui';
import {AiBadge,ResultSource,Section,shopAi} from './common';

const path=shopAi+'/business';
type OpenWorkflow=(id:string)=>void;
export function ProductCenter({owner,open}:{owner:boolean;open:OpenWorkflow}) {
  const source=useResource<BusinessHub>(path,4500);
  return <Data resource={source} render={data=><div className="form-stack">
    {owner&&<Section title="Tự động hóa theo chứng từ"><AutomationForm current={data.automation} saved={source.refresh}/></Section>}
    <Section title="Sản phẩm từ phiếu nhận" detail="Theo dõi bản nháp đã được chuẩn bị và dữ liệu cần bổ sung trước khi duyệt.">
      {data.intakes.length?<div className="job-list">{data.intakes.map(item=><article key={item.productId}>
        <div className="row-between"><h3><PackageCheck size={18}/> {item.name}</h3><AiBadge state={item.state}/></div>
        <p>{item.sku} · {number(item.accepted)} đơn vị đạt kiểm nhận · {time(item.receivedAt)}</p>
        {item.runtime&&<ResultSource source={item.runtime.source} tools={item.runtime.tools}/>}
        {item.missing.length>0&&<p className="notice">Cần kiểm tra {item.missing.join(', ')}.</p>}
        <button className="button secondary" onClick={()=>open(item.runId)}>Mở quy trình sản phẩm</button>
      </article>)}</div>:<p className="empty">Chưa có phiếu nhận hàng tạo đề xuất sản phẩm.</p>}
    </Section>
  </div>}/>;
}
function AutomationForm({current,saved}:{current:BusinessAutomation;saved:()=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const fields=new FormData(event.currentTarget);
    void action.run(async()=>{await call(path+'/automation','PUT',
      {product:fields.has('product'),operations:fields.has('operations'),version:current.version});saved();},'Đã lưu tự động hóa.');
  }}>
    <label className="radio-row"><input type="checkbox" name="product" defaultChecked={current.product}/> Chuẩn bị sản phẩm sau kiểm nhận</label>
    <label className="radio-row"><input type="checkbox" name="operations" defaultChecked={current.operations}/> Tạo việc từ đơn, giao nhận và đổi trả</label>
    <div><button className="button" disabled={action.pending}>Lưu tự động hóa</button></div>
    <Feedback notice={action.notice}/>
  </form>;
}
export function MarketingCenter({owner,open}:{owner:boolean;open:OpenWorkflow}) {
  const source=useResource<BusinessHub>(path,4000);
  return <Data resource={source} render={data=><div className="form-stack">
    <Section title="Facebook mô phỏng" detail="Lịch đăng tạo chứng từ nội bộ sau khi nội dung được duyệt.">
      <div className="row-wrap"><AiBadge state={data.page?.enabled?'MOCK':'DISABLED'}/>
        <span>{data.page?.label??'Chưa thiết lập Page mô phỏng'}</span>
        {owner&&<Dialog label="Cấu hình Page mô phỏng" title="Page Facebook mô phỏng">
          <PageForm page={data.page} saved={source.refresh}/></Dialog>}
      </div>
    </Section>
    <Section title="Lịch nội dung" action={owner&&data.page?.enabled?<Dialog label="Tạo chiến dịch" title="Tạo chiến dịch Facebook mô phỏng" triggerClass="button">
      <CampaignForm saved={source.refresh}/></Dialog>:undefined}>
      <ContentCalendar rows={data.campaigns} open={open}/>
    </Section>
    {owner&&data.consent&&<Section title="Đồng ý nhận thông tin" detail="Dữ liệu lấy từ lựa chọn trong hồ sơ của từng khách hàng.">
      <dl className="report-values"><div><dt>Đồng ý</dt><dd>{number(data.consent.optedIn)}</dd></div>
        <div><dt>Đã từ chối</dt><dd>{number(data.consent.optedOut)}</dd></div></dl>
    </Section>}
  </div>}/>;
}
function PageForm({page,saved}:{page:FacebookPage|null;saved:()=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const fields=new FormData(event.currentTarget);
    void action.run(async()=>{await call(path+'/facebook','PUT',{label:fields.get('label'),enabled:fields.has('enabled'),
      version:page?.version??0});saved();},'Đã lưu Page mô phỏng.');
  }}>
    <label>Tên Page<input name="label" required maxLength={80} defaultValue={page?.label}/></label>
    <label className="radio-row"><input name="enabled" type="checkbox" defaultChecked={page?.enabled??true}/> Cho phép ghi phát hành mô phỏng</label>
    <button className="button" disabled={action.pending}>Lưu Page</button>
    <Feedback notice={action.notice}/>
  </form>;
}
function CampaignForm({saved}:{saved:()=>void}) {
  const action=useAction();
  const source=useResource<Catalog>('shop/catalog');
  const [key]=useState(()=>crypto.randomUUID());
  return <Data resource={source} render={catalog=><form className="form-stack" onSubmit={event=>{
    event.preventDefault();const fields=new FormData(event.currentTarget);
    void action.run(async()=>{await call(path+'/campaigns','POST',{key,title:fields.get('title'),productId:fields.get('productId'),
      publishAt:new Date(String(fields.get('publishAt'))).toISOString()});saved();},'Đã đưa chiến dịch vào hàng đợi chuẩn bị nội dung.');
  }}>
    <label>Tên chiến dịch<input name="title" required maxLength={100}/></label>
    <label>Sản phẩm đã công khai<select name="productId" required><option value="">Chọn sản phẩm</option>
      {catalog.products.filter(item=>item.status==='PUBLISHED').map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <label>Thời điểm đăng theo giờ thiết bị<input type="datetime-local" name="publishAt" required/></label>
    <button className="button" disabled={action.pending}>Chuẩn bị nội dung</button>
    <Feedback notice={action.notice}/>
  </form>}/>;
}
const dayName=['T2','T3','T4','T5','T6','T7','CN'];
function monthLabel(month:Date) {
  return new Intl.DateTimeFormat('vi-VN',{month:'long',year:'numeric'}).format(month);
}
function ContentCalendar({rows,open}:{rows:CampaignView[];open:OpenWorkflow}) {
  const [month,setMonth]=useState(()=>{const now=new Date();return new Date(now.getFullYear(),now.getMonth(),1);});
  const [selected,setSelected]=useState<number>();
  const atMonth=rows.filter(item=>{
    const at=new Date(item.publishAt);return at.getMonth()===month.getMonth()&&at.getFullYear()===month.getFullYear();
  });
  const filtered=selected?atMonth.filter(item=>new Date(item.publishAt).getDate()===selected):atMonth;
  const offset=(month.getDay()+6)%7;
  const days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  function navigate(delta:number) {setMonth(new Date(month.getFullYear(),month.getMonth()+delta,1));setSelected(undefined);}
  return <div className="form-stack">
    <div className="row-between"><h3><CalendarDays size={18}/> {monthLabel(month)}</h3><div className="row-wrap">
      <button className="icon-button" aria-label="Tháng trước" onClick={()=>navigate(-1)}><ArrowLeft size={17}/></button>
      <button className="icon-button" aria-label="Tháng sau" onClick={()=>navigate(1)}><ArrowRight size={17}/></button>
    </div></div>
    <div className="business-calendar" aria-label="Chọn ngày xem chiến dịch">
      {dayName.map(item=><strong key={item}>{item}</strong>)}
      {Array.from({length:offset},(_,index)=><span key={'empty-'+index}/>)}
      {Array.from({length:days},(_,index)=>{
        const day=index+1, count=atMonth.filter(item=>new Date(item.publishAt).getDate()===day).length;
        return <button key={day} aria-pressed={selected===day} aria-label={'Ngày '+day+', '+count+' chiến dịch'}
          className="calendar-day" onClick={()=>setSelected(selected===day?undefined:day)}>{day}
          {count>0&&<small>{count}</small>}</button>;
      })}
    </div>
    {filtered.length?<div className="job-list">{filtered.map(item=><article key={item.id}>
      <div className="row-between"><h3>{item.title}</h3><AiBadge state={item.state}/></div>
      <p>{item.productName} · Lịch {time(item.publishAt)}</p>
      {item.runtime&&<ResultSource source={item.runtime.source} tools={item.runtime.tools}/>}
      {item.publishedAt&&<p>Đã ghi phát hành mô phỏng lúc {time(item.publishedAt)}.</p>}
      {item.content&&<details><summary>Xem nội dung</summary><p className="business-copy">{item.content}</p></details>}
      <button className="button secondary" onClick={()=>open(item.runId)}>Mở quy trình chiến dịch</button>
    </article>)}</div>:<p className="empty">Chưa có chiến dịch trong khoảng thời gian đang xem.</p>}
  </div>;
}
export function MarketingConsent() {
  const resource=useResource<{optedIn:boolean}>(path+'/consent');
  const action=useAction();
  return <Section title="Thông tin tiếp thị"><Data resource={resource} render={value=><div className="form-stack">
    <p>{value.optedIn?'Bạn đã đồng ý nhận thông tin.':'Bạn chưa đồng ý nhận thông tin.'}</p>
    <div><button className="button secondary" disabled={action.pending} onClick={()=>void action.run(async()=>{
      await call(path+'/consent','PUT',{optedIn:!value.optedIn});resource.refresh();
    },value.optedIn?'Đã dừng nhận thông tin.':'Đã lưu đồng ý.')}>{value.optedIn?'Dừng nhận thông tin':'Đồng ý nhận thông tin'}</button></div>
    <Feedback notice={action.notice}/>
  </div>}/></Section>;
}
