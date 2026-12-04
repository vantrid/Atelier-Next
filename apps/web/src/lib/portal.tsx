import { notFound, redirect } from 'next/navigation';
import { account, context } from './server';
import { ShopWorkspace } from '@/components/shop-workspace';

export async function shopPortal(role: 'STAFF' | 'OWNER') {
  const scope = await context();
  if (scope.realm !== 'shop') notFound();
  const user = await account();
  if (!user) redirect('/login');
  if (user.role !== role) {
    return <main className="screen-message"><h1>Khu vực giới hạn truy cập</h1><p>Vui lòng mở khu vực phù hợp với vai trò tài khoản.</p><a className="button secondary" href="/account">Về tài khoản</a></main>;
  }
  return <ShopWorkspace user={user} brand={scope.brand} service={scope.service}/>;
}
