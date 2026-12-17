'use client';

import {useEffect,useState,type CSSProperties,type FormEvent} from 'react';
import {ArrowLeft,ArrowRight,Check,ExternalLink,Plus,Store} from 'lucide-react';
import {INDUSTRIES,WEBSITE_TEMPLATES,type ServicePlan,type WebsiteProvisioning,type WebsiteTemplate,type WebsiteView} from '@atelier/contracts';
import {call,money,number,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '../resources';
import {Empty} from '../workspace';
import {Dialog} from '../commerce/ui';
import {FashionBridge} from '../fashion-bridge';
import {DnsInstructions} from './domains-ui';

const BASE='platform/saas/';
const STEPS=['Chủ cửa hàng','Thông tin shop','Ngành hàng','Mẫu giao diện','Thương hiệu','Tên miền',
  'Kích hoạt tài khoản','Gói dịch vụ','Hạn mức AI','Kiểm tra','Bàn giao'];
const templates=Object.entries(WEBSITE_TEMPLATES) as [WebsiteTemplate,typeof WEBSITE_TEMPLATES[WebsiteTemplate]][];
const defaultTemplate='HOMEWARE_SPEC' as const;
export function currentPlans(rows:ServicePlan[]) {
  const latest=new Map<string,ServicePlan>();
  for(const row of rows) if(!latest.has(row.planId)||latest.get(row.planId)!.version<row.version) latest.set(row.planId,row);
  return [...latest.values()].filter(row=>row.available);
}

function BrandPreview({template,name,logo,headline,description,accent,layout,font}:{
  template:WebsiteTemplate;name:string;logo:string;headline:string;description:string;accent:string;layout:string;font:string;
}) {
  const preset=WEBSITE_TEMPLATES[template];
  const theme={'--preview-accent':accent,'--preview-surface':preset.secondary} as CSSProperties;
  return <figure className={'site-preview shop-font-'+font} style={theme} aria-label="Xem trước trang chủ">
    <div className="site-preview-header"><strong>{logo||name||'Tên cửa hàng'}</strong><span>Sản phẩm · Tư vấn</span></div>
    <div className={'site-preview-hero '+layout}><div><p>{INDUSTRIES[preset.industry]}</p><h3>{headline||name||'Tiêu đề cửa hàng'}</h3>
      <p>{description||'Mô tả giới thiệu cửa hàng xuất hiện ở đây.'}</p></div>
      <div className="site-preview-illustration" aria-hidden="true"><Store size={36}/></div>
    </div>
    <div className="site-preview-categories">{preset.categories.map(([id,label])=><span key={id}>{label}</span>)}</div>
  </figure>;
}

function InviteLink({activation,scheme,port}:{activation:NonNullable<WebsiteProvisioning['activation']>;scheme:string;port:string}) {
  const [show,setShow]=useState(false);
  const action=useAction();
  const url=scheme+'://'+activation.host+port+'/activate#'+activation.code;
  return <div className="form-stack"><div className="row-wrap">
    <button className="button secondary" type="button" onClick={()=>setShow(value=>!value)}>{show?'Ẩn liên kết kích hoạt':'Hiện liên kết kích hoạt'}</button>
    <button className="text-button" type="button" onClick={()=>void action.run(()=>navigator.clipboard.writeText(url),'Đã sao chép liên kết kích hoạt.')}>Sao chép liên kết</button>
    </div>{show&&<a href={url} rel="noreferrer" target="_blank">Mở liên kết kích hoạt tài khoản <ExternalLink size={14}/></a>}
    <small>Hết hạn lúc {time(activation.expiresAt)}. Gửi riêng cho chủ cửa hàng qua kênh đã xác nhận.</small>
    <Feedback notice={action.notice}/></div>;
}
export function WebsiteCenter({scheme,port,changed}:{scheme:string;port:string;changed:()=>void}) {
  const listing=useResource<WebsiteView[]>(BASE+'websites');
  const offers=useResource<ServicePlan[]>(BASE+'plans');
  const [creating,setCreating]=useState(false);
  const [lab,setLab]=useState(false);
  const [source,setSource]=useState('all');
  useEffect(()=>setLab(location.hostname==='admin-lab.localhost'),[]);
  const [invite,setInvite]=useState<WebsiteProvisioning['activation']>(null);
  const action=useAction();
  return <div className="form-stack">
    {lab&&<label>Nguồn website<select value={source} onChange={event=>setSource(event.target.value)}>
      <option value="all">Tất cả website</option>
      <option value="external">Website ngoài đã tiếp nhận</option>
      <option value="native">Website SaaS</option>
    </select></label>}
    {source!=='native'&&<FashionBridge role="admin"/>}
    <div className="form-stack" hidden={source==='external'} style={source==='external'?{display:'none'}:undefined}>
    <section className="panel saas-section"><div className="panel-heading"><div><h2>Website đã cung cấp</h2>
      <p>Mẫu theo ngành, trạng thái vận hành và tài khoản bàn giao.</p></div>
      <button className="button" type="button" onClick={()=>{setCreating(value=>!value);setInvite(null);}}>
        {creating?'Đóng trình tạo':<><Plus size={17}/> Tạo website SaaS</>}</button></div>
      <Feedback notice={action.notice}/>
      {invite&&<InviteLink activation={invite} scheme={scheme} port={port}/>}
      <Data resource={listing} render={rows=>rows.length?<div className="saas-list">{rows.map(site=><article className="saas-list-row" key={site.id}>
        <div><strong>{site.name}</strong><small>{WEBSITE_TEMPLATES[site.template].name} · {site.host}</small></div>
        <div><span className="saas-status">{site.lifecycle==='READY'?'Sẵn sàng':site.lifecycle==='MAINTENANCE'?'Bảo trì':'Đã lưu trữ'}</span>
          <small>{site.ownerReady?'Chủ shop đã kích hoạt':'Chờ chủ shop kích hoạt'}</small></div>
        <div className="row-wrap"><Dialog label={'Cấu hình website '+site.name} title={'Vòng đời '+site.name}>
          <form className="form-stack" onSubmit={event=>{event.preventDefault();const form=new FormData(event.currentTarget);
            void action.run(async()=>{await call(BASE+'websites/'+site.id,'PATCH',{version:site.version,lifecycle:form.get('lifecycle')});
              listing.refresh();changed();},'Đã cập nhật vòng đời website.');
          }}><label>Trạng thái website<select name="lifecycle" defaultValue={site.lifecycle}>
            <option value="READY">Sẵn sàng</option><option value="MAINTENANCE">Bảo trì</option><option value="ARCHIVED">Lưu trữ</option>
          </select></label><button className="button" disabled={action.pending}>Lưu trạng thái website</button><Feedback notice={action.notice}/></form>
        </Dialog>
        {!site.ownerReady&&<button className="text-button" type="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
          setInvite(await call<NonNullable<WebsiteProvisioning['activation']>>(BASE+'websites/'+site.id+'/invite','POST',{}));
        },'Đã cấp liên kết mới.')}>Cấp lại liên kết</button>}</div>
      </article>)}</div>:<Empty>Chưa có website được bàn giao theo gói dịch vụ.</Empty>}/>
    </section>
    {creating&&<Data resource={offers} render={rows=><ProvisionWizard plans={currentPlans(rows)} scheme={scheme} port={port}
      created={()=>{listing.refresh();changed();}}/>}/>}
    </div>
  </div>;
}

