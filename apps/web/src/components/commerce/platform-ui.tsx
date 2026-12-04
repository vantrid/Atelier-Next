'use client';

import { useState,type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Activity,Cpu,Layers,TriangleAlert } from 'lucide-react';
import { INDUSTRIES,type Industry,type PlatformSignals,type ShopSummary } from '@atelier/contracts';
import { call,number,time } from '@/lib/browser';
import { Data,Feedback,useAction,useResource } from '@/components/resources';
import { Metric } from '@/components/workspace';
import { Steps } from './ui';

const labels=['Thông tin','Ngành hàng','Thương hiệu','Hostname','Chủ cửa hàng','Hạn mức AI','Rà soát','Kết quả'];
export function ShopWizard({close,scheme,port}:{close:()=>void;scheme:string;port:string}) {
  const [step,setStep]=useState(0);
  const [shop,setShop]=useState({name:'',slug:'',industry:'fashion' as Industry,theme:'olive',layout:'split',
    ownerName:'',ownerEmail:'',ownerPassword:'',aiLimit:25000});
  const [created,setCreated]=useState<ShopSummary>();
  const action=useAction();
  const router=useRouter();
  const set=(key:keyof typeof shop,value:string|number)=>setShop(old=>({...old,[key]:value}));
  function advance(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(step<6) {setStep(step+1);return;}
    void action.run(async()=>{
      const result=await call<ShopSummary>('platform/shops','POST',{name:shop.name,slug:shop.slug,industry:shop.industry,
        theme:shop.theme,layout:shop.layout,aiLimit:shop.aiLimit,
        owner:{name:shop.ownerName,email:shop.ownerEmail,password:shop.ownerPassword},
      });
      setCreated(result);set('ownerPassword','');setStep(7);router.refresh();
    },'Đã tạo website.');
  }
  return <section className="panel editor-panel wizard"><div className="panel-heading"><div><h2>Tạo website mới</h2>
    <p>Hostname thử nghiệm trên máy này.</p></div><button className="button secondary" type="button" onClick={close}>Đóng hướng dẫn</button></div>
    <Steps labels={labels} current={step}/>
    {step<7?<form className="form-stack" key={step} onSubmit={advance}>
      {step===0&&<label>Tên cửa hàng<input value={shop.name} maxLength={80} onChange={e=>set('name',e.target.value)} required autoFocus/></label>}
      {step===1&&<label>Ngành hàng<select value={shop.industry} onChange={e=>{const industry=e.target.value as Industry;
        setShop(old=>({...old,industry,theme:industry==='beauty'?'clay':industry==='homeware'?'ink':'olive',
          layout:industry==='beauty'?'cover':'split'}));}}>
        {Object.entries(INDUSTRIES).map(([key,value])=><option value={key} key={key}>{value}</option>)}</select></label>}
      {step===2&&<div className="form-grid"><label>Bảng màu<select value={shop.theme} onChange={e=>set('theme',e.target.value)}>
        <option value="olive">Ôliu</option><option value="clay">Đất nung</option><option value="ink">Xanh than</option></select></label>
        <label>Bố cục<select value={shop.layout} onChange={e=>set('layout',e.target.value)}>
        <option value="split">Chia cột</option><option value="cover">Ảnh phủ</option></select></label></div>}
      {step===3&&<><label>Mã cửa hàng<input value={shop.slug} onChange={e=>set('slug',e.target.value)} pattern="[a-z0-9]+(-[a-z0-9]+)*"
        minLength={2} maxLength={45} required/></label><p className="muted">Hostname dự kiến {shop.slug||'ma-cua-hang'}.localhost</p></>}
      {step===4&&<div className="form-grid"><label>Tên chủ cửa hàng<input value={shop.ownerName} onChange={e=>set('ownerName',e.target.value)} maxLength={80} required/></label>
        <label>Email chủ cửa hàng<input type="email" value={shop.ownerEmail} onChange={e=>set('ownerEmail',e.target.value)} required/></label>
        <label>Mật khẩu khởi tạo<input type="password" autoComplete="new-password" minLength={12} maxLength={128} value={shop.ownerPassword}
          onChange={e=>set('ownerPassword',e.target.value)} required/></label></div>}
      {step===5&&<label>Hạn mức AI mỗi tháng<input type="number" min={0} max={10000000} value={shop.aiLimit}
        onChange={e=>set('aiLimit',Number(e.target.value))} required/></label>}
      {step===6&&<dl className="report-values">{Object.entries({
        'Cửa hàng':shop.name,'Ngành hàng':INDUSTRIES[shop.industry],'Hostname':shop.slug+'.localhost','Chủ cửa hàng':shop.ownerName,
        'Email':shop.ownerEmail,'Hạn mức AI':number(shop.aiLimit),
      }).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}
      <Feedback notice={action.notice}/>
      <div className="row-wrap">{step>0&&<button className="button secondary" type="button" disabled={action.pending}
        onClick={()=>setStep(step-1)}>Quay lại</button>}
        <button className="button" disabled={action.pending}>{step===6?'Xác nhận tạo website':'Tiếp tục'}</button></div>
    </form>:created&&<div className="notice form-stack"><strong>Website {created.name} đã sẵn sàng</strong>
      <p>{created.host}</p><a className="button" href={scheme+'://'+created.host+port} target="_blank" rel="noreferrer">Mở storefront</a></div>}
  </section>;
}
export function PlatformOperations({inline=false}:{inline?:boolean}) {
  const resource=useResource<PlatformSignals>('platform/operations',10000);
  return <section className="panel"><div className="panel-heading"><div><h2>{inline?'Tình trạng vận hành':'Giám sát hệ thống'}</h2>
    <p>Chỉ số tổng hợp từ worker cục bộ. AI và tích hợp thương mại đang ở chế độ mô phỏng.</p></div></div>
    <Data resource={resource} render={data=>data.lastSeen?<>
      <div className="metric-grid"><Metric title="Đang chờ" value={data.queued} icon={Layers}/>
        <Metric title="Đang chạy" value={data.running} icon={Activity}/>
        <Metric title="Tác vụ có lý do xử lý" value={data.exceptions} icon={TriangleAlert} note="24 giờ gần nhất"/>
        <Metric title="AI đã dùng" value={number(data.used)} icon={Cpu} note="Đơn vị mô phỏng trong tháng"/></div>
      <p className="muted">Lần quan sát cuối {time(data.lastSeen)} · {data.shops} shop có nhịp gần đây</p>
    </>:<p className="empty">Chưa có nhịp worker trong khoảng quan sát.</p>}/>
  </section>;
}
