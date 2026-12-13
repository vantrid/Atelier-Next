'use client';

import {useState} from 'react';
import {CreditCard,HardDrive,LayoutGrid,ReceiptText} from 'lucide-react';
import {AGENT_NAMES,type OwnerServiceView,type ServiceAccess,type ServicePlan,type ServiceShop,type ServiceStatement,
  type ServiceSummary,type StatementDetail,type ServiceRequest,type UsageSummary} from '@atelier/contracts';
import {call,money,number,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '../resources';
import {Empty,Metric} from '../workspace';
import {Dialog} from '../commerce/ui';
import {currentPlans} from './wizard';

const admin='platform/saas/';
const stateName:Record<ServiceAccess['state'],string>={UNMANAGED:'Chưa cấp gói',TRIAL:'Dùng thử',ACTIVE:'Đang hiệu lực',
  GRACE:'Ân hạn',RESTRICTED:'Hạn chế',SUSPENDED:'Tạm ngừng',CANCELLED:'Đã hủy'};
const docName:Record<ServiceStatement['state'],string>={ISSUED:'Chờ đối soát',OVERDUE:'Quá hạn',SETTLED:'Đã tất toán'};
const paymentName={PENDING:'Chờ xác nhận',SUCCEEDED:'Thành công',FAILED:'Thất bại'};
type AdminDetail=Pick<OwnerServiceView,'service'|'usage'|'statements'|'requests'|'storageUsed'>&{shop:Omit<ServiceShop,'service'>};

export function SaasSummary() {
  const summary=useResource<ServiceSummary>(admin+'summary');
  return <Data resource={summary} render={data=><div className="metric-grid">
    <Metric title="Thuê bao hiện hành" value={data.active} note={data.expiring+' kỳ sắp hết hạn'} icon={LayoutGrid}/>
    <Metric title="Phí tháng theo hợp đồng" value={money(data.monthlyVnd)} note="Kỳ dịch vụ thử nghiệm" icon={ReceiptText}/>
    <Metric title="Đã đối soát mock" value={money(data.mockCollectedVnd)} note={data.pendingPayments+' giao dịch đang chờ'} icon={CreditCard}/>
    <Metric title="Công nợ nội bộ" value={money(data.outstandingVnd)} note={data.statements+' chứng từ'} icon={ReceiptText}/>
  </div>}/>;
}
function UsageBlock({usage}:{usage:UsageSummary}) {
  return <dl className="saas-facts"><div><dt>Lượt mock</dt><dd>{number(usage.mock+usage.legacyMock)}</dd></div>
    <div><dt>Lượt thử workflow trên fixture</dt><dd>{number(usage.fixture??0)}</dd></div>
    <div><dt>Usage chưa xác định</dt><dd>{number(usage.unknown)}</dd></div>
    <div><dt>Lượt provider chưa đối soát</dt><dd>{number(usage.unreconciled)}</dd></div>
    <div><dt>Lượt đủ điều kiện tính phí</dt><dd>{number(usage.eligible)}</dd></div></dl>;
}
function ServiceFacts({service,storageUsed,aiLimit}:{service:ServiceAccess;storageUsed:number;aiLimit?:number}) {
  const period=service.period;
  return <div className="form-stack">
    <div className="row-between"><h3>{service.plan?service.plan.name+' · v'+service.plan.version:'Dịch vụ cửa hàng'}</h3>
      <span className="saas-status">{stateName[service.state]}</span></div>
    <dl className="saas-facts">
      <div><dt>Kỳ hiện tại</dt><dd>{period?period.startedOn+' đến '+period.endedOn:'Chưa có kỳ'}</dd></div>
      <div><dt>Phí kỳ</dt><dd>{period?money(period.monthlyVnd):'Chưa xác định'}</dd></div>
      <div><dt>Hạn mức AI</dt><dd>{aiLimit!==undefined?number(aiLimit)+' đơn vị':service.aiUnits===null?'Theo cấu hình shop':number(service.aiUnits)+' đơn vị'}</dd></div>
      <div><dt>Dung lượng đã dùng</dt><dd>{number(Math.round(storageUsed/1048.576)/1000)} / {service.storageBytes===null?'Theo cấu hình':number(service.storageBytes/1048576)+' MiB'}</dd></div>
      <div><dt>Nhân viên tối đa</dt><dd>{service.staffLimit??'Theo cấu hình'}</dd></div>
      <div><dt>Hỗ trợ</dt><dd>{service.supportLevel==='PRIORITY'?'Ưu tiên':'Tiêu chuẩn'}</dd></div>
    </dl>
    {service.managed&&<p className="muted">{service.agents.length?service.agents.map(agent=>AGENT_NAMES[agent]).join(' · '):'AI đang tạm ngừng theo quyền dịch vụ.'}</p>}
    {service.managed&&<ul className="row-wrap saas-feature-list" aria-label="Tính năng được cấp">
      {Object.entries({'Tên miền riêng':service.customDomain,Marketing:service.marketing,'Báo cáo':service.reports,'Cấu hình tích hợp':service.integrations})
        .map(([feature,enabled])=><li className="saas-status" key={feature}>{feature} · {enabled?'Được cấp':'Đang giới hạn'}</li>)}
    </ul>}
    {service.managed&&!service.salesAllowed&&<p className="notice">Cửa hàng giữ quyền xử lý đơn và yêu cầu đã phát sinh. Đặt đơn mới hiện bị giới hạn.</p>}
  </div>;
}

export function SubscriptionCenter({initial='subscriptions'}:{initial?:'subscriptions'|'statements'}) {
  const [query,setQuery]=useState('');
  const [page,setPage]=useState(1);
  const [chosen,setChosen]=useState('');
  const [summaryRevision,setSummaryRevision]=useState(0);
  const listing=useResource<{items:ServiceShop[];page:number;more:boolean}>(admin+'shops?q='+encodeURIComponent(query)+'&page='+page);
  const refreshDirectory=()=>{
    listing.refresh();
    setSummaryRevision(revision=>revision+1);
  };
  return <div className="form-stack">
    {initial==='statements'&&<SaasSummary key={summaryRevision}/>}
    <section className="panel saas-section"><div className="panel-heading"><div><h2>{initial==='statements'?'Chứng từ theo cửa hàng':'Danh sách thuê bao'}</h2>
      <p>Tìm theo cửa hàng hoặc hostname.</p></div></div>
      <label className="saas-search">Tìm thuê bao<input type="search" placeholder="Tên hoặc hostname" value={query} onChange={e=>{
        setQuery(e.target.value);setPage(1);
      }}/></label>
      <Data resource={listing} render={data=><>
        {data.items.length?<div className="saas-list">{data.items.map(row=><article className="saas-list-row" key={row.id}>
          <div><strong>{row.name}</strong><small>{row.host}</small></div><span className="saas-status">{stateName[row.service.state]}</span>
          <div className="row-wrap"><small>{row.service.plan?.name??'Chưa có gói'}</small>
            <button className={chosen===row.id?'button':'button secondary'} aria-pressed={chosen===row.id} type="button"
              onClick={()=>setChosen(row.id)}>Xem {row.name}</button></div>
        </article>)}</div>:<Empty>Không có cửa hàng khớp bộ lọc.</Empty>}
        <div className="row-wrap saas-pagination"><button type="button" className="text-button" disabled={page===1}
          onClick={()=>setPage(value=>value-1)}>Trang trước</button><span>Trang {page}</span>
          <button type="button" className="text-button" disabled={!data.more} onClick={()=>setPage(value=>value+1)}>Trang sau</button></div>
      </>}/>
    </section>
    {chosen&&<AdminShopService key={chosen} tenant={chosen} listingChanged={refreshDirectory}/>}
  </div>;
}

function AdminShopService({tenant,listingChanged}:{tenant:string;listingChanged:()=>void}) {
  const path=admin+'shops/'+tenant;
  const resource=useResource<AdminDetail>(path);
  const plans=useResource<ServicePlan[]>(admin+'plans');
  const action=useAction();
  const [key,setKey]=useState(()=>crypto.randomUUID());
  const [period,setPeriod]=useState('');
  const refreshFinance=()=>{resource.refresh();listingChanged();};
  const manage=async(data:unknown)=>{
    await call(path+'/subscription','POST',data);
    setKey(crypto.randomUUID());resource.refresh();listingChanged();
  };
  return <Data resource={resource} render={row=><div className="form-stack">
    <section className="panel saas-section"><div className="panel-heading"><div><h2>{row.shop.name}</h2><p>{row.shop.host}</p></div></div>
      <ServiceFacts service={row.service} storageUsed={row.storageUsed}/>
      <div className="row-wrap">
        <Dialog label={row.service.managed?'Lên lịch đổi gói':'Cấp thuê bao'} title="Chọn phiên bản gói">
          <Data resource={plans} render={items=><form className="form-stack" onSubmit={event=>{
            event.preventDefault();const form=new FormData(event.currentTarget);
            void action.run(()=>manage(row.service.managed?{action:'SCHEDULE_PLAN',planVersionId:form.get('plan'),version:row.service.revision}:
              {action:'START',planVersionId:form.get('plan'),key,trialDays:Number(form.get('trialDays'))}),'Đã cập nhật thuê bao.');
          }}><label>Gói hiện hành<select name="plan" required><option value="">Chọn gói</option>{currentPlans(items).map(plan=>
            <option key={plan.id} value={plan.id}>{plan.name} · v{plan.version} · {money(plan.monthlyVnd)}</option>)}</select></label>
            {!row.service.managed&&<label>Ngày dùng thử<input name="trialDays" min={0} max={30} type="number" defaultValue={0} required/></label>}
            <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu thuê bao</button></form>}/>
        </Dialog>
        {row.service.managed&&<>
          <button className="button secondary" type="button" disabled={action.pending} onClick={()=>void action.run(
            ()=>manage({action:'RENEW',version:row.service.revision,key}),'Đã lập kỳ tiếp theo.')}>Gia hạn thuê bao</button>
          <button className="text-button" type="button" disabled={action.pending} onClick={()=>void action.run(
            ()=>manage({action:['SUSPENDED','CANCELLED'].includes(row.service.state)?'RESUME':'SUSPEND',version:row.service.revision}),
            'Đã cập nhật quyền dịch vụ.')}>{['SUSPENDED','CANCELLED'].includes(row.service.state)?'Khôi phục dịch vụ':'Tạm ngừng dịch vụ'}</button>
          {row.service.state!=='CANCELLED'&&<Dialog label="Hủy thuê bao" title="Xác nhận hủy thuê bao">
            <p>Hành động giới hạn đơn mới và các tính năng trả phí. Đơn đã phát sinh vẫn được xử lý.</p>
            <button className="button" type="button" disabled={action.pending} onClick={()=>void action.run(
              ()=>manage({action:'CANCEL',version:row.service.revision}),'Đã hủy thuê bao.')}>Xác nhận hủy</button>
            <Feedback notice={action.notice}/>
          </Dialog>}
        </>}
      </div>
      <Feedback notice={action.notice}/>
    </section>
    <section className="panel saas-section"><div className="panel-heading"><div><h2>Chứng từ dịch vụ</h2>
      <p>Chứng từ nội bộ và đối soát thanh toán mô phỏng.</p></div>
      <Dialog label="Lập chứng từ" title="Chốt chứng từ thử nghiệm">
        <form className="form-stack" onSubmit={event=>{
          event.preventDefault();const fields=new FormData(event.currentTarget);const extra=Number(fields.get('extra'));
          void action.run(async()=>{await call(path+'/statements','POST',{periodId:period,dueDays:Number(fields.get('due')),
            items:extra>0?[{kind:fields.get('kind'),amountVnd:extra,reason:fields.get('reason')}]:[]});refreshFinance();},
          'Đã chốt chứng từ nội bộ.');
        }}>
          <label>Kỳ thanh toán<select required value={period} onChange={e=>setPeriod(e.target.value)}>
            <option value="">Chọn kỳ đã bắt đầu</option>{row.service.periods.filter(item=>new Date(item.startsAt)<=new Date()).map(item=>
              <option value={item.id} key={item.id}>{item.startedOn} – {item.endedOn} · {item.planName} v{item.planVersion}</option>)}</select></label>
          <label>Hạn thanh toán sau (ngày)<input name="due" type="number" min={0} max={60} defaultValue={7} required/></label>
          <details><summary>Khoản bổ sung thử nghiệm</summary><div className="form-stack">
            <label>Loại khoản phí<select name="kind"><option value="SURCHARGE">Phụ phí</option><option value="DISCOUNT">Giảm trừ</option><option value="TAX">Thuế giả lập</option></select></label>
            <label>Số tiền VND<input name="extra" type="number" min={0} max={5000000000} defaultValue={0}/></label>
            <label>Căn cứ<textarea name="reason" maxLength={150}/></label></div></details>
          <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Chốt chứng từ</button>
        </form>
      </Dialog></div>
      <StatementList items={row.statements} tenant={tenant} changed={refreshFinance}/>
    </section>
    <section className="panel saas-section"><h2>Đo usage AI</h2><UsageBlock usage={row.usage}/></section>
    <section className="panel saas-section"><h2>Yêu cầu dịch vụ</h2><RequestList items={row.requests} resolve={id=>void action.run(async()=>{
      await call(admin+'requests/'+tenant+'/'+id+'/decision','POST',{state:'RESOLVED'});resource.refresh();
    },'Đã xử lý yêu cầu.')}/></section>
  </div>}/>;
}

function RequestList({items,resolve}:{items:ServiceRequest[];resolve?:(id:string)=>void}) {
  return items.length?<div className="saas-list">{items.map(row=><article className="saas-list-row" key={row.id}>
    <div><strong>{row.kind==='RENEWAL'?'Gia hạn':'Đổi gói'}</strong><small>{row.note}</small></div>
    <span>{row.state==='OPEN'?'Đang chờ':'Đã xử lý'}</span>
    {resolve&&row.state==='OPEN'&&<button className="text-button" type="button" onClick={()=>resolve(row.id)}>Đánh dấu đã xử lý</button>}
  </article>)}</div>:<Empty>Chưa có yêu cầu gia hạn hoặc đổi gói.</Empty>;
}

function StatementList({items,tenant,changed}:{items:ServiceStatement[];tenant?:string;changed:()=>void}) {
  const [month,setMonth]=useState('');
  const shown=items.filter(item=>!month||item.period.startedOn.startsWith(month));
  return <><label>Lọc theo tháng bắt đầu<input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></label>
    {shown.length?<div className="table-wrap" role="region" aria-label="Bảng chứng từ" tabIndex={0}>
      <table className="saas-table"><thead><tr><th>Kỳ dịch vụ</th><th>Tổng phí</th><th>Phải trả</th><th>Trạng thái</th><th>Chứng từ</th></tr></thead>
      <tbody>{shown.map(row=><tr key={row.id}><td><strong>{row.period.startedOn} – {row.period.endedOn}</strong>
        <small>{row.number.slice(0,20)}…</small></td><td>{money(row.amountVnd)}</td><td>{money(row.balanceVnd)}</td>
        <td><span className="saas-status">{docName[row.state]}</span></td>
        <td><StatementTrigger row={row} tenant={tenant} changed={changed}/></td></tr>)}</tbody></table>
    </div>:<Empty>Chưa có chứng từ trong kỳ này.</Empty>}
  </>;
}

function StatementTrigger({row,tenant,changed}:{row:ServiceStatement;tenant?:string;changed:()=>void}) {
  const [open,setOpen]=useState(false);
  return <Dialog label={'Xem chứng từ '+row.period.startedOn} title="Chứng từ dịch vụ nội bộ" drawer
    onOpen={()=>setOpen(true)} onDismiss={()=>setOpen(false)}>
    {open&&<StatementPane id={row.id} tenant={tenant} changed={changed}/>}
  </Dialog>;
}

function StatementPane({id,tenant,changed}:{id:string;tenant?:string;changed:()=>void}) {
  const path=tenant?admin+'statements/'+tenant+'/'+id:'saas/statements/'+id;
  const resource=useResource<StatementDetail>(path);
  const action=useAction();
  const [key,setKey]=useState(()=>crypto.randomUUID());
  const refresh=()=>{resource.refresh();changed();setKey(crypto.randomUUID());};
  return <Data resource={resource} render={row=><div className="form-stack">
    <p className="muted saas-wrap">{row.number}</p>
    <dl className="saas-facts"><div><dt>Chủ thể thanh toán</dt><dd>{row.payerName}</dd></div>
      <div><dt>Hạn thanh toán</dt><dd>{time(row.dueAt)}</dd></div>
      <div><dt>Đã đối soát mock</dt><dd>{money(row.settledVnd-row.refundVnd)}</dd></div>
      <div><dt>Phải trả</dt><dd>{money(row.balanceVnd)}</dd></div></dl>
    <div className="saas-list">{row.lines.map((line,index)=><article className="saas-list-row" key={index}>
      <strong>{line.label}</strong><b>{money(line.amountVnd)}</b></article>)}</div>
    <div className="row-wrap"><a className="button secondary" href={'/api/'+path+'/csv'} download>Tải chứng từ CSV</a>
      {!tenant&&row.balanceVnd>0&&!row.payments.some(item=>item.state==='PENDING')&&<button className="button" type="button"
        disabled={action.pending} onClick={()=>void action.run(async()=>{await call('saas/payments','POST',{statementId:id,key});refresh();},
          'Đã gửi giao dịch thử nghiệm.')}>Tạo thanh toán mô phỏng</button>}</div>
    <h3>Đối soát mô phỏng</h3>
    {row.payments.length?row.payments.map(item=><div className="saas-payment" key={item.id}>
      <div className="row-between"><strong>{money(item.amountVnd)}</strong><span>{paymentName[item.state]}</span></div>
      {item.state==='PENDING'&&item.reviewStartedAt&&<p role="status" className="notice">Chưa rõ kết quả. Đang đối soát từ {time(item.reviewStartedAt)}. Không thanh toán lại.</p>}
      {tenant&&item.state==='PENDING'&&<div className="row-wrap">{(['SUCCEEDED','FAILED','UNCERTAIN'] as const).map(result=>
        result==='UNCERTAIN'&&item.reviewStartedAt?null:<button className="button secondary"
        key={result} type="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
          await call(admin+'payments/'+tenant+'/'+item.id+'/reconcile','POST',{eventId:key,result,amountVnd:item.amountVnd});refresh();
        },result==='UNCERTAIN'?'Đã chuyển sang đối soát.':'Đã đối soát giao dịch.')}>{result==='SUCCEEDED'?'Xác nhận thành công':
          result==='UNCERTAIN'?'Chưa rõ kết quả':'Ghi thất bại'}</button>)}</div>}
    </div>):<Empty>Chưa có giao dịch.</Empty>}
    {row.adjustments.map(item=><p className="saas-payment" key={item.id}>
      <strong>{item.kind==='CREDIT'?'Giảm trừ':'Hoàn mô phỏng'} · {money(item.amountVnd)}</strong><br/>{item.reason}</p>)}
    {tenant&&!row.payments.some(item=>item.state==='PENDING')&&<details><summary>Tạo chứng từ điều chỉnh</summary>
      <form className="form-stack" onSubmit={event=>{
        event.preventDefault();const form=new FormData(event.currentTarget);const related=form.get('paymentId');
        const payload={key,amountVnd:Number(form.get('amount')),reason:form.get('reason')};
        void action.run(async()=>{await call(path+'/adjust','POST',related?{...payload,kind:'REFUND',paymentId:related}:
          {...payload,kind:'CREDIT'});refresh();},'Đã ghi chứng từ điều chỉnh.');
      }}><label>Loại điều chỉnh<select name="paymentId"><option value="">Giảm số phải trả</option>
        {row.payments.filter(item=>item.state==='SUCCEEDED').map(item=><option key={item.id} value={item.id}>Hoàn mock · {money(item.amountVnd)}</option>)}</select></label>
        <label>Số tiền điều chỉnh<input type="number" name="amount" min={1} max={5000000000} required/></label>
        <label>Lý do điều chỉnh<textarea name="reason" required minLength={5} maxLength={320}/></label>
        <button className="button secondary" disabled={action.pending}>Lưu điều chỉnh</button></form></details>}
    <Feedback notice={action.notice}/>
  </div>}/>;
}

