import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { authority, PERMISSIONS, type Account, type Permission } from '@atelier/contracts';
import type { Request } from 'express';
import { Database, type Scope, type Tx, one, audit } from './db.js';
import { Failure, denied, missing, unauthenticated } from './errors.js';

type Credentials = Account & { passwordHash: string };
const SESSION_SECONDS = 8 * 60 * 60;
const FAKE_HASH = 'scrypt-v1:' + '0'.repeat(32) + ':' + '0'.repeat(128);

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}
export function digest(value: string) { return createHash('sha256').update(value).digest('hex'); }
export function equalSecret(a: string, b: string) {
  return timingSafeEqual(Buffer.from(digest(a), 'hex'), Buffer.from(digest(b), 'hex'));
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return 'scrypt-v1:' + salt.toString('hex') + ':' + (await derive(password, salt)).toString('hex');
}
async function verifyPassword(password: string, encoded: string) {
  const [, salt, hash] = encoded.split(':');
  if (!/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(hash)) return false;
  return timingSafeEqual(await derive(password, Buffer.from(salt, 'hex')), Buffer.from(hash, 'hex'));
}
export function sessionDigest(req: Request) {
  const raw = req.get('authorization');
  if (!raw || !/^Bearer [A-Za-z0-9_-]{43}$/.test(raw)) return null;
  return digest(raw.slice(7));
}
export function requestId(req: Request) { return req.res?.locals.requestId as string; }
export function can(account: Account, permission: Permission) {
  return account.role === 'OWNER'
    || (account.role === 'STAFF' && account.grants.includes(permission))
    || (account.role === 'CUSTOMER' && permission === 'AI_RUN');
}
export function must(account: Account | null, permission: Permission | 'OWNER' | 'PLATFORM_ADMIN') {
  if (!account) throw unauthenticated();
  const allowed = permission === 'OWNER' || permission === 'PLATFORM_ADMIN'
    ? account.role === permission : can(account, permission);
  if (!allowed) throw denied();
  return account;
}

const shopAccount = 'u.id, u.name, u.email, u.role, u.grants';
const platformAccount = "u.id, u.name, u.email, 'PLATFORM_ADMIN' AS role, ARRAY[]::text[] AS grants";

@Injectable()
export class Access {
  private readonly loginBuckets = new Map<string, number>();
  private window = 0;
  constructor(readonly db: Database) {}

  async scope(req: Request): Promise<Scope> {
    const supplied = req.get('x-atelier-edge-key');
    const expected = process.env.ATELIER_EDGE_SECRET;
    if (!expected || expected.length < 32 || !supplied || !equalSecret(supplied, expected)) throw denied();
    const target = authority(req.get('x-atelier-host'));
    if (!target) throw missing();
    const host = target.host;
    if(process.env.ATELIER_MODE==='production'&&!(process.env.ATELIER_CONFIRMED_HOSTS??'').split(/[\s,]+/).includes(host)) throw missing();
    const platform = authority(process.env.ATELIER_PLATFORM_HOST || 'atelier.localhost')?.host;
    if (host === platform) return { host, realm: 'platform' };
    const shop = await one<{ id: string; industry: Extract<Scope, {realm: 'shop'}>['industry']; verification: string }>(
      this.db.pool,
      `SELECT s.id, s.industry, d.verification FROM shops s JOIN domains d ON d.tenant_id=s.id
       WHERE d.host=$1 AND d.revoked_at IS NULL AND s.status='ACTIVE'
         AND (d.verification<>'VERIFIED' OR d.verified_until>clock_timestamp())`, [host]);
    if (!shop || (shop.verification !== 'VERIFIED'
      && !(shop.verification === 'LOCAL' && host.endsWith('.localhost') && ['local','staging'].includes(process.env.ATELIER_MODE??'')))) throw missing();
    return { host, realm: 'shop', id: shop.id, industry: shop.industry };
  }

  async shop<T>(req: Request, fn: (db: Tx, scope: Extract<Scope, {realm: 'shop'}>, limit: number) => Promise<T>) {
    const scope = await this.scope(req);
    if (scope.realm !== 'shop') throw missing();
    return this.db.inShop(scope.id, (db, limit) => fn(db, scope, limit));
  }

  async platform<T>(req: Request, fn: (db: Tx, account: Account) => Promise<T>) {
    const scope = await this.scope(req);
    if (scope.realm !== 'platform') throw missing();
    return this.db.transaction(async db => fn(db, must(await this.account(db, req, scope), 'PLATFORM_ADMIN')));
  }

