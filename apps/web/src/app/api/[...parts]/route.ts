import { NextRequest, NextResponse } from 'next/server';
import { cookieName, relay, requestAuthority, secureCookies } from '@/lib/server';

export const dynamic = 'force-dynamic';
type Args = { params: Promise<{ parts: string[] }> };
const MAX_BODY = 16 * 1024;
const sessionSettings = () => ({ httpOnly: true, secure: secureCookies(), sameSite: 'strict' as const, path: '/' });
function fail(status: number, code: string, message: string) {
  return NextResponse.json({code,message}, {status,headers:{'Cache-Control':'no-store'}});
}

async function boundedBody(req: NextRequest,limit:number) {
  const reader = req.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = '';
  while (true) {
    const part = await reader.read();
    if (part.done) return body + decoder.decode();
    bytes += part.value.byteLength;
    if (bytes > limit) { await reader.cancel(); return null; }
    body += decoder.decode(part.value,{stream:true});
  }
}

async function handler(req: NextRequest, args: Args) {
  const host = requestAuthority(req.headers);
  if (!host) return fail(404,'HOST_UNKNOWN','Tên miền không hợp lệ.');
  const parts = (await args.params).parts;
  if (parts.length > 6 || parts.some(part => !/^[a-z0-9-]{1,64}$/.test(part))) {
    return fail(404,'NOT_FOUND','Đường dẫn không hợp lệ.');
  }
  const path = parts.join('/');
  let body: string | undefined;
  if (req.method !== 'GET') {
    const scheme = secureCookies() ? 'https://' : 'http://';
    if (req.headers.get('origin') !== scheme + host.originHost) return fail(403,'BAD_ORIGIN','Nguồn yêu cầu không hợp lệ.');
    if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return fail(415,'JSON_REQUIRED','Yêu cầu cần định dạng JSON.');
    }
    const upload=path==='integration/asset'||path==='commerce/manage/media'||/^(?:platform\/)?saas\/support(?:\/[a-f0-9-]{36}\/reply)?$/.test(path);
    const input = await boundedBody(req,upload?1_520_000:MAX_BODY);
    if (input === null) return fail(413,'PAYLOAD_LIMIT','Dữ liệu gửi lên quá lớn.');
    try { JSON.parse(input); }
    catch { return fail(400,'INVALID_JSON','Dữ liệu JSON không hợp lệ.'); }
    body = input;
  }
  try {
    const upstream = await relay(path + req.nextUrl.search,host.originHost,req.cookies.get(cookieName())?.value,req.method,body);
    const heads = new Headers({ 'cache-control': 'no-store' });
    for (const key of ['content-type','x-request-id']) {
      const value = upstream.headers.get(key);
      if (value) heads.set(key,value);
    }
    if(path.endsWith('/csv')&&upstream.ok&&heads.get('content-type')?.startsWith('text/csv'))
      heads.set('content-disposition','attachment; filename="atelier-service.csv"');
    if (req.method === 'POST' && path === 'auth/login' && upstream.ok) {
      const data = await upstream.json();
      const response = NextResponse.json({ account: data.account }, {status:upstream.status,headers:heads});
      response.cookies.set(cookieName(),data.token,{...sessionSettings(),maxAge:data.maxAge});
      return response;
    }
    const response = new NextResponse(upstream.body,{status:upstream.status,headers:heads});
    if (req.method === 'POST' && path === 'auth/logout' && upstream.ok) {
      response.cookies.set(cookieName(),'',{...sessionSettings(),maxAge:0});
    }
    return response;
  } catch {
    return fail(502,'API_UNAVAILABLE','Hệ thống đang bận. Vui lòng thử lại.');
  }
}
export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
