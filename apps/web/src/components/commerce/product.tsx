'use client';

import { useRouter } from 'next/navigation';
import { useState,type FormEvent } from 'react';
import type { CatalogItem,StoreTheme } from '@atelier/contracts';
import { call,money } from '@/lib/browser';
import { Feedback,useAction } from '@/components/resources';
import { Dialog,Photo } from './ui';

export function StoreProductCard({product,cardStyle='image'}:{product:CatalogItem;cardStyle?:StoreTheme['cardStyle']}) {
  const attributes=product.attributes.slice(0,cardStyle==='specs'?3:1);
  return <article className={'product-card commerce-card '+cardStyle}>
    <a className="product-photo-link" href={'/products/'+product.id} aria-label={'Xem '+product.name}>
      <Photo name={product.name} asset={product.images[0]?.key??product.assetKey}/>
    </a>
    <div className="product-info"><span className="product-category">{product.category}</span>
      <h3><a href={'/products/'+product.id}>{product.name}</a></h3>
      <div className="row-between"><strong>{money(product.price)}</strong><span className="availability">{product.available?'Còn hàng':'Hết hàng'}</span></div>
      {attributes.length>0&&<p className="variant-caption">{attributes.map(item=>item.value).join(' · ')}</p>}
      <a className="text-button" href={'/products/'+product.id}>Xem chi tiết</a>
    </div>
  </article>;
}
export function VariantBuyer({product,customer}:{product:CatalogItem;customer:boolean}) {
  const [id,setId]=useState(product.variants.find(item=>item.available)?.id??product.variants[0]?.id);
  const [photo,setPhoto]=useState<string|null>(null);
  const [amount,setAmount]=useState(1);
  const action=useAction();
  const router=useRouter();
  const item=product.variants.find(variant=>variant.id===id);
  const images=product.images.length?product.images:product.assetKey?[{key:product.assetKey,alt:product.name}]:[];
  const image=photo??item?.assetKey??images[0]?.key??null;
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!item) return;
    const button=(event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;
    void action.run(async()=>{
      await call('commerce/cart','PUT',{variantId:item.id,quantity:amount,mode:'add'});
      if(button?.value==='checkout') router.push('/checkout');
    },'Đã thêm sản phẩm vào giỏ.');
  }
  return <div className="commerce-detail">
    <div className="product-gallery">
      <Photo asset={image} name={product.name} priority/>
      {image&&<Dialog label="Phóng to ảnh" title={product.name}><Photo asset={image} name={product.name}/></Dialog>}
      {images.length>1&&<div className="gallery-thumbs">{images.map(photo=><button type="button" key={photo.key} aria-label={photo.alt}
        aria-pressed={image===photo.key} onClick={()=>setPhoto(photo.key)}><Photo asset={photo.key} name={photo.alt}/></button>)}</div>}
    </div>
    <div className="product-detail-copy">
      <p className="store-kicker">{product.category}</p><h1>{product.name}</h1><p className="commerce-price">{money(item?.price??product.price)}</p>
      <p>{product.description}</p>
      <dl className="product-specs">{product.attributes.map(attr=><div key={attr.label+attr.value}><dt>{attr.label}</dt><dd>{attr.value}</dd></div>)}</dl>
      <form className="form-stack" onSubmit={submit}>
        <fieldset><legend>Phiên bản sản phẩm</legend><div className="variant-chips">{product.variants.map(variant=>{
          const options=Object.values(variant.options).join(' · ');
          return <label key={variant.id} className="variant-choice"><input type="radio" name="variant" checked={id===variant.id}
            onChange={()=>{setId(variant.id);setPhoto(null);setAmount(1);}}/>
            <span>{options||variant.sku}{!variant.available?' · Hết hàng':''}</span></label>;
        })}</div></fieldset>
        <p role="status" className={item?.available?'muted':'notice danger'}>{item?.available?'Có thể bán '+item.available+' sản phẩm':'Phiên bản này hiện hết hàng'}</p>
        {customer?<><label className="quantity-field">Số lượng<input type="number" min={1} max={Math.min(item?.available??1,99)}
          value={amount} onChange={event=>setAmount(Number(event.target.value))} required disabled={!item?.available}/></label>
          <div className="row-wrap"><button className="button secondary" disabled={action.pending||!item?.available}>Thêm vào giỏ</button>
            <button className="button" value="checkout" disabled={action.pending||!item?.available}>Mua ngay</button></div></>:
          <a href={'/login?next=/products/'+product.id} className="button">Đăng nhập để mua</a>}
        <Feedback notice={action.notice}/>
      </form>
    </div>
  </div>;
}
