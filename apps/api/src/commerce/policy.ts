import type { Industry, PlatformSignals, ShopSettings, StoreTheme } from '@atelier/contracts';
import { randomUUID } from 'node:crypto';
import { audit, one, type Tx } from '../db.js';
import { conflict, missing } from '../errors.js';
import { CURRENT_PERIOD } from '../ai-gateway.js';
import { requireCatalogAssets } from './media.js';

type EventName = 'ProductCreated' | 'ProductApproved' | 'InventoryReceived' | 'InventoryLow'
  | 'OrderCreated' | 'PaymentSucceeded' | 'PaymentFailed' | 'ShipmentDelayed' | 'ShipmentFailed' | 'OrderCompleted'
  | 'ReturnRequested' | 'ReturnCompleted';

export function event(db:Tx,name:EventName,entityId:string,key:string,payload:Record<string,unknown>) {
  return db.query(
    `INSERT INTO domain_outbox(tenant_id,name,entity_id,dedupe_key,payload) VALUES(current_tenant(),$1,$2,$3,$4)
     ON CONFLICT (tenant_id,name,dedupe_key) DO NOTHING`,[name,entityId,key,JSON.stringify({version:1,...payload})]);
}

const DEFAULT_THEME: Omit<StoreTheme,'version'|'logoAsset'> = {
  secondary:'#e9ebdf',font:'editorial',cardStyle:'image',featured:[],about:'',footer:'',
  contact:'',social:'',policy:'',returnDays:7,returnRules:[],refundFreight:false,
};

export async function theme(db:Tx,industry:Industry):Promise<StoreTheme> {
  const row = await one<{ config:Omit<StoreTheme,'version'|'logoAsset'>; version:number; logoAsset:string|null }>(
    db,'SELECT config,version,logo_asset AS "logoAsset" FROM shop_themes');
  const defaults = industry === 'homeware' ? {...DEFAULT_THEME,font:'modern' as const,cardStyle:'specs' as const,secondary:'#e6eef5'}
    : industry === 'beauty' ? {...DEFAULT_THEME,secondary:'#f1e1de'} : DEFAULT_THEME;
  return {...defaults,...row?.config,version:row?.version ?? 0,logoAsset:row?.logoAsset ?? null};
}
export async function writeTheme(db:Tx,industry:Industry,input:StoreTheme) {
  const {version,logoAsset,...content} = input;
  await requireCatalogAssets(db,[logoAsset]);
  const ids = input.returnRules.map(rule=>rule.categoryId);
  const valid = await db.query('SELECT id FROM categories WHERE id=ANY($1::uuid[])',[ids]);
  if (valid.rowCount!==ids.length) throw missing();
  const result = await db.query(
    `UPDATE shop_themes SET config=$1,logo_asset=$2,version=version+1,updated_at=now() WHERE version=$3`,
    [JSON.stringify(content),logoAsset,version]);
  if (!result.rowCount) throw conflict('Cấu hình đã thay đổi. Tải lại trước khi áp dụng.');
  return theme(db,industry);
}

export const SETTINGS_VIEW = `cod, online_mock AS "onlineMock", manual_shipping AS "manualShipping",
  ghn_mock AS "ghnMock", manual_fee AS "manualFee", ghn_fee AS "ghnFee", 'MOCK_LOCAL' AS mode`;
type Merchant = {merchant:string;secret:string};
export async function settings(db:Tx,lock=false) {
  const row = await one<ShopSettings>(db,'SELECT '+SETTINGS_VIEW+' FROM commerce_settings'+(lock?' FOR SHARE':''));
  if (!row) throw missing();
  return row;
}
export async function merchant(db:Tx) {
  const row = await one<Merchant>(db,'SELECT merchant_code AS merchant,merchant_secret AS secret FROM commerce_settings');
  if (!row) throw missing();
  return row;
}
export async function writeSettings(db:Tx,input:Omit<ShopSettings,'mode'>) {
  if(process.env.ATELIER_MODE==='production'&&(input.onlineMock||input.ghnMock))
    throw conflict('Phương thức mô phỏng chỉ được dùng trong môi trường kiểm thử.');
  await db.query(
    `UPDATE commerce_settings SET cod=$1,online_mock=$2,manual_shipping=$3,ghn_mock=$4,manual_fee=$5,ghn_fee=$6`,
    [input.cod,input.onlineMock,input.manualShipping,input.ghnMock,input.manualFee,input.ghnFee]);
  return settings(db);
}
export async function initializeShopCommerce(db:Tx) {
  await db.query('INSERT INTO commerce_settings(tenant_id) VALUES(current_tenant()) ON CONFLICT DO NOTHING');
  await db.query('INSERT INTO shop_themes(tenant_id) VALUES(current_tenant()) ON CONFLICT DO NOTHING');
}

export async function observe(db:Tx) {
  const fresh = await one<{ fresh:boolean }>(db,
    "SELECT observed_at>now()-interval '5 seconds' AS fresh FROM platform_signals WHERE tenant_id=current_tenant()");
  if (fresh?.fresh) return;
  await db.query(
    `INSERT INTO platform_signals(tenant_id,queued,running,failures,used)
     SELECT current_tenant(),count(*) FILTER(WHERE status='QUEUED'),count(*) FILTER(WHERE status='RUNNING'),
       count(*) FILTER(WHERE error_code IS NOT NULL AND created_at>=now()-interval '24 hours'),
       coalesce((SELECT used_units FROM quota_periods WHERE period_start=${CURRENT_PERIOD}),0) FROM ai_jobs
     ON CONFLICT(tenant_id) DO UPDATE SET queued=excluded.queued,running=excluded.running,failures=excluded.failures,
       used=excluded.used,observed_at=now()`);
}
export async function platformSignals(db:Tx):Promise<PlatformSignals> {
  const row = await one<PlatformSignals>(db,
    `SELECT coalesce(sum(queued),0)::int AS queued,coalesce(sum(running),0)::int AS running,
       coalesce(sum(failures),0)::int AS exceptions,coalesce(sum(used),0)::float8 AS used,
       max(observed_at) AS "lastSeen",count(*)::int AS shops FROM platform_signals
     WHERE observed_at>=now()-interval '2 minutes'`);
  return row!;
}
export function operated(db:Tx,subject:string,action:string,actor:string|null,trace?:string) {
  return audit(db,actor,subject,action,trace ?? randomUUID());
}
