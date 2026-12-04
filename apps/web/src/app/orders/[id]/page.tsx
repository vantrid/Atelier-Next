import { notFound,redirect } from 'next/navigation';
import { account } from '@/lib/server';
import { StoreFrame,storeScope,themeForStore } from '@/components/commerce/frame';
import { LiveOrder } from '@/components/commerce/order-ui';
import { ShoppingChatLauncher } from '@/components/ai-platform/chat';

export default async function CustomerOrder({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if(!/^[a-f0-9-]{36}$/.test(id)) notFound();
  const scope=await storeScope();
  const [user,theme]=await Promise.all([account(),themeForStore()]);
  if(!user) redirect('/login?next=/orders/'+id);
  return <StoreFrame brand={scope.brand} theme={theme} user={user}>
    <p className="store-crumb"><a href="/account">Tài khoản</a> / Chi tiết đơn</p>
    {user.role==='CUSTOMER'?<><LiveOrder id={id} user={user}/><div className="ai-store-entry">
      <ShoppingChatLauncher signedIn orderId={id}/></div></>:<p className="notice">Vui lòng sử dụng tài khoản khách của đơn hàng.</p>}
  </StoreFrame>;
}
