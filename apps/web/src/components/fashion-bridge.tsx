'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { call, message, money, time } from '@/lib/browser';
import {FashionStudio,type Studio} from './fashion-studio';
import styles from './fashion-bridge.module.css';

const origin='http://fashion-lab.localhost:3801';
const source={host:'fashion-lab.localhost',source:'fashion-fixture',prefix:'/',driver:'fashion-v1'};
type Item={id:string;name:string;category:string;sku:string;price:number;description:string;
 variants:{id:string;size:string;color:string;stock:number}[];album:{file:{url:string};color:string|null;alt:string;cover:boolean}[]};
type Snapshot={items:Item[];brand:string;studio?:Studio};
type View={blocked?:{id:string;payload:unknown};state:string;site?:string;tenant?:string;epoch:number;digest:string;watermark:number;synced:string;
 receipt?:string;snapshot?:Snapshot;pending?:{id:string;digest:string;reviewer:boolean;data:Snapshot;
  capabilities:{read:string[];write:string[];errors:string[];guest:string;media:string;route:string}};
 metrics?:{lag:number;unknown:number;pending:number;failed:number};
 deliveries?:{state:string;seq:number;last_error:string}[];history?:{event:string;created_at:string}[]};
const labels:Record<string,string>={READ_ONLY:'Chỉ đọc',ACTIVE:'Next quản lý nội dung',PAUSED:'Đang tạm dừng',REVOKED:'Đã thu hồi quyền',DETACHED:'Đã tách',TRANSFERRING:'Đang khóa để chuyển quyền',UNREGISTERED:'Chưa liên kết'};
const actions:Record<string,string>={recover:'Tra biên nhận và khôi phục lệnh nội dung',sync:'Đối chiếu lại',lock:'Chuyển nội dung sang Next',release:'Trả nội dung về Fashion',pause:'Tạm dừng',resume:'Tiếp tục',revoke:'Thu hồi quyền',detach:'Tách website'};

