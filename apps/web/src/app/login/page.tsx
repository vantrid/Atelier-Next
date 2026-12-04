import { account, context } from '@/lib/server';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/login-form';
import { Layers3, ShieldCheck } from 'lucide-react';

export default async function LoginPage({searchParams}:{searchParams:Promise<{next?:string}>}) {
  const [scope, viewer] = await Promise.all([context(),account()]);
  if (viewer) redirect(viewer.role === 'PLATFORM_ADMIN' ? '/admin' : viewer.role === 'OWNER' ? '/owner'
    : viewer.role === 'STAFF' ? '/staff' : '/account');
  const isShop = scope.realm === 'shop';
  const next=(await searchParams).next;
  const onward=typeof next==='string'&&/^\/(cart|checkout|account|(?:products|orders)\/[a-f0-9-]{36})$/.test(next)?next:undefined;
  return <main className="login-layout">
    <section className="login-art" style={isShop && scope.brand.heroAsset ? {backgroundImage:'linear-gradient(0deg,#151b16d9,transparent 70%),url(/api/media/' + scope.brand.heroAsset + ')'} : undefined}>
      <div className="login-art-brand"><span className="workspace-mark"><Layers3 size={21} /></span>{isShop ? scope.brand.name : 'Atelier AI Commerce'}</div>
      <div className="login-art-copy"><p>{isShop ? scope.brand.eyebrow : 'QUẢN TRỊ NỀN TẢNG'}</p><h2>{isShop ? scope.brand.headline : 'Quản lý các cửa hàng của bạn'}</h2></div>
    </section>
    <section className="login-panel">
      <a className="subtle-link" href="/">Trang chủ</a>
      <div className="login-form"><span className="icon-square"><ShieldCheck size={21} /></span><h1>Đăng nhập</h1>
        <p>{isShop ? 'Tài khoản tại ' + scope.brand.name : 'Dành cho quản trị viên nền tảng.'}</p>
        <LoginForm registration={isShop} onward={onward}/>
      </div>
    </section>
  </main>;
}
