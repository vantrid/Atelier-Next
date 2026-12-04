import { redirect } from 'next/navigation';
import { account } from '@/lib/server';
import { StoreFrame,storeScope,themeForStore } from '@/components/commerce/frame';
import { CartPanel } from '@/components/commerce/checkout-ui';

export default async function CartPage() {
  const scope=await storeScope();
  const [user,theme]=await Promise.all([account(),themeForStore()]);
  if(!user) redirect('/login?next=/cart');
  return <StoreFrame brand={scope.brand} user={user} theme={theme}>
    <p className="store-crumb"><a href="/">Trang chủ</a> / Giỏ hàng</p><div className="commerce-heading"><h1>Giỏ hàng</h1></div>
    {user.role==='CUSTOMER'?<CartPanel/>:<p className="notice">Giỏ hàng thuộc tài khoản khách mua hàng tại cửa hàng.</p>}
  </StoreFrame>;
}
