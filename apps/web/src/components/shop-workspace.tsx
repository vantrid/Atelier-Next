'use client';

import { useState, type CSSProperties, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Activity,Boxes,ClipboardCheck,ClipboardList,Headphones,LayoutDashboard,MessageSquare,Package,Palette,Plug,Sparkles,Truck,UsersRound,Wallet } from 'lucide-react';
import { PERMISSIONS, type Account, type Approval, type Brand, type Catalog, type DemoJob, type Handoff, type Overview, type Permission, type Product, type StaffMember,type StoreServiceStatus } from '@atelier/contracts';
import { call, money, number, queue, time } from '@/lib/browser';
import { Assistant, JobRows, REASONS, Status } from './ai-ui';
import { Data, Feedback, useAction, useResource } from './resources';
import { AuditList, Empty, Metric, Workspace, type Tab } from './workspace';
import { OrdersPanel } from './commerce/order-ui';
import { CatalogProductAdmin,CatalogStructure,FileUpload,ThemeSettings } from './commerce/catalog-admin';
import { InventoryPanel,PurchasingPanel,SuppliersPanel } from './commerce/inventory-ui';
import { CustomersPanel,FinancePanel,IntegrationSettings,OwnerBusinessSummary,ReturnsPanel,WorkPanel } from './commerce/management';
import { Inbox } from './commerce/support-ui';
import { Dialog } from './commerce/ui';
import {ShopAiCenter} from './ai-platform/shop-center';
import {OwnerServiceCenter} from './saas/service-ui';
import {SupportDesk} from './saas/support-ui';
import {SupplierIntakeCenter} from './saas/supplier-intake';

