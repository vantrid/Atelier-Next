import { searchCatalog } from './catalog.js';
import type { Tx } from './db.js';
import { allowanceForDay } from './ai-platform/usage-limits.js';

export const GATEWAY_MODE = 'MOCK';
export const CURRENT_PERIOD = "date_trunc('month',timezone('UTC',now()))::date";

export async function adviseCatalog(db: Tx, jobId: string, query: string, limit: number) {
  const units = 24 + Math.ceil(Buffer.byteLength(query, 'utf8') / 4);
  await db.query(
    'INSERT INTO quota_periods(tenant_id,period_start) VALUES(current_tenant(),' + CURRENT_PERIOD + ') ON CONFLICT DO NOTHING');
  await db.query('SELECT 1 FROM quota_periods WHERE period_start=' + CURRENT_PERIOD + ' FOR UPDATE');
  if (!await allowanceForDay(db,'SHOPPING',units)) return { failure: 'QUOTA_EXCEEDED' } as const;
  const reservation = await db.query(
    'UPDATE quota_periods SET used_units=used_units+$1 WHERE period_start=' + CURRENT_PERIOD + ' AND used_units+reserved_units+$1<=$2',
    [units,limit]);
  if (!reservation.rowCount) return { failure: 'QUOTA_EXCEEDED' } as const;
  const items = await searchCatalog(db,query);
  await db.query(
    'INSERT INTO ai_usage(tenant_id,job_id,period_start,mode,units) VALUES(current_tenant(),$1,' + CURRENT_PERIOD + ',$2,$3)',
    [jobId,GATEWAY_MODE,units]);
  if (!items.length) return { failure: 'NO_CATALOG_RESULT' } as const;
  return { items };
}
