import {randomUUID} from 'node:crypto';
import {audit,one,type Tx,type Database} from '../db.js';
import {conflict} from '../errors.js';
import {authority,bindLab,hash,mapSnapshot,readSnapshot,survey,transport,type Snapshot} from './driver.js';

type Link={site:string,state:string,epoch:number,watermark:number,snapshot:Snapshot,digest:string,synced:string};
export async function link(db:Tx,lock:boolean|'share'=false){
 return one<Link>(db,'SELECT site_id as site,state,epoch::int,watermark::int,snapshot,digest,synced_at as synced FROM site_links'+(lock==='share'?' FOR SHARE':lock?' FOR UPDATE':''));
}
export async function status(db:Tx){
 // Keep the watermark, digest and queue counters on the same side of an ACK.
 const l=await link(db,'share');
 if(!l)return {state:'UNREGISTERED'};
 // Keep the same row lock through the entire read. Fetch the five projections in one round trip.
 const {rows:[detail]}=await db.query(`
  SELECT (SELECT coalesce(json_agg(x),'[]') FROM
   (SELECT domain,authority,epoch::text FROM integration_scopes WHERE site_id=$1 ORDER BY domain) x) scopes,
   (SELECT coalesce(json_agg(x),'[]') FROM (SELECT state,seq::text,attempts,last_error,
    to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at
    FROM integration_deliveries d WHERE site_id=$1 ORDER BY d.seq DESC LIMIT 10) x) deliveries,
   (SELECT coalesce(json_agg(x),'[]') FROM (SELECT event,
    to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at FROM tenant_audit a
    WHERE event LIKE 'integration.%' ORDER BY a.created_at DESC LIMIT 10) x) history,
   (SELECT row_to_json(x) FROM (SELECT event_id AS id,payload FROM integration_deliveries
    WHERE state='DEAD' AND last_error='AUTHORITY' AND payload->>'type' IN ('STUDIO','EDIT','BRAND')
    ORDER BY seq LIMIT 1) x) blocked,
   json_build_object('pending',count(*) FILTER (WHERE state='PENDING'),
    'failed',count(*) FILTER (WHERE state='DEAD'),'unknown',count(*) FILTER (WHERE state='UNKNOWN'),
    'lag',coalesce(max(extract(epoch from now()-created_at)) FILTER (WHERE state!='ACK'),0)::int) metrics
  FROM integration_deliveries WHERE state!='ACK'`,[l.site]);
 return {...l,...detail,blocked:detail.blocked??undefined};
}
export async function sync(db:Tx,l:Link,checked?:Awaited<ReturnType<typeof readSnapshot>>) {
 const {data,digest}=checked??await readSnapshot();
 if(data.seq!==l.watermark||data.epoch!==l.epoch||Boolean(data.locked)!==(l.state==='ACTIVE'))throw conflict('Chưa khớp quyền hoặc thứ tự.');
 if(digest===l.digest){
  await db.query('UPDATE site_links SET synced_at=clock_timestamp() WHERE site_id=$1',[l.site]);
  return 0;
 }
 const changed=data.items.filter(p=>!l.snapshot.items.some(q=>p.id===q.id&&p.revision===q.revision));
 await mapSnapshot(db,l.site,data,l.state);
 await db.query('UPDATE site_links SET snapshot=$1,digest=$2,synced_at=now()',[data,digest]);
 return changed.length;
}
export async function preview(db:Tx,actor:string){
 const {data,review:digest,capabilities}=await survey(db);
 if(data.locked||data.seq||data.epoch)throw conflict('Nguồn đang có lịch sử liên kết.');
 const {rows:[row]}=await db.query('INSERT INTO integration_runs(tenant_id,actor,digest,preview) VALUES(current_tenant(),$1,$2,$3) RETURNING id',[actor,digest,{data,capabilities}]);
 return {id:row.id,digest,data};
}
export async function approve(db:Tx,actor:string,id:string,digest:string){
 await db.query("SELECT pg_advisory_xact_lock(320417239)");
 const run=await one(db,"SELECT * FROM integration_runs WHERE id=$1 AND digest=$2 FOR UPDATE",[id,digest]);
 if(!run||run.actor===actor)throw conflict('Cần quản trị viên thứ hai duyệt đúng bản xem trước.');
 if(run.approved_at)return status(db);
 if(await link(db)||Date.now()-run.created_at.getTime()>900000)throw conflict('Đã có kết nối hoặc bản duyệt đã hết hạn.');
 const fresh=await survey(db);
 if(fresh.review!==digest||!await one(db,"SELECT 1 FROM integration_runs WHERE id=$1 AND created_at>clock_timestamp()-interval '15 minutes' AND preview=$2::jsonb",[id,{data:fresh.data,capabilities:fresh.capabilities}]))
  throw conflict('Nguồn thay đổi hoặc bản duyệt hết hạn. Hãy xem trước lại.');
 const {rows:[site]}=await db.query(`INSERT INTO external_sites(tenant_id,source_shop,host,prefix,driver,client_ref,config_version)
 VALUES(current_tenant(),'fashion-fixture','fashion-lab.localhost','/','fashion-v1','lab-session',1) RETURNING id`);
 await db.query("INSERT INTO site_links(tenant_id,site_id,state,snapshot,digest) VALUES(current_tenant(),$1,'READ_ONLY',$2,$3)",[site.id,fresh.data,fresh.digest]);
 await db.query("INSERT INTO integration_scopes(tenant_id,site_id,domain,authority) SELECT current_tenant(),$1,d,'FASHION' FROM unnest('{content,commerce,ai}'::text[]) d",[site.id]);
 await mapSnapshot(db,site.id,fresh.data);
 await db.query('UPDATE integration_runs SET approved_at=now() WHERE id=$1',[id]);
 return status(db);
}
export async function enqueue(db:Tx,l:Link,type:'LOCK'|'RELEASE'|'EDIT'|'BRAND'|'STUDIO',body:Record<string,unknown>,actor:{id:string;proof:string}){
 const transfer=type==='LOCK'||type==='RELEASE';
 const current=await link(db,true);
 if(!current||current.digest!==l.digest||l.state!==(type==='LOCK'?'READ_ONLY':'ACTIVE')||
    !await authority(db,l.site,l.state,l.epoch,l.watermark))throw conflict('Quyền ghi đã thay đổi.');
 const seq=l.watermark+1,epoch=l.epoch+Number(transfer),id=randomUUID();
 if(await one(db,"SELECT 1 FROM integration_deliveries WHERE state<>'ACK'"))throw conflict('Đang có lệnh chưa xác nhận.');
 if(transfer){
  await db.query("UPDATE integration_scopes SET authority='FROZEN' WHERE domain='content'");
  await db.query("UPDATE site_links SET state='TRANSFERRING'");
 }
 const event={...body,type,id,seq,epoch};
 await db.query('INSERT INTO integration_deliveries(tenant_id,site_id,event_id,seq,epoch,payload,principal,session_proof) VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7)',[l.site,id,seq,epoch,event,actor.id,actor.proof]);
}
export async function tick(pool:Database){
 if(!process.env.ATELIER_LAB_TENANT)return;
 await pool.transaction(async db=>{
  await bindLab(db);
  const l=await link(db,true);
  if(!l||!['TRANSFERRING','ACTIVE'].includes(l.state))return;
  const e=await one(db,"SELECT * FROM integration_deliveries WHERE state='PENDING' AND next_at<=now() ORDER BY seq LIMIT 1 FOR UPDATE SKIP LOCKED");
  if(!e)return;
  const p=e.payload;
  let failure:string|undefined;
  let checked:Awaited<ReturnType<typeof readSnapshot>>|undefined;
  try{
   const transfer=['LOCK','RELEASE'].includes(p?.type);
   if(!await authority(db,l.site,l.state,l.epoch,l.watermark)||!p||e.site_id!==l.site||e.event_id!==p.id||Number(e.seq)!==p.seq||p.seq!==l.watermark+1||
      Number(e.epoch)!==p.epoch||p.epoch!==l.epoch+Number(transfer)||
      (transfer?l.state!=='TRANSFERRING':l.state!=='ACTIVE'||!['BRAND','EDIT','STUDIO'].includes(p.type))){
    await db.query("UPDATE integration_deliveries SET state='DEAD',last_error='FENCE' WHERE event_id=$1",[e.event_id]);
    await audit(db,null,l.site,'integration.epoch_blocked',randomUUID());
    return;
   }
   // Serialize with revocation in 026 without granting UPDATE on credentials.
   // Re-read in a separate statement after any waiting revocation commits.
   await db.query('SELECT pg_advisory_xact_lock_shared(48026,hashtext($1::text))',[e.principal]);
   const sessions=await db.query(transfer?
    "SELECT s.digest FROM platform_sessions s JOIN platform_users u ON u.id=s.user_id WHERE u.id=$1 AND u.active AND s.expires_at>clock_timestamp() AND s.host='admin-lab.localhost'":
    "SELECT s.digest FROM shop_sessions s JOIN shop_users u ON u.tenant_id=s.tenant_id AND u.id=s.user_id WHERE u.id=$1 AND u.active AND u.role='OWNER' AND s.expires_at>clock_timestamp() AND s.host='shop-lab.localhost'",[e.principal]);
   const valid=sessions.rows.some(row=>hash(row.digest)===e.session_proof);
   // A lost ACK can be settled after logout. A revoked session cannot issue a new mutation.
   let ack;
   if(!valid){
    const result=JSON.parse(await transport({action:'receipt',id:p.id}));
    if(result.receipt?.hash!==hash(JSON.stringify({action:'deliver',event:p}))){
     await db.query("UPDATE integration_deliveries SET state='DEAD',last_error='AUTHORITY' WHERE event_id=$1",[p.id]);
     await audit(db,null,l.site,'integration.authority_blocked',randomUUID());
     return;
    }
    ack={ack:result.receipt.seq};
   }else ack=JSON.parse(await transport({action:'deliver',event:p}));
   if(ack.ack!==l.watermark+1||ack.ack!==p.seq)failure=ack.error||'GAP';
   if(!failure){
    checked=await readSnapshot();
    const data=checked.data;
    if(data.epoch!==p.epoch||data.seq!==p.seq||Boolean(data.locked)!==(p.type!=='RELEASE'))failure='FENCE';
    if(p.type==='EDIT'&&!data.items.some(i=>i.id===p.product&&i.name===p.name&&i.description===p.description&&i.category===p.category&&
       (!p.sku||i.sku===p.sku)&&(!p.alt||i.album.some(a=>a.cover&&a.alt===p.alt))))failure='MAPPING';
    if(p.type==='STUDIO'){
     const c=p.change,studio=data.studio;
     const has=data.items.some(x=>x.id===c.id);
     if(!studio||(c.op==='PUBLISH'||c.op==='RESTORE')&&!has||c.op==='ARCHIVE'&&has||
       c.op==='DRAFT'&&!studio.drafts.some(x=>x.design.id===c.design.id)||
       c.op==='GROUPS'&&JSON.stringify(studio.groups)!==JSON.stringify(c.groups)||
       c.op==='PROFILE'&&studio.profile.tagline!==c.profile.tagline)failure='MAPPING';
    }
    if(p.type==='BRAND'&&data.brand!==p.brand)failure='MAPPING';
   }
  }catch{failure='OFFLINE'}
  if(failure){
   // Only idempotent content events can retry. Commerce is never queued here.
   const retry=failure==='OFFLINE'&&e.attempts<4;
   await db.query("UPDATE integration_deliveries SET attempts=attempts+1,state=$2,last_error=$3,next_at=now()+make_interval(secs=>$4) WHERE event_id=$1",
     [p.id,retry?'PENDING':failure==='OFFLINE'?'UNKNOWN':'DEAD',failure,2**e.attempts+Math.random()]);
   if(!retry)await audit(db,null,l.site,'integration.delivery_blocked',randomUUID());
   return;
  }
  const {data,digest}=checked!;
  if(p.type==='STUDIO')await mapSnapshot(db,l.site,data,l.state,true);
  await db.query('INSERT INTO integration_inbox(tenant_id,site_id,event_id,digest) VALUES(current_tenant(),$1,$2,$3)',[l.site,p.id,hash(JSON.stringify(p))]);
  await db.query("UPDATE integration_deliveries SET state='ACK',session_proof=null,principal=null,acknowledged_at=clock_timestamp(),attempts=attempts+1,last_error=null WHERE event_id=$1",[p.id]);
  await db.query('UPDATE site_links SET epoch=$1,watermark=$2,snapshot=$3,digest=$4,state=$5,synced_at=now()',[p.epoch,p.seq,data,digest,p.type==='RELEASE'?'READ_ONLY':'ACTIVE']);
  await db.query("UPDATE integration_scopes SET epoch=$1,authority=$2 WHERE domain='content'",[p.epoch,p.type==='RELEASE'?'FASHION':'NEXT']);
  await audit(db,null,l.site,'integration.ack_'+p.type.toLowerCase(),randomUUID());
 });
}
