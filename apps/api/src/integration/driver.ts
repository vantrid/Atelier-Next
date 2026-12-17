import { createHash,createHmac,randomUUID,timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { Failure,conflict,missing } from '../errors.js';
import { bindTenant,type Tx } from '../db.js';

export const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
export const categories=z.string().trim().min(1).max(40);
const asset=z.string().regex(/^\/(?:products\/demo\/[a-z0-9-]+|api\/lab-images\/[a-f0-9]{64})\.webp$/);
const sku=categories.min(2);
const design=z.object({
 id:z.uuid(),name:z.string().trim().min(2).max(120),sku,description:z.string().max(2000),category:categories,
 variants:z.array(z.object({id:z.uuid(),sku:categories,color:categories.max(30),size:categories.max(20)}).strict()).min(1).max(30),
 photos:z.array(z.object({url:asset,color:categories.max(30).nullable(),alt:z.string().trim().min(1).max(200)}).strict()).min(1).max(12)
}).strict();
const profile=z.object({logo:z.union([z.literal(''),asset]),tagline:z.string().max(140),about:z.string().max(500),contact:z.string().max(120),showContact:z.boolean()}).strict();
const groups=z.array(categories).min(1).max(20);
export const command=z.discriminatedUnion('op',[
 z.object({op:z.literal('PROFILE'),profile}).strict(),z.object({op:z.literal('GROUPS'),groups}).strict(),
 z.object({op:z.literal('DRAFT'),design}).strict(),z.object({op:z.enum(['DISCARD','PUBLISH','ARCHIVE','RESTORE']),id:z.uuid()}).strict()
]);
const studio=z.object({profile,groups,archived:z.array(z.object({id:z.uuid(),name:z.string(),sku:z.string()}).strict()),
 drafts:z.array(z.object({design,epoch:z.int(),revision:z.int(),version:z.uuid(),
 offer:z.object({price:z.int().nullable(),lines:z.array(z.object({id:z.uuid(),stock:z.int().nonnegative()}).strict())}).strict().nullable()}).strict())}).strict();
const media=z.object({
 url:asset,
 sha:z.string().regex(/^[0-9a-f]{64}$/),bytes:z.int().min(1).max(5242880),mime:z.literal('image/webp')
}).strict();
const item=z.object({
 id:z.uuid(),sku:z.string().trim().min(2).max(40),name:z.string().min(2).max(120),description:z.string().max(2000),
 category:categories,revision:z.int().positive(),price:z.int().min(1000).max(100000000),
 variants:z.array(z.object({id:z.uuid(),sku:categories.optional(),color:z.string().min(1).max(30),size:z.string().min(1).max(20),stock:z.int().min(0).max(100000)}).strict()).min(1).max(30),
 album:z.array(z.object({file:media,thumbnail:media,color:z.string().nullable(),alt:z.string(),position:z.int().nonnegative(),cover:z.boolean()}).strict()).min(1).max(30)
}).strict();
export const catalog=z.object({
 source:z.literal('fashion-fixture'),host:z.literal('fashion-lab.localhost'),prefix:z.literal('/'),version:z.literal(1),brand:z.string().min(2).max(40),
 epoch:z.int().nonnegative(),seq:z.int().nonnegative(),locked:z.union([z.literal(0),z.literal(1)]),
 studio:studio.optional(),items:z.array(item).max(500)
}).strict().superRefine(({items},ctx)=>{
 const keys=new Set<string>();
 const unique=(key:string)=>{if(keys.has(key))ctx.addIssue({code:'custom',message:'DUPLICATE'});keys.add(key)};
 for(const p of items){
  unique(p.id);unique('sku/'+p.sku.toUpperCase());
  for(const v of p.variants){unique(v.id);unique(JSON.stringify([p.id,v.color,v.size]))}
  if(p.album.filter(a=>a.cover).length!==1||p.album.some(a=>a.color&&!p.variants.some(v=>v.color===a.color)))
    ctx.addIssue({code:'custom',message:'MEDIA_RELATION'});
 }
});
export type Snapshot=z.infer<typeof catalog>;
export function labId(){
 const id=process.env.ATELIER_LAB_TENANT;
 if(!id||process.env.ATELIER_MODE!=='local'||process.env.ATELIER_AI_EGRESS!=='disabled'||
    process.env.ATELIER_PLATFORM_HOST!=='admin-lab.localhost'||process.env.ATELIER_API_PORT!=='4380'||
    !process.env.ATELIER_DATABASE_URL?.endsWith('@127.0.0.1:55480/postgres'))throw missing();
 return id;
}
export async function bindLab(db:Tx){
 const id=labId();
 if(!(await db.query("SELECT 1 FROM shops WHERE id=$1 AND slug='shop-lab' AND status='ACTIVE'",[id])).rowCount)throw missing();
 await bindTenant(db,id);
}
export async function transport(payload:unknown){
 labId();
 const key=process.env.FASHION_LAB_KEY;
 if(!key||key.length<40)throw missing();
 const mac=(v:string)=>createHmac('sha256',key).update(v).digest('hex');
 const body=JSON.stringify(payload),nonce=randomUUID(),time=Date.now().toString();
 const sign=mac('POST /internal/fashion-v1\n'+time+'\n'+nonce+'\n'+body);
 try{
  const res=await fetch('http://127.0.0.1:3801/internal/fashion-v1',{method:'POST',redirect:'error',
   headers:{'content-type':'application/json','x-lab-nonce':nonce,'x-lab-time':time,'x-lab-sign':sign},
   body,signal:AbortSignal.timeout(2800)});
  const proof=res.headers.get('x-lab-proof')??'';
  if(!res.ok||!/^[0-9a-f]{64}$/.test(proof))throw Error();
  const raw=await res.text();
  if(raw.length>3000000||!timingSafeEqual(Buffer.from(proof),Buffer.from(mac(nonce+'\n'+raw))))throw Error();
  return raw;
 }catch{throw new Failure(503,'OFFLINE','Không xác minh được máy chủ Fashion thử nghiệm.')}
}
export async function readSnapshot(){
 const raw=await transport({action:'snapshot'});
 const parsed=catalog.safeParse(JSON.parse(raw));
 if(!parsed.success)throw conflict('Snapshot bị từ chối. Kiểm tra SKU, ảnh và cấu trúc dữ liệu.');
 return {data:parsed.data,digest:hash(raw)};
}
const capabilities=z.strictObject({
 source:catalog.shape.source,host:catalog.shape.host,prefix:catalog.shape.prefix,version:catalog.shape.version,
 driver:z.literal('fashion-v1'),app:z.literal('SPA'),route:z.literal('/shop'),native:z.literal('unverified'),
 read:z.tuple([z.literal('catalog'),z.literal('sku'),z.literal('price'),z.literal('stock'),z.literal('media')]),
 write:z.tuple([z.literal('content')]),guest:z.literal('local'),media:z.literal('image/webp'),
 errors:z.tuple([z.literal('SCOPE'),z.literal('INVALID'),z.literal('STALE'),z.literal('FENCE')]),
 digest:z.string().regex(/^[a-f0-9]{64}$/)
});
export async function survey(db:Tx){
 const owners=(await db.query("SELECT id FROM shop_users WHERE role='OWNER' AND active FOR SHARE")).rows;
 if(owners.length!==1)throw conflict('Chưa xác định được chủ shop thử.');
 const {data,digest}=await readSnapshot();
 const result=capabilities.safeParse(JSON.parse(await transport({action:'capabilities'})));
 if(!result.success||result.data.digest!==digest)throw conflict('Nguồn hoặc năng lực không khớp.');
 const review=hash(JSON.stringify([labId(),owners[0].id,result.data]));
 return {data,digest,review,capabilities:result.data};
}
export async function authority(db:Tx,site:string,state:string,epoch:number,watermark:number){
 const expected=state==='ACTIVE'?'NEXT':state==='TRANSFERRING'?'FROZEN':
  ['READ_ONLY','PAUSED'].includes(state)?'FASHION':null;
 if(!expected)return false;
 return (await db.query(`SELECT 1 FROM site_links l JOIN integration_scopes s USING(tenant_id,site_id)
  WHERE l.site_id=$1 AND l.state=$2 AND l.epoch=$3 AND l.watermark=$4 AND s.domain='content'
  AND s.authority=$5 AND s.epoch=l.epoch FOR SHARE OF l,s`,[site,state,epoch,watermark,expected])).rowCount===1;
}
export async function mapSnapshot(db:Tx,site:string,snap:Snapshot,state='READ_ONLY',delivery=false){
 if(Boolean(snap.locked)!==(state==='ACTIVE')||delivery&&state!=='ACTIVE'||
    !await authority(db,site,state,snap.epoch,snap.seq-Number(delivery)))throw conflict('Sai phiên quyền nhập danh mục.');
 const ids=snap.items.flatMap(p=>[['product',p.id],...p.variants.map(v=>['variant',v.id]),
  ...p.album.flatMap(a=>[['image',a.file.sha],['thumbnail',a.thumbnail.sha]])]);
 await db.query('INSERT INTO external_ids(tenant_id,site_id,kind,source_id) SELECT current_tenant(),$1,k,x FROM unnest($2::text[],$3::text[]) AS s(k,x) ON CONFLICT DO NOTHING',[site,ids.map(x=>x[0]),ids.map(x=>x[1])]);
}
