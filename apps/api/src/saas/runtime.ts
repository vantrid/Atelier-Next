import {authority} from '@atelier/contracts';
import {bindTenant,one,type Database} from '../db.js';

function configuredSecret(value:string|undefined) {
  return !!value&&value.length>=32&&new Set(value).size>=14&&!/^(change|default|example|your|demo|test)[-_ ]/i.test(value);
}
function confirmedHosts(env:NodeJS.ProcessEnv) {
  return (env.ATELIER_CONFIRMED_HOSTS??'').split(/[\s,]+/).filter(Boolean);
}
export function assertProductionEnvironment(env:NodeJS.ProcessEnv=process.env) {
  if(!['local','staging','production'].includes(env.ATELIER_MODE??'')) throw new Error('RUNTIME_MODE_REQUIRED');
  if(env.ATELIER_MODE!=='production') return;
  const host=authority(env.ATELIER_PLATFORM_HOST)?.host;
  let databasePassword='';
  try {
    const url=new URL(env.ATELIER_DATABASE_URL??'');
    if(!['postgresql:','postgres:'].includes(url.protocol)||decodeURIComponent(url.username)!=='atelier_app'||!url.pathname.slice(1))
      throw new Error('Invalid runtime connection');
    databasePassword=decodeURIComponent(url.password);
  }
  catch {throw new Error('PRODUCTION_DATABASE_INVALID');}
  if(!host?.includes('.')||/\.(localhost|local|test|example|invalid)$/.test(host)||/^\d+[.\d]+$/.test(host))
    throw new Error('PRODUCTION_DOMAIN_REQUIRED');
  if(!configuredSecret(env.ATELIER_EDGE_SECRET)||!configuredSecret(env.ATELIER_INGRESS_SECRET)||
    env.ATELIER_EDGE_SECRET===env.ATELIER_INGRESS_SECRET||databasePassword.length<18)
    throw new Error('PRODUCTION_SECRET_REQUIRED');
  if(env.ATELIER_AI_EGRESS!=='disabled'||env.ATELIER_ENABLE_MOCKS!=='0'||env.ATELIER_GROQ_LIVE==='1')
    throw new Error('PRODUCTION_ADAPTERS_UNAPPROVED');
  const allowed=confirmedHosts(env);
  if(allowed.length===0||!allowed.includes(host)||new Set(allowed).size!==allowed.length||allowed.some(name=>
    authority(name)?.host!==name||!name.includes('.')||/\.(localhost|local|test|example|invalid)$/.test(name)||/^\d+[.\d]+$/.test(name)))
    throw new Error('PRODUCTION_INGRESS_HOSTS_REQUIRED');
  if(env.NODE_ENV==='development'||env.ATELIER_DEBUG==='1') throw new Error('PRODUCTION_DEBUG_DISABLED');
}
export async function assertProductionDatabase(database:Database) {
  if(process.env.ATELIER_MODE!=='production') return;
  await database.transaction(async db=>{
    const names=['orders','shop_users','ai_conversations','shop_media','saas_websites','saas_statements','saas_service_payments',
      'order_payments','settlement_operations','refunds','shipments'];
    const status=await one<{safe:boolean}>(db,`SELECT count(*)=$2 AND bool_and(relrowsecurity AND relforcerowsecurity) AS safe
      FROM pg_class WHERE relnamespace='public'::regnamespace AND relname=ANY($1)`,[names,names.length]);
    if(!status?.safe) throw new Error('PRODUCTION_RLS_REQUIRED');
    if(await one(db,"SELECT 1 FROM platform_users WHERE active AND email ~* '\\.(test|localhost)$' LIMIT 1"))
      throw new Error('PRODUCTION_DEMO_ACCOUNT');
    const shops=(await db.query<{id:string}>('SELECT id FROM shops')).rows;
    for(const {id} of shops) {
      await bindTenant(db,id);
      if(await one(db,"SELECT 1 FROM shop_users WHERE active AND email ~* '\\.(test|localhost)$' LIMIT 1"))
        throw new Error('PRODUCTION_DEMO_ACCOUNT');
      if(await one(db,"SELECT 1 FROM commerce_settings WHERE online_mock OR ghn_mock")||
        await one(db,"SELECT 1 FROM ai_facebook_pages WHERE enabled"))
        throw new Error('PRODUCTION_ADAPTERS_UNAPPROVED');
    }
    const platform=authority(process.env.ATELIER_PLATFORM_HOST)?.host;
    const custom=confirmedHosts(process.env).filter(host=>host!==platform);
    const verified=await one<{count:number}>(db,`SELECT count(*)::int AS count FROM domains d
      JOIN shops s ON s.id=d.tenant_id AND s.status='ACTIVE' WHERE d.host=ANY($1::text[])
        AND d.kind='CUSTOM' AND d.verification='VERIFIED' AND d.dns_result='MATCH' AND d.revoked_at IS NULL
        AND d.verified_until>clock_timestamp()`,[custom]);
    if(verified?.count!==custom.length) throw new Error('PRODUCTION_UNVERIFIED_DOMAIN');
  });
}
