import { createHash,createHmac,randomUUID,timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { Failure,conflict,missing } from '../errors.js';
import { bindTenant,type Tx } from '../db.js';

export const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
export const categories=z.enum(['Áo','Áo khoác','Quần','Đầm','Phụ kiện']);
const media=z.object({
 url:z.string().regex(/^\/products\/demo\/[a-z0-9-]+\.webp$/),
 sha:z.string().regex(/^[0-9a-f]{64}$/),bytes:z.int().min(1).max(5242880),mime:z.literal('image/webp')
}).strict();
const item=z.object({
 id:z.uuid(),sku:z.string().trim().min(2).max(40),name:z.string().min(2).max(120),description:z.string().max(2000),
 category:categories,revision:z.int().positive(),price:z.int().min(1000).max(100000000),
 variants:z.array(z.object({id:z.uuid(),color:z.string().min(1).max(30),size:z.string().min(1).max(20),stock:z.int().min(0).max(100000)}).strict()).min(1).max(30),
 album:z.array(z.object({file:media,thumbnail:media,color:z.string().nullable(),alt:z.string(),position:z.int().nonnegative(),cover:z.boolean()}).strict()).min(1).max(30)
}).strict();
export const catalog=z.object({
 source:z.literal('fashion-fixture'),host:z.literal('fashion-lab.localhost'),prefix:z.literal('/'),version:z.literal(1),brand:z.string().min(2).max(40),
 epoch:z.int().nonnegative(),seq:z.int().nonnegative(),locked:z.union([z.literal(0),z.literal(1)]),
 items:z.array(item).min(1).max(500)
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
export async function mapSnapshot(db:Tx,site:string,snap:Snapshot){
 const ids=snap.items.flatMap(p=>[['product',p.id],...p.variants.map(v=>['variant',v.id]),
  ...p.album.flatMap(a=>[['image',a.file.sha],['thumbnail',a.thumbnail.sha]])]);
 await db.query('INSERT INTO external_ids(tenant_id,site_id,kind,source_id) SELECT current_tenant(),$1,k,x FROM unnest($2::text[],$3::text[]) AS s(k,x) ON CONFLICT DO NOTHING',[site,ids.map(x=>x[0]),ids.map(x=>x[1])]);
}
