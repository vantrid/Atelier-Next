'use client';

import { useState,type FormEvent } from 'react';
import { Boxes,ClipboardCheck,ClipboardList,CreditCard,Headphones,Package,Truck,Wallet } from 'lucide-react';
import type { Account,Page,Report,ReturnView,ShopSettings } from '@atelier/contracts';
import { call,money,number,time } from '@/lib/browser';
import { Data,Feedback,useAction,useResource } from '@/components/resources';
import { Metric } from '@/components/workspace';
import { Badge,Dialog,Pager } from './ui';

type Count={count:number}|null;
type Work={orders:{fresh:number;pack:number;ship:number}|null;mayPack:boolean;mayShip:boolean;returns:Count;incoming:Count;waiting:Count;handoffs:Count;approvals:Count};
export function WorkPanel({select}:{select:(name:string)=>void}) {
  const resource=useResource<Work>('commerce/manage/work',12000);
  return <Data resource={resource} render={data=>{
    const tasks=[
      ...(data.orders&&data.mayPack?[{title:'Đơn mới',count:data.orders.fresh,tab:'orders',icon:ClipboardList},
        {title:'Đơn cần đóng gói',count:data.orders.pack,tab:'orders',icon:Package}]:[]),
      ...(data.orders&&data.mayShip?[{title:'Đơn cần bàn giao',count:data.orders.ship,tab:'shipping',icon:Truck}]:[]),
      ...(data.returns?[{title:'Yêu cầu đổi trả',count:data.returns.count,tab:'returns',icon:Boxes}]:[]),
      ...(data.incoming?[{title:'Đơn nhập chờ nhận',count:data.incoming.count,tab:'purchases',icon:Boxes}]:[]),
      ...(data.waiting?[{title:'Hội thoại chờ tiếp nhận',count:data.waiting.count,tab:'inbox',icon:Headphones}]:[]),
      ...(data.handoffs?[{title:'AI chuyển giao',count:data.handoffs.count,tab:'handoff',icon:Headphones}]:[]),
      ...(data.approvals?[{title:'Nội dung chờ duyệt',count:data.approvals.count,tab:'approval',icon:ClipboardCheck}]:[]),
    ];
    return <section className="panel"><div className="panel-heading"><h2>Công việc đang chờ</h2></div>
      <div className="work-queue">{tasks.map(task=><button className="work-item" type="button" key={task.title} onClick={()=>select(task.tab)}>
        <span className="icon-square"><task.icon size={19}/></span><span>{task.title}</span><strong>{task.count}</strong>
      </button>)}</div></section>;
  }}/>;
}
type ReturnDetail=ReturnView;
const acts:Record<string,string>={APPROVE:'Duyệt yêu cầu',REJECT:'Từ chối',RECEIVE:'Kiểm nhận hàng',
  REFUND:'Phê duyệt và ghi hoàn tiền',CLOSE:'Đóng yêu cầu'};
