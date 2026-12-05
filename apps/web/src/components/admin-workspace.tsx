'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, Building2, ExternalLink, LayoutDashboard, Plus, Search, Settings2, Store, CirclePause, Sparkles } from 'lucide-react';
import { INDUSTRIES, type Account, type AuditEvent, type ShopSummary } from '@atelier/contracts';
import { call, number, time } from '@/lib/browser';
import { AuditList, Empty, Metric, Workspace } from './workspace';
import { Feedback, useAction } from './resources';
import { Status } from './ai-ui';
import { PlatformOperations,ShopWizard } from './commerce/platform-ui';
import {PlatformAiCenter} from './ai-platform/platform-center';
import {WebsiteCenter} from './saas/wizard';
import {DomainCenter} from './saas/domains-ui';
import {PlanCenter} from './saas/plans-ui';
import {SaasSummary,SubscriptionCenter} from './saas/service-ui';
import {ReleaseReadiness,SaasMonitor} from './saas/monitor';
import {SupportDesk} from './saas/support-ui';

const TABS = [
  {id:'overview',label:'Tổng quan',icon:LayoutDashboard},
  {id:'shops',label:'Cửa hàng',icon:Store},
  {id:'websites',label:'Website',icon:Store},
  {id:'domains',label:'Tên miền',icon:ExternalLink},
  {id:'plans',label:'Gói dịch vụ',icon:LayoutDashboard},
  {id:'subscriptions',label:'Thuê bao',icon:Building2},
  {id:'statements',label:'Chứng từ và đối soát',icon:Settings2},
  {id:'support',label:'Hỗ trợ dịch vụ',icon:Activity},
  {id:'ops',label:'Giám sát hệ thống',icon:Activity},
  {id:'release',label:'Sẵn sàng phát hành',icon:Settings2},
  {id:'control-ai',label:'Trung tâm AI',icon:Sparkles},
  {id:'audit',label:'Nhật ký nền tảng',icon:Activity},
];

