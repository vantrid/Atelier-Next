import {randomBytes,randomUUID} from 'node:crypto';
import {Resolver} from 'node:dns/promises';
import {domainToASCII} from 'node:url';
import {authority,type DomainChallenge,type DomainView,type Input,type domainActionInput} from '@atelier/contracts';
import {digest,equalSecret} from '../auth.js';
import {audit,bindTenant,one,type Database,type Tx} from '../db.js';
import {conflict,Failure,missing} from '../errors.js';
import {requireFeature} from './service.js';

const DOMAIN_FIELDS=`d.registry_id AS id,d.tenant_id AS "tenantId",s.name AS shop,d.host,d.kind,d.primary_host AS primary,d.version,
  d.verification,d.revoked_at IS NOT NULL AS revoked,d.dns_result AS "dnsResult",d.checked_at AS "checkedAt",
  d.challenge_expires_at AS "expiresAt",d.verified_until AS "verifiedUntil"`;
type DomainRow=Omit<DomainView,'tls'|'tlsExpiresAt'>;
const DOMAIN_FROM=' FROM domains d JOIN shops s ON s.id=d.tenant_id ';
function tlsState(row:DomainRow):DomainView {
  if(row.verification==='VERIFIED'&&new Date(row.verifiedUntil??0).getTime()<=Date.now())
    row={...row,verification:'PENDING',dnsResult:'EXPIRED'};
  const stagingHosts=process.env.ATELIER_STAGING_TLS_HOSTS?.split(',')??[];
  const expiry=process.env.ATELIER_STAGING_TLS_EXPIRES;
  if(expiry&&Date.parse(expiry)>Date.now()&&stagingHosts.includes(row.host)&&!row.revoked&&row.verification!=='PENDING')
    return {...row,tls:'STAGING',tlsExpiresAt:expiry};
  return {...row,tls:row.kind==='LOCAL'?'LOCAL_ONLY':'UNCHECKED',tlsExpiresAt:null};
}
export function normalizeDomain(value:string) {
  const raw=value.trim();
  const host=raw&&!/[\s:/@#?\\%]/u.test(raw)?domainToASCII(raw):'';
  const parsed=authority(host);
  const suffix=parsed?.host.split('.').at(-1);
  if(!parsed||!parsed.host.includes('.')||!suffix||/^\d+$/.test(suffix)||['localhost','local','invalid','onion'].includes(suffix)||
    parsed.host===authority(process.env.ATELIER_PLATFORM_HOST||'atelier.localhost')?.host)
    throw new Failure(400,'DOMAIN_INVALID','Nhập tên miền đầy đủ, ví dụ shop.example. Bỏ giao thức, đường dẫn và cổng.');
  return parsed.host;
}
export async function domains(db:Tx,tenant?:string) {
  const rows=(await db.query<DomainRow>('SELECT '+DOMAIN_FIELDS+DOMAIN_FROM+
    'WHERE ($1::uuid IS NULL OR d.tenant_id=$1) ORDER BY s.name,d.primary_host DESC,d.host LIMIT 250',[tenant??null])).rows;
  return rows.map(tlsState);
}
async function byId(db:Tx,id:string,lock=false) {
  return one<DomainRow&{hash:string|null}>(db,'SELECT '+DOMAIN_FIELDS+',d.challenge_hash AS hash'+DOMAIN_FROM+
    'WHERE d.registry_id=$1'+(lock?' FOR UPDATE OF d':''),[id]);
}
async function issueChallenge(db:Tx,id:string,host:string):Promise<DomainChallenge> {
  const value='atelier-verification='+randomBytes(24).toString('base64url');
  const {expiresAt}=(await one<{expiresAt:Date}>(db,
    `UPDATE domains SET challenge_hash=$2,challenge_expires_at=now()+interval '48 hours',version=version+1,
      verification='PENDING',dns_result=NULL,revoked_at=NULL,verified_until=NULL WHERE registry_id=$1
      RETURNING challenge_expires_at AS "expiresAt"`,[id,digest(value)]))!;
  return {name:'_atelier-verification.'+host,value,expiresAt:expiresAt.toISOString()};
}
export async function attachDomain(db:Tx,tenant:string,hostInput:string,actor:string,trace:string) {
  const host=normalizeDomain(hostInput);
  if(!await one(db,'SELECT id FROM shops WHERE id=$1 FOR UPDATE',[tenant])) throw missing();
  await bindTenant(db,tenant);
  await requireFeature(db,'customDomain');
  const inserted=await one<{id:string}>(db,`INSERT INTO domains(host,tenant_id,kind,primary_host,verification)
    VALUES($1,$2,'CUSTOM',false,'PENDING') ON CONFLICT DO NOTHING RETURNING registry_id AS id`,[host,tenant]);
  if(!inserted) throw conflict('Tên miền này đã có trong registry.');
  const challenge=await issueChallenge(db,inserted.id,host);
  await audit(db,actor,inserted.id,'saas.domain_attached',trace,'platform');
  const {hash:_,...publicRow}=(await byId(db,inserted.id))!;
  return {domain:tlsState(publicRow),challenge};
}

export type TxtLookup=(name:string)=>Promise<string[][]>;
export async function queryTxt(name:string) {
  const server=process.env.ATELIER_DNS_RESOLVER;
  if(!server&&process.env.ATELIER_DOMAIN_DNS!=='public') throw new Failure(409,'DNS_DISABLED','Chưa cấu hình resolver xác minh DNS.');
  const resolver=new Resolver({timeout:1500,tries:1});
  if(server) resolver.setServers([server]);
  return resolver.resolveTxt(name);
}
async function checkRecord(domain:DomainRow&{hash:string|null},lookup:TxtLookup) {
  if(!domain.hash||domain.revoked) throw conflict('Tạo mã xác minh mới cho tên miền.');
  if(domain.verification==='PENDING'&&new Date(domain.expiresAt??0).getTime()<=Date.now()) return 'EXPIRED';
  let records:string[][];
  try {records=await lookup('_atelier-verification.'+domain.host);}
  catch(error) {
    if(error instanceof Failure) throw error;
    const code=(error as NodeJS.ErrnoException).code;
    return code==='ENOTFOUND'||code==='ENODATA'?'MISSING':'UNAVAILABLE';
  }
  const matched=records.some(parts=>equalSecret(digest(parts.join('')),domain.hash!));
  return matched?'MATCH':records.length?'MISMATCH':'MISSING';
}
async function fallbackToLocal(db:Tx,row:DomainRow) {
  if(!row.primary) return;
  const fallback=await one<{id:string}>(db,"SELECT registry_id AS id FROM domains WHERE tenant_id=$1 AND kind='LOCAL' AND revoked_at IS NULL ORDER BY host LIMIT 1",
    [row.tenantId]);
  if(!fallback) throw conflict('Cần một hostname nội bộ trước khi đổi hoặc thu hồi tên miền chính.');
  await db.query('UPDATE domains SET primary_host=false,version=version+1 WHERE registry_id=$1',[row.id]);
  await db.query('UPDATE domains SET primary_host=true,version=version+1 WHERE registry_id=$1',[fallback.id]);
}
export async function changeDomain(db:Tx,id:string,input:Input<typeof domainActionInput>,actor:string|null,trace:string,lookup:TxtLookup=queryTxt) {
  const base=await byId(db,id);
  if(!base) throw missing();
  await db.query('SELECT id FROM shops WHERE id=$1 FOR UPDATE',[base.tenantId]);
  const row=await byId(db,id,true);
  if(!row||row.version!==input.version) throw conflict('Tên miền đã thay đổi. Tải lại để kiểm tra.');
  if(row.kind==='LOCAL') throw conflict('Hostname cục bộ được dành cho quyền truy cập quản lý.');
  await bindTenant(db,row.tenantId);
  let challenge:DomainChallenge|null=null;
  switch(input.action) {
    case 'VERIFY': {
      await requireFeature(db,'customDomain');
      const result=await checkRecord(row,lookup);
      if(result!=='MATCH'&&result!=='UNAVAILABLE') await fallbackToLocal(db,row);
      await db.query(`UPDATE domains SET verification=CASE WHEN $2='UNAVAILABLE' THEN verification
        WHEN $2='MATCH' THEN 'VERIFIED' ELSE 'PENDING' END,dns_result=$2,checked_at=now(),version=version+1,
        verified_until=CASE WHEN $2='MATCH' THEN now()+interval '7 days' WHEN $2='UNAVAILABLE' THEN verified_until END
        WHERE registry_id=$1`,[id,result]);
      break;
    }
    case 'REISSUE':
      await requireFeature(db,'customDomain');
      await fallbackToLocal(db,row);
      challenge=await issueChallenge(db,id,row.host);
      break;
    case 'PRIMARY':
      await requireFeature(db,'customDomain');
      if(row.revoked||row.verification!=='VERIFIED'||row.dnsResult!=='MATCH'||new Date(row.verifiedUntil??0).getTime()<=Date.now())
        throw conflict('Xác minh DNS trước khi chọn tên miền chính.');
      await db.query('UPDATE domains SET primary_host=false,version=version+1 WHERE tenant_id=$1 AND primary_host',[row.tenantId]);
      await db.query('UPDATE domains SET primary_host=true,version=version+1 WHERE registry_id=$1',[id]);
      break;
    case 'REVOKE':
      await fallbackToLocal(db,row);
      await db.query(`UPDATE domains SET verification='PENDING',revoked_at=now(),challenge_hash=NULL,
        challenge_expires_at=NULL,verified_until=NULL,dns_result='REVOKED',version=version+1 WHERE registry_id=$1`,[id]);
      break;
    case 'REMOVE':
      if(!row.revoked) throw conflict('Thu hồi tên miền trước khi gỡ khỏi registry.');
      await db.query('DELETE FROM domains WHERE registry_id=$1',[id]);
      break;
  }
  await audit(db,actor,id,'saas.domain_'+input.action.toLowerCase(),trace,'platform');
  const changed=await byId(db,id);
  if(!changed) return {domain:null,challenge};
  const {hash:_,...publicRow}=changed;
  return {domain:tlsState(publicRow),challenge};
}

export async function refreshDomainOwnership(database:Database) {
  if(!process.env.ATELIER_DNS_RESOLVER&&process.env.ATELIER_DOMAIN_DNS!=='public') return;
  return database.transaction(async db=>{
    const candidate=await one<{id:string;version:number;tenantId:string}>(db,`SELECT registry_id AS id,version,tenant_id AS "tenantId"
      FROM domains WHERE verification='VERIFIED' AND revoked_at IS NULL
        AND coalesce(checked_at,'epoch')<now()-interval '24 hours' ORDER BY checked_at NULLS FIRST,host LIMIT 1`);
    if(!candidate) return;
    await db.query('SELECT id FROM shops WHERE id=$1 FOR UPDATE',[candidate.tenantId]);
    await bindTenant(db,candidate.tenantId);
    // An ended subscription still keeps its local management hostname. The ownership lease naturally expires.
    try {await requireFeature(db,'customDomain');}
    catch(error) {
      if(!(error instanceof Failure&&error.code==='SERVICE_RESTRICTED')) throw error;
      await db.query('UPDATE domains SET checked_at=now() WHERE registry_id=$1 AND version=$2',[candidate.id,candidate.version]);
      return;
    }
    await changeDomain(db,candidate.id,{version:candidate.version,action:'VERIFY'},null,randomUUID());
  });
}
