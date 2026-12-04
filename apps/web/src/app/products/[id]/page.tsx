import { notFound } from 'next/navigation';
import type { CatalogItem,CatalogPage,ShopSettings } from '@atelier/contracts';
import { account,api } from '@/lib/server';
import { AssistantDrawer,StoreFrame,storeScope,themeForStore } from '@/components/commerce/frame';
import { StoreProductCard,VariantBuyer } from '@/components/commerce/product';
import { money } from '@/lib/browser';
import {ShoppingChatLauncher} from '@/components/ai-platform/chat';

export default async function ProductPage({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if(!/^[a-f0-9-]{36}$/.test(id)) notFound();
  const scope=await storeScope();
  const [theme,user,product,options]=await Promise.all([themeForStore(),account(),
    api<CatalogItem>('commerce/products/'+id),api<ShopSettings>('commerce/settings')]);
  const data=await api<CatalogPage>('commerce/catalog');
  const related=data.rows.filter(item=>item.id!==id).sort((a,b)=>Number(b.categoryId===product.categoryId)-Number(a.categoryId===product.categoryId)).slice(0,3);
  return <StoreFrame brand={scope.brand} theme={theme} user={user}>
    <p className="store-crumb"><a href="/">Trang chủ</a> / <a href="/products">Sản phẩm</a> / {product.category}</p>
    <VariantBuyer product={product} customer={user?.role==='CUSTOMER'}/>
    <section className="store-policy-grid">
      <article className="panel"><h2>Giao hàng</h2><p>{options.manualShipping?'Giao thủ công từ '+money(options.manualFee):''}
        {options.ghnMock?' · GHN mô phỏng '+money(options.ghnFee):''}</p></article>
      <article className="panel"><h2>Đổi trả</h2><p>{theme.policy||'Thời hạn đổi trả được áp dụng theo danh mục và ghi lại khi đặt hàng.'}</p></article>
      <article className="panel"><h2>Cần tư vấn về sản phẩm?</h2><div className="row-wrap">
        <ShoppingChatLauncher signedIn={user?.role==='CUSTOMER'}/><AssistantDrawer user={user}/></div></article>
    </section>
    {related.length>0&&<section className="commerce-section"><h2>Sản phẩm liên quan</h2><div className="product-grid commerce-product-grid">
      {related.map(item=><StoreProductCard key={item.id} product={item} cardStyle={theme.cardStyle}/>)}</div></section>}
  </StoreFrame>;
}
