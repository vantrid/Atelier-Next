'use client';

import { useRef,useState,type FormEvent } from 'react';
import type { Page,Purchase,StockVariant,Supplier } from '@atelier/contracts';
import { call,money,number,time } from '@/lib/browser';
import { Data,Feedback,useAction,useResource } from '@/components/resources';
import { Badge,Dialog,Pager } from './ui';

type Movement={id:string;kind:string;quantity:number;held:number;sourceId:string;physical:number;reserved:number;note:string|null;occurredAt:string};
const movementNames:Record<string,string>={OPENING:'Số dư đầu',LEGACY_DRAFT:'Cập nhật nháp',RECEIPT:'Nhận hàng',ADJUST:'Điều chỉnh kiểm kê',
  RESERVE:'Giữ tồn',RELEASE:'Giải phóng giữ tồn',SHIP:'Xuất giao',RETURN:'Nhập hàng trả',FAILED_RETURN:'Nhập kiện giao thất bại'};
function StockLedger({id}:{id:string}) {
  const resource=useResource<Movement[]>('commerce/manage/inventory/'+id);
  return <Data resource={resource} render={rows=>rows.length?<div className="table-wrap"><table><thead><tr><th>Loại</th><th>Thực tế Δ</th>
    <th>Đang giữ Δ</th><th>Số dư thực tế / giữ</th><th>Chứng từ</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}>
      <td>{movementNames[row.kind]??row.kind}<small>{time(row.occurredAt)}</small></td>
      <td>{row.quantity>0?'+':''}{row.quantity}</td><td>{row.held>0?'+':''}{row.held}</td><td>{row.physical} / {row.reserved}</td>
      <td><code title={row.sourceId}>{row.sourceId.slice(0,8)}</code>{row.note&&<small>{row.note}</small>}</td></tr>)}</tbody></table></div>:
    <p className="empty">Chưa có biến động tồn.</p>}/>;
}
function Adjustment({row,refresh}:{row:StockVariant;refresh:()=>void}) {
  const action=useAction();
  const attempt=useRef<{key:string;fingerprint:string}|null>(null);
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const physical=Number(data.get('physical'));const reason=String(data.get('reason'));
    const fingerprint=JSON.stringify([row.physical,physical,reason]);
    if(attempt.current?.fingerprint!==fingerprint) attempt.current={key:crypto.randomUUID(),fingerprint};
    const key=attempt.current.key;
    void action.run(async()=>{await call('commerce/manage/inventory','POST',{variantId:row.id,physical,
      expectedPhysical:row.physical,reason,key});refresh();},'Đã ghi sổ kiểm kê.');
  }}>
    <p>Tồn thực tế {row.physical}, đang giữ {row.held}. Số mới cần đủ hàng đã giữ.</p>
    <label>Tồn thực tế sau kiểm kê<input name="physical" type="number" min={row.held} max={100000} defaultValue={row.physical} required/></label>
    <label>Lý do<textarea name="reason" maxLength={300} required/></label>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Ghi phiếu điều chỉnh</button>
  </form>;
}
export function InventoryPanel() {
  const [query,setQuery]=useState('');
  const [page,setPage]=useState(1);
  const resource=useResource<Page<StockVariant>>('commerce/manage/inventory?'+new URLSearchParams({q:query,page:String(page)}));
  return <section className="panel"><div className="panel-heading"><div><h2>Tồn theo SKU</h2><p>Tồn có thể bán bằng thực tế trừ số lượng đang giữ.</p></div></div>
    <form className="commerce-toolbar" onSubmit={event=>{event.preventDefault();setPage(1);setQuery(String(new FormData(event.currentTarget).get('q')));}}>
      <label>Tìm theo SKU hoặc sản phẩm<input name="q" maxLength={120} defaultValue={query}/></label>
      <button className="button secondary">Tìm trong kho</button>
    </form>
    <Data resource={resource} render={data=>data.rows.length?<><div className="table-wrap" role="region" aria-label="Bảng tồn kho" tabIndex={0}>
      <table><thead><tr><th>SKU</th><th>Thực tế</th><th>Đang giữ</th><th>Có thể bán</th><th>Giá vốn / đơn vị</th><th>Thao tác</th></tr></thead>
      <tbody>{data.rows.map(row=><tr key={row.id}><td><strong>{row.sku}</strong><small>{row.productName}</small>
        {row.available<=row.reorderPoint&&<span className="status attention">Tồn thấp</span>}</td><td>{row.physical}</td>
        <td>{row.held}</td><td>{row.available}</td><td>{row.avgCost===null?'Chưa đủ dữ liệu':money(Math.round(Number(row.avgCost)/1e6))}</td>
        <td><div className="row-wrap"><Dialog label="Sổ biến động" title={'Sổ biến động '+row.sku} drawer><StockLedger id={row.id}/></Dialog>
          <Dialog label="Kiểm kê" title={'Kiểm kê '+row.sku}><Adjustment key={row.physical} row={row} refresh={resource.refresh}/></Dialog></div></td>
      </tr>)}</tbody></table></div><Pager page={data.page} pages={data.pages} change={setPage}/></>:
      <p className="empty">Không có SKU phù hợp.</p>}/>
  </section>;
}

