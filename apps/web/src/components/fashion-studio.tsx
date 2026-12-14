'use client';
import {useState} from 'react';
import {call,message,money} from '@/lib/browser';
import styles from './fashion-bridge.module.css';

type Variant={id:string;color:string;size:string;sku:string};
type Photo={url:string;alt:string;color:string|null};
type Design={id:string;name:string;sku:string;description:string;category:string;variants:Variant[];photos:Photo[]};
type Product=Omit<Design,'variants'|'photos'>&{
 variants:(Omit<Variant,'sku'>&{sku?:string})[];album:{file:{url:string};cover:boolean;color:string|null;alt:string}[]};
export type Studio={
 profile:{logo:string;about:string;tagline:string;contact:string;showContact:boolean};
 groups:string[];archived:{id:string;name:string;sku:string}[];
 drafts:{design:Design;revision:number;version:string;offer:{price:number|null;lines:{id:string;stock:number}[]}|null}[]
};
const fresh=():Variant=>({id:crypto.randomUUID(),color:'',size:'',sku:''});
const secondary='button secondary';
export function FashionStudio({data,items,locked,submit,digest,epoch}:{
 data:Studio;items:Product[];locked:boolean;submit:(change:unknown)=>void;digest:string;epoch:number
}){
 const [draft,set]=useState<Design>(),[error,fail]=useState(''),[uploading,wait]=useState(false);
 const [added,add]=useState<string[]>([]);
 const assets=[...new Set([...added,...items.flatMap(i=>i.album.map(a=>a.file.url)),...data.drafts.flatMap(d=>d.design.photos.map(a=>a.url))])];
 function edit(id:string){
  const old=data.drafts.find(d=>d.design.id===id)?.design;
  const p=items.find(i=>i.id===id);
  if(old)set(old);
  else if(p)set({id,name:p.name,sku:p.sku,description:p.description,category:p.category,
   variants:p.variants.map(({id,color,size,sku},i)=>({id,color,size,sku:sku??p.sku+'-'+(i+1)})),
   photos:[...p.album].sort((a,b)=>Number(b.cover)-Number(a.cover)).map(a=>({url:a.file.url,alt:a.alt,color:a.color}))});
  else set({id:crypto.randomUUID(),name:'',sku:'',category:data.groups[0]!,description:'',variants:[fresh()],photos:[]});
 }
 async function upload(file:File){
  wait(true);fail('');
  try{
   if(file.size>768000)throw Error('Ảnh tối đa 750 KiB.');
   const reader=new FileReader();
   const bytes=await new Promise<string>((yes,no)=>{reader.onload=()=>yes(String(reader.result).split(',')[1]!);reader.onerror=no;reader.readAsDataURL(file)});
   const image=await call<{url:string}>('integration/asset','POST',{digest,epoch,mime:file.type,data:bytes});
   add(a=>[image.url,...a]);
  }catch(err){fail(message(err))}finally{wait(false)}
 }
 function action(op:string,id:string,label:string){
  return <button type="button" className={secondary} onClick={()=>{if(window.confirm(label+'?'))submit({op,id})}}>{label}</button>;
 }
 const options=assets.map(url=><option key={url} value={url}>{url.split('/').pop()?.slice(0,18)}</option>);
 return <fieldset className={styles.studio} disabled={locked||uploading}>
  <legend>Danh mục và xuất bản</legend>
  <p>Fashion cấp giá và tồn đầu trong Cài đặt. Sau khi cấp, quản trị viên cần đối chiếu lại website trước khi duyệt đăng.</p>
  <label>Thêm ảnh mẫu (PNG, JPEG hoặc WebP, tối đa 750 KiB)
   <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);e.target.value=''}}/>
  </label>
  <span role="status">{uploading?'Đang xử lý ảnh…':added.length?'Đã nhận ảnh. Chọn ảnh mới trong album hoặc logo.':''}</span>
  {error&&<p role="alert">{error}</p>}
  <details><summary>Nhận diện và giới thiệu</summary>
   <form className="form-stack" onSubmit={e=>{
    e.preventDefault();const f=new FormData(e.currentTarget);
    submit({op:'PROFILE',profile:{...Object.fromEntries(f),showContact:f.has('showContact')}});
   }}>
    <label>Logo<select name="logo" defaultValue={data.profile.logo}><option value="">Không hiển thị</option>
     {data.profile.logo&&!assets.includes(data.profile.logo)&&<option value={data.profile.logo}>Logo hiện tại</option>}{options}</select></label>
    <label>Thông điệp<input name="tagline" maxLength={140} defaultValue={data.profile.tagline}/></label>
    <label>Giới thiệu<textarea name="about" maxLength={500} defaultValue={data.profile.about}/></label>
    <label>Liên hệ mẫu<input name="contact" maxLength={120} defaultValue={data.profile.contact}/></label>
    <label><input name="showContact" type="checkbox" defaultChecked={data.profile.showContact}/> Hiển thị liên hệ</label>
    <button className="button">Lưu thông tin website</button>
   </form>
  </details>
  <details><summary>Thứ tự và tên danh mục</summary>
   <form className="form-stack" onSubmit={e=>{
    e.preventDefault();const groups=String(new FormData(e.currentTarget).get('groups')).split('\n').map(x=>x.trim()).filter(Boolean);
    submit({op:'GROUPS',groups});
   }}>
    <label>Mỗi dòng một danh mục. Chỉ bỏ hoặc đổi tên nhóm trống.
     <textarea name="groups" rows={7} defaultValue={data.groups.join('\n')}/></label>
    <button className="button">Lưu thứ tự danh mục</button>
   </form>
  </details>
  <div className={styles.line}>
   <button type="button" className="button" onClick={()=>edit('')}>Tạo sản phẩm</button>
   <label>Biến thể, album và trạng thái<select value={draft?.id??''} onChange={e=>{if(e.target.value)edit(e.target.value)}}>
    <option value="">Chọn sản phẩm</option>
    {items.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}
   </select></label>
  </div>
  {draft&&<form key={draft.id} className="form-stack" onSubmit={e=>{e.preventDefault();submit({op:'DRAFT',design:draft})}}>
   <label>Tên mẫu<input required value={draft.name} onChange={e=>set({...draft,name:e.target.value})}/></label>
   <label>SKU sản phẩm<input required value={draft.sku} onChange={e=>set({...draft,sku:e.target.value})}/></label>
   <label>Danh mục<select value={draft.category} onChange={e=>set({...draft,category:e.target.value})}>
    {data.groups.map(g=><option key={g}>{g}</option>)}</select></label>
   <label>Mô tả mẫu<textarea value={draft.description} onChange={e=>set({...draft,description:e.target.value})}/></label>
   {draft.variants.map((v,i)=><fieldset key={v.id}><legend>Biến thể {i+1}</legend>
    {(['sku','color','size'] as const).map(k=><label key={k}>{{sku:'Mã biến thể',color:'Màu',size:'Cỡ'}[k]}
     <input required value={v[k]} onChange={e=>set({...draft,variants:draft.variants.map(x=>x===v?{...v,[k]:e.target.value}:x)})}/></label>)}
    <button className={secondary} type="button" disabled={draft.variants.length===1}
     onClick={()=>set({...draft,variants:draft.variants.filter(x=>x!==v)})}>Ngừng dùng biến thể {i+1}</button>
   </fieldset>)}
   <button className={secondary} type="button" onClick={()=>set({...draft,variants:[...draft.variants,fresh()]})}>Thêm biến thể</button>
   {draft.photos.map((a,i)=>{
    const change=(fields:Partial<Photo>)=>set({...draft,photos:draft.photos.map(x=>x===a?{...a,...fields}:x)});
    return <fieldset key={i}><legend>{i?'Ảnh '+(i+1):'Ảnh bìa'}</legend>
     <label>Tệp ảnh<select value={a.url} onChange={e=>change({url:e.target.value})}>{options}</select></label>
     <label>Văn bản thay thế<input required value={a.alt} onChange={e=>change({alt:e.target.value})}/></label>
     <label>Màu liên kết<input value={a.color??''} placeholder="Để trống nếu dùng chung" onChange={e=>change({color:e.target.value||null})}/></label>
     <button type="button" className={secondary} disabled={!i} onClick={()=>set({...draft,photos:[a,...draft.photos.filter(x=>x!==a)]})}>Đặt làm bìa</button>
     <button type="button" className={secondary} onClick={()=>set({...draft,photos:draft.photos.filter(x=>x!==a)})}>Gỡ khỏi album</button>
    </fieldset>
   })}
   <button type="button" disabled={!assets.length} className={secondary} onClick={()=>set({...draft,photos:[...draft.photos,{url:assets[0]!,color:null,alt:draft.name}]})}>Thêm ảnh vào album</button>
   <button disabled={!draft.photos.length} className="button">Kiểm tra và lưu nháp</button>
   {items.some(x=>x.id===draft.id)&&action('ARCHIVE',draft.id,'Ngừng bán và lưu trữ')}
   <button type="button" className={secondary} onClick={()=>set(undefined)}>Đóng trình sửa</button>
  </form>}
  {data.drafts.map(d=><article className={styles.box} key={d.version}>
   <h3>Bản nháp · {d.design.name}</h3><p>{d.design.sku} · {d.design.category} · {d.design.photos.length} ảnh</p>
   <p>{d.design.description}</p>
   {d.design.variants.map(v=><p key={v.id}>{v.sku} · {v.color} / {v.size} · {d.offer?.lines.find(x=>x.id===v.id)?.stock??'Theo Fashion'}</p>)}
   <p>{d.offer?d.offer.price?money(d.offer.price):'Giữ giá hiện tại':'Đang chờ giá và tồn từ Fashion'}</p>
   <button type="button" className={secondary} onClick={()=>edit(d.design.id)}>Sửa nháp</button>
   {d.offer&&action('PUBLISH',d.design.id,'Duyệt và công bố')}
   {action('DISCARD',d.design.id,'Bỏ bản nháp')}
  </article>)}
  {data.archived.map(d=><div key={d.id} className={styles.line}><span>Đã lưu trữ · {d.name}</span>{action('RESTORE',d.id,'Khôi phục')}</div>)}
 </fieldset>
}
