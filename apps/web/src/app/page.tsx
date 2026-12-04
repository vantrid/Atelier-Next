import { redirect } from 'next/navigation';
import { Search } from 'lucide-react';
import type { Brand,CatalogPage } from '@atelier/contracts';
import { account,api,context } from '@/lib/server';
import { Assistant } from '@/components/ai-ui';
import { StoreFrame,themeForStore } from '@/components/commerce/frame';
import { StoreProductCard } from '@/components/commerce/product';
import {ShoppingChatLauncher} from '@/components/ai-platform/chat';

function Hero({brand}: {brand: Brand}) {
  return <section className={'store-hero ' + brand.layout + (brand.heroAsset ? '' : ' no-photo')} aria-label={brand.name}>
    {brand.heroAsset && <img src={'/api/media/' + brand.heroAsset} alt="" fetchPriority="high" />}
    <div className="hero-copy"><p className="store-kicker">{brand.eyebrow}</p><h1>{brand.headline}</h1><p className="hero-description">{brand.description}</p>
      <div className="row-wrap"><a className="button" href="#san-pham">Xem sản phẩm</a><a className="hero-assist" href="#tu-van">Tư vấn với AI</a></div>
    </div>
  </section>;
}
export async function generateMetadata() {
  const scope=await context();
  if(scope.realm==='shop') return {title:scope.brand.name,description:scope.brand.description};
  return {title:'Atelier AI Commerce'};
}
export default async function Home({searchParams}:{searchParams:Promise<{q?:string|string[];category?:string|string[]}>}) {
  const scope=await context();
  if(scope.realm==='platform') redirect('/admin');
  const query=await searchParams;
  const q=typeof query.q==='string'?query.q.trim().slice(0,120):'';
  const category=typeof query.category==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(query.category)&&query.category.length<=45?query.category:'';
  const filter=new URLSearchParams();
  if(q) filter.set('q',q);
  if(category) filter.set('category',category);
  const [summary,user,theme,best]=await Promise.all([
    api<CatalogPage>('commerce/catalog?'+filter.toString()),account(),themeForStore(),
    !q&&!category?api<CatalogPage>('commerce/catalog?sort=popular&soldOnly=1'):null,
  ]);
  const selected=summary.categories.find(item=>item.slug===category);
  const featured=theme.featured.length?summary.categories.filter(item=>theme.featured.includes(item.slug)):summary.categories.filter(item=>!item.parentId);
  const link=(slug?:string)=>{
    const next=new URLSearchParams();
    if(q) next.set('q',q);
    if(slug) next.set('category',slug);
    return '/?'+next+'#san-pham';
  };
  return <StoreFrame brand={scope.brand} theme={theme} user={user} home>
    <Hero brand={scope.brand}/>
    <section id="san-pham" className="store-catalog">
      <div className="section-heading"><div><h2>{selected?.name??'Khám phá sản phẩm'}</h2><p>{summary.total} sản phẩm{q&&' khớp với “'+q+'”'}</p></div>
        <form action="/#san-pham" className="store-search" role="search">
          <input aria-label="Tìm sản phẩm" name="q" defaultValue={q} maxLength={120} placeholder="Tìm sản phẩm…"/>
          {category&&<input type="hidden" name="category" value={category}/>}
          <button type="submit" aria-label="Tìm kiếm"><Search size={19}/></button>
        </form>
      </div>
      <nav className="category-nav" aria-label="Lọc theo danh mục"><a href={link()} aria-current={!category?'true':undefined}>Tất cả</a>
        {featured.map(item=><a key={item.id} href={link(item.slug)} aria-current={category===item.slug?'true':undefined}>{item.name}</a>)}
        <a href={'/products?'+filter.toString()}>Bộ lọc nâng cao</a>
      </nav>
      {summary.rows.length?<div className="product-grid">{summary.rows.slice(0,6).map(product=>
        <StoreProductCard key={product.id} product={product} cardStyle={theme.cardStyle}/>)}</div>:
        <div className="empty">Chưa tìm thấy sản phẩm. <a href="/#san-pham">Xem toàn bộ danh mục</a></div>}
      {summary.total>6&&<a className="button secondary" href={'/products?'+filter}>Xem toàn bộ sản phẩm</a>}
    </section>
    {!!best?.rows.length&&<section className="commerce-section"><h2>Sản phẩm bán chạy</h2><div className="product-grid">
      {best.rows.slice(0,3).map(product=><StoreProductCard key={product.id} product={product} cardStyle={theme.cardStyle}/>)}</div></section>}
    {(theme.about||theme.policy)&&<section className="store-policy-grid">
      {theme.about&&<article className="panel"><h2>Về {scope.brand.name}</h2><p>{theme.about}</p></article>}
      {theme.policy&&<article className="panel"><h2>Chính sách cửa hàng</h2><p>{theme.policy}</p></article>}
    </section>}
    <Assistant signedIn={!!user}/>
    <div className="ai-store-entry"><ShoppingChatLauncher signedIn={user?.role==='CUSTOMER'}/></div>
  </StoreFrame>;
}
