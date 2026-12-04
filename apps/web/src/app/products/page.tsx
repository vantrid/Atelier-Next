import { Search,SlidersHorizontal } from 'lucide-react';
import type { CatalogPage } from '@atelier/contracts';
import { account,api } from '@/lib/server';
import { StoreFrame,storeScope,themeForStore } from '@/components/commerce/frame';
import { StoreProductCard } from '@/components/commerce/product';
import { Dialog } from '@/components/commerce/ui';

export default async function ProductsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const raw=await searchParams;
  const filter=new URLSearchParams();
  for(const key of ['q','category','facet','value','sort','page']) {
    const rawValue=raw[key];
    if(typeof rawValue!=='string') continue;
    if((key==='category'||key==='facet')&&!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawValue)) continue;
    if(key==='page'&&(!/^\d+$/.test(rawValue)||Number(rawValue)<1||Number(rawValue)>500)) continue;
    if(key==='sort'&&!['recent','price-asc','price-desc','popular'].includes(rawValue)) continue;
    if(rawValue.trim()) filter.set(key,rawValue.slice(0,key==='q'?120:key==='value'?80:45));
  }
  const scope=await storeScope();
  const [theme,user,data]=await Promise.all([themeForStore(),account(),api<CatalogPage>('commerce/catalog?'+filter.toString())]);
  const category=data.categories.find(item=>item.slug===filter.get('category'));
  const facet=data.facets.find(item=>item.key===filter.get('facet'));
  const link=(patch:Record<string,string|undefined>)=>{
    const next=new URLSearchParams(filter);
    next.delete('page');
    for(const [key,value] of Object.entries(patch)) value?next.set(key,value):next.delete(key);
    return '/products?'+next.toString();
  };
  const filters=<form className="form-stack" action="/products">
    <label>Từ khóa<input name="q" type="search" maxLength={120} defaultValue={filter.get('q')??''}/></label>
    <label>Danh mục<select name="category" defaultValue={filter.get('category')??''}><option value="">Tất cả danh mục</option>
      {data.categories.map(item=><option key={item.id} value={item.slug}>{item.parentId?'• ':''}{item.name}</option>)}</select></label>
    {!!data.facets.length&&<>
      <label>Thuộc tính<select name="facet" defaultValue={facet?.key??''}><option value="">Tất cả thuộc tính</option>
        {data.facets.map(item=><option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
      <label>Giá trị<input name="value" defaultValue={filter.get('value')??''} maxLength={80} placeholder={facet?.choices.join(', ')||'Nhập thuộc tính cần tìm'}/></label>
    </>}
    <label>Sắp xếp<select name="sort" defaultValue={filter.get('sort')??'recent'}><option value="recent">Mới nhất</option>
      <option value="price-asc">Giá tăng dần</option><option value="price-desc">Giá giảm dần</option><option value="popular">Bán chạy</option></select></label>
    <button className="button" type="submit">Áp dụng bộ lọc</button>
    {filter.size>0&&<a href="/products" className="text-button">Xóa bộ lọc</a>}
  </form>;
  return <StoreFrame brand={scope.brand} theme={theme} user={user}>
    <p className="store-crumb"><a href="/">Trang chủ</a> / Sản phẩm</p>
    <div className="commerce-heading"><div><h1>{category?.name??'Danh mục sản phẩm'}</h1><p>{data.total} sản phẩm{filter.get('q')?' khớp tìm kiếm':''}</p></div>
      <span className="mobile-filter"><Dialog label={<><SlidersHorizontal size={17}/> Bộ lọc</>} title="Lọc sản phẩm" drawer>{filters}</Dialog></span></div>
    <div className="catalog-layout">
      <aside className="catalog-filters"><h2><Search size={17}/> Tìm và lọc</h2>{filters}
        {data.facets.filter(item=>item.choices.length).map(item=><section className="quick-facet" key={item.key}>
          <strong>{item.label}</strong><div className="category-nav">{item.choices.map(value=>
            <a key={value} aria-current={facet?.key===item.key&&filter.get('value')===value?'true':undefined}
              href={link({facet:item.key,value})}>{value}</a>)}</div></section>)}</aside>
      <section aria-label="Kết quả">
        {data.rows.length?<div className="product-grid commerce-product-grid">{data.rows.map(product=><StoreProductCard key={product.id} product={product} cardStyle={theme.cardStyle}/>)}</div>:
          <div className="panel"><h2>Chưa tìm thấy sản phẩm</h2><p>Thử từ khóa khác hoặc bỏ bộ lọc hiện tại.</p><a href="/products" className="text-button">Xem toàn bộ</a></div>}
        {data.pages>1&&<nav className="pager" aria-label="Phân trang">{data.page>1&&<a className="button secondary" href={link({page:String(data.page-1)})}>Trang trước</a>}
          <span>Trang {data.page} / {data.pages}</span>{data.page<data.pages&&<a className="button secondary" href={link({page:String(data.page+1)})}>Trang sau</a>}</nav>}
      </section>
    </div>
  </StoreFrame>;
}