const permissionLabel: Record<Permission,string> = {
  AI_RUN:'Tạo tác vụ AI', AI_VIEW:'Xem tác vụ của shop', CATALOG_EDIT:'Sửa bản nháp',
  APPROVE:'Duyệt nội dung', HANDOFF:'Xử lý hộp việc',
  ORDERS:'Xử lý đơn hàng',SHIPPING:'Bàn giao và giao hàng',INVENTORY:'Kiểm kê và điều chỉnh kho',PURCHASE:'Đơn nhập và nhà cung cấp',
  RETURNS:'Xét duyệt và nhận hàng trả',REFUNDS:'Phê duyệt hoàn tiền',FINANCE:'Tài chính và đối soát',CUSTOMERS:'Xem khách hàng',
};
export function ShopWorkspace({user,brand,service}: {user:Account; brand:Brand;service?:StoreServiceStatus}) {
  const [tab,setTab] = useState('overview');
  const owner = user.role === 'OWNER';
  const allowed = (grant:Permission) => owner || user.grants.includes(grant);
  const tabs: Tab[] = [{id:'overview',label:'Tổng quan',icon:LayoutDashboard}];
  if (allowed('CATALOG_EDIT')) tabs.push({id:'catalog',label:'Sản phẩm',icon:Package});
  if (allowed('ORDERS')||allowed('SHIPPING')||allowed('FINANCE')) tabs.push({id:'orders',label:'Đơn hàng',icon:ClipboardList});
  if (allowed('SHIPPING')) tabs.push({id:'shipping',label:'Giao hàng',icon:Truck});
  if (allowed('INVENTORY')) tabs.push({id:'inventory',label:'Kho hàng',icon:Boxes});
  if (allowed('PURCHASE')) tabs.push({id:'purchases',label:'Nhập hàng',icon:Package},{id:'suppliers',label:'Nhà cung cấp',icon:Truck});
  if (allowed('RETURNS')||allowed('REFUNDS')) tabs.push({id:'returns',label:'Đổi trả',icon:Boxes});
  if (allowed('CUSTOMERS')) tabs.push({id:'customers',label:'Khách hàng',icon:UsersRound});
  if (allowed('FINANCE')) tabs.push({id:'finance',label:'Tài chính và báo cáo',icon:Wallet});
  if (allowed('AI_RUN') || allowed('AI_VIEW')) tabs.push({id:'ai',label:'Tác vụ AI',icon:Sparkles});
  tabs.push({id:'ai-center',label:'Điều phối AI',icon:Activity});
  if (allowed('APPROVE')) tabs.push({id:'approval',label:'Duyệt nội dung',icon:ClipboardCheck});
  if (allowed('HANDOFF')) tabs.push({id:'inbox',label:'Hội thoại khách hàng',icon:MessageSquare},{id:'handoff',label:'Hộp việc',icon:Headphones});
  if (owner) tabs.push({id:'brand',label:'Thương hiệu',icon:Palette},{id:'staff',label:'Nhân viên',icon:UsersRound},
    {id:'integrations',label:'Tích hợp',icon:Plug},{id:'service',label:'Dịch vụ nền tảng',icon:Wallet},
    {id:'audit',label:'Nhật ký cửa hàng',icon:Activity});
  const titles: Record<string,string> = {overview:owner?'Quản lý cửa hàng':'Khu vực nhân viên',catalog:'Sản phẩm và danh mục',
    ai:'Tác vụ AI',approval:'Duyệt nội dung',handoff:'Hộp việc hỗ trợ',brand:'Thương hiệu',staff:'Nhân viên',audit:'Nhật ký cửa hàng'};
  return <Workspace name={brand.name} user={user} tabs={tabs} active={tab} change={setTab}>
    <div className="page-title"><div><h1>{titles[tab]??tabs.find(item=>item.id===tab)?.label}</h1><p>{brand.name}</p></div></div>
    {service&&(!service.salesAllowed||!service.aiAvailable)&&<p className="notice" role="status">
      {service.maintenance?'Website đang bảo trì. ':!service.salesAllowed?'Website đang tạm dừng nhận đơn mới. ':''}
      {!service.aiAvailable?'AI đang tạm ngừng. ':''}Tiếp tục xử lý đơn và yêu cầu hỗ trợ đã phát sinh.
    </p>}
    {tab==='overview' && <>{owner&&<OwnerBusinessSummary openReport={()=>setTab('finance')}/>}
      {tabs.some(item=>['orders','shipping','purchases','returns','inbox','approval'].includes(item.id))&&
      <WorkPanel select={setTab}/>}<ShopOverview owner={owner}/></>}
    {tab==='catalog' && <CatalogPanel allowQueue={allowed('AI_RUN')} user={user}/>}
    {tab==='orders' && <OrdersPanel management user={user}/>}
    {tab==='shipping' && <OrdersPanel management user={user} shipOnly/>}
    {tab==='inventory' && <InventoryPanel/>}
    {tab==='purchases' && <><PurchasingPanel/><SupplierIntakeCenter actor={user}/></>}
    {tab==='suppliers' && <SuppliersPanel/>}
    {tab==='returns' && <ReturnsPanel user={user}/>}
    {tab==='customers' && <CustomersPanel/>}
    {tab==='finance' && <FinancePanel owner={owner}/>}
    {tab==='ai' && <AiPanel allowQueue={allowed('AI_RUN')} showCapabilities={owner}/>}
    {tab==='ai-center'&&<ShopAiCenter actor={user}/>}
    {tab==='approval' && <ApprovalPanel/>}
    {tab==='handoff' && <HandoffPanel user={user}/>}
    {tab==='inbox' && <Inbox user={user} management/>}
    {tab==='brand' && <><BrandPanel/><ThemeSettings name={brand.name}/></>}
    {tab==='integrations' && <IntegrationSettings/>}
    {tab==='staff' && <StaffPanel/>}
    {tab==='service' && owner && <><OwnerServiceCenter/><SupportDesk userId={user.id}/></>}
    {tab==='audit' && <ShopOverview owner auditOnly/>}
  </Workspace>;
}