export function FashionBridge({role}:{role:'admin'|'OWNER'|'STAFF'}){
 const admin=role==='admin',path=admin?'admin':'shop';
 const [view,set]=useState<View>(),[error,fail]=useState(''),[busy,wait]=useState(false);
 const [open,show]=useState(false),[approved,confirm]=useState(false),[action,ask]=useState('');
 const [editing,edit]=useState(''),[query,search]=useState('');
 async function run(route:string,data?:unknown){
  wait(true);fail('');
  try{
   const result=await call<View>('integration/'+route,data?'POST':'GET',data);
   set(result);confirm(false);ask('');edit('');
  }catch(err){fail(message(err))}
  finally{wait(false)}
 }
 useEffect(()=>{
  if(admin&&location.hostname!=='admin-lab.localhost')return;
  void run(path);
 },[admin,path]);
 const pending=view?.pending,metrics=view?.metrics;
 const processing=view?.state==='TRANSFERRING'||!!metrics?.pending||!!metrics?.unknown||!!metrics?.failed;
 useEffect(()=>{
  if(!processing||busy||error||metrics?.failed||metrics?.unknown)return;
  const t=setTimeout(()=>void run(path),1400);return ()=>clearTimeout(t);
 },[processing,busy,error,path,metrics?.failed,metrics?.unknown]);
 if(!view&&!error&&!busy)return null;
 const rows=(view?.snapshot??pending?.data)?.items??[];
 const choices:Record<string,string[]>={READ_ONLY:['sync','lock','pause'],ACTIVE:['sync','release'],PAUSED:['resume','revoke'],REVOKED:['detach']};
 function save(e:FormEvent<HTMLFormElement>,p:Item){
  e.preventDefault();
  void run('content',{...Object.fromEntries(new FormData(e.currentTarget)),product:p.id,epoch:view?.epoch,digest:view?.digest});
 }
 return <section className={'panel '+styles.bridge} aria-label="Kết nối Atelier-Fashion" aria-busy={busy}>
  <header className={styles.line}><div><small>PHÒNG THỬ NGHIỆM · DỮ LIỆU MẪU</small><h2>Atelier-Fashion</h2>
   <p role="status">{busy?'Đang kiểm tra…':view&&labels[view.state]}</p></div>
   <button className="button secondary" disabled={busy} onClick={()=>void run(path)}>Làm mới</button>
  </header>
  {error&&<p role="alert">{error}</p>}
  {admin&&!view?.site&&!pending&&<button className="button" disabled={busy} onClick={()=>show(!open)} aria-expanded={open}>Tiếp nhận website đã tồn tại</button>}
  {admin&&(open||pending||view?.site)&&<div className={styles.box}>
   <h3>{view?.site?'Website đã đăng ký':'1 · Xác minh nguồn thử'}</h3>
   <p>fashion-fixture · fashion-lab.localhost/ · fashion-v1</p>
   <p>Tenant shop-lab · {view?.tenant}</p>
   {view?.site?<><p>Site ID · {view.site}</p>
    <details><summary>Chi tiết đồng bộ website ngoài</summary>
     <p>{source.host}{source.prefix} · {labels[view.state]} · Phiên quyền {view.epoch}</p>
     <p>Đối chiếu lần cuối {time(view.synced)} · Mốc {view.watermark} · Trễ {metrics?.lag} giây</p>
     {view.deliveries?.filter(d=>d.state!=='ACK').map(d=><p key={d.seq}>Lệnh #{d.seq} · {d.state} · {d.last_error||'Chờ xử lý'}</p>)}
     <p>{view.state==='PAUSED'?'Chủ shop và nhân viên không thể đọc danh mục qua kết nối đang tạm dừng.':
       'Đối chiếu các lệnh chưa xác nhận trước khi chuyển quyền.'}</p>
    </details></>:<>
    <p>Chỉ đọc sản phẩm công khai, ảnh mẫu, SKU, giá và tồn tham khảo. Kiểm tra chữ ký máy chủ và lập bản xem trước trước khi liên kết.</p>
    <button disabled={busy} className="button secondary" onClick={()=>void run('preview',source)}>Kiểm tra và xem trước</button>
   </>}
  </div>}
  {pending&&<div className={styles.box}>
   <h3>2 · Đối chiếu và phê duyệt</h3>
   <p>Phiên bản 1 · SHA-256 {pending.digest}</p>
   <p>SPA {pending.capabilities.route} · Đọc {pending.capabilities.read.join(', ')} · Có thể chuyển quyền {pending.capabilities.write.join(', ')}</p>
   <p>Guest {pending.capabilities.guest} · {pending.capabilities.media} · Lỗi {pending.capabilities.errors.join(', ')}</p>
   <p>Liên kết mới · Thêm {rows.length} sản phẩm và {rows.flatMap(p=>p.variants).length} biến thể · 0 ghi đè · 0 lỗi chặn</p>
   {pending.reviewer?<><label><input type="checkbox" checked={approved} onChange={e=>confirm(e.target.checked)}/> Tôi xác nhận đúng bản mẫu, chỉ kết nối đọc.</label>
    <button disabled={busy||!approved} className="button" onClick={()=>void run('approve',{id:pending.id,digest:pending.digest})}>Duyệt kết nối đọc</button></>:<p>Cần quản trị viên thứ hai đăng nhập và duyệt trong 15 phút.</p>}
  </div>}
  {view?.snapshot&&<div className={styles.box}><h3>Thương hiệu · {view.snapshot.brand}</h3>
   {role==='OWNER'&&view.state==='ACTIVE'&&<form key={view.digest} className={styles.line} onSubmit={e=>{
    e.preventDefault();void run('brand',{brand:new FormData(e.currentTarget).get('brand'),epoch:view.epoch,digest:view.digest});
   }}><label>Tên cửa hàng<input name="brand" required minLength={2} maxLength={40} defaultValue={view.snapshot.brand}/></label>
   <button className="button" disabled={processing||busy}>Xác nhận đổi tên mẫu</button></form>}
   <p>Quyền hiện tại · {view.state==='ACTIVE'?'Next quản lý nội dung':view.state==='TRANSFERRING'?'Đang khóa ghi':'Fashion quản lý nội dung'}. Giá, kho và đơn hàng được khóa tại Next đến khi hoàn tất kiểm định.</p>
   <details>
    <summary>Bàn giao kỹ thuật cửa hàng mẫu</summary>
    <p>Kiểm tra <a href={origin+'/shop'} target="_blank" rel="noreferrer">{origin}/shop</a> và đối chiếu tên, SKU, ảnh, biến thể với danh mục bên dưới.</p>
    <p>Staff đăng nhập tại /staff để xem. Owner chỉ sửa nội dung khi Next đã nhận quyền. Admin đối chiếu trước khi chuyển quyền.</p>
    <p>Nếu mất kết nối hoặc còn lệnh chờ, dừng sửa. Kiểm tra sức khỏe lab, tra biên nhận và đối chiếu lại. Không gửi lệnh mới khi chưa rõ kết quả.</p>
    <p>Để dừng, xử lý hết nháp và đợi xác nhận. Admin trả quyền về Fashion, chờ Chỉ đọc rồi tạm dừng. Chỉ tiếp tục khi nguồn hoạt động và phiên quyền khớp.</p>
    {role==='OWNER'&&view.state==='READ_ONLY'&&<button className="button secondary" disabled={busy||processing}
     onClick={()=>void run('handover',{site:view.site,epoch:view.epoch,digest:view.digest,url:origin+'/shop',scope:'READ_ONLY',guide:'stop-resume-v1'})}>
     Xác nhận URL, quyền, chức năng và cách dừng trên mẫu</button>}
    {view.receipt&&<p role="status">Biên nhận kỹ thuật · {view.receipt}</p>}
   </details>
   {role==='OWNER'&&view.state==='ACTIVE'&&view.snapshot.studio&&<FashionStudio key={view.digest}
     data={view.snapshot.studio} items={view.snapshot.items} digest={view.digest} epoch={view.epoch} locked={busy||processing}
     submit={change=>void run('studio',{digest:view.digest,epoch:view.epoch,change})}/>}
   {admin&&!!view.snapshot.studio?.drafts.length&&<p role="status">Cần xử lý hết bản nháp trước khi trả quyền nội dung.</p>}
  </div>}
  {metrics&&view&&<>
   <div className={styles.stats}>{[['Chờ xử lý',metrics.pending],['Lỗi',metrics.failed],['Chưa rõ',metrics.unknown],['Độ trễ',metrics.lag+' s']].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
   <p role="status">{metrics.unknown||metrics.failed?'Cần đối soát lệnh. Đang khóa ghi.':metrics.pending?'Đã xếp hàng, chờ Fashion xác nhận.':'Không có lệnh đang chờ.'}</p>
   <p>Bản đọc lúc {time(view.synced)} · Mốc {view.watermark} · Phiên quyền {view.epoch}</p>
   <p>Giá, tồn, đơn, thanh toán và AI vẫn thuộc Fashion. {role==='STAFF'&&'Nhân viên chỉ được xem danh mục.'}</p>
   {admin&&<div className={styles.line}>{(choices[view.state]??[]).map(a=><button className="button secondary" disabled={busy||processing} key={a}
    onClick={()=>a==='sync'?void run('control',{action:a,digest:view.digest,epoch:view.epoch}):ask(a)}>{actions[a]}</button>)}</div>}
   {role==='OWNER'&&view.blocked&&<div role="alert">
    <h3>Lệnh dừng do phiên cũ đã hết quyền</h3>
    <pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(view.blocked.payload,null,2)}</pre>
    <button className="button" disabled={busy} onClick={()=>{if(window.confirm('Duyệt lại đúng lệnh trên để Admin đối soát?'))void run('reconfirm',{id:view.blocked?.id,digest:view.digest})}}>Duyệt lại lệnh</button>
   </div>}
   {admin&&(metrics.unknown>0||metrics.failed>0)&&<button className="button" disabled={busy} onClick={()=>ask('recover')}>{actions.recover}</button>}
   {action&&<div className={styles.box} role="group" aria-label="Xác nhận thay đổi">
    <p>{actions[action]} cho site mẫu này? {(action==='detach'||action==='revoke')&&'Không thể liên kết lại trong cùng phiên dữ liệu.'}</p>
    <button className="button" disabled={busy} onClick={()=>void run('control',{action,digest:view.digest,epoch:view.epoch})}>Xác nhận</button>{' '}
    <button className="button secondary" onClick={()=>ask('')}>Quay lại</button>
   </div>}
   <details><summary>Nhật ký và hàng đợi gần nhất</summary>
    {view.deliveries?.map(d=><p key={d.seq}>#{d.seq} · {d.state} {d.last_error}</p>)}
    {view.history?.map((h,i)=><p key={i}>{time(h.created_at)} · {h.event}</p>)}
   </details>
  </>}
  {rows.length>0&&<>
   <div className={styles.line}><h3>{rows.length} sản phẩm · {rows.reduce((n,p)=>n+p.variants.length,0)} SKU</h3>
    <a href={origin+'/shop'} target="_blank" rel="noreferrer">Xem cửa hàng mẫu ↗</a></div>
   <label>Tìm theo tên hoặc mã<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
   {rows.filter(p=>(p.name+' '+p.sku).toLowerCase().includes(query.toLowerCase())).map(p=><article className={styles.item} key={p.id}>
    <img src={origin+p.album.find(a=>a.cover)?.file.url} alt={p.name} width="84" height="105"/>
    <div><small>{p.sku} · {p.category}</small><h3>{p.name}</h3><p>{p.description}</p><strong>{money(p.price)}</strong>
    <p>{p.variants.map(v=>v.color+' / '+v.size+' × '+v.stock).join(' · ')}</p>
    {role==='OWNER'&&<button className="button secondary" disabled={view?.state!=='ACTIVE'||processing||busy} onClick={()=>edit(p.id)}>Sửa nội dung</button>}
    {editing===p.id&&<form className="form-stack" onSubmit={e=>save(e,p)}>
     <label>Tên sản phẩm<input name="name" defaultValue={p.name} required minLength={2} maxLength={120}/></label>
     <label>SKU mẫu<input name="sku" required minLength={2} maxLength={40} defaultValue={p.sku}/></label>
     <label>Mô tả ảnh bìa<input name="alt" required minLength={1} maxLength={200} defaultValue={p.album.find(a=>a.cover)?.alt}/></label>
     <label>Nhóm<select name="category" defaultValue={p.category}>{(view?.snapshot?.studio?.groups??['Áo','Áo khoác','Quần','Đầm','Phụ kiện']).map(c=><option key={c}>{c}</option>)}</select></label>
     <label>Mô tả<textarea name="description" defaultValue={p.description} maxLength={2000}/></label>
     <button className="button" disabled={busy}>Xác nhận cập nhật trên Fashion</button>
     <button type="button" className="button secondary" onClick={()=>edit('')}>Hủy</button>
    </form>}</div>
   </article>)}
  </>}
 </section>;
}