function SupplierForm({record,saved}:{record?:Supplier;saved:()=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const form=event.currentTarget;const data=new FormData(form);
    void action.run(async()=>{
      await call('commerce/manage/suppliers'+(record?'/'+record.id:''),record?'PUT':'POST',{
        name:data.get('name'),contact:data.get('contact'),email:data.get('email'),note:data.get('note'),active:data.get('active')==='on',
      });if(!record) form.reset();saved();
    },'Đã lưu nhà cung cấp.');
  }}><label>Tên nhà cung cấp<input name="name" maxLength={100} required defaultValue={record?.name}/></label>
    <label>Liên hệ<input name="contact" maxLength={100} required defaultValue={record?.contact}/></label>
    <label>Email<input name="email" type="email" maxLength={254} defaultValue={record?.email}/></label>
    <label>Điều khoản và ghi chú<textarea name="note" maxLength={300} defaultValue={record?.note}/></label>
    <label className="radio-row"><input name="active" type="checkbox" defaultChecked={record?.active??true}/> Đang giao dịch</label>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu nhà cung cấp</button>
  </form>;
}
function SkuField({name,label='SKU',ids}:{name:string;label?:string;ids?:Set<string>}) {
  const [query,setQuery]=useState('');
  const resource=useResource<Page<StockVariant>>('commerce/manage/inventory?q='+encodeURIComponent(query));
  const [id,setId]=useState('');
  const [last,setLast]=useState<StockVariant>();
  const rows=resource.data?.rows.filter(row=>!ids||ids.has(row.id))??[];
  const available=last&&!rows.some(row=>row.id===last.id)?[last,...rows]:rows;
  return <div className="form-stack sku-field"><label>Tìm theo SKU<input type="search" placeholder="Mã hoặc tên sản phẩm"
    value={query} maxLength={120} onChange={event=>setQuery(event.target.value)}/></label>
    <label>{label}<select name={name} required value={id} onChange={event=>{
      setId(event.target.value);setLast(available.find(row=>row.id===event.target.value));
    }}><option value="">Chọn biến thể</option>{available.map(row=><option value={row.id} key={row.id}>{row.sku} · {row.productName}</option>)}</select></label>
    {resource.error&&<p className="notice danger" role="alert">{resource.error}</p>}
  </div>;
}
type VendorSku={variantId:string;sku:string;vendorSku:string;unitCost:number};
function VendorItems({supplier}:{supplier:Supplier}) {
  const path='commerce/manage/suppliers/'+supplier.id+'/items';
  const resource=useResource<VendorSku[]>(path);
  const purchases=useResource<Purchase[]>('commerce/manage/purchases');
  const action=useAction();
  return <div className="form-stack"><h3>Danh mục hàng cung cấp</h3>
    <Data resource={resource} render={rows=>rows.length?<ul className="plain-list">{rows.map(row=><li key={row.variantId}>
      {row.sku} · {row.vendorSku} · {money(row.unitCost)}</li>)}</ul>:<p className="empty">Chưa gắn SKU.</p>}/>
    <form className="form-stack" onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);
      void action.run(async()=>{await call(path,'PUT',{variantId:data.get('variant'),vendorSku:data.get('vendorSku'),
        unitCost:Number(data.get('unitCost'))});resource.refresh();},'Đã lưu hàng cung cấp.');
    }}><SkuField name="variant"/><label>Mã hàng nhà cung cấp<input name="vendorSku" required maxLength={60}/></label>
      <label>Giá nhập tham khảo<input name="unitCost" type="number" min={0} max={1000000000} required/></label>
      <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu hàng cung cấp</button></form>
    <h3>Lịch sử đơn nhập</h3><Data resource={purchases} render={all=>{
      const rows=all.filter(row=>row.supplierId===supplier.id);
      return rows.length?<ul className="plain-list">{rows.map(row=><li key={row.id}>{row.id.slice(0,8)} · {time(row.createdAt)} · {<Badge state={row.state}/>}</li>)}</ul>:
        <p className="empty">Chưa có đơn nhập với nhà cung cấp này.</p>;
    }}/>
  </div>;
}
export function SuppliersPanel() {
  const resource=useResource<Supplier[]>('commerce/manage/suppliers');
  return <section className="panel"><div className="panel-heading"><h2>Nhà cung cấp</h2>
    <Dialog label="Thêm nhà cung cấp" title="Tạo hồ sơ nhà cung cấp" triggerClass="button"><SupplierForm saved={resource.refresh}/></Dialog></div>
    <Data resource={resource} render={rows=>rows.length?<div className="job-list">{rows.map(row=><article key={row.id}>
      <div className="row-between"><h3>{row.name}</h3><span className="status">{row.active?'Đang giao dịch':'Đã tạm ngừng'}</span></div>
      <p>{row.contact} {row.email&&'· '+row.email}</p>{row.note&&<p className="muted">{row.note}</p>}
      <div className="row-wrap"><Dialog label="Sửa hồ sơ" title={row.name}><SupplierForm record={row} saved={resource.refresh}/></Dialog>
        <Dialog label="Hàng cung cấp và lịch sử" title={row.name} drawer><VendorItems supplier={row}/></Dialog></div>
      </article>)}</div>:<p className="empty">Chưa có nhà cung cấp.</p>}/>
  </section>;
}
function PurchaseForm({saved}:{saved:(id:string)=>void}) {
  const vendors=useResource<Supplier[]>('commerce/manage/suppliers');
  const [lines,setLines]=useState([0]);const next=useRef(1);
  const action=useAction();
  return <Data resource={vendors} render={rows=><form className="form-stack" onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);
    const items=lines.map(line=>({variantId:data.get('sku'+line),quantity:Number(data.get('qty'+line)),unitCost:Number(data.get('cost'+line))}));
    void action.run(async()=>{const order=await call<Purchase>('commerce/manage/purchases','POST',{
      supplierId:data.get('supplierId'),note:data.get('note'),lines:items});saved(order.id);},'Đã tạo đơn nhập.');
  }}><label>Nhà cung cấp<select name="supplierId" required><option value="">Chọn nhà cung cấp</option>
    {rows.filter(row=>row.active).map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
    {!rows.some(row=>row.active)&&<p className="notice">Tạo nhà cung cấp đang giao dịch trước khi lên đơn nhập.</p>}
    {lines.map((line,index)=><fieldset key={line}><legend>Mặt hàng {index+1}</legend><SkuField name={'sku'+line}/>
      <div className="form-grid compact-fields"><label>Số lượng đặt<input name={'qty'+line} type="number" min={1} max={100000} required/></label>
        <label>Giá nhập VND<input name={'cost'+line} type="number" min={0} max={1000000000} required/></label></div>
      {lines.length>1&&<button className="text-button" type="button" onClick={()=>setLines(lines.filter(id=>id!==line))}>Bỏ dòng</button>}</fieldset>)}
    <div><button type="button" className="button secondary" disabled={lines.length>=40} onClick={()=>setLines([...lines,next.current++])}>Thêm mặt hàng</button></div>
    <label>Ghi chú đơn nhập<textarea name="note" maxLength={300}/></label><Feedback notice={action.notice}/>
    <button className="button" disabled={action.pending||!rows.some(row=>row.active)}>Xác nhận đơn nhập</button>
  </form>}/>;
}
function ReceiptForm({purchase,refresh}:{purchase:Purchase;refresh:()=>void}) {
  const rows=purchase.lines.filter(row=>row.ordered>row.accepted+row.rejected);
  const action=useAction();
  const attempt=useRef<{key:string;fingerprint:string}|null>(null);
  function receive(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();const data=new FormData(event.currentTarget);
    const payload={note:data.get('note'),extraCost:Number(data.get('expense')),lines:rows.map(row=>({
      variantId:row.variantId,accepted:Number(data.get('after'+row.variantId)),rejected:Number(data.get('reject'+row.variantId)),
    })).filter(row=>row.accepted+row.rejected>0)};
    const fingerprint=JSON.stringify(payload);
    if(attempt.current?.fingerprint!==fingerprint) attempt.current={key:crypto.randomUUID(),fingerprint};
    const key=attempt.current.key;
    void action.run(async()=>{await call('commerce/manage/purchases/'+purchase.id+'/receive','POST',{...payload,key});
      attempt.current=null;refresh();},'Đã ghi nhận phiếu nhận hàng.');
  }
  return <form className="form-stack" onSubmit={receive}>
    <p className="muted">Chỉ số lượng đạt kiểm nhận được cộng vào tồn có thể bán.</p>
    {rows.map(row=><fieldset key={row.variantId}><legend>{row.sku} · còn {row.ordered-row.accepted-row.rejected}</legend>
      <div className="form-grid"><label>Số lượng đạt<input type="number" name={'after'+row.variantId} min={0} max={row.ordered-row.accepted-row.rejected} defaultValue={0} required/></label>
        <label>Hàng lỗi<input type="number" name={'reject'+row.variantId} min={0} max={row.ordered-row.accepted-row.rejected} defaultValue={0} required/></label></div>
    </fieldset>)}
    <label>Phụ phí nhập VND<input name="expense" type="number" min={0} max={1000000000} defaultValue={0} required/></label>
    <label>Ghi chú kiểm nhận<textarea name="note" maxLength={300}/></label><Feedback notice={action.notice}/>
    <button className="button" disabled={action.pending||!rows.length}>Xác nhận phiếu nhận</button>
  </form>;
}
function PurchaseDetail({id}:{id:string}) {
  const resource=useResource<Purchase>('commerce/manage/purchases/'+id);
  return <Data resource={resource} render={record=><section className="panel form-stack">
    <div className="panel-heading"><div><h2>Đơn nhập {record.id.slice(0,8)}</h2><p>{record.supplier} · {time(record.createdAt)}</p></div><Badge state={record.state}/></div>
    {record.note&&<p>{record.note}</p>}
    <div className="table-wrap"><table><thead><tr><th>SKU</th><th>Đặt</th><th>Đạt</th><th>Lỗi</th><th>Đơn giá nhập</th></tr></thead>
      <tbody>{record.lines.map(row=><tr key={row.variantId}><td>{row.sku}</td><td>{number(row.ordered)}</td><td>{number(row.accepted)}</td>
        <td>{number(row.rejected)}</td><td>{money(row.unitCost)}</td></tr>)}</tbody></table></div>
    {['ORDERED','PARTIAL'].includes(record.state)&&<Dialog label="Lập phiếu nhận" title="Kiểm nhận hàng" triggerClass="button">
      <ReceiptForm purchase={record} refresh={resource.refresh}/></Dialog>}
    <h3>Phiếu nhận đã ghi sổ</h3>{record.receipts.length?record.receipts.map(row=><div className="row-between" key={row.id}>
      <span>{row.id.slice(0,8)} · {time(row.receivedAt)}</span><span>{money(row.extraCost)} phụ phí</span>
    </div>):<p className="empty">Chưa nhận hàng.</p>}
  </section>}/>;
}
export function PurchasingPanel() {
  const [selected,setSelected]=useState<string>();
  const resource=useResource<Purchase[]>('commerce/manage/purchases');
  return <div className="form-stack">{selected?<><div><button className="button secondary" onClick={()=>{setSelected(undefined);resource.refresh();}}>Về đơn nhập</button></div>
    <PurchaseDetail id={selected}/></>:<section className="panel"><div className="panel-heading"><h2>Đơn nhập hàng</h2>
      <Dialog label="Tạo đơn nhập" title="Tạo đơn nhập hàng" triggerClass="button" drawer><PurchaseForm saved={setSelected}/></Dialog></div>
      <Data resource={resource} render={rows=>rows.length?<div className="table-wrap"><table><thead><tr><th>Đơn nhập</th><th>Nhà cung cấp</th><th>Thời điểm</th><th>Trạng thái</th></tr></thead>
        <tbody>{rows.map(row=><tr key={row.id}><td><button className="text-button" onClick={()=>setSelected(row.id)}>{row.id.slice(0,8)}</button></td>
          <td>{row.supplier}</td><td>{time(row.createdAt)}</td><td><Badge state={row.state}/></td></tr>)}</tbody></table></div>:
        <p className="empty">Chưa có đơn nhập hàng.</p>}/></section>}</div>;
}