function ShopOverview({owner,auditOnly=false}: {owner:boolean; auditOnly?:boolean}) {
  const resource = useResource<Overview>('shop/overview',4000);
  return <Data resource={resource} render={data=>{
    const percent = data.limit ? Math.min(data.used/data.limit*100,100) : (data.used ? 100 : 0);
    return <>
      {!auditOnly && <><div className="metric-grid">
        <Metric title="Đơn vị AI đã dùng" value={number(data.used)} icon={Sparkles} note={'Hạn mức tháng ' + number(data.limit)}/>
        <Metric title="Tác vụ AI" value={number(data.jobs)} icon={Activity}/>
        {data.pending!==null && <Metric title="Yêu cầu chờ duyệt" value={data.pending} icon={ClipboardCheck}/>}
        {data.handoffs!==null && <Metric title="Hộp việc đang mở" value={data.handoffs} icon={Headphones}/>}
      </div>
      <section className="panel"><h2>Hạn mức AI tháng này</h2><p>{number(data.used)} / {number(data.limit)} đơn vị mô phỏng</p>
        <progress aria-label="Tỷ lệ sử dụng AI" max={100} value={percent}/></section></>}
      {owner && <section className="panel">{!auditOnly && <h2>Hoạt động gần đây</h2>}<AuditList rows={auditOnly?data.audit:data.audit.slice(0,6)}/></section>}
    </>;
  }}/>;
}

function AiPanel({allowQueue,showCapabilities}: {allowQueue:boolean;showCapabilities:boolean}) {
  const resource = useResource<DemoJob[]>('ai/jobs',2000);
  return <>{allowQueue && <Assistant signedIn inPortal onQueue={resource.refresh}/>}
    <section className="panel"><div className="panel-heading"><h2>Lịch sử tác vụ</h2><button className="text-button" onClick={resource.refresh}>Làm mới</button></div>
      <Data resource={resource} render={rows=><JobRows jobs={rows}/>}/>
    </section>
    {showCapabilities&&<section className="panel form-stack"><h2>Khả năng đang cung cấp</h2><dl className="report-values">{Object.entries({
      'Bán hàng':'Tìm sản phẩm · Mock','Chăm sóc khách hàng':'Chuyển nhân viên · Mock','Sản phẩm':'Đề xuất đăng · Mock',
      'Marketing':'Chưa triển khai','Vận hành':'Chưa kích hoạt Agent','Phân tích':'Báo cáo có sẵn, Agent chưa kích hoạt',
    }).map(([name,state])=><div key={name}><dt>{name}</dt><dd>{state}</dd></div>)}</dl></section>}
  </>;
}

function CatalogPanel({allowQueue,user}: {allowQueue:boolean;user:Account}) {
  const resource = useResource<Catalog>('shop/catalog');
  const action = useAction();
  const [selected,setSelected] = useState<Product | 'new'>();
  return <Data resource={resource} render={catalog=><>
    <CatalogStructure changed={resource.refresh}/>
    {selected && <ProductEditor key={selected==='new'?'new':selected.id} product={selected==='new'?undefined:selected}
      catalog={catalog} close={()=>setSelected(undefined)} onSave={resource.refresh}/>}
    <section className="panel"><div className="panel-heading"><div><h2>Sản phẩm</h2><p>Chỉ sản phẩm đã duyệt mới hiển thị ở cửa hàng.</p></div>
      <button type="button" className="button" disabled={!catalog.categories.length} onClick={()=>setSelected('new')}>Tạo bản nháp</button></div>
      <Feedback notice={action.notice}/>
      {catalog.products.length ? <div className="table-wrap"><table><thead><tr><th>Sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Tồn</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
      <tbody>{catalog.products.map(product=><tr key={product.id}><td><strong>{product.name}</strong><small>{product.sku}</small></td><td>{product.category}</td>
        <td>{money(product.price)}</td><td>{product.stock}</td><td><Status status={product.status}/></td>
        <td><div className="row-wrap"><Dialog label="Biến thể và ảnh" title={product.name} drawer>
          <CatalogProductAdmin id={product.id} user={user} onMutate={resource.refresh}/></Dialog>
          {product.status==='DRAFT' && <><button type="button" className="text-button" onClick={()=>setSelected(product)}>Sửa</button>
          {allowQueue && <button type="button" className="text-button" disabled={action.pending} onClick={()=>void action.run(async()=>{
            await queue<DemoJob>('catalog.proposePublish',{productId:product.id});
          },'Đã xếp hàng yêu cầu xét duyệt.')}>Đề nghị đăng</button>}</>}</div></td>
      </tr>)}</tbody></table></div> : <Empty>Chưa có sản phẩm.</Empty>}
    </section>
  </>}/>;
}

