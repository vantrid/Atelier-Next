import { apiOrigin } from '@/lib/server';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const health = await fetch(apiOrigin() + '/health',{cache:'no-store',signal:AbortSignal.timeout(1800)});
    if (health.ok) return Response.json({status:'ready'});
  } catch { /* Web is running, upstream is still starting. */ }
  return Response.json({status:'starting'},{status:503});
}
