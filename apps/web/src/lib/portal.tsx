import { notFound, redirect } from 'next/navigation';
import { account, context } from './server';
import { FashionBridge } from '@/components/fashion-bridge';
import { ShopWorkspace } from '@/components/shop-workspace';

export async function shopPortal(role: 'STAFF' | 'OWNER') {
  const scope = await context();
  if (scope.realm !== 'shop') notFound();
  const user = await account();
  if (!user) redirect('/login');
  if (user.role !== role) {
    return <main className="screen-message"><h1>Khu vực giới hạn truy cập</h1><p>Vui lòng mở khu vực phù hợp với vai trò tài khoản.</p><a className="button secondary" href="/account">Về tài khoản</a></main>;
  }
  if(process.env.ATELIER_LAB_TENANT&&scope.host==='shop-lab.localhost')return <main><h1 style={{padding:"24px",textAlign:"center"}}>Cửa hàng mẫu · {role==='OWNER'?'Chủ cửa hàng':'Nhân viên'}</h1><FashionBridge role={role}/></main>;
  return <ShopWorkspace user={user} brand={scope.brand} service={scope.service}/>;
}