function ProductEditor({catalog,product,close,onSave}: {catalog:Catalog;product?:Product;close:()=>void;onSave:()=>void}) {
  const action = useAction();
  async function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const attributes = String(data.get('attributes')).split('\n').filter(line=>line.trim()).map(line=>{
      const [label,...text] = line.split('=');
      return {label:label.trim(),value:text.join('=').trim()};
    });
    await action.run(async()=>{
      const payload = {name:data.get('name'),sku:data.get('sku'),description:data.get('description'),categoryId:data.get('categoryId'),
        price:Number(data.get('price')),stock:Number(data.get('stock')),assetKey:data.get('assetKey')||null,attributes};
      await call(product?'shop/products/'+product.id:'shop/products',product?'PUT':'POST',product?{...payload,version:product.version}:payload);
      onSave(); close();
    },'Đã lưu bản nháp.');
  }
  return <section className="panel"><div className="panel-heading"><h2>{product?'Sửa bản nháp':'Tạo bản nháp'}</h2><button className="button secondary" onClick={close}>Đóng</button></div>
    <form className="form-stack" onSubmit={save}>
      <div className="form-grid"><label>Tên sản phẩm<input name="name" defaultValue={product?.name} required maxLength={100}/></label>
      <label>SKU<input name="sku" defaultValue={product?.sku} pattern="[a-zA-Z0-9_\-]+" required maxLength={40}/></label>
      <label>Danh mục<select name="categoryId" defaultValue={product?.categoryId}>{catalog.categories.map(category=><option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
      <label>Giá (VND)<input name="price" type="number" min={0} max={1000000000} defaultValue={product?.price??0} required/></label>
      <label>Số lượng tồn<input name="stock" type="number" min={0} max={1000000} defaultValue={product?.stock??0} required/></label>
      <label>Mã ảnh có sẵn<input name="assetKey" defaultValue={product?.assetKey??''} maxLength={64}/></label></div>
      <label>Mô tả<textarea name="description" required maxLength={1000} defaultValue={product?.description}/></label>
      <label>Thuộc tính, mỗi dòng theo dạng Tên = Giá trị<textarea name="attributes" maxLength={1400} placeholder="Chất liệu = Linen"
        defaultValue={product?.attributes.map(item=>item.label+' = '+item.value).join('\n')}/></label>
      <Feedback notice={action.notice}/><div><button className="button" disabled={action.pending}>Lưu bản nháp</button></div>
    </form>
  </section>;
}

function ApprovalPanel() {
  const resource = useResource<Approval[]>('shop/approvals',2500);
  return <section className="panel"><div className="panel-heading"><div><h2>Yêu cầu xét duyệt</h2><p>Xem nội dung và phiên bản trước khi quyết định.</p></div></div>
    <Data resource={resource} render={rows=>rows.length?<div className="job-list">{rows.map(row=><ApprovalItem key={row.id} row={row} refresh={resource.refresh}/>)}</div>:<Empty>Chưa có yêu cầu xét duyệt.</Empty>}/>
  </section>;
}
function ApprovalItem({row,refresh}: {row:Approval;refresh:()=>void}) {
  const action = useAction();
  const snapshot = row.snapshot;
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (!button) return;
    const reason = new FormData(event.currentTarget).get('reason');
    const decision = button.value;
    await action.run(async()=>{await call('shop/approvals/'+row.id+'/decision','POST',{decision,reason,contentHash:row.contentHash});refresh();},'Đã ghi nhận quyết định.');
  }
  return <article>
    <div className="row-between"><strong>{snapshot.name}</strong><Status status={row.status}/></div>
    <p className="muted">Phiên bản {row.productVersion} · Hạn duyệt {time(row.expiresAt)}</p>
    <details><summary>Nội dung đã gửi duyệt</summary><p>{snapshot.description}</p>
      {snapshot.assetKey && <img className="approval-photo" src={'/api/media/' + snapshot.assetKey} alt={snapshot.name}/>}
      <p>{snapshot.sku} · {snapshot.category} · {money(snapshot.price)} · tồn {snapshot.stock}</p>
      {snapshot.attributes.map(item=><p key={item.label+item.value}>{item.label} · {item.value}</p>)}
    </details>
    {row.status==='PENDING' ? <form onSubmit={submit} className="form-stack approval-form">
      <label>Lý do<textarea name="reason" maxLength={300} required/></label>
      <div className="row-wrap"><button className="button secondary" type="submit" value="REJECT" disabled={action.pending}>Từ chối</button>
        <button className="button" type="submit" value="APPROVE" disabled={action.pending}>Duyệt và đăng</button></div>
    </form> : row.reason && <p>{row.reason}</p>}
    <Feedback notice={action.notice}/>
  </article>;
}