function StorageInventory() {
  const [shown,setShown]=useState(false);
  return <section className="panel saas-section"><div className="panel-heading"><div><h2>Kho tệp ảnh</h2>
    <p>Ảnh riêng của cửa hàng và dung lượng thực tế.</p></div>
    <button className="button secondary" type="button" aria-expanded={shown}
      onClick={()=>setShown(value=>!value)}>{shown?'Đóng kho tệp':'Xem kho tệp'}</button></div>{shown&&<StorageFiles/>}</section>;
}
function StorageFiles() {
  const resource=useResource<{key:string;bytes:number|null;width:number|null;height:number|null}[]>('commerce/manage/media');
  const action=useAction();
  return <Data resource={resource} render={rows=>{
    const uploads=rows.filter(row=>row.bytes!==null);
    return uploads.length?<div className="saas-list">{uploads.map(row=><article className="saas-list-row" key={row.key}>
    <div><a className="saas-wrap" href={'/api/media/'+row.key} target="_blank" rel="noreferrer">{row.key}</a>
      <small>{row.width} × {row.height} px</small></div>
    <span>{number(row.bytes??0)} byte</span>
    <Dialog label="Kiểm tra và xóa ảnh" title="Xóa ảnh khỏi kho tệp">
      <p>Ảnh đã gắn với sản phẩm, website hoặc ticket sẽ được bảo toàn.</p>
      <button className="button" type="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
        await call('commerce/manage/media/'+row.key,'DELETE',{});resource.refresh();
      },'Đã xóa ảnh chưa dùng.')}>Xóa nếu ảnh chưa dùng</button><Feedback notice={action.notice}/>
    </Dialog>
  </article>)}</div>:<Empty>Chưa có ảnh tải lên.</Empty>;
  }}/>;
}