  async account(db: Tx, req: Request, scope: Scope): Promise<Account | null> {
    const hashed = sessionDigest(req);
    if (!hashed) return null;
    if (scope.realm === 'platform') {
      return await one<Account>(db,
        `SELECT ${platformAccount} FROM platform_sessions s JOIN platform_users u ON u.id=s.user_id
         WHERE s.digest=$1 AND s.host=$2 AND s.expires_at>now() AND u.active`, [hashed,scope.host]) ?? null;
    }
    const found = await one<Account>(db,
      `SELECT ${shopAccount} FROM shop_sessions s JOIN shop_users u ON u.tenant_id=s.tenant_id AND u.id=s.user_id
       WHERE s.digest=$1 AND s.host=$2 AND s.expires_at>now() AND u.active FOR SHARE OF u`, [hashed,scope.host]);
    if (found?.role === 'OWNER') found.grants = [...PERMISSIONS];
    return found ?? null;
  }

  private throttle(host: string, email: string) {
    const minute = Math.floor(Date.now() / 60_000);
    if (minute !== this.window) { this.window = minute; this.loginBuckets.clear(); }
    const key = host + ':' + digest(email);
    const times = this.loginBuckets.get(key) ?? 0;
    const all = this.loginBuckets.get(host) ?? 0;
    if (times >= 10 || all >= 80 || this.loginBuckets.size >= 10000) {
      throw new Failure(429, 'LOGIN_LIMIT', 'Bạn đã thử đăng nhập nhiều lần. Vui lòng đợi một phút.');
    }
    this.loginBuckets.set(key, times + 1);
    this.loginBuckets.set(host, all + 1);
  }

  async login(req: Request, email: string, password: string) {
    const scope = await this.scope(req);
    this.throttle(scope.host, email);
    const handler = async (db: Tx) => {
      const isShop = scope.realm === 'shop';
      const table = isShop ? 'shop_users' : 'platform_users';
      const columns = isShop ? shopAccount : platformAccount;
      const row = await one<Credentials>(db,
        'SELECT ' + columns + ', password_hash AS "passwordHash" FROM ' + table + ' u WHERE email=$1 AND active'
          + (isShop ? ' FOR SHARE' : ''), [email]);
      const valid = await verifyPassword(password, row?.passwordHash ?? FAKE_HASH);
      if (!row || !valid) throw new Failure(401, 'BAD_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
      const token = randomBytes(32).toString('base64url');
      const values = [digest(token), row.id, scope.host, SESSION_SECONDS];
      if (isShop) {
        await db.query(
          "INSERT INTO shop_sessions(tenant_id,digest,user_id,host,expires_at) VALUES (current_tenant(),$1,$2,$3,now()+$4*interval '1 second')", values);
      } else {
        await db.query(
          "INSERT INTO platform_sessions(digest,user_id,host,expires_at) VALUES ($1,$2,$3,now()+$4*interval '1 second')", values);
      }
      await audit(db, row.id, row.id, 'session.signed_in', requestId(req), scope.realm);
      const { id, name, role } = row;
      return { account: { id, name, email, role, grants: role === 'OWNER' ? [...PERMISSIONS] : row.grants }, token, maxAge: SESSION_SECONDS };
    };
    return scope.realm === 'shop' ? this.db.inShop(scope.id, handler) : this.db.transaction(handler);
  }

  async register(req: Request, input: { name: string; email: string; password: string }) {
    return this.shop(req, async db => {
      this.throttle(authority(req.get('x-atelier-host'))!.host, input.email);
      const hash = await hashPassword(input.password);
      const created = await one<{ id: string }>(db,
        "INSERT INTO shop_users(tenant_id,role,name,email,password_hash) VALUES (current_tenant(),'CUSTOMER',$1,$2,$3) RETURNING id",
        [input.name,input.email,hash]);
      await audit(db, created!.id, created!.id, 'customer.registered', requestId(req));
      return { registered: true };
    });
  }

  async logout(req: Request) {
    const scope = await this.scope(req);
    const hashed = sessionDigest(req);
    if (!hashed) return { signedOut: true };
    const revoke = async (db: Tx) => {
      const table = scope.realm === 'shop' ? 'shop_sessions' : 'platform_sessions';
      const row = await one<{ userId: string }>(db, 'DELETE FROM ' + table +
        ' WHERE digest=$1 AND host=$2 RETURNING user_id AS "userId"', [hashed,scope.host]);
      if (row) await audit(db, row.userId, row.userId, 'session.signed_out', requestId(req), scope.realm);
    };
    if (scope.realm === 'shop') await this.db.inShop(scope.id, revoke);
    else await this.db.transaction(revoke);
    return { signedOut: true };
  }
}
