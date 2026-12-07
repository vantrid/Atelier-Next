'use client';

import {useState,type FormEvent} from 'react';
import type {Account,AiRuntimeReceipt,AiWorkflowRow,AiWorkflowView} from '@atelier/contracts';
import {call,money,number,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '@/components/resources';
import {AiBadge,label,ResultSource,RuntimeSummary,Section,shopAi,workLabels} from './common';

type Operations={low:number;slow:number;adjustments:number;openOrders:number;overdue:number;delayed:number|null;failed:number|null;
  returns:number|null;tasks:number;failedWorkflows:number;orders:{id:string;number:string;status:string}[]};
type Supply={sku:string;name:string;available:number;reorderPoint:number;sold30d:number;inbound:number;quantity:number;horizonDays:number;
  vendors:{name:string;vendorSku:string;unitCost:number;leadDays:number|null;receipts:number}[]};
type Summary={from:string;to:string;orders:number;revenue:number;expenses:number;profit:number|null};
type Analysis={current:Summary;previous:Summary;changes:{orders:number;revenue:number;expenses:number;profit:number|null};
  best:{name:string;quantity:number}[];slow:{sku:string;name:string;available:number}[];trend:{day:string;revenue:number}[];hypothesis:string|null};
type Activity={active:number;approvals:number;handoff:number;used:number;reserved:number;limit:number};
const path=shopAi+'/business/tasks';
const localDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short'}).format(new Date());
export function BusinessTasks({actor,assistant=false,open}:{actor:Account;assistant?:boolean;open:(id:string)=>void}) {
  const owner=actor.role==='OWNER';
  const canRun=owner||actor.grants.includes('AI_RUN');
  const [selected,setSelected]=useState<string>();
  const latest=useResource<AiWorkflowRow[]>(shopAi+'/workflows?kind='+(assistant?'OWNER':'OPERATIONS'),5000);
  const action=useAction();
  async function send(input:Record<string,unknown>) {
    await action.run(async()=>{
      const job=await call<AiWorkflowRow>(path,'POST',{...input,key:crypto.randomUUID()});
      setSelected(job.id);latest.refresh();
    },'Đã đưa công việc vào hàng đợi.');
  }
  return <div className="form-stack">
    {assistant?<OwnerQuestion send={send} pending={action.pending}/>:<Section title="Vận hành cửa hàng"
      detail="Đọc tồn kho, đơn hàng chờ xử lý và tín hiệu giao nhận từ chứng từ của shop.">
      <div className="row-wrap">
        {canRun&&<button className="button" disabled={action.pending} onClick={()=>void send({kind:'OPERATIONS'})}>Kiểm tra vận hành</button>}
        {canRun&&(owner||actor.grants.includes('PURCHASE'))&&<button className="button secondary" disabled={action.pending}
          onClick={()=>void send({kind:'SUPPLIER'})}>Đề xuất nhập SKU tồn thấp</button>}
      </div>
    </Section>}
    {assistant&&<Section title="Phân tích theo kỳ"><form className="form-grid" onSubmit={event=>{
      event.preventDefault();const fields=new FormData(event.currentTarget);
      void send({kind:'COMPARE',from:fields.get('from'),to:fields.get('to')});
    }}>
      <label>Từ ngày<input name="from" type="date" defaultValue={localDay()} required/></label>
      <label>Đến ngày<input name="to" type="date" defaultValue={localDay()} required/></label>
      <div><button className="button secondary" disabled={action.pending}>So sánh với kỳ trước</button></div>
    </form></Section>}
    <Feedback notice={action.notice}/>
    {selected&&<TaskResult id={selected} open={open}/>}
    <Section title={assistant?'Lịch sử yêu cầu':'Kiểm tra vận hành gần đây'}>
      <Data resource={latest} render={rows=>rows.length?<div className="job-list">{rows.slice(0,8).map(row=><article key={row.id}>
        <div className="row-between"><strong>{workLabels[row.kind]}</strong><AiBadge state={row.state}/></div>
        <p className="muted">{time(row.updatedAt)}</p><button className="button secondary" onClick={()=>setSelected(row.id)}>Xem kết quả công việc</button>
      </article>)}</div>:<p className="empty">Chưa có công việc trong mục này.</p>}/>
    </Section>
  </div>;
}
function OwnerQuestion({send,pending}:{send:(input:Record<string,unknown>)=>Promise<void>;pending:boolean}) {
  const [question,setQuestion]=useState('');
  function submit(event:FormEvent<HTMLFormElement>) {event.preventDefault();void send({kind:'OWNER',question});}
  return <Section title="Trợ lý chủ cửa hàng" detail="Tổng hợp dữ liệu trong shop và gợi ý việc cần xem xét.">
    <form className="form-stack" onSubmit={submit}><label>Câu hỏi<textarea value={question} minLength={4} maxLength={320}
      onChange={event=>setQuestion(event.target.value)} placeholder="Ví dụ: Hôm nay có đơn nào cần xử lý?" required/></label>
      <div className="row-wrap">{['Hôm nay doanh thu thế nào?','Có SKU nào sắp hết?','AI có công việc nào chờ duyệt?'].map(item=>
        <button className="button secondary" type="button" key={item} onClick={()=>setQuestion(item)}>{item}</button>)}</div>
      <div><button className="button" disabled={pending}>Hỏi trợ lý chủ shop</button></div>
    </form>
  </Section>;
}
function TaskResult({id,open}:{id:string;open:(id:string)=>void}) {
  const source=useResource<AiWorkflowView>(shopAi+'/workflows/'+id,2000);
  return <Section title="Kết quả công việc" action={<button className="button secondary" onClick={()=>open(id)}>Mở timeline</button>}>
    <Data resource={source} render={value=><><AiBadge state={value.state}/>
      {value.errorCode&&<p className="notice danger">{label(value.errorCode)}</p>}
      {value.result&&<BusinessResult result={value.result}/>}</>}/>
  </Section>;
}
function Facts({rows}:{rows:Array<[string,string|number]>}) {
  return <dl className="report-values">{rows.map(([title,value])=><div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>;
}
export function BusinessResult({result}:{result:Record<string,unknown>}) {
  const ops=result.operations as Operations|null|undefined;
  const supplier=result.supplier as Supply|null|undefined;
  const analysis=result.analysis as Analysis|null|undefined;
  const activity=result.activity as Activity|null|undefined;
  const text=typeof result.message==='string'?result.message:typeof result.idea==='string'?result.idea:null;
  const runtime=result.runtime as AiRuntimeReceipt|undefined;
  return <div className="form-stack">
    {runtime?<RuntimeSummary receipt={runtime}/>:result.method==='BACKEND'&&<ResultSource source="BACKEND"/>}
    {text&&<p className="notice">{text}</p>}
    {typeof result.lowStockCount==='number'&&<Facts rows={[["SKU tồn thấp đã xác minh",result.lowStockCount]]}/>}
    {ops&&<><Facts rows={[
      ['SKU tồn thấp',ops.low],['Tồn chậm 30 ngày',ops.slow],['Điều chỉnh tồn cần xem',ops.adjustments],
      ['Đơn đang chờ',ops.openOrders],['Đơn chờ hơn 24 giờ',ops.overdue],['Giao chậm',ops.delayed??'Theo quyền kho vận'],
      ['Giao thất bại',ops.failed??'Theo quyền kho vận'],['Đổi trả cần xử lý',ops.returns??'Theo quyền đổi trả'],
      ['Hội thoại cần người xử lý',ops.tasks],['Workflow lỗi',ops.failedWorkflows],
    ]}/>
      {ops.orders.length>0&&<ul className="plain-list">{ops.orders.map(order=><li key={order.id}>{order.number} · {order.status}</li>)}</ul>}</>}
    {supplier&&<><h3>Đề xuất nhập {supplier.sku} · {supplier.name}</h3><Facts rows={[
      ['Tồn có thể bán',supplier.available],['Đã giao trong 30 ngày',supplier.sold30d],['Hàng đang về',supplier.inbound],
      ['Số lượng đề xuất',supplier.quantity],['Số ngày dự trù',supplier.horizonDays],
    ]}/>
      {typeof result.assumption==='string'&&<p className="muted">{result.assumption}</p>}
      {supplier.vendors.length?<ul className="plain-list">{supplier.vendors.map(vendor=><li key={vendor.name}>{vendor.name} · {money(vendor.unitCost)}
        {' · '}{vendor.leadDays===null?'Chưa đo thời gian giao':vendor.leadDays+' ngày theo '+vendor.receipts+' phiếu'}</li>)}</ul>:
        <p className="empty">Chưa có nhà cung cấp phù hợp trong danh mục nhập.</p>}</>}
    {analysis&&<AnalysisView data={analysis}/>}
    {activity&&<Facts rows={[['Đang xử lý',activity.active],['Chờ phê duyệt',activity.approvals],['Chờ hỗ trợ',activity.handoff],
      ['Đơn vị sử dụng và giữ chỗ',number(activity.used+activity.reserved)+' / '+number(activity.limit)]]}/>}
  </div>;
}
function AnalysisView({data}:{data:Analysis}) {
  const {current,previous,changes}=data;
  const scale=Math.max(1,...data.trend.map(row=>Math.abs(row.revenue)));
  return <div className="form-stack">
    <Facts rows={[[current.from+' – '+current.to,money(current.revenue)],[previous.from+' – '+previous.to,money(previous.revenue)],
      ['Thay đổi doanh thu',money(changes.revenue)],['Chênh lệch số đơn',changes.orders],['Chi phí kỳ này',money(current.expenses)],
      ['Lợi nhuận kỳ này',current.profit===null?'Chưa đủ dữ liệu':money(current.profit)]]}/>
    {data.hypothesis&&<p className="notice">{data.hypothesis}</p>}
    {data.trend.length>0&&<div className="business-bars" aria-label="Doanh thu ghi nhận theo ngày">{data.trend.map(point=>
      <div key={point.day}><time>{point.day}</time><div aria-hidden="true"><i style={{width:(Math.abs(point.revenue)/scale*100)+'%'}}/></div>
        <strong>{money(point.revenue)}</strong></div>)}</div>}
    {data.best.length>0&&<div><h3>Sản phẩm đã giao nhiều</h3><ul className="plain-list">{data.best.map((item,index)=>
      <li key={item.name+'-'+index}>{item.name} · {item.quantity} đơn vị</li>)}</ul></div>}
    {data.slow.length>0&&<div><h3>SKU còn hàng và chưa giao trong kỳ</h3><ul className="plain-list">{data.slow.map(item=>
      <li key={item.sku}>{item.name} · {item.sku} · {item.available} có thể bán</li>)}</ul></div>}
  </div>;
}
