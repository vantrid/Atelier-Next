'use client';

import { useState,type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { Account,OrderAction,OrderListRow,OrderView,Page } from '@atelier/contracts';
import { ORDER_STATES } from '@atelier/contracts';
import { call,money,time } from '@/lib/browser';
import { Data,Feedback,useAction,useResource } from '@/components/resources';
import { Badge,deliveryLabel,Dialog,labelFor,Pager,paymentLabel,Photo,Timeline } from './ui';

const orderEvent:Record<string,string>={
  'order.created':'Đã tạo đơn','order.confirm':'Nhân viên xác nhận','order.prepare':'Đang chuẩn bị hàng','order.pack':'Đã đóng gói',
  'order.dispatch':'Đã bàn giao vận chuyển','order.transit':'Đang giao','order.deliver':'Đã giao','order.fail':'Giao thất bại',
  'order.failed_return':'Đã kiểm nhận kiện giao thất bại','order.complete':'Hoàn thành','order.cancel':'Đã hủy',
  'order.expired':'Hết hạn giữ hàng','payment.paid':'Đã nhận thanh toán theo callback','payment.failed':'Thanh toán thất bại',
  'payment.reconciled':'Đã đối soát','return.requested':'Khách yêu cầu đổi trả','return.approve':'Đã duyệt yêu cầu đổi trả',
  'return.reject':'Từ chối đổi trả','return.receive':'Đã kiểm nhận hàng trả','return.refund':'Đã ghi hoàn tiền','return.close':'Đã đóng đổi trả',
};
const actions:Record<OrderAction,string>={
  CONFIRM:'Xác nhận đơn',PREPARE:'Bắt đầu chuẩn bị',PACK:'Xác nhận đóng gói',DISPATCH:'Bàn giao vận chuyển',
  TRANSIT:'Cập nhật đang giao',DELIVER:'Xác nhận giao thành công',FAIL:'Ghi giao thất bại',
  FAILED_RETURN:'Kiểm nhận kiện hoàn',COMPLETE:'Hoàn thành đơn',CANCEL:'Hủy đơn',RECONCILE:'Đối soát tiền',
};
const stateActions:Record<string,OrderAction[]>={
  NEW:['CONFIRM','CANCEL'],CONFIRMED:['PREPARE','CANCEL'],PREPARING:['PACK','CANCEL'],PACKED:['DISPATCH','CANCEL'],
  HANDED_OVER:['TRANSIT','DELIVER','FAIL'],IN_TRANSIT:['DELIVER','FAIL'],DELIVERY_FAILED:['FAILED_RETURN'],
  DELIVERED:['COMPLETE','RECONCILE'],COMPLETED:['RECONCILE'],
};

export function OrdersPanel({management=false,user,shipOnly=false}:{management?:boolean;user:Account;shipOnly?:boolean}) {
  const [filter,setFilter]=useState({q:'',status:shipOnly?'PACKED':'',sort:'recent',page:1});
  const [selected,setSelected]=useState<string>();
  const path=management?'commerce/manage/orders':'commerce/orders';
  const search=new URLSearchParams({q:filter.q,page:String(filter.page),sort:filter.sort});
  if(filter.status) search.set('status',filter.status);
  const resource=useResource<Page<OrderListRow>>(path+'?'+search);
  function orderLink(row:OrderListRow) {
    return management?<button className="text-button order-number" onClick={()=>setSelected(row.id)}>{row.number}</button>:
      <a className="text-button order-number" href={'/orders/'+row.id}>{row.number}</a>;
  }
  if(selected) return <section className="form-stack"><div><button className="button secondary" onClick={()=>{setSelected(undefined);resource.refresh();}}>Về danh sách đơn</button></div>
    <LiveOrder id={selected} user={user} management/></section>;
  return <section className="panel"><div className="panel-heading"><h2>{management?'Danh sách đơn hàng':'Lịch sử đơn hàng'}</h2></div>
    <form className="commerce-toolbar" onSubmit={event=>{
      event.preventDefault();const data=new FormData(event.currentTarget);
      setFilter({q:String(data.get('q')),status:String(data.get('status')),sort:String(data.get('sort')),page:1});
    }}>
      <label>Tìm đơn<input name="q" defaultValue={filter.q} maxLength={120} placeholder="Mã đơn hoặc người nhận"/></label>
      <label>Trạng thái<select name="status" defaultValue={filter.status}><option value="">Tất cả trạng thái</option>
        {ORDER_STATES.map(state=><option key={state} value={state}>{labelFor(state)}</option>)}</select></label>
      <label>Sắp xếp<select name="sort" defaultValue={filter.sort}><option value="recent">Mới nhất</option><option value="oldest">Cũ nhất</option></select></label>
      <button className="button secondary">Lọc đơn hàng</button>
    </form>
    <Data resource={resource} render={data=>data.rows.length?<><div className="table-wrap order-table" tabIndex={0} role="region" aria-label="Bảng đơn hàng">
      <table><thead><tr><th>Mã đơn</th><th>Người nhận</th><th>Thời điểm</th><th>Tổng</th><th>Thanh toán</th><th>Trạng thái đơn</th><th>Giao hàng</th></tr></thead>
      <tbody>{data.rows.map(row=><tr key={row.id}>
        <td>{orderLink(row)}</td><td>{row.customer}</td><td>{time(row.placedAt)}</td>
        <td>{money(row.total)}</td><td><Badge state={row.paymentStatus}/></td><td><Badge state={row.status}/></td>
        <td>{row.shipmentStatus?<Badge state={row.shipmentStatus}/>:<span className="muted">Chưa bàn giao</span>}</td>
      </tr>)}</tbody></table></div>
      <ul className="order-mobile-list" aria-label="Đơn hàng">{data.rows.map(row=><li key={row.id}>
        <div className="row-between">{orderLink(row)}<strong>{money(row.total)}</strong></div>
        <p>{row.customer} · <time dateTime={row.placedAt}>{time(row.placedAt)}</time></p>
        <dl className="order-mobile-status"><div><dt>Đơn hàng</dt><dd><Badge state={row.status}/></dd></div>
          <div><dt>Thanh toán</dt><dd><Badge state={row.paymentStatus}/></dd></div>
          <div><dt>Giao hàng</dt><dd>{row.shipmentStatus?<Badge state={row.shipmentStatus}/>:<span>Chưa bàn giao</span>}</dd></div></dl>
      </li>)}</ul><Pager page={data.page} pages={data.pages} change={page=>setFilter({...filter,page})}/></>:
      <p className="empty">Chưa có đơn hàng phù hợp.</p>}/>
  </section>;
}

export function LiveOrder({id,user,management=false}:{id:string;user:Account;management?:boolean}) {
  const path=(management?'commerce/manage/orders/':'commerce/orders/')+id;
  const resource=useResource<OrderView>(path,management?undefined:8000);
  return <Data resource={resource} render={order=><OrderDetails order={order} user={user} management={management}
    path={path} refresh={resource.refresh}/>}/>;
}
type PrintDocument={v:1;number:string}&(
  {kind:'packing';lines:Pick<OrderView['lines'][number],'sku'|'name'|'quantity'|'options'>[]}|
  {kind:'label';address:OrderView['address'];tracking:string;provider:keyof typeof deliveryLabel;cod:number}
);
function PrintOrder({path,label}:{path:string;label:boolean}){
  const action=useAction();
  const title=label?'Nhãn vận chuyển':'Phiếu đóng gói';
  function open(){
    const popup=window.open('about:blank','_blank');
    void action.run(async()=>{
      if(!popup)throw new Error('Hãy cho phép mở cửa sổ in.');
      popup.opener=null;
      try{
        const doc=await call<PrintDocument>(path+'/documents/'+(label?'label':'packing'));
        if(doc.v!==1||doc.kind!==(label?'label':'packing'))throw new Error('Tài liệu không phù hợp.');
        const page=popup.document;
        page.documentElement.lang='vi';
        page.title=title+' · '+doc.number;
        const add=(tag:string,value:string)=>{
          const el=page.createElement(tag);el.textContent=value;page.body.append(el);
        };
        add('h1',title);
        add('h2','Đơn '+doc.number);
        if(doc.kind==='packing'){
          for(const line of doc.lines)add('p',[line.sku,line.name,...Object.values(line.options),'SL '+line.quantity].join(' · '));
        }else{
          const a=doc.address;
          add('h2',deliveryLabel[doc.provider]+' · '+doc.tracking);
          add('p',a.recipient+' · '+a.phone);
          add('p',[a.street,a.ward,a.city].join(', '));
          add('h2','Thu hộ '+money(doc.cod));
        }
        popup.focus();popup.print();
      }catch(e){popup.close();throw e}
    },'Đã mở bản in.');
  }
  return <><button type="button" className="button secondary" disabled={action.pending} onClick={open}>In {title.toLowerCase()}</button>
    <Feedback notice={action.notice}/></>;
}
function OrderDetails({order,user,management,path,refresh}:{order:OrderView;user:Account;management:boolean;path:string;refresh:()=>void}) {
  const action=useAction();
  const controls=(stateActions[order.status]??[]).filter(key=>{
    if((order.pendingOperation==='PAY'||order.pendingOperation==='SHIP')&&(key==='CANCEL'||key==='DISPATCH')) return false;
    if(!management) return key==='CANCEL'&&order.status==='NEW'&&!order.payment.captured;
    if(key==='CONFIRM'&&order.payment.status==='AWAITING') return false;
    if(key==='RECONCILE') return !order.payment.reconciledAt&&['PAID','PARTIAL_REFUND','REFUNDED'].includes(order.payment.status)
      &&(user.role==='OWNER'||user.grants.includes('FINANCE'));
    if((key==='CANCEL'||key==='FAILED_RETURN')&&order.payment.captured>order.payment.refunded&&
      user.role!=='OWNER'&&!user.grants.includes('REFUNDS')) return false;
    const expected=['DISPATCH','TRANSIT','DELIVER','FAIL','FAILED_RETURN'].includes(key)?'SHIPPING':'ORDERS';
    return user.role==='OWNER'||user.grants.includes(expected);
  });
  return <div className="order-layout">
    <div className="order-main">
      <section className="panel order-hero"><div className="panel-heading"><div><h1>Đơn {order.number}</h1><p>{time(order.placedAt)}</p></div><Badge state={order.status}/></div>
        <div className="row-wrap"><Badge state={order.paymentStatus}/></div>
      </section>
      <section className="panel"><h2>Sản phẩm</h2><div className="order-items">{order.lines.map(line=><div className="order-item" key={line.id}>
        <Photo asset={line.assetKey} name={line.name}/><div><a href={'/products/'+line.productId}><strong>{line.name}</strong></a>
          <p className="muted">{Object.values(line.options).join(' · ')||line.sku} · SL {line.quantity}</p></div>
        <strong>{money(line.lineTotal)}</strong></div>)}</div>
        <dl className="order-totals"><div><dt>Tiền hàng</dt><dd>{money(order.subtotal)}</dd></div><div><dt>Phí giao</dt><dd>{money(order.fee)}</dd></div>
          <div><dt>Tổng đơn</dt><dd>{money(order.total)}</dd></div>{order.payment.refunded>0&&<div><dt>Đã hoàn</dt><dd>{money(order.payment.refunded)}</dd></div>}</dl>
      </section>
      <section className="panel"><h2>Tiến trình</h2><Timeline>{order.timeline.map(step=><li key={step.id}>
        <div><strong>{orderEvent[step.event]??labelFor(step.status)}</strong>{step.note&&<p>{step.note}</p>}</div><time>{time(step.createdAt)}</time>
      </li>)}</Timeline></section>
    </div>
    <aside className="order-aside">
      <section className="panel form-stack"><h2>Giao nhận</h2><div><strong>{order.address.recipient}</strong><p>{order.address.phone}</p></div>
        <p>{order.address.street}, {order.address.ward}, {order.address.city}</p>
        {order.shipment&&<p><strong>{order.shipment.tracking}</strong><br/>{deliveryLabel[order.shipment.provider]} <Badge state={order.shipment.status}/></p>}
        {management&&['PREPARING','PACKED','HANDED_OVER','IN_TRANSIT'].includes(order.status)&&<>
          {(user.role==='OWNER'||user.grants.includes('ORDERS')||user.grants.includes('SHIPPING'))&&<PrintOrder path={path} label={false}/>}
          {order.shipment&&['DISPATCHED','IN_TRANSIT'].includes(order.shipment.status)&&
            (user.role==='OWNER'||user.grants.includes('SHIPPING'))&&<PrintOrder path={path} label/>}
        </>}
      </section>
      <section className="panel form-stack"><h2>Thanh toán</h2><p>{paymentLabel[order.payment.provider]}</p>
        {order.pendingOperation&&<p role="status" className="notice">{{
          PAY:'Đang xác minh thanh toán. Vui lòng không thanh toán lại.',
          SHIP:'Đang xác minh vận đơn. Vui lòng không tạo lại vận đơn.',
          REFUND:'Đang xác minh hoàn tiền. Vui lòng không gửi lại yêu cầu.',
        }[order.pendingOperation]}</p>}
        {order.holdUntil&&order.pendingOperation!=='PAY'&&<p className="muted">Giữ hàng đến {time(order.holdUntil)}.</p>}
        {order.payment.reconciledAt&&<p className="notice">Đối soát lúc {time(order.payment.reconciledAt)}.</p>}
        {!management&&order.pendingOperation!=='PAY'&&order.payment.provider==='VNPAY_MOCK'&&order.payment.status==='AWAITING'&&<Dialog
          label="Mở thanh toán mô phỏng" title="VNPAY mô phỏng cục bộ">
          <p>Chọn kết quả để ứng dụng ghi nhận callback thử nghiệm. Tổng {money(order.total)}.</p>
          <div className="row-wrap">{(['SUCCESS','FAILURE'] as const).map(outcome=><button className="button secondary" key={outcome}
            disabled={action.pending} onClick={()=>void action.run(async()=>{
              await call(path+'/mock-payment','POST',{outcome});refresh();
            },'Đã xử lý callback mô phỏng.')}>{outcome==='SUCCESS'?'Mô phỏng thành công':'Mô phỏng thất bại'}</button>)}</div>
          <Feedback notice={action.notice}/>
        </Dialog>}
        {['FAILED','EXPIRED'].includes(order.payment.status)&&<p className="notice danger">Giao dịch kết thúc. Bạn có thể quay lại danh mục để đặt đơn mới.</p>}
      </section>
      {controls.length>0&&<section className="panel form-stack"><h2>Thao tác</h2>
        {controls.map(key=><Dialog key={key} label={actions[key]} title={actions[key]}><OrderActionForm
          type={key} order={order} path={path} refresh={refresh}/></Dialog>)}</section>}
      {!management&&<section className="panel form-stack"><h2>Đổi trả và hỗ trợ</h2>
        {['DELIVERED','COMPLETED'].includes(order.status)&&order.lines.some(line=>line.returnDays>0)&&
          <Dialog label="Yêu cầu đổi trả" title="Yêu cầu đổi trả"><ReturnForm order={order} refresh={refresh}/></Dialog>}
        {order.returns.map(item=><div className="row-between" key={item.id}><span>{item.reason}</span><Badge state={item.state}/></div>)}
        <a className="text-button" href={'/account?view=support&order='+order.id}>Liên hệ nhân viên</a>
      </section>}
    </aside>
  </div>;
}
function OrderActionForm({type,order,path,refresh}:{type:OrderAction;order:OrderView;path:string;refresh:()=>void}) {
  const action=useAction();
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const body={
      action:type,note:String(data.get('note')??''),
      ...(type==='DISPATCH'&&data.get('tracking')?{tracking:data.get('tracking')}:{}),
      ...(type==='RECONCILE'?{reference:data.get('reference'),reconcileAmount:Number(data.get('amount')),
        settlementDay:data.get('settlementDay'),...(data.get('shipment')?{tracking:data.get('shipment')}:{})}:{}),
      ...(type==='FAILED_RETURN'?{inspected:order.lines.map(line=>({variantId:line.id,restocked:Number(data.get(line.id))}))}:{}),
    };
    void action.run(async()=>{await call(path+'/action','POST',body);refresh();},'Đã cập nhật đơn hàng.');
  }
  return <form className="form-stack" onSubmit={submit}>
    {type==='DISPATCH'&&order.shipment===null&&<label>Mã vận đơn thủ công<input name="tracking" maxLength={45} placeholder="GHN mô phỏng tự sinh mã"/></label>}
    {type==='RECONCILE'&&<><p>Đối chiếu với sao kê trước khi xác nhận. Khoản thu trên đơn là {money(order.payment.captured)}.</p>
      <label>Số tiền đã thu theo sao kê<input name="amount" type="number" min={0} required/></label>
      <label>Ngày sao kê<input name="settlementDay" type="date" required/></label>
      {order.payment.provider==='COD'&&<label>Mã vận đơn trên bảng kê COD<input name="shipment" maxLength={50} required/></label>}
      <label>Mã dòng chứng từ đối soát<input name="reference" maxLength={80} required/></label></>}
    {type==='FAILED_RETURN'&&order.lines.map(line=><label key={line.id}>Hàng đạt để nhập lại · {line.name}
      <input name={line.id} type="number" defaultValue={0} min={0} max={line.quantity} required/></label>)}
    <label>Ghi chú<textarea name="note" maxLength={300}/></label><Feedback notice={action.notice}/>
    <button className="button" disabled={action.pending}>Xác nhận thao tác</button>
  </form>;
}
function ReturnForm({order,refresh}:{order:OrderView;refresh:()=>void}) {
  const action=useAction();
  const lines=order.lines.filter(line=>line.returnDays>0);
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    void action.run(async()=>{
      await call('commerce/returns','POST',{orderId:order.id,reason:data.get('reason'),
        lines:lines.map(line=>({variantId:line.id,quantity:Number(data.get(line.id))})).filter(line=>line.quantity>0)});
      refresh();
    },'Yêu cầu đã vào hàng đợi xét duyệt.');
  }}>
    {lines.map(line=><label key={line.id}>{line.name} · {line.returnDays} ngày
      <input name={line.id} type="number" min={0} max={line.quantity} defaultValue={0} required/></label>)}
    <label>Lý do<textarea name="reason" maxLength={300} required/></label><Feedback notice={action.notice}/>
    <button className="button" disabled={action.pending}>Gửi yêu cầu đổi trả</button>
  </form>;
}
