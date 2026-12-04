import { redirect,notFound } from 'next/navigation';
import { account } from '@/lib/server';
import { StoreFrame,storeScope,themeForStore } from '@/components/commerce/frame';
import { CustomerAccount } from '@/components/commerce/account-ui';
import { SignOut } from '@/components/login-form';

export default async function AccountPage({searchParams}:{searchParams:Promise<{view?:string;order?:string}>}) {
  const scope=await storeScope();
  const [user,theme,query]=await Promise.all([account(),themeForStore(),searchParams]);
  if(!user) redirect('/login?next=/account');
  if(user.role==='PLATFORM_ADMIN') notFound();
  return <StoreFrame brand={scope.brand} theme={theme} user={user}>
    {user.role==='CUSTOMER'?<CustomerAccount user={user} view={query.view} orderId={/^[a-f0-9-]{36}$/.test(query.order??'')?query.order:undefined}/>:
      <section className="panel form-stack"><div className="row-between"><div><h1>Tài khoản</h1><p>{user.name} · {user.email}</p></div><SignOut/></div>
        <div><a className="button" href={user.role==='OWNER'?'/owner':'/staff'}>{user.role==='OWNER'?'Khu vực chủ cửa hàng':'Khu vực nhân viên'}</a></div>
      </section>}
  </StoreFrame>;
}
