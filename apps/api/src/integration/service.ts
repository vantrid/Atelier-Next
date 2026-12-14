import {randomUUID} from 'node:crypto';
import {audit,one,type Tx,type Database} from '../db.js';
import {conflict} from '../errors.js';
import {bindLab,hash,mapSnapshot,readSnapshot,transport,type Snapshot} from './driver.js';

type Link={site:string,state:string,epoch:number,watermark:number,snapshot:Snapshot,digest:string,synced:string};
export async function link(db:Tx,lock=false){
 return one<Link>(db,'SELECT site_id as site,state,epoch::int,watermark::int,snapshot,digest,synced_at as synced FROM site_links'+(lock?' FOR UPDATE':''));
}
export async function status(db:Tx){
 const l=await link(db);
 if(!l)return {state:'UNREGISTERED'};
 const scopes=(await db.query('SELECT domain,authority,epoch FROM integration_scopes ORDER BY domain')).rows;
 const deliveries=(await db.query("SELECT state,seq,attempts,last_error,created_at FROM integration_deliveries ORDER BY seq DESC LIMIT 10")).rows;
 const history=(await db.query("SELECT event,created_at FROM tenant_audit WHERE event LIKE 'integration.%' ORDER BY created_at DESC LIMIT 10")).rows;
 const {rows:[metrics]}=await db.query(`SELECT count(*) FILTER (WHERE state='PENDING')::int pending,
  count(*) FILTER (WHERE state='DEAD')::int failed,count(*) FILTER (WHERE state='UNKNOWN')::int unknown,
  coalesce(max(extract(epoch from now()-created_at)) FILTER (WHERE state!='ACK'),0)::int lag
  FROM integration_deliveries`);
 return {...l,scopes,deliveries,history,metrics};
}
export async function sync(db:Tx,l:Link) {
 const {data,digest}=await readSnapshot();
 if(data.seq!==l.watermark||data.epoch!==l.epoch||Boolean(data.locked)!==(l.state==='ACTIVE'))throw conflict('Chưa khớp quyền hoặc thứ tự.');
 const changed=data.items.filter(p=>!l.snapshot.items.some(q=>p.id===q.id&&p.revision===q.revision));
 await mapSnapshot(db,l.site,data);
 await db.query('UPDATE site_links SET snapshot=$1,digest=$2,synced_at=now()',[data,digest]);
 return changed.length;
}
export async function preview(db:Tx,actor:string){
 const {data,digest}=await readSnapshot();
 if(data.locked||data.seq||data.epoch)throw conflict('Nguồn đang có lịch sử liên kết.');
 const {rows:[row]}=await db.query('INSERT INTO integration_runs(tenant_id,actor,digest,preview) VALUES(current_tenant(),$1,$2,$3) RETURNING id',[actor,digest,data]);
 return {id:row.id,digest,data};
}
export async function approve(db:Tx,actor:string,id:string,digest:string){
 await db.query("SELECT pg_advisory_xact_lock(320417239)");
 const run=await one(db,"SELECT * FROM integration_runs WHERE id=$1 AND digest=$2 FOR UPDATE",[id,digest]);
 if(!run||run.actor===actor)throw conflict('Cần quản trị viên thứ hai duyệt đúng bản xem trước.');
 if(run.approved_at)return status(db);
 if(await link(db)||Date.now()-run.created_at.getTime()>900000)throw conflict('Đã có kết nối hoặc bản duyệt đã hết hạn.');
 const fresh=await readSnapshot();
 if(fresh.digest!==digest)throw conflict('Nguồn thay đổi. Hãy xem trước lại.');
 const {rows:[site]}=await db.query(`INSERT INTO external_sites(tenant_id,source_shop,host,prefix,driver,client_ref,config_version)
 VALUES(current_tenant(),'fashion-fixture','fashion-lab.localhost','/','fashion-v1','lab-session',1) RETURNING id`);
 await db.query("INSERT INTO site_links(tenant_id,site_id,state,snapshot,digest) VALUES(current_tenant(),$1,'READ_ONLY',$2,$3)",[site.id,fresh.data,digest]);
 await db.query("INSERT INTO integration_scopes(tenant_id,site_id,domain,authority) SELECT current_tenant(),$1,d,'FASHION' FROM unnest('{content,commerce,ai}'::text[]) d",[site.id]);
 await mapSnapshot(db,site.id,fresh.data);
 await db.query('UPDATE integration_runs SET approved_at=now() WHERE id=$1',[id]);
 return status(db);
}
export async function enqueue(db:Tx,l:Link,type:'LOCK'|'RELEASE'|'EDIT'|'BRAND',body:Record<string,unknown>={}){
 const transfer=type==='LOCK'||type==='RELEASE';
 const seq=l.watermark+1,epoch=l.epoch+Number(transfer),id=randomUUID();
 if(await one(db,"SELECT 1 FROM integration_deliveries WHERE state<>'ACK'"))throw conflict('Đang có lệnh chưa xác nhận.');
 if(transfer){
  await db.query("UPDATE integration_scopes SET authority='FROZEN' WHERE domain='content'");
  await db.query("UPDATE site_links SET state='TRANSFERRING'");
 }
 const event={...body,type,id,seq,epoch};
 await db.query('INSERT INTO integration_deliveries(tenant_id,site_id,event_id,seq,epoch,payload) VALUES(current_tenant(),$1,$2,$3,$4,$5)',[l.site,id,seq,epoch,event]);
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
   const ack=JSON.parse(await transport({action:'deliver',event:p}));
   if(ack.ack!==l.watermark+1||ack.ack!==p.seq)failure=ack.error||'GAP';
   if(!failure){
    checked=await readSnapshot();
    const data=checked.data;
    if(data.epoch!==p.epoch||data.seq!==p.seq||Boolean(data.locked)!==(p.type!=='RELEASE'))failure='FENCE';
    if(p.type==='EDIT'&&!data.items.some(i=>i.id===p.product&&i.name===p.name&&i.description===p.description&&i.category===p.category&&
       (!p.sku||i.sku===p.sku)&&(!p.alt||i.album.some(a=>a.cover&&a.alt===p.alt))))failure='MAPPING';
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
  await db.query('INSERT INTO integration_inbox(tenant_id,site_id,event_id,digest) VALUES(current_tenant(),$1,$2,$3)',[l.site,p.id,hash(JSON.stringify(p))]);
  await db.query("UPDATE integration_deliveries SET state='ACK',attempts=attempts+1,last_error=null WHERE event_id=$1",[p.id]);
  await db.query('UPDATE site_links SET epoch=$1,watermark=$2,snapshot=$3,digest=$4,state=$5,synced_at=now()',[p.epoch,p.seq,data,digest,p.type==='RELEASE'?'READ_ONLY':'ACTIVE']);
  await db.query("UPDATE integration_scopes SET epoch=$1,authority=$2 WHERE domain='content'",[p.epoch,p.type==='RELEASE'?'FASHION':'NEXT']);
  await audit(db,null,l.site,'integration.ack_'+p.type.toLowerCase(),randomUUID());
 });
}