export function OwnerServiceCenter() {
  const resource=useResource<OwnerServiceView>('saas/service');
  const action=useAction();
  const [key,setKey]=useState(()=>crypto.randomUUID());
  return <Data resource={resource} render={row=><div className="form-stack">
    <section className="panel saas-section"><div className="panel-heading"><div><h2>Gói dịch vụ cửa hàng</h2>
      <p>Thuê bao, quyền sử dụng và dung lượng.</p></div><HardDrive size={20}/></div>
      <ServiceFacts service={row.service} storageUsed={row.storageUsed} aiLimit={row.aiLimit}/>
      <h3>Địa chỉ website</h3><ul>{row.domains.map(domain=><li key={domain.id}>{domain.host} · {domain.revoked?'Đã thu hồi':
        domain.verification==='PENDING'?'Chờ xác minh':domain.primary?'Tên miền chính':'Tên miền phụ'}</li>)}</ul>
    </section>
    <section className="panel saas-section"><h2>Lịch sử chứng từ</h2><StatementList items={row.statements} changed={resource.refresh}/></section>
    <section className="panel saas-section"><h2>Mức sử dụng AI</h2><UsageBlock usage={row.usage}/></section>
    <StorageInventory/>
    <section className="panel saas-section"><div className="panel-heading"><h2>Yêu cầu gia hạn hoặc đổi gói</h2>
      <Dialog label="Gửi yêu cầu dịch vụ" title="Yêu cầu dịch vụ"><form className="form-stack" onSubmit={event=>{
        event.preventDefault();const form=new FormData(event.currentTarget);
        void action.run(async()=>{await call('saas/requests','POST',{key,kind:form.get('kind'),note:form.get('note')});
          setKey(crypto.randomUUID());resource.refresh();},'Đã gửi yêu cầu.');
      }}><label>Nội dung<select name="kind"><option value="RENEWAL">Gia hạn</option><option value="CHANGE_PLAN">Đổi gói</option></select></label>
        <label>Ghi chú<textarea name="note" required maxLength={500}/></label>
        <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Gửi yêu cầu</button></form></Dialog>
    </div><RequestList items={row.requests}/></section>
  </div>}/>;
}