function HandoffPanel({user}: {user:Account}) {
  const resource = useResource<Handoff[]>('shop/handoffs',2500);
  const action = useAction();
  return <section className="panel"><div className="panel-heading"><div><h2>Yêu cầu cần người hỗ trợ</h2><p>Tiếp nhận, xử lý hoặc trả lại luồng AI.</p></div></div>
    <Feedback notice={action.notice}/><Data resource={resource} render={rows=>rows.length?<div className="job-list">{rows.map(row=>{
      const mine = user.role==='OWNER' || row.assignedTo===user.id;
      const perform = (type:string) => void action.run(async()=>{
        await call('shop/handoffs/'+row.id+'/action','POST',{action:type}); resource.refresh();
      },'Đã cập nhật hộp việc.');
      return <article key={row.id}><div className="row-between"><strong>{REASONS[row.reason]??row.reason}</strong><Status status={row.status}/></div>
        {row.context.text && <p>{row.context.text}</p>}<p className="muted">{time(row.createdAt)}</p>
        {row.status==='OPEN' && <button className="button" onClick={()=>perform('CLAIM')} disabled={action.pending}>Tiếp nhận</button>}
        {row.status==='CLAIMED' && mine && <div className="row-wrap"><button className="button secondary" onClick={()=>perform('RETURN')} disabled={action.pending}>Trả về AI</button>
          <button className="button" onClick={()=>perform('RESOLVE')} disabled={action.pending}>Đã xử lý</button></div>}
      </article>;
    })}</div>:<Empty>Chưa có yêu cầu cần người hỗ trợ.</Empty>}/>
  </section>;
}

function BrandPanel() {
  const resource = useResource<Brand>('shop/brand');
  return <Data resource={resource} render={brand=><BrandEditor brand={brand}/>}/>;
}

function BrandEditor({brand}:{brand:Brand}) {
  const router=useRouter();
  const [draft,setDraft]=useState(brand);
  const set=<K extends keyof Brand>(key:K,value:Brand[K])=>setDraft(old=>({...old,[key]:value}));
  const action = useAction();
  async function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await action.run(async()=>{
      setDraft(await call<Brand>('shop/brand','PUT',draft));
      router.refresh();
    },'Đã lưu và áp dụng thương hiệu.');
  }
  return <section className="panel"><div className="panel-heading"><div><h2>Giao diện cửa hàng</h2><p>Xem bản nháp trước khi lưu lên website.</p></div>
    <Dialog label="Xem trước trang chủ" title="Bản nháp trang chủ" drawer>
      <div className={'storefront brand-hero-preview '+draft.theme} style={{'--shop-accent':draft.accent} as CSSProperties}>
        <div className="brand-hero-preview-header"><strong>{draft.logo}</strong><span>{draft.name}</span></div>
        <section className={'store-hero '+draft.layout+(draft.heroAsset?'':' no-photo')}>
          {draft.heroAsset&&<img src={'/api/media/'+encodeURIComponent(draft.heroAsset)} alt=""/>}
          <div className="hero-copy"><p className="store-kicker">{draft.eyebrow}</p><h3>{draft.headline}</h3><p>{draft.description}</p></div>
        </section>
      </div>
    </Dialog></div>
    <form className="form-stack" onSubmit={save}>
      <div className="form-grid"><label>Tên hiển thị<input value={draft.name} onChange={e=>set('name',e.target.value)} maxLength={80} required/></label>
      <label>Logo chữ<input value={draft.logo} onChange={e=>set('logo',e.target.value)} maxLength={24} required/></label>
      <label>Bảng màu<select value={draft.theme} onChange={e=>set('theme',e.target.value as Brand['theme'])}><option value="olive">Ôliu</option><option value="clay">Đất nung</option><option value="ink">Xanh than</option></select></label>
      <label>Bố cục<select value={draft.layout} onChange={e=>set('layout',e.target.value as Brand['layout'])}><option value="split">Chia cột</option><option value="cover">Ảnh phủ</option></select></label>
      <label>Màu chủ đạo<input type="color" value={draft.accent} onChange={e=>set('accent',e.target.value)}/></label>
      <label>Mã ảnh bìa có sẵn<input value={draft.heroAsset??''} onChange={e=>set('heroAsset',e.target.value||null)} maxLength={64}/></label>
      <label>Chủ đề ảnh bìa<input value={draft.eyebrow} onChange={e=>set('eyebrow',e.target.value)} maxLength={48} required/></label>
      <label>Tiêu đề ảnh bìa<input value={draft.headline} onChange={e=>set('headline',e.target.value)} maxLength={100} required/></label></div>
      <label>Mô tả cửa hàng<textarea value={draft.description} onChange={e=>set('description',e.target.value)} maxLength={240} required/></label>
      <Feedback notice={action.notice}/><div><button className="button" disabled={action.pending}>Lưu thương hiệu</button></div>
    </form>
    <Dialog label="Tải ảnh bìa" title="Tải ảnh bìa cho bản nháp"><FileUpload selected={key=>set('heroAsset',key)}/></Dialog>
  </section>;
}

