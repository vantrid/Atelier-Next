import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import type { AuditEvent, ShopSummary } from '@atelier/contracts';
import { missing } from './errors.js';
import { serviceAccess } from './saas/service.js';

export type Tx = PoolClient;
export type Scope = { host: string; realm: 'platform' } | { host: string; realm: 'shop'; id: string; industry: ShopSummary['industry'] };

@Injectable()
export class Database implements OnModuleDestroy {
  readonly pool: Pool;
  constructor() {
    if (!process.env.ATELIER_DATABASE_URL) throw new Error('ATELIER_DATABASE_URL is required.');
    this.pool = new Pool({
      connectionString: process.env.ATELIER_DATABASE_URL, max: 12,
      connectionTimeoutMillis: 5000, statement_timeout: 7000, idle_in_transaction_session_timeout: 10000,
    });
    this.pool.on('error', () => console.error(JSON.stringify({ event: 'db.pool_error' })));
  }

  async assertRuntimeRole() {
    const role = await one<{ allowed: boolean }>(this.pool,
      `SELECT current_user='atelier_app' AND NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)
       AND NOT pg_has_role(current_user,(SELECT relowner FROM pg_class WHERE oid='public.shops'::regclass),'MEMBER')
       AS allowed FROM pg_roles WHERE rolname=current_user`);
    if (!role?.allowed) throw new Error('The database connection must use the restricted atelier_app role.');
  }

  async transaction<T>(fn: (db: Tx) => Promise<T>): Promise<T> {
    const db = await this.pool.connect();
    try {
      await db.query('BEGIN');
      try {
        const result = await fn(db);
        await db.query('COMMIT');
        return result;
      } catch (error) {
        await db.query('ROLLBACK');
        throw error;
      }
    } finally { db.release(); }
  }

  inShop<T>(id: string, fn: (db: Tx, limit: number) => Promise<T>) {
    return this.transaction(async db => {
      const row = await one<{ aiLimit: number }>(db,
        'SELECT ai_limit AS "aiLimit" FROM shops WHERE id=$1 AND status=\'ACTIVE\' FOR SHARE', [id]);
      if (!row) throw missing();
      await bindTenant(db, id);
      const service = await serviceAccess(db);
      return fn(db, Math.min(row.aiLimit,service.aiUnits??row.aiLimit));
    });
  }

  async onModuleDestroy() { await this.pool.end(); }
}

export async function bindTenant(db: Tx, id: string) {
  await db.query("SELECT set_config('atelier.tenant_id',$1,true)", [id]);
}
export async function one<T extends QueryResultRow>(db: Tx | Pool, sql: string, values: unknown[] = []) {
  return (await db.query<T>(sql, values)).rows[0];
}
export function audit(
  db: Tx, actor: string | null, id: string, event: string, requestId: string, realm: 'shop' | 'platform' = 'shop',
) {
  if (realm === 'platform') {
    return db.query('INSERT INTO platform_audit(actor_id, entity_id, event, request_id) VALUES ($1,$2,$3,$4)',
      [actor,id,event,requestId]);
  }
  return db.query('INSERT INTO tenant_audit(tenant_id, actor_id, entity_id, event, request_id) VALUES (current_tenant(),$1,$2,$3,$4)',
    [actor,id,event,requestId]);
}
export async function recentAudit(db: Tx | Pool, realm: 'shop' | 'platform') {
  const columns = 'id, event, entity_id AS "entityId", created_at AS "createdAt", actor_id AS "actorId"';
  const table = realm === 'platform' ? 'platform_audit' : 'tenant_audit';
  return (await db.query<AuditEvent>('SELECT ' + columns + ' FROM ' + table + ' ORDER BY created_at DESC LIMIT 30')).rows;
}
