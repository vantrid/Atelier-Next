import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { one,type Tx } from '../db.js';
import { Failure,missing } from '../errors.js';
import { capacity } from '../saas/service.js';

export async function uploadedAsset(db:Tx,key:string,privateView:boolean) {
  return one<{bytes:Buffer}>(db,`SELECT m.bytes FROM shop_media m WHERE m.key=$1 AND (
    $2 OR EXISTS(SELECT 1 FROM brands WHERE hero_asset=$1)
    OR EXISTS(SELECT 1 FROM shop_themes WHERE logo_asset=$1)
    OR EXISTS(SELECT 1 FROM products p WHERE p.status='PUBLISHED' AND EXISTS(
      SELECT 1 FROM variants a WHERE a.product_id=p.id AND a.active) AND (
      p.asset_key=$1 OR EXISTS(SELECT 1 FROM variants v WHERE v.product_id=p.id AND v.asset_key=$1 AND v.active)
      OR EXISTS(SELECT 1 FROM product_images i WHERE i.product_id=p.id AND i.asset_key=$1))) )`,[key,privateView]);
}
export interface ImageStorage {
  put(db:Tx,key:string,bytes:Buffer,width:number,height:number):Promise<void>;
  read(db:Tx,key:string):Promise<{bytes:Buffer}|undefined>;
}
export const localImageStorage:ImageStorage={
  async put(db,key,bytes,width,height) {
    await db.query('INSERT INTO tenant_assets(tenant_id,key) VALUES(current_tenant(),$1)',[key]);
    await db.query('INSERT INTO shop_media(tenant_id,key,bytes,width,height) VALUES(current_tenant(),$1,$2,$3,$4)',[key,bytes,width,height]);
  },
  read(db,key) {return one<{bytes:Buffer}>(db,'SELECT bytes FROM shop_media WHERE key=$1',[key]);},
};
export async function mediaList(db:Tx) {
  return (await db.query<{key:string;bytes:number;width:number;height:number}>(`SELECT key,octet_length(bytes) AS bytes,width,height
    FROM shop_media ORDER BY key LIMIT 100`)).rows;
}
export async function removeUnusedMedia(db:Tx,key:string) {
  if(!(await db.query('DELETE FROM shop_media WHERE key=$1',[key])).rowCount) throw missing();
  await db.query('DELETE FROM tenant_assets WHERE key=$1 AND fixture_file IS NULL',[key]);
  return {removed:true};
}
export async function upload(db:Tx,data:string) {
  const invalid=()=>new Failure(400,'INVALID_IMAGE','Chọn một ảnh JPEG, PNG hoặc WebP hợp lệ, tối đa 1,1 MB.');
  const bytes=Buffer.from(data,'base64');
  if(!bytes.length || bytes.length>1_125_000 || bytes.toString('base64').replace(/=+$/,'')!==data.replace(/=+$/,'')) throw invalid();
  const image=sharp(bytes,{limitInputPixels:16_000_000,failOn:'warning',pages:1});
  let output:{data:Buffer;info:{width:number;height:number}};
  try {
    const info=await image.metadata();
    if(!['jpeg','png','webp'].includes(info.format??'')||(info.pages??1)>1) throw invalid();
    output=await image.rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true})
      .webp({quality:83}).toBuffer({resolveWithObject:true});
  } catch {throw invalid();}
  if(output.data.length>1258291) throw invalid();
  await capacity(db,'storage',output.data.length);
  const key='photo-'+randomUUID();
  await localImageStorage.put(db,key,output.data,output.info.width,output.info.height);
  return {key,width:output.info.width,height:output.info.height};
}