function GrantOptions({grants=[]}: {grants?:Permission[]}) {
  return <fieldset><legend>Quyền được cấp</legend><div className="check-grid">
    {PERMISSIONS.map(grant=><label key={grant}><input name="grant" type="checkbox" value={grant} defaultChecked={grants.includes(grant)}/>{permissionLabel[grant]}</label>)}
  </div></fieldset>;
}

function StaffPanel() {
  const resource = useResource<StaffMember[]>('shop/staff');
  const action = useAction();
  const [adding,setAdding] = useState(false);
  async function save(event:FormEvent<HTMLFormElement>,id?:string) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const grants = data.getAll('grant');
    await action.run(async()=>{
      if (id) await call('shop/staff/'+id,'PATCH',{active:data.get('active')==='true',grants});
      else {await call('shop/staff','POST',{name:data.get('name'),email:data.get('email'),password:data.get('password'),grants}); form.reset();setAdding(false);}
      resource.refresh();
    },id?'Đã áp dụng quyền nhân viên.':'Đã tạo tài khoản nhân viên.');
  }
  return <section className="panel"><div className="panel-heading"><div><h2>Tài khoản nhân viên</h2><p>Cấp quyền theo công việc của từng người.</p></div>
    <button className="button" onClick={()=>setAdding(!adding)}>{adding?'Đóng biểu mẫu':'Thêm nhân viên'}</button></div>
    <Feedback notice={action.notice}/>
    {adding && <form className="form-stack staff-create" onSubmit={save}>
      <div className="form-grid"><label>Họ và tên<input name="name" required maxLength={80}/></label>
      <label>Email<input name="email" type="email" required maxLength={254}/></label>
      <label>Mật khẩu khởi tạo<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128}/></label></div>
      <GrantOptions/><div><button className="button" disabled={action.pending}>Tạo tài khoản</button></div>
    </form>}
    <Data resource={resource} render={rows=>rows.length?<div className="job-list">{rows.map(row=><article key={row.id}>
      <div className="row-between"><div><strong>{row.name}</strong><p className="muted">{row.email}</p></div><Status status={row.active?'ACTIVE':'SUSPENDED'}/></div>
      <details><summary>Cấu hình quyền</summary><form className="form-stack" onSubmit={event=>save(event,row.id)}>
        <GrantOptions grants={row.grants}/><label>Trạng thái<select name="active" defaultValue={String(row.active)}>
          <option value="true">Đang hoạt động</option><option value="false">Tạm dừng</option>
        </select></label><div><button className="button secondary" disabled={action.pending}>Lưu quyền</button></div>
      </form></details>
    </article>)}</div>:<Empty>Chưa có nhân viên.</Empty>}/>
  </section>;
}
