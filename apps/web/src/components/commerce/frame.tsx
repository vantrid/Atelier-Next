import type { CSSProperties, ReactNode } from 'react';
import { ShoppingBag,Sparkles,UserRound } from 'lucide-react';
import { notFound } from 'next/navigation';
import type { Account,Brand,StoreTheme } from '@atelier/contracts';
import { api,context } from '@/lib/server';
import { Dialog } from './ui';
import { Assistant } from '@/components/ai-ui';

export async function storeScope() {
  const scope=await context();
  if(scope.realm!=='shop') notFound();
  return scope;
}
function inkOn(color:string) {
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'#10130f':'#fff';
}
export async function StoreFrame({brand,theme,user,children,home=false}:{brand:Brand;theme:StoreTheme;user:Account|null;children:ReactNode;home?:boolean}) {
  const {service}=await storeScope();
  const style={'--shop-accent':brand.accent,'--shop-on-accent':inkOn(brand.accent),'--shop-secondary':theme.secondary} as CSSProperties;
  return <div className={'storefront '+brand.theme+' shop-font-'+theme.font} style={style}>
    <a href="#noi-dung-shop" className="skip-link">Đến nội dung cửa hàng</a>
    <header className="store-header"><div className="store-header-inner commerce-header">
      <a href="/" className="store-logo" aria-label={brand.name + ' · Trang chủ'}>
        {theme.logoAsset?<img src={'/api/media/'+theme.logoAsset} alt={brand.logo} width={108} height={36}/>:brand.logo}
      </a>
      <nav aria-label="Điều hướng cửa hàng"><a href="/products">Sản phẩm</a>{home&&<a href="#tu-van">Tư vấn</a>}</nav>
      <div className="shop-links"><a href={user?'/account':'/login'}><UserRound size={18}/><span>{user?'Tài khoản':'Đăng nhập'}</span></a>
        <a href="/cart" aria-label="Giỏ hàng"><ShoppingBag size={18}/><span>Giỏ hàng</span></a></div>
    </div></header>
    <main className="store-main" id="noi-dung-shop" tabIndex={-1}>
      {service&&(!service.salesAllowed||!service.aiAvailable)&&<p className="store-service-banner" role="status">
        {service.maintenance?'Cửa hàng đang bảo trì. ':!service.salesAllowed?'Cửa hàng đang tạm dừng nhận đơn mới. ':''}
        {!service.aiAvailable?'Trợ lý AI đang tạm ngừng. ':''}
        <a href="/account?view=support">Liên hệ hỗ trợ</a></p>}
      {children}</main>
    <footer className="store-footer commerce-footer"><strong>{brand.name}</strong>
      <a href="/products">Danh mục</a><a href="/account?view=support">Hỗ trợ</a>
      {theme.contact&&<span>{theme.contact}</span>}{theme.social&&<a href={theme.social} rel="noreferrer">Mạng xã hội</a>}
      <span>{theme.footer||'Website thử nghiệm'}</span></footer>
  </div>;
}
export async function themeForStore() {return api<StoreTheme>('commerce/theme');}
export function AssistantDrawer({user}:{user:Account|null}) {
  return <Dialog label={<><Sparkles size={17}/> Tư vấn với AI</>} title="Trợ lý mua sắm" drawer>
    <Assistant signedIn={!!user} inPortal/>
  </Dialog>;
}
