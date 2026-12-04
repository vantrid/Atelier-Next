'use client';

import {SERVICE_AGENTS,type PricingVersion,type ServicePlan} from '@atelier/contracts';
import {call,money,number,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '../resources';
import {Empty} from '../workspace';
import {Dialog} from '../commerce/ui';
import {AGENT_NAMES} from '@atelier/contracts';

const base='platform/saas/';
const scopeLabels={customDomain:'Tên miền riêng',marketing:'Marketing',reports:'Báo cáo',integrations:'Cấu hình tích hợp'};
function termFields(plan?:ServicePlan) {
  function n(name:string,title:string,max:number,value:number) {
    return <label key={name}>{title}<input name={name} type="number" min={0} max={max} step={1} required defaultValue={value}/></label>;
  }
  return <>
    <div className="form-grid">
      {n('monthlyVnd','Phí tháng (VND)',1000000000,plan?.monthlyVnd??0)}
      {n('staffLimit','Nhân viên',1000,plan?.staffLimit??2)}
      {n('storageMiB','Dung lượng (MiB)',1048576,plan?Math.floor(plan.storageBytes/1048576):16)}
      {n('aiUnits','Đơn vị AI tháng',10000000,plan?.aiUnits??2500)}
      {n('graceDays','Ngày ân hạn thử nghiệm',30,plan?.graceDays??7)}
      <label>Mức hỗ trợ<select name="supportLevel" defaultValue={plan?.supportLevel??'STANDARD'}>
        <option value="STANDARD">Tiêu chuẩn</option><option value="PRIORITY">Ưu tiên</option></select></label>
    </div>
    <fieldset><legend>Nhóm AI được cấp</legend><div className="check-grid">{SERVICE_AGENTS.map(code=><label key={code}>
      <input type="checkbox" name="agent" value={code} defaultChecked={plan?.agents.includes(code)??['SHOPPING','SUPPORT'].includes(code)}/>
      {AGENT_NAMES[code]}</label>)}</div></fieldset>
    <fieldset><legend>Tính năng</legend><div className="check-grid">{Object.entries(scopeLabels).map(([id,label])=><label key={id}>
      <input type="checkbox" name={id} defaultChecked={!!plan?.[id as keyof typeof scopeLabels]}/>{label}</label>)}</div></fieldset>
  </>;
}
function PlanForm({plan,saved}:{plan?:ServicePlan;saved:()=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const form=new FormData(event.currentTarget);
    const terms={monthlyVnd:Number(form.get('monthlyVnd')),staffLimit:Number(form.get('staffLimit')),
      storageBytes:Number(form.get('storageMiB'))*1048576,aiUnits:Number(form.get('aiUnits')),agents:form.getAll('agent'),
      customDomain:form.has('customDomain'),marketing:form.has('marketing'),reports:form.has('reports'),integrations:form.has('integrations'),
      supportLevel:form.get('supportLevel'),graceDays:Number(form.get('graceDays'))};
    void action.run(async()=>{
      if(plan) await call(base+'plans/'+plan.planId+'/versions','POST',{version:plan.version,terms});
      else await call(base+'plans','POST',{terms,code:form.get('code'),name:form.get('name'),description:form.get('description')});
      saved();
    },'Đã lưu phiên bản gói thử nghiệm.');
  }}>
    {!plan&&<><div className="form-grid"><label>Mã gói<input name="code" required minLength={2} maxLength={32} pattern="[a-z0-9]+(-[a-z0-9]+)*"/></label>
      <label>Tên gói<input name="name" maxLength={80} required/></label></div><label>Mô tả<textarea name="description" maxLength={320}/></label></>}
    {termFields(plan)}
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>{plan?'Lưu phiên bản mới':'Lưu gói thử nghiệm'}</button>
  </form>;
}
export function PlanCenter() {
  const plans=useResource<ServicePlan[]>(base+'plans');
  const action=useAction();
  return <div className="form-stack">
    <section className="panel saas-section"><div className="panel-heading"><div><h2>Gói và phiên bản dịch vụ</h2>
      <p>Giá thử nghiệm áp dụng cho kỳ dùng phiên bản tương ứng.</p></div>
      <Dialog label="Tạo gói dịch vụ" title="Gói dịch vụ thử nghiệm"><PlanForm saved={plans.refresh}/></Dialog></div>
      <Feedback notice={action.notice}/><Data resource={plans} render={rows=>{
        const latest=new Map<string,ServicePlan>();
        for(const item of rows) if(!latest.has(item.planId)||latest.get(item.planId)!.version<item.version) latest.set(item.planId,item);
        return latest.size?<div className="saas-card-grid">{[...latest.values()].map(plan=><article className="saas-plan-card" key={plan.planId}>
          <div className="row-between"><h3>{plan.name}</h3><span className="saas-status">v{plan.version}</span></div>
          <p>{plan.description}</p><p className="saas-price">{money(plan.monthlyVnd)} <small>/ tháng</small></p>
          <dl className="saas-facts"><div><dt>Nhân viên</dt><dd>{plan.staffLimit}</dd></div>
            <div><dt>Dung lượng</dt><dd>{number(plan.storageBytes/1048576)} MiB</dd></div>
            <div><dt>AI</dt><dd>{number(plan.aiUnits)} đơn vị</dd></div>
            <div><dt>Tên miền riêng</dt><dd>{plan.customDomain?'Có':'Chưa cấp'}</dd></div></dl>
          <details><summary>Lịch sử phiên bản</summary><ul>{rows.filter(row=>row.planId===plan.planId).map(row=><li key={row.id}>v{row.version} · {money(row.monthlyVnd)} · {time(row.effectiveAt)}</li>)}</ul></details>
          <div className="row-wrap"><Dialog label={'Phiên bản mới '+plan.name} title={'Cấu hình '+plan.name}><PlanForm key={plan.version} plan={plan} saved={plans.refresh}/></Dialog>
            <button className="text-button" type="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
              await call(base+'plans/'+plan.planId,'PATCH',{available:!plan.available});plans.refresh();
            },'Đã cập nhật cung cấp gói.')}>{plan.available?'Dừng đăng ký':'Mở đăng ký'}</button></div>
        </article>)}</div>:<Empty>Chưa có gói dịch vụ.</Empty>;
      }}/>
    </section>
    <PricingCenter/>
  </div>;
}
function PricingCenter() {
  const resource=useResource<PricingVersion[]>(base+'pricing');
  const action=useAction();
  const meters={TOKENS:'Token',REQUEST:'Lượt yêu cầu',TASK:'Tác vụ'};
  return <section className="panel saas-section"><div className="panel-heading"><div><h2>Bảng giá AI dự kiến</h2>
    <p>Đơn giá thử nghiệm lưu theo phần triệu VND. Chỉ usage đủ điều kiện mới tính phí.</p></div>
    <Dialog label="Tạo bảng giá AI" title="Phiên bản đơn giá AI"><form className="form-stack" onSubmit={event=>{
      event.preventDefault();const form=new FormData(event.currentTarget);const date=new Date(String(form.get('effectiveAt')));
      void action.run(async()=>{await call(base+'pricing','POST',{meter:form.get('meter'),rateMicrosVnd:Number(form.get('amount')),
        includedUnits:Number(form.get('included')),allowOverage:form.has('overage'),effectiveAt:date.toISOString()});resource.refresh();},
      'Đã lưu bảng giá dự kiến.');
    }}>
      <label>Đơn vị tính<select name="meter">{Object.entries(meters).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label>Phần triệu VND mỗi đơn vị<input name="amount" type="number" min={0} max={1e12} defaultValue={0} required/></label>
      <label>Hạn mức kèm theo<input name="included" type="number" min={0} max={10000000} defaultValue={0} required/></label>
      <label>Hiệu lực theo giờ trình duyệt<input name="effectiveAt" type="datetime-local" required/></label>
      <label className="radio-row"><input name="overage" type="checkbox"/> Cho phép tính phần vượt trong bảng giá thử nghiệm</label>
      <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu bảng giá</button>
    </form></Dialog></div>
    <Data resource={resource} render={rows=>rows.length?<div className="saas-list">{rows.map(row=><article className="saas-list-row" key={row.id}>
      <div><strong>Phiên bản {row.version}</strong><small>{meters[row.meter]}</small></div>
      <span>{number(row.rateMicrosVnd)} phần triệu VND</span><time>{time(row.effectiveAt)}</time>
    </article>)}</div>:<Empty>Chưa có bảng giá dự kiến.</Empty>}/>
  </section>;
}
