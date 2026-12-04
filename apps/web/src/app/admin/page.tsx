import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { authority, type AuditEvent, type ShopSummary } from '@atelier/contracts';
import { AdminWorkspace } from '@/components/admin-workspace';
import { account, api, context, secureCookies } from '@/lib/server';

export default async function AdminPage() {
  const scope = await context();
  if (scope.realm !== 'platform') notFound();
  const user = await account();
  if (!user || user.role !== 'PLATFORM_ADMIN') redirect('/login');
  const host = authority((await headers()).get('host'))!;
  const port = host.originHost.slice(host.host.length);
  const [shops,audit] = await Promise.all([api<ShopSummary[]>('platform/shops'),api<AuditEvent[]>('platform/audit')]);
  return <AdminWorkspace user={user} shops={shops} audit={audit} scheme={secureCookies()?'https':'http'} port={port}/>;
}