function ProvisionWizard({plans,scheme,port,created}:{plans:ServicePlan[];scheme:string;port:string;created:()=>void}) {
  const [step,setStep]=useState(0);
  const [key]=useState(()=>crypto.randomUUID());
  const [result,setResult]=useState<WebsiteProvisioning>();
  const [draft,setDraft]=useState({
    ownerName:'',email:'',name:'',slug:'',template:defaultTemplate as WebsiteTemplate,logo:'',headline:'',description:'',
    accent:WEBSITE_TEMPLATES[defaultTemplate].accent as string,layout:'split' as 'split'|'cover',font:'modern' as 'editorial'|'modern',
    domain:'',planVersionId:plans[0]?.id??'',aiLimit:2500,timezone:'Asia/Ho_Chi_Minh',trialDays:14,
  });
  const action=useAction();
  const selected=plans.find(item=>item.id===draft.planVersionId);
  const put=<K extends keyof typeof draft>(key:K,value:(typeof draft)[K])=>setDraft(old=>({...old,[key]:value}));
  function chooseTemplate(template:WebsiteTemplate) {
    const preset=WEBSITE_TEMPLATES[template];
    setDraft(old=>({...old,template,accent:preset.accent,layout:preset.layout,font:preset.font}));
  }
  function advance(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(step<9) {
      if(step===1) setDraft(old=>({...old,logo:old.logo||old.name.slice(0,24),headline:old.headline||old.name,
        description:old.description||'Khám phá sản phẩm tại '+old.name+'.'}));
      setStep(value=>value+1);return;
    }
    void action.run(async()=>{
      const saved=await call<WebsiteProvisioning>(BASE+'websites','POST',{
        key,owner:{name:draft.ownerName,email:draft.email},name:draft.name,slug:draft.slug,template:draft.template,
        brand:{logo:draft.logo,headline:draft.headline,description:draft.description,accent:draft.accent,layout:draft.layout,font:draft.font},
        domain:draft.domain,planVersionId:draft.planVersionId,aiLimit:draft.aiLimit,trialDays:draft.trialDays,timezone:draft.timezone,
      });
      setResult(saved);setStep(10);created();
    },'Đã tạo website và thuê bao.');
  }
  const preset=WEBSITE_TEMPLATES[draft.template];
  const url=result?scheme+'://'+result.website.host+port:'';
  return <section className="panel saas-section provision-panel" aria-labelledby="provision-heading">
    <div className="panel-heading"><div><h2 id="provision-heading">Cung cấp website mới</h2>
      <p>Bước {step+1} / {STEPS.length} · {STEPS[step]}</p></div></div>
    <div className="provision-layout">
      <ol className="provision-steps" aria-label="Các bước tạo website">{STEPS.map((label,index)=><li
        aria-current={index===step?'step':undefined} data-done={index<step} key={label}>
        <span>{index<step?<Check size={14} aria-label="Hoàn thành"/>:index+1}</span><span>{label}</span></li>)}</ol>
      <div className="provision-main">
        {result?<div className="form-stack"><h3>Website {result.website.name} đã sẵn sàng để bàn giao</h3>
          <dl className="saas-facts">
            <div><dt>Ngành hàng</dt><dd>{INDUSTRIES[preset.industry]}</dd></div>
            <div><dt>Gói thử nghiệm</dt><dd>{selected?.name}</dd></div>
            <div><dt>Hạn mức AI tháng</dt><dd>{number(draft.aiLimit)} đơn vị</dd></div>
            <div><dt>Chủ cửa hàng</dt><dd>{draft.ownerName}</dd></div>
          </dl>
          <div className="row-wrap"><a href={url} target="_blank" rel="noreferrer">Mở website</a>
            <a href={url+'/owner'} target="_blank" rel="noreferrer">Khu vực chủ shop</a>
            <a href={url+'/staff'} target="_blank" rel="noreferrer">Khu vực nhân viên</a></div>
          {result.activation?<InviteLink activation={result.activation} scheme={scheme} port={port}/>:
            <p>Dùng danh sách website để cấp lại liên kết nếu chủ cửa hàng chưa kích hoạt.</p>}
          {result.domain&&<details><summary>Tên miền riêng đang chờ TXT</summary><DnsInstructions challenge={result.domain}/></details>}
          <p className="muted">Thanh toán và vận chuyển dùng cấu hình cục bộ. AI thương mại dùng mock và dữ liệu nghiệp vụ.</p>
        </div>:<form className="form-stack" onSubmit={advance}>
          <h3>{STEPS[step]}</h3>
          {step===0&&<div className="form-grid"><label>Họ tên chủ shop<input required maxLength={80} value={draft.ownerName} onChange={e=>put('ownerName',e.target.value)}/></label>
            <label>Email chủ shop<input type="email" required maxLength={254} value={draft.email} onChange={e=>put('email',e.target.value)}/></label></div>}
          {step===1&&<div className="form-grid"><label>Tên website<input required maxLength={80} value={draft.name} onChange={e=>put('name',e.target.value)}/></label>
            <label>Mã cửa hàng<input placeholder="vi-du" required minLength={2} maxLength={32} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={draft.slug} onChange={e=>put('slug',e.target.value)}/></label>
            <label>Múi giờ tính phí<select value={draft.timezone} onChange={e=>put('timezone',e.target.value)}>
              <option>Asia/Ho_Chi_Minh</option><option>UTC</option></select></label>
            <div><strong>Ngôn ngữ và tiền tệ</strong><p>Tiếng Việt · VND</p></div></div>}
          {step===2&&<fieldset className="saas-choices"><legend>Ngành hàng</legend>
            {templates.map(([id,item])=><label key={id}><input type="radio" name="industry" checked={draft.template===id} onChange={()=>chooseTemplate(id)}/>
              <span><strong>{INDUSTRIES[item.industry]}</strong><small>{item.categories.map(([,name])=>name).join(' · ')}</small></span></label>)}</fieldset>}
          {step===3&&<><p><strong>{preset.name}</strong> · {preset.attributes.map(([,label])=>label).join(', ')}</p>
            <BrandPreview {...draft}/></>}
          {step===4&&<><div className="form-grid"><label>Logo chữ<input required maxLength={24} value={draft.logo} onChange={e=>put('logo',e.target.value)}/></label>
            <label>Tiêu đề trang chủ<input required maxLength={100} value={draft.headline} onChange={e=>put('headline',e.target.value)}/></label>
            <label>Màu chủ đạo<input type="color" value={draft.accent} onChange={e=>put('accent',e.target.value)}/></label>
            <label>Font chữ<select value={draft.font} onChange={e=>put('font',e.target.value as typeof draft.font)}><option value="modern">Hiện đại</option>
              <option value="editorial">Biên tập</option></select></label>
            <label>Bố cục<select value={draft.layout} onChange={e=>put('layout',e.target.value as typeof draft.layout)}><option value="split">Chia cột</option>
              <option value="cover">Ảnh phủ</option></select></label></div>
            <label>Giới thiệu<textarea required maxLength={240} value={draft.description} onChange={e=>put('description',e.target.value)}/></label>
            <BrandPreview {...draft}/></>}
          {step===5&&<><p>Hostname thử nghiệm <strong>{draft.slug}.localhost</strong></p>
            <label>Tên miền riêng tùy chọn<input placeholder="cuahang.example" maxLength={253} value={draft.domain} onChange={e=>put('domain',e.target.value)}/></label>
            <small>Chọn gói có tên miền riêng nếu điền mục này. Website dùng hostname thử nghiệm trong lúc chờ xác minh.</small></>}
          {step===6&&<p>{draft.email} sẽ được tạo ở trạng thái chờ. Chủ cửa hàng tự đặt mật khẩu qua liên kết kích hoạt có hạn 24 giờ.</p>}
          {step===7&&<><label>Gói dịch vụ<select required value={draft.planVersionId} onChange={e=>{
            const plan=plans.find(row=>row.id===e.target.value);setDraft(old=>({...old,planVersionId:e.target.value,aiLimit:plan?.aiUnits??0}));
          }}><option value="">Chọn gói</option>{plans.filter(row=>!draft.domain||row.customDomain).map(row=><option key={row.id} value={row.id}>
            {row.name} · v{row.version} · {money(row.monthlyVnd)}/tháng</option>)}</select></label>
            <label>Số ngày dùng thử<input type="number" min={0} max={30} required value={draft.trialDays}
              onChange={e=>put('trialDays',Number(e.target.value))}/></label>
            <small>Giá và hạn mức hiển thị phục vụ staging.</small></>}
          {step===8&&<><label>Hạn mức AI mỗi tháng<input type="number" min={0} max={selected?.aiUnits??0} required
            value={draft.aiLimit} onChange={e=>put('aiLimit',Number(e.target.value))}/></label>
            <small>Gói cấp tối đa {number(selected?.aiUnits??0)} đơn vị. Cổng Groq dùng hạn mức riêng của nền tảng.</small></>}
          {step===9&&<><dl className="saas-facts"><div><dt>Cửa hàng</dt><dd>{draft.name}</dd></div><div><dt>Hostname</dt><dd>{draft.slug}.localhost</dd></div>
            <div><dt>Tài khoản chủ shop</dt><dd>{draft.email}</dd></div><div><dt>Gói</dt><dd>{selected?.name}</dd></div>
            <div><dt>Tên miền riêng</dt><dd>{draft.domain||'Chưa cấu hình'}</dd></div>
            <div><dt>Hạn mức AI</dt><dd>{number(draft.aiLimit)} đơn vị</dd></div></dl><BrandPreview {...draft}/></>}
          <Feedback notice={action.notice}/>
          <div className="row-wrap provision-actions">{step>0&&<button className="button secondary" type="button" disabled={action.pending}
            onClick={()=>setStep(value=>value-1)}><ArrowLeft size={17}/> Quay lại</button>}
            <button className="button" disabled={action.pending||step===7&&(!selected||!!draft.domain&&!selected.customDomain)}>
              {action.pending?'Đang cung cấp website…':step===9?'Xác nhận tạo website':<><span>Tiếp tục</span><ArrowRight size={17}/></>}</button></div>
        </form>}
      </div>
    </div>
  </section>;
}
