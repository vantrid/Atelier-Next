import 'server-only';
import {createHash,timingSafeEqual} from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { authority, type Account, type Context } from '@atelier/contracts';

export function cookieName() {
  return process.env.ATELIER_MODE === 'local' ? 'atelier_session' : '__Host-atelier_session';
}
export function secureCookies() { return process.env.ATELIER_MODE !== 'local'; }
export function apiOrigin() { return process.env.ATELIER_API_URL || 'http://127.0.0.1:4310'; }
export function requestAuthority(source:Pick<Headers,'get'>) {
  const mode=process.env.ATELIER_MODE;
  if(mode!=='local'&&mode!=='staging'&&mode!=='production') return null;
  if(mode!=='local') {
    const expected=process.env.ATELIER_INGRESS_SECRET;
    const supplied=source.get('x-atelier-ingress-key');
    if(!expected||expected.length<32||!supplied||
      !timingSafeEqual(createHash('sha256').update(expected).digest(),createHash('sha256').update(supplied).digest()))
      return null;
  }
  const parsed=authority(source.get('host'));
  if(mode==='production'&&(!parsed||!(process.env.ATELIER_CONFIRMED_HOSTS??'').split(/[\s,]+/).includes(parsed.host))) return null;
  return parsed;
}

export async function relay(path: string, host: string, token?: string, method = 'GET', body?: string) {
  const edge = process.env.ATELIER_EDGE_SECRET;
  if (!edge || edge.length < 32) throw new Error('Thiếu cấu hình kết nối API.');
  const requestHeaders: Record<string,string> = { 'x-atelier-host': host, 'x-atelier-edge-key': edge };
  if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) requestHeaders.authorization = 'Bearer ' + token;
  if (body !== undefined) requestHeaders['content-type'] = 'application/json';
  return fetch(apiOrigin() + '/v1/' + path, {
    method, headers: requestHeaders, body, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(9000),
  });
}

export async function api<T>(path: string): Promise<T> {
  const host = requestAuthority(await headers());
  if (!host) notFound();
  const token = (await cookies()).get(cookieName())?.value;
  const reply = await relay(path,host.originHost,token);
  if (reply.status === 404) notFound();
  if (!reply.ok) throw new Error('API không trả dữ liệu cho ' + path.split('?')[0] + '.');
  return reply.json() as Promise<T>;
}

export const context = cache(() => api<Context>('context'));
export const account = cache(() => api<{ account: Account | null }>('auth/me').then(data => data.account));
