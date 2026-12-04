import { redirect } from 'next/navigation';
import type { ShopSettings } from '@atelier/contracts';
import { account,api } from '@/lib/server';
import { StoreFrame,storeScope,themeForStore } from '@/components/commerce/frame';
import { CheckoutPanel } from '@/components/commerce/checkout-ui';

export default async function CheckoutPage() {
  const scope=await storeScope();
  const [user,theme,options]=await Promise.all([account(),themeForStore(),api<ShopSettings>('commerce/settings')]);
  if(!user) redirect('/login?next=/checkout');
  return <StoreFrame brand={scope.brand} user={user} theme={theme}>
    <p className="store-crumb"><a href="/cart">Giỏ hàng</a> / Thanh toán</p><div className="commerce-heading"><h1>Thanh toán</h1></div>
    {user.role==='CUSTOMER'?<CheckoutPanel options={options}/>:<p className="notice">Checkout yêu cầu tài khoản khách mua hàng.</p>}
  </StoreFrame>;
}