export function AdminWorkspace({user,shops,audit,scheme,port}: {user:Account; shops:ShopSummary[]; audit:AuditEvent[]; scheme:string; port:string}) {
  const [tab,setTab] = useState('overview');
  const [search,setSearch] = useState('');
  const [status,setStatus] = useState('');
  const [editor,setEditor] = useState<ShopSummary | 'new'>();
  const [wizard,setWizard] = useState(false);
  const router=useRouter();
  const active = shops.filter(shop=>shop.status==='ACTIVE').length;
  const view = shops.filter(shop=>(!status || shop.status===status) &&
    (shop.name + ' ' + shop.host).toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')));
  const table = <section className="panel shop-directory">
    <div className="panel-heading"><div><h2>Danh sách cửa hàng</h2><p>Cấu hình website, trạng thái dịch vụ và hạn mức AI.</p></div></div>
    <div className="toolbar">
      <label className="input-icon"><Search size={17}/><input aria-label="Tìm cửa hàng" placeholder="Tìm tên hoặc tên miền" value={search} onChange={event=>setSearch(event.target.value)}/></label>
      <select value={status} aria-label="Lọc trạng thái cửa hàng" onChange={event=>setStatus(event.target.value)}>
        <option value="">Tất cả trạng thái</option><option value="ACTIVE">Đang hoạt động</option><option value="SUSPENDED">Tạm dừng</option>
      </select>
    </div>
    {view.length ? <div className="table-wrap" role="region" aria-label="Bảng cửa hàng" tabIndex={0}><table><thead><tr><th>Cửa hàng</th><th>Ngành hàng</th><th>Chủ cửa hàng</th><th>Trạng thái</th><th>Quota tháng</th><th>Thiết lập</th></tr></thead>
      <tbody>{view.map(shop=><tr key={shop.id}>
        <td><div className="shop-cell"><span className={'shop-emblem ' + shop.industry}>{shop.name.charAt(0).toUpperCase()}</span><div><strong>{shop.name}</strong>
          {shop.status==='ACTIVE' ? <a href={scheme+'://'+shop.host+port} target="_blank" rel="noreferrer">{shop.host}<ExternalLink size={12}/></a>
            : <small>{shop.host}</small>}</div></div></td>
        <td>{INDUSTRIES[shop.industry]}</td><td>{shop.ownerName??'Chưa ghi'}</td><td><Status status={shop.status}/></td><td>{number(shop.aiLimit)}</td>
        <td><button type="button" className="icon-button" aria-label={'Cấu hình ' + shop.name} onClick={()=>setEditor(shop)}><Settings2 size={18}/></button></td>
      </tr>)}</tbody></table></div> : <Empty>Không có cửa hàng khớp bộ lọc.</Empty>}
    <div className="panel-foot">{view.length} / {shops.length} cửa hàng</div>
  </section>;
  return <Workspace name="Nền tảng" user={user} tabs={TABS} active={tab} change={id=>{setTab(id);setEditor(undefined);setWizard(false);}}>
    <div className="page-title"><div><h1>{tab==='overview'?'Tổng quan nền tảng':tab==='ops'?'Vận hành nền tảng':
      tab==='control-ai'?'Trung tâm AI nền tảng':TABS.find(item=>item.id===tab)?.label}</h1>
      <p>{tab==='audit'?'Các thay đổi trên nền tảng và thời điểm thực hiện.':tab==='control-ai'?'Provider, model, quy trình và mức sử dụng của các cửa hàng.':'Quản lý website và tài khoản chủ cửa hàng.'}</p></div>
      {tab==='overview'&&<button className="button" onClick={()=>setEditor('new')}><Plus size={18}/> Tạo cửa hàng</button>}
      {tab==='shops'&&<button className="button" onClick={()=>{setEditor(undefined);setWizard(true);}}><Plus size={18}/> Tạo website theo bước</button>}
    </div>
    {editor && <ShopEditor key={editor==='new'?'new':editor.id} shop={editor==='new'?undefined:editor} close={()=>setEditor(undefined)}/>}
    {wizard&&<ShopWizard close={()=>setWizard(false)} scheme={scheme} port={port}/>}
    {tab==='overview' && <><div className="metric-grid">
      <Metric title="Cửa hàng" value={shops.length} icon={Building2}/>
      <Metric title="Đang hoạt động" value={active} icon={Store}/>
      <Metric title="Tạm dừng" value={shops.length-active} icon={CirclePause} note="Tạm ngừng website và tác vụ"/>
      <Metric title="Quota AI đã cấp" value={number(shops.reduce((sum,shop)=>sum+shop.aiLimit,0))} icon={Sparkles} note="Đơn vị thử nghiệm mỗi tháng"/>
    </div><SaasSummary/>{table}<PlatformOperations inline/><section className="panel"><div className="panel-heading"><div><h2>Hoạt động gần đây</h2></div><button className="text-button" onClick={()=>setTab('audit')}>Xem nhật ký</button></div><AuditList rows={audit.slice(0,5)}/></section></>}
    {tab==='shops' && table}
    {tab==='ops' && <><PlatformOperations/><SaasMonitor/></>}
    {tab==='release'&&<ReleaseReadiness/>}
    {tab==='websites'&&<WebsiteCenter scheme={scheme} port={port} changed={()=>router.refresh()}/>}
    {tab==='domains'&&<DomainCenter shops={shops} changed={()=>router.refresh()}/>}
    {tab==='plans'&&<PlanCenter/>}
    {tab==='subscriptions'&&<SubscriptionCenter/>}
    {tab==='statements'&&<SubscriptionCenter initial="statements"/>}
    {tab==='support'&&<SupportDesk platform userId={user.id}/>}
    {tab==='audit' && <section className="panel"><AuditList rows={audit}/></section>}
    {tab==='control-ai'&&<PlatformAiCenter shops={shops}/>}
  </Workspace>;
}

function ShopEditor({shop,close}: {shop?:ShopSummary; close:()=>void}) {
  const action = useAction();
  const router = useRouter();
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const aiLimit = Number(data.get('aiLimit'));
    await action.run(async()=>{
      if (shop) await call('platform/shops/'+shop.id,'PATCH',{status:data.get('status'),aiLimit});
      else await call('platform/shops','POST',{
        name:data.get('name'),slug:data.get('slug'),industry:data.get('industry'),
        theme:data.get('theme'),layout:data.get('layout'),aiLimit,
        owner:{name:data.get('ownerName'),email:data.get('ownerEmail'),password:data.get('ownerPassword')},
      });
      router.refresh();
      if (!shop) (event.target as HTMLFormElement).reset();
    },shop?'Đã lưu cấu hình cửa hàng.':'Đã tạo cửa hàng và tài khoản chủ shop.');
  }
  return <section className="panel editor-panel"><div className="panel-heading"><div><h2>{shop?'Cấu hình ' + shop.name:'Tạo cửa hàng'}</h2>
    <p>{shop ? shop.host + ' · ' + time(shop.createdAt) : 'Tên miền thử nghiệm được tạo từ mã cửa hàng.'}</p></div>
    <button className="button secondary" onClick={close} type="button">Đóng</button></div>
    <form className="form-stack" onSubmit={submit}>
      {!shop && <div className="form-grid"><label>Tên cửa hàng<input name="name" required maxLength={80}/></label>
        <label>Mã cửa hàng<input name="slug" placeholder="shop-moi" required minLength={2} maxLength={45} pattern="[a-z0-9]+(-[a-z0-9]+)*"/></label>
        <label>Ngành hàng<select name="industry">{Object.entries(INDUSTRIES).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
        <label>Bảng màu<select name="theme"><option value="olive">Ôliu</option><option value="clay">Đất nung</option><option value="ink">Xanh than</option></select></label>
        <label>Bố cục<select name="layout"><option value="split">Chia cột</option><option value="cover">Ảnh phủ</option></select></label>
        <label>Tên chủ cửa hàng<input name="ownerName" required maxLength={80}/></label>
        <label>Email chủ cửa hàng<input name="ownerEmail" required type="email" maxLength={254}/></label>
        <label>Mật khẩu khởi tạo<input name="ownerPassword" required type="password" minLength={12} maxLength={128} autoComplete="new-password"/></label>
      </div>}
      <div className="form-grid">
        {shop && <label>Trạng thái dịch vụ<select name="status" defaultValue={shop.status}><option value="ACTIVE">Đang hoạt động</option><option value="SUSPENDED">Tạm dừng</option></select></label>}
        <label>Hạn mức AI mỗi tháng<input name="aiLimit" type="number" min={0} max={10000000} defaultValue={shop?.aiLimit??25000} required/></label>
      </div><Feedback notice={action.notice}/><div><button type="submit" className="button" disabled={action.pending}>{action.pending?'Đang lưu…':shop?'Lưu cấu hình':'Tạo cửa hàng'}</button></div>
    </form>
  </section>;
}
