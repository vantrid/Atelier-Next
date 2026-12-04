'use client';

import { useState } from 'react';
import type { Account,AttributeDefinition,CategoryNode,StoreTheme,Variant } from '@atelier/contracts';
import { call,money } from '@/lib/browser';
import { Data,Feedback,useAction,useResource } from '@/components/resources';
import { Badge,Dialog,Photo } from './ui';

type Asset={key:string;width:number|null;height:number|null};
type RecordView={id:string;version:number;status:string;pending:boolean;variants:(Variant&{legacy:boolean;reorderPoint:number})[];
  images:{key:string;alt:string}[]};
export function FileUpload({selected}:{selected:(key:string)=>void}) {
  const action=useAction();
  function encode(file:File) {
    return new Promise<string>((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(String(reader.result).split(',')[1]??'');
      reader.onerror=reject;
      reader.readAsDataURL(file);
    });
  }
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const form=event.currentTarget;const file=new FormData(form).get('file');
    if(!(file instanceof File)||!file.size) return;
    void action.run(async()=>{
      const data=await encode(file);
      const result=await call<Asset>('commerce/manage/media','POST',{data});
      form.reset();selected(result.key);
    },'Ảnh đã lưu vào thư viện của shop.');
  }}>
    <label>Chọn ảnh JPEG, PNG hoặc WebP<input name="file" type="file" accept="image/jpeg,image/png,image/webp" required
      onChange={event=>event.currentTarget.setCustomValidity((event.target.files?.[0]?.size??0)>1_125_000?'Ảnh tối đa 1,1 MB.':'')}/></label>
    <Feedback notice={action.notice}/><div><button className="button" disabled={action.pending}>Tải ảnh</button></div>
  </form>;
}
export function CatalogStructure({changed}:{changed:()=>void}) {
  const data=useResource<CategoryNode[]>('commerce/manage/categories');
  const attrs=useResource<AttributeDefinition[]>('commerce/manage/attributes');
  const action=useAction();
  return <section className="panel form-stack"><div className="panel-heading"><div><h2>Cấu trúc danh mục</h2><p>Danh mục cha và thuộc tính có thể lọc theo ngành.</p></div>
    <div className="row-wrap">
      <Dialog label="Thêm danh mục con" title="Thêm danh mục"><Data resource={data} render={categories=><form className="form-stack" onSubmit={e=>{
        e.preventDefault();const form=e.currentTarget;const fields=new FormData(form);
        void action.run(async()=>{await call('commerce/manage/categories','POST',{
          name:fields.get('name'),slug:fields.get('slug'),parentId:fields.get('parentId')||null});
          form.reset();data.refresh();changed();
        },'Đã lưu danh mục.');
      }}><label>Tên danh mục<input name="name" maxLength={60} required/></label>
        <label>Mã danh mục<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" required maxLength={45}/></label>
        <label>Danh mục cha<select name="parentId"><option value="">Cấp gốc</option>{categories.map(category=>
          <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
        <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu danh mục</button></form>}/></Dialog>
      <Dialog label="Thêm thuộc tính" title="Định nghĩa thuộc tính"><form className="form-stack" onSubmit={e=>{
        e.preventDefault();const form=e.currentTarget;const fields=new FormData(form);
        void action.run(async()=>{await call('commerce/manage/attributes','PUT',{
          key:fields.get('key'),label:fields.get('label'),choices:String(fields.get('choices')).split('\n').map(v=>v.trim()).filter(Boolean),
          filterable:fields.has('filterable')});form.reset();attrs.refresh();},'Đã lưu thuộc tính.');
      }}><label>Mã thuộc tính<input name="key" required maxLength={45} placeholder="dung-tich"/></label>
        <label>Nhãn hiển thị<input name="label" required maxLength={32}/></label>
        <label>Giá trị cho phép, mỗi giá trị một dòng<textarea name="choices" maxLength={1800}/></label>
        <label className="radio-row"><input name="filterable" type="checkbox" defaultChecked/> Hiện trong bộ lọc</label>
        <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu thuộc tính</button></form></Dialog>
    </div></div>
    <Data resource={data} render={rows=><ul className="plain-list catalog-tree">{rows.map(row=><li key={row.id}>
      {row.parentId&&<span>{rows.find(r=>r.id===row.parentId)?.name} / </span>}{row.name}</li>)}</ul>}/>
    <Data resource={attrs} render={rows=>rows.length?<div className="row-wrap">{rows.map(row=>
      <span className="status" key={row.key}>{row.label}{row.filterable?' · Bộ lọc':''}</span>)}</div>:
      <p className="empty">Chưa thiết lập thuộc tính riêng.</p>}/>
  </section>;
}
export function CatalogProductAdmin({id,user,onMutate}:{id:string;user:Account;onMutate:()=>void}) {
  const path='commerce/manage/products/'+id;
  const record=useResource<RecordView>(path);
  const attributes=useResource<AttributeDefinition[]>('commerce/manage/attributes');
  const assets=useResource<Asset[]>('commerce/manage/media');
  const action=useAction();
  const refresh=()=>{record.refresh();onMutate();};
  return <Data resource={record} render={item=>{
    const editable=item.status==='DRAFT'||user.role==='OWNER';
    return <section className="panel form-stack"><div className="panel-heading"><h2>Biến thể, hình ảnh và trạng thái</h2>
      <Badge state={item.pending?'PENDING':item.status}/></div>
      <p className="muted">Phiên bản {item.version}. Bản duyệt giữ thông tin biến thể và ảnh theo phiên bản đã xem.</p>
      <div className="table-wrap"><table><thead><tr><th>SKU</th><th>Thuộc tính</th><th>Đơn giá</th><th>Có thể bán</th><th>Trạng thái</th><th/></tr></thead>
        <tbody>{item.variants.map(variant=><tr key={variant.id}><td>{variant.sku}</td><td>{Object.values(variant.options).join(' · ')||'Mặc định'}</td>
        <td>{money(variant.price)}</td><td>{variant.available}</td><td>{variant.active?'Đang dùng':'Đã tắt'}</td>
        <td>{editable&&<Dialog label="Sửa SKU" title={variant.sku}><VariantForm item={item} current={variant}
          attributes={attributes.data??[]} assets={assets.data??[]} refresh={refresh}/></Dialog>}</td></tr>)}</tbody>
      </table></div>
      <div className="row-wrap">{editable&&<>
        <Dialog label="Thêm biến thể" title="Thêm biến thể"><VariantForm item={item} attributes={attributes.data??[]} assets={assets.data??[]} refresh={refresh}/></Dialog>
        <Dialog label="Album ảnh" title="Album hình ảnh" drawer><GalleryForm item={item} assets={assets.data??[]} reload={assets.refresh} refresh={refresh}/></Dialog>
      </>}
      {user.role==='OWNER'&&item.status!=='DRAFT'&&<Dialog label={item.status==='PUBLISHED'?'Ngừng bán':'Mở lại bản nháp'} title="Cập nhật trạng thái đăng bán">
        <p>{item.status==='PUBLISHED'?'Khách sẽ không đặt được đơn mới cho sản phẩm này.':'Sản phẩm sẽ trở về nháp để duyệt phiên bản mới.'}</p>
        <Feedback notice={action.notice}/><button className="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
          await call(path+'/state','POST',{version:item.version,action:item.status==='PUBLISHED'?'DISCONTINUE':'REOPEN'});refresh();
        },'Đã cập nhật sản phẩm.')}>Xác nhận trạng thái</button>
      </Dialog>}</div>
    </section>;
  }}/>;
}
function VariantForm({item,current,attributes,assets,refresh}:{item:RecordView;current?:RecordView['variants'][number];
  attributes:AttributeDefinition[];assets:Asset[];refresh:()=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={e=>{
    e.preventDefault();const data=new FormData(e.currentTarget);
    const options=Object.fromEntries(attributes.map(attr=>[attr.key,String(data.get('attr:'+attr.key)??'')]).filter(([,value])=>value));
    void action.run(async()=>{await call('commerce/manage/products/'+item.id+'/variants'+(current?'/'+current.id:''),current?'PUT':'POST',{
      version:item.version,sku:data.get('sku'),price:Number(data.get('price')),options,assetKey:data.get('asset')||null,
      active:data.has('active'),reorderPoint:Number(data.get('reorderPoint'))});refresh();},'Đã lưu biến thể.');
  }}>
    <div className="form-grid"><label>SKU<input name="sku" defaultValue={current?.sku} maxLength={40} required/></label>
      <label>Giá bán VND<input name="price" type="number" min={0} max={1000000000} defaultValue={current?.price} required/></label>
      <label>Ngưỡng tồn thấp<input name="reorderPoint" min={0} type="number" defaultValue={current?.reorderPoint??2} required/></label>
      <label>Ảnh biến thể<select name="asset" defaultValue={current?.assetKey??''}><option value="">Ảnh sản phẩm</option>
        {assets.map(asset=><option key={asset.key} value={asset.key}>{asset.key}</option>)}</select></label></div>
    {attributes.map(attr=><label key={attr.key}>{attr.label}{attr.choices.length?
      <select name={'attr:'+attr.key} defaultValue={current?.options[attr.key]??''}><option value="">Không chọn</option>
        {attr.choices.map(value=><option key={value} value={value}>{value}</option>)}</select>:
      <input name={'attr:'+attr.key} defaultValue={current?.options[attr.key]} maxLength={80}/>}</label>)}
    <label className="radio-row"><input name="active" type="checkbox" defaultChecked={current?.active??true}/> Đang sử dụng</label>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu biến thể</button>
  </form>;
}
function GalleryForm({item,assets,reload,refresh}:{item:RecordView;assets:Asset[];reload:()=>void;refresh:()=>void}) {
  const [images,setImages]=useState(item.images);
  const action=useAction();
  function add(key:string) {if(key&&images.length<8&&!images.some(row=>row.key===key))setImages([...images,{key,alt:''}]);}
  return <div className="form-stack"><FileUpload selected={key=>{add(key);reload();}}/>
    <label>Thêm ảnh từ thư viện<select value="" onChange={e=>add(e.target.value)}><option value="">Chọn ảnh đã lưu</option>
      {assets.map(asset=><option key={asset.key} value={asset.key}>{asset.key}</option>)}</select></label>
    <form className="form-stack" onSubmit={e=>{e.preventDefault();void action.run(async()=>{
      await call('commerce/manage/products/'+item.id+'/gallery','PUT',{version:item.version,images});refresh();
    },'Đã lưu album ảnh.');}}>
      {images.map((image,i)=><div className="gallery-row" key={image.key}><Photo asset={image.key} name={image.alt||'Ảnh sản phẩm'}/>
        <label>Mô tả ảnh<input maxLength={100} required value={image.alt} onChange={e=>setImages(images.map((row,j)=>j===i?{...row,alt:e.target.value}:row))}/></label>
        <button className="text-button" type="button" onClick={()=>setImages(images.filter(row=>row.key!==image.key))}>Bỏ ảnh</button>
      </div>)}
      <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu album ảnh</button>
    </form>
  </div>;
}

export function ThemeSettings({name}:{name:string}) {
  const current=useResource<StoreTheme>('commerce/theme');
  const categories=useResource<CategoryNode[]>('commerce/manage/categories');
  const media=useResource<Asset[]>('commerce/manage/media');
  return <Data resource={current} render={theme=><ThemeEditor key={theme.version} theme={theme} name={name}
    categories={categories.data??[]} media={media.data??[]} reload={media.refresh} saved={current.refresh}/>}/>;
}
function ThemeEditor({theme,name,categories,media,reload,saved}:{theme:StoreTheme;name:string;categories:CategoryNode[];
  media:Asset[];reload:()=>void;saved:()=>void}) {
  const [draft,setDraft]=useState(theme);
  const action=useAction();
  const set=<K extends keyof StoreTheme>(key:K,value:StoreTheme[K])=>setDraft(current=>({...current,[key]:value}));
  return <section className="panel form-stack"><div className="panel-heading"><div><h2>Nội dung và nhận diện website</h2><p>Bản nháp trên biểu mẫu có thể xem trước.</p></div>
    <Dialog label="Xem trước giao diện" title="Xem trước bản nháp"><div className="theme-preview" style={{background:draft.secondary,color:'#171d1b'}}>
      {draft.logoAsset&&<Photo asset={draft.logoAsset} name={name}/>}<h2 style={{fontFamily:draft.font==='editorial'?'var(--editorial)':'var(--font)'}}>{name}</h2>
      <p>{draft.about||'Giới thiệu thương hiệu'}</p><p>{draft.footer||draft.contact}</p><p>{draft.policy}</p></div></Dialog>
    </div>
    <Dialog label="Tải ảnh logo" title="Tải ảnh theo thương hiệu"><FileUpload selected={key=>{set('logoAsset',key);reload();}}/></Dialog>
    <form className="form-stack" onSubmit={e=>{e.preventDefault();void action.run(async()=>{
      await call('commerce/manage/theme','PUT',draft);saved();
    },'Đã áp dụng cấu hình vào website.');}}>
      <div className="form-grid"><label>Ảnh logo<select value={draft.logoAsset??''} onChange={e=>set('logoAsset',e.target.value||null)}>
        <option value="">Dùng logo chữ</option>{media.map(asset=><option key={asset.key} value={asset.key}>{asset.key}</option>)}</select></label>
        <label>Màu phụ<input type="color" value={draft.secondary} onChange={e=>set('secondary',e.target.value)}/></label>
        <label>Kiểu chữ<select value={draft.font} onChange={e=>set('font',e.target.value as StoreTheme['font'])}><option value="editorial">Editorial</option>
          <option value="modern">Hiện đại</option></select></label>
        <label>Thẻ sản phẩm<select value={draft.cardStyle} onChange={e=>set('cardStyle',e.target.value as StoreTheme['cardStyle'])}>
          <option value="image">Ưu tiên hình ảnh</option><option value="specs">Ưu tiên thông số</option></select></label>
        <label>Thông tin liên hệ<input value={draft.contact} onChange={e=>set('contact',e.target.value)} maxLength={180}/></label>
        <label>Liên kết mạng xã hội<input type="url" value={draft.social} onChange={e=>set('social',e.target.value)} maxLength={300}/></label></div>
      <label>Giới thiệu thương hiệu<textarea value={draft.about} onChange={e=>set('about',e.target.value)} maxLength={1400}/></label>
      <label>Nội dung footer<input value={draft.footer} onChange={e=>set('footer',e.target.value)} maxLength={240}/></label>
      <fieldset><legend>Danh mục nổi bật</legend><div className="check-grid">{categories.map(category=><label key={category.id}>
        <input type="checkbox" checked={draft.featured.includes(category.slug)} disabled={draft.featured.length>=6&&!draft.featured.includes(category.slug)}
          onChange={e=>set('featured',e.target.checked?[...draft.featured,category.slug]:draft.featured.filter(id=>id!==category.slug))}/>{category.name}</label>)}</div></fieldset>
      <label>Chính sách cửa hàng<textarea value={draft.policy} onChange={e=>set('policy',e.target.value)} maxLength={1200}/></label>
      <label>Thời hạn đổi trả mặc định theo ngày<input type="number" min={0} max={90} value={draft.returnDays} onChange={e=>set('returnDays',Number(e.target.value))} required/></label>
      <label className="radio-row"><input type="checkbox" checked={draft.refundFreight} onChange={e=>set('refundFreight',e.target.checked)}/>
        Hoàn phí giao khi nhận đủ tất cả mặt hàng của đơn</label>
      {categories.length>0&&<details><summary>Ngoại lệ đổi trả theo danh mục</summary><p className="muted">Để trống nếu áp dụng mặc định. Nhập 0 để loại khỏi chính sách đổi trả.</p>
        <div className="form-grid compact-fields">{categories.map(category=><label key={category.id}>{category.name}
          <input type="number" min={0} max={90} value={draft.returnRules.find(rule=>rule.categoryId===category.id)?.days??''}
            onChange={e=>{const value=e.target.value;const rest=draft.returnRules.filter(rule=>rule.categoryId!==category.id);
              set('returnRules',value===''?rest:[...rest,{categoryId:category.id,days:Number(value)}]);}}/></label>)}</div></details>}
      <Feedback notice={action.notice}/><div><button className="button" disabled={action.pending}>Áp dụng cấu hình website</button></div>
    </form>
  </section>;
}