export function ReturnsPanel({user}:{user:Account}) {
  const [id,select]=useState<string>();
  const rows=useResource<ReturnView[]>('commerce/manage/returns');
  return id?<div className="form-stack"><div><button className="button secondary" onClick={()=>{select(undefined);rows.refresh();}}>Về danh sách đổi trả</button></div>
    <ReturnDetails id={id} user={user}/></div>:<section className="panel"><div className="panel-heading"><h2>Yêu cầu đổi trả</h2></div>
      <Data resource={rows} render={list=>list.length?<div className="job-list">{list.map(row=><article key={row.id}>
        <div className="row-between"><button className="text-button" onClick={()=>select(row.id)}>Đơn {row.number}</button><Badge state={row.state}/></div>
        <p>{row.reason}</p><time>{time(row.createdAt)}</time></article>)}</div>:<p className="empty">Chưa có yêu cầu đổi trả.</p>}/></section>;
}
function ReturnDetails({id,user}:{id:string;user:Account}) {
  const path='commerce/manage/returns/'+id;
  const result=useResource<ReturnDetail>(path);
  return <Data resource={result} render={record=>{
    const mayReturn=user.role==='OWNER'||user.grants.includes('RETURNS');
    const mayRefund=user.role==='OWNER'||user.grants.includes('REFUNDS');
    const commands=record.state==='REQUESTED'&&mayReturn?['APPROVE','REJECT']:record.state==='APPROVED'&&mayReturn?['RECEIVE']:
      record.state==='RECEIVED'&&!record.pendingRefund?[...(mayRefund?['REFUND']:[]),...(mayReturn?['CLOSE']:[])]:[];
    return <section className="panel form-stack"><div className="panel-heading"><h2>Đổi trả đơn {record.number}</h2><Badge state={record.state}/></div>
      <p>{record.reason}</p>{record.decisionNote&&<p className="muted">{record.decisionNote}</p>}
      {record.pendingRefund&&<p role="status" className="notice">Khoản hoàn đang chờ xác minh. Chưa thể đóng phiếu hoặc hoàn thêm.</p>}
      <div className="table-wrap"><table><thead><tr><th>Sản phẩm</th><th>Yêu cầu</th><th>Thực nhận</th><th>Nhập lại</th><th>Đơn giá</th></tr></thead>
        <tbody>{record.lines.map(line=><tr key={line.variantId}><td>{line.name}</td><td>{line.quantity}</td>
          <td>{line.received}</td><td>{line.restocked}</td><td>{money(line.price)}</td></tr>)}</tbody></table></div>
      <div className="row-wrap">{commands.map(command=><Dialog key={command} label={acts[command]} title={acts[command]}>
        <ReturnAction type={command} record={record} path={path} refresh={result.refresh}/></Dialog>)}</div>
    </section>;
  }}/>;
}
function ReturnAction({type,record,path,refresh}:{type:string;record:ReturnDetail;path:string;refresh:()=>void}) {
  const action=useAction();
  const [key]=useState(()=>crypto.randomUUID());
  const amount=record.refundMaximum;
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);
    const body={action:type,note:data.get('note'),
      ...(type==='RECEIVE'?{lines:record.lines.map(line=>({variantId:line.variantId,
        received:Number(data.get('recv'+line.variantId)),restocked:Number(data.get('ok'+line.variantId))}))}:{}),
      ...(type==='REFUND'?{key,amount:Number(data.get('amount')),reference:data.get('reference')}:{})};
    void action.run(async()=>{await call(path+'/action','POST',body);refresh();},'Đã cập nhật yêu cầu đổi trả.');
  }}>
    {type==='RECEIVE'&&record.lines.map(line=><fieldset key={line.variantId}><legend>{line.name} · tối đa {line.quantity}</legend>
      <div className="form-grid"><label>Thực nhận<input name={'recv'+line.variantId} type="number" min={0} max={line.quantity} required defaultValue={0}/></label>
        <label>Đủ chất lượng để nhập lại<input name={'ok'+line.variantId} type="number" min={0} max={line.quantity} required defaultValue={0}/></label></div></fieldset>)}
    {type==='REFUND'&&<><p>Số tiền tối đa được hoàn theo hàng thực nhận và điều kiện đơn của shop là {money(amount)}.</p>
      <label>Số tiền hoàn<input name="amount" type="number" min={1} max={amount} defaultValue={amount||undefined} required/></label>
      <label>Mã chứng từ hoàn<input name="reference" maxLength={80} required/></label></>}
    <label>Lý do thao tác<textarea name="note" maxLength={300} required/></label><Feedback notice={action.notice}/>
    <button className="button" disabled={action.pending}>Xác nhận</button>
  </form>;
}

