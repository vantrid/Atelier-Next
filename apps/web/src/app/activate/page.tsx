import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {context} from '@/lib/server';
import {ActivateOwner} from '@/components/saas/activate-owner';

export const metadata:Metadata={title:'Kích hoạt tài khoản chủ shop',robots:{index:false,follow:false},referrer:'no-referrer'};

export default async function ActivatePage() {
  const scope=await context();
  if(scope.realm!=='shop') notFound();
  return <main className="activate-page"><section className="panel saas-section">
    <p className="muted">{scope.brand.name}</p><h1>Thiết lập tài khoản chủ shop</h1>
    <ActivateOwner/>
  </section></main>;
}