function dateVN(date:Date) {
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
}
export function OwnerBusinessSummary({openReport}:{openReport:()=>void}) {
  const [days,setDays]=useState(30);
  const end=new Date();
  const query=new URLSearchParams({from:dateVN(new Date(end.getTime()-(days-1)*86400000)),to:dateVN(end),bucket:'day'});
  const resource=useResource<Report>('commerce/manage/finance?'+query);
  return <section className="panel form-stack business-summary">
    <div className="panel-heading"><div><h2>Kinh doanh trong kỳ</h2><p>Ghi nhận theo chứng từ của cửa hàng.</p></div>
      <label>Khoảng thời gian<select value={days} onChange={event=>setDays(Number(event.target.value))}>
        <option value={7}>7 ngày gần nhất</option><option value={30}>30 ngày gần nhất</option><option value={90}>90 ngày gần nhất</option>
      </select></label></div>
    <Data resource={resource} render={data=><>
      <dl className="report-values">{Object.entries({'Giá trị đơn hợp lệ':money(data.orderValue),'Doanh thu ghi nhận':money(data.revenue),
        'Đơn đã tạo':number(data.orders),'Chi phí đã ghi':money(data.expenses),'Lợi nhuận':data.profit===null?'Chưa đủ dữ liệu':money(data.profit),
      }).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="business-summary-detail"><div><h3>Doanh thu theo ngày</h3><RevenueChart points={data.trend.slice(-7)}/></div>
        <div><h3>Sản phẩm bán chạy</h3>{data.best.length?<ul className="plain-list">{data.best.slice(0,3).map(row=>
          <li key={row.name} className="row-between"><span>{row.name}</span><strong>{number(row.quantity)}</strong></li>)}</ul>:
          <p className="empty">Chưa có mặt hàng được giao trong kỳ.</p>}</div></div>
    </>}/>
    <div><button type="button" className="button secondary" onClick={openReport}>Mở báo cáo tài chính</button></div>
  </section>;
}
export function FinancePanel({owner}:{owner:boolean}) {
  const [query,setQuery]=useState(()=>({from:dateVN(new Date(Date.now()-29*86400000)),to:dateVN(new Date()),bucket:'day'}));
  const report=useResource<Report>('commerce/manage/finance?'+new URLSearchParams(query));
  const action=useAction();
  function filter(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    setQuery({from:String(data.get('from')),to:String(data.get('to')),bucket:String(data.get('bucket'))});
  }
  return <div className="form-stack"><section className="panel"><div className="panel-heading"><div><h2>Kỳ báo cáo</h2><p>Mốc ngày theo giờ Việt Nam.</p></div>
    <Dialog label="Ghi chi phí" title="Ghi chứng từ chi phí"><ExpenseForm refresh={report.refresh}/></Dialog></div>
    <form className="commerce-toolbar" onSubmit={filter}><label>Từ ngày<input name="from" type="date" defaultValue={query.from} required/></label>
      <label>Đến ngày<input name="to" type="date" defaultValue={query.to} required/></label>
      <label>Nhóm theo<select name="bucket" defaultValue={query.bucket}><option value="day">Ngày</option><option value="week">Tuần</option><option value="month">Tháng</option></select></label>
      <button className="button secondary">Áp dụng kỳ</button></form></section>
    <Data resource={report} render={data=><>
      <div className="metric-grid"><Metric title="Đơn đã tạo" value={number(data.orders)} icon={ClipboardList}/>
        <Metric title="Doanh thu đã ghi nhận" value={money(data.revenue)} icon={Wallet} note="Đơn giao thành công trừ hoàn tiền bán hàng"/>
        <Metric title="Tiền đã đối soát" value={money(data.reconciled)} icon={CreditCard}/>
        <Metric title="Lợi nhuận" value={data.profit===null?'Chưa đủ dữ liệu':money(data.profit)} icon={Wallet}/></div>
      <section className="panel form-stack"><h2>Chứng từ kinh doanh</h2>
        <div className="report-values">{Object.entries({
          'Giá trị đơn hợp lệ':data.orderValue,'Tiền COD đã thu':data.cod,'VNPAY mô phỏng đã thu':data.online,
          'Tiền hoàn':data.refunds,'Giá vốn':data.cogs,'Chi phí đã ghi':data.expenses,
        }).map(([label,value])=><div key={label}><span>{label}</span><strong>{value===null?'Chưa xác định':money(value)}</strong></div>)}</div>
        {!!data.unknownCostLines&&<p className="notice">{data.unknownCostLines} dòng thiếu giá vốn.</p>}
        {!data.expenseReviewed&&<p className="notice">Chi phí kỳ này đang chờ xác nhận.</p>}
        {owner&&!data.expenseReviewed&&<Dialog label="Xác nhận đủ chi phí" title="Xác nhận chi phí theo kỳ">
          <p>Kiểm tra chứng từ chi phí trong kỳ {data.from} đến {data.to} trước khi xác nhận.</p>
          <Feedback notice={action.notice}/><button className="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
            await call('commerce/manage/finance/review','POST',query);report.refresh();
          },'Đã xác nhận chi phí kỳ.')}>Xác nhận chi phí kỳ</button>
        </Dialog>}
      </section>
      <section className="panel"><div className="panel-heading"><h2>Doanh thu theo kỳ</h2></div><RevenueChart points={data.trend}/></section>
      <section className="panel"><h2>Sản phẩm bán chạy</h2>{data.best.length?<div className="table-wrap">
        <table><thead><tr><th>Sản phẩm</th><th>Đã giao</th><th>Tiền hàng</th></tr></thead><tbody>
        {data.best.map(row=><tr key={row.name}><td>{row.name}</td><td>{row.quantity}</td><td>{money(row.revenue)}</td></tr>)}</tbody></table>
      </div>:<p className="empty">Chưa có mặt hàng được giao trong kỳ.</p>}</section>
    </>}/>
  </div>;
}
function RevenueChart({points}:{points:Report['trend']}) {
  if(!points.length) return <p className="empty">Chưa có giao dịch được ghi nhận trong kỳ.</p>;
  const max=Math.max(...points.map(item=>Math.abs(item.revenue)),1);
  return <ul className="revenue-chart" aria-label="Doanh thu có chứng từ">{points.map(item=>
    <li key={item.day}><time>{item.day}</time><span className="chart-track" aria-hidden="true">
      <i className={item.revenue<0?'negative':''} style={{width:Math.abs(item.revenue)/max*100+'%'}}/></span><strong>{money(item.revenue)}</strong></li>
  )}</ul>;
}
function ExpenseForm({refresh}:{refresh:()=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const form=event.currentTarget;const data=new FormData(form);
    void action.run(async()=>{await call('commerce/manage/expenses','POST',{day:data.get('day'),amount:Number(data.get('amount')),note:data.get('note')});
      form.reset();refresh();},'Đã ghi chi phí.');
  }}><label>Ngày ghi chi phí<input name="day" type="date" defaultValue={dateVN(new Date())} required/></label>
    <label>Số tiền VND<input name="amount" type="number" min={1} max={1000000000} required/></label>
    <label>Nội dung chứng từ<textarea name="note" maxLength={240} required/></label>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Ghi chi phí</button>
  </form>;
}
type CustomerRow={id:string;name:string;email:string;active:boolean;orders:number};
export function CustomersPanel() {
  const [q,setQuery]=useState('');
  const [page,setPage]=useState(1);
  const resource=useResource<Page<CustomerRow>>('commerce/manage/customers?'+new URLSearchParams({q,page:String(page)}));
  return <section className="panel"><div className="panel-heading"><h2>Khách hàng của shop</h2></div>
    <form className="commerce-toolbar" onSubmit={event=>{event.preventDefault();setQuery(String(new FormData(event.currentTarget).get('q')));setPage(1);}}>
      <label>Tìm tên hoặc email<input name="q" maxLength={120}/></label><button className="button secondary">Tìm khách hàng</button>
    </form><Data resource={resource} render={data=>data.rows.length?<><div className="table-wrap"><table><thead>
      <tr><th>Tên</th><th>Email</th><th>Đơn hàng</th><th>Tài khoản</th></tr></thead><tbody>{data.rows.map(row=><tr key={row.id}>
        <td>{row.name}</td><td>{row.email}</td><td>{row.orders}</td><td>{row.active?'Đang hoạt động':'Tạm ngừng'}</td>
    </tr>)}</tbody></table></div><Pager page={data.page} pages={data.pages} change={setPage}/></>:<p className="empty">Chưa có khách phù hợp.</p>}/>
  </section>;
}
export function IntegrationSettings() {
  const resource=useResource<ShopSettings>('commerce/settings');
  const action=useAction();
  return <section className="panel"><div className="panel-heading"><div><h2>Thanh toán và giao hàng</h2>
    <p>Chế độ cục bộ. Merchant và chữ ký mock được quản lý phía máy chủ.</p></div></div>
    <Data resource={resource} render={settings=><form className="form-stack" onSubmit={event=>{
      event.preventDefault();const data=new FormData(event.currentTarget);
      void action.run(async()=>{await call('commerce/manage/settings','PUT',{
        cod:data.has('cod'),onlineMock:data.has('onlineMock'),manualShipping:data.has('manualShipping'),ghnMock:data.has('ghnMock'),
        manualFee:Number(data.get('manualFee')),ghnFee:Number(data.get('ghnFee')),
      });resource.refresh();},'Đã lưu phương thức của shop.');
    }}>
      <fieldset><legend>Thanh toán</legend><label className="radio-row"><input type="checkbox" name="cod" defaultChecked={settings.cod}/> COD</label>
        <label className="radio-row"><input type="checkbox" name="onlineMock" defaultChecked={settings.onlineMock}/> VNPAY mô phỏng cục bộ</label></fieldset>
      <fieldset><legend>Giao hàng</legend><label className="radio-row"><input type="checkbox" name="manualShipping" defaultChecked={settings.manualShipping}/> Giao hàng thủ công</label>
        <label className="radio-row"><input type="checkbox" name="ghnMock" defaultChecked={settings.ghnMock}/> GHN mô phỏng cục bộ</label>
        <div className="form-grid compact-fields"><label>Phí giao thủ công (VND)<input name="manualFee" defaultValue={settings.manualFee} min={0} max={2000000} type="number" required/></label>
          <label>Phí GHN mock (VND)<input name="ghnFee" defaultValue={settings.ghnFee} min={0} max={2000000} type="number" required/></label></div></fieldset>
      <Feedback notice={action.notice}/><div><button className="button" disabled={action.pending}>Lưu phương thức</button></div>
    </form>}/>
  </section>;
}
