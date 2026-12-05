import type { Account, AttributeDefinition, CatalogItem, CatalogPage, CategoryNode, Input,
  catalogFilters, variantInput, galleryInput, productStateInput } from '@atelier/contracts';
import { one,type Tx } from '../db.js';
import { conflict,denied,missing } from '../errors.js';
import { requireCatalogAssets } from './media.js';

const FIELDS = `p.id,p.name,p.description,p.asset_key AS "assetKey",p.category_id AS "categoryId",c.name AS category,
  p.version,p.attributes,sku.price,sku.available,sku.variants,
  coalesce((SELECT jsonb_agg(jsonb_build_object('key',i.asset_key,'alt',i.alt) ORDER BY i.position)
     FROM product_images i WHERE i.product_id=p.id AND i.tenant_id=p.tenant_id),'[]'::jsonb) AS images`;
const BASE = ` FROM products p
 JOIN categories c ON c.id=p.category_id AND c.tenant_id=p.tenant_id
 JOIN LATERAL (
   SELECT min(v.price) AS price,coalesce(sum(v.on_hand-v.reserved),0)::int AS available,
     coalesce(jsonb_agg(jsonb_build_object('id',v.id,'sku',v.sku,'active',v.active,'options',v.options,
      'price',v.price,'assetKey',coalesce(v.asset_key,p.asset_key),'available',v.on_hand-v.reserved)
      ORDER BY v.legacy DESC,v.sku),'[]'::jsonb) AS variants
   FROM variants v WHERE v.product_id=p.id AND v.tenant_id=p.tenant_id AND v.active
 ) sku ON sku.price IS NOT NULL `;
const MATCH = `WHERE p.status='PUBLISHED'
  AND (NOT $5::boolean OR EXISTS(SELECT 1 FROM order_lines l JOIN orders o ON o.tenant_id=l.tenant_id AND o.id=l.order_id
    JOIN variants v ON v.tenant_id=l.tenant_id AND v.id=l.variant_id WHERE v.product_id=p.id AND o.delivered_at IS NOT NULL))
  AND ($1='' OR strpos(lower(p.name || ' ' || p.description || ' ' || p.sku || ' ' || c.name),lower($1))>0
   OR EXISTS(SELECT 1 FROM variants v WHERE v.product_id=p.id AND v.active AND strpos(lower(v.sku),lower($1))>0))
  AND ($2::text IS NULL OR p.category_id IN (SELECT id FROM tree))
  AND ($3::text IS NULL OR EXISTS (
    SELECT 1 FROM attribute_definitions a WHERE a.key=$3 AND a.filterable AND (
       EXISTS(SELECT 1 FROM variants v WHERE v.product_id=p.id AND v.active AND v.options->>a.key=$4)
       OR EXISTS(SELECT 1 FROM jsonb_array_elements(p.attributes) attribute WHERE attribute->>'label'=a.label AND attribute->>'value'=$4)
    )
  ))`;
const TREE = `WITH RECURSIVE tree AS (
  SELECT id FROM categories WHERE slug=$2 UNION ALL
  SELECT c.id FROM categories c JOIN tree t ON c.parent_id=t.id
) `;

export async function categories(db:Tx) {
  return (await db.query<CategoryNode>(
    'SELECT id,name,slug,parent_id AS "parentId" FROM categories ORDER BY name,id LIMIT 300')).rows;
}
export async function definitions(db:Tx) {
  return (await db.query<AttributeDefinition>('SELECT key,label,choices,filterable FROM attribute_definitions ORDER BY label,key LIMIT 100')).rows;
}
export async function storefrontCatalog(db:Tx,input:Input<typeof catalogFilters>):Promise<CatalogPage> {
  const {q='',category,facet,value,page=1,sort='recent',soldOnly}=input;
  const where=[q,category??null,facet&&value?facet:null,value??null,!!soldOnly];
  const total=Number((await one<{total:string}>(db,TREE+'SELECT count(*) AS total'+BASE+MATCH,where))!.total);
  const order = {
    recent:'p.created_at DESC,p.name,p.id',
    'price-asc':'sku.price,p.id',
    'price-desc':'sku.price DESC,p.id',
    popular:`(SELECT coalesce(sum(l.quantity),0) FROM order_lines l JOIN orders o ON o.tenant_id=l.tenant_id AND o.id=l.order_id
      JOIN variants v ON v.tenant_id=l.tenant_id AND v.id=l.variant_id
      WHERE v.product_id=p.id AND o.delivered_at IS NOT NULL) DESC,p.name,p.id`,
  }[sort];
  const rows=(await db.query<CatalogItem>(TREE+'SELECT '+FIELDS+BASE+MATCH+' ORDER BY '+order+' LIMIT 12 OFFSET $6',[...where,(page-1)*12])).rows;
  return {rows,total,page,pages:Math.max(1,Math.ceil(total/12)),categories:await categories(db),facets:(await definitions(db)).filter(a=>a.filterable)};
}
export async function storefrontProduct(db:Tx,id:string) {
  const row=await one<CatalogItem>(db,'SELECT '+FIELDS+BASE+" WHERE p.id=$1 AND p.status='PUBLISHED'",[id]);
  if (!row) throw missing();
  return row;
}

const VARIANTS = `id,sku,options,price,active,asset_key AS "assetKey",on_hand-reserved AS available,
  reorder_point AS "reorderPoint",legacy`;
export async function catalogRecord(db:Tx,id:string) {
  const product=await one<{id:string;version:number;status:string}>(db,
    `SELECT id,version,status FROM products WHERE id=$1`,[id]);
  if (!product) throw missing();
  const variants=(await db.query('SELECT '+VARIANTS+' FROM variants WHERE product_id=$1 ORDER BY legacy DESC,sku',[id])).rows;
  const images=(await db.query<{key:string;alt:string}>(
    'SELECT asset_key AS key,alt FROM product_images WHERE product_id=$1 ORDER BY position',[id])).rows;
  const pending=await one<{id:string}>(db,
    "SELECT id FROM approvals WHERE product_id=$1 AND product_version=$2 AND status='PENDING' AND expires_at>now() LIMIT 1",
    [id,product.version]);
  return {...product,variants,images,pending:!!pending};
}
async function lockProduct(db:Tx,id:string,version:number,actor:Account) {
  const row=await one<{id:string;version:number;status:string}>(db,'SELECT id,version,status FROM products WHERE id=$1 FOR UPDATE',[id]);
  if(!row) throw missing();
  if(row.version!==version) throw conflict('Phiên bản sản phẩm đã thay đổi. Tải lại trước khi sửa.');
  if(row.status!=='DRAFT' && actor.role!=='OWNER') throw denied();
  return row;
}
export async function saveVariant(db:Tx,id:string,input:Input<typeof variantInput>,actor:Account,variantId?:string) {
  const row=await lockProduct(db,id,input.version,actor);
  await requireCatalogAssets(db,[input.assetKey]);
  const fields=new Map((await definitions(db)).map(item=>[item.key,item]));
  for (const [key,value] of Object.entries(input.options)) {
    const field=fields.get(key);
    if (!field || (field.choices.length&&!field.choices.includes(value))) throw conflict('Giá trị thuộc tính biến thể chưa được cấu hình.');
  }
  const values=[input.sku,input.price,JSON.stringify(input.options),input.assetKey,input.active,input.reorderPoint];
  if (variantId) {
    const update=await db.query(
      'UPDATE variants SET sku=$1,price=$2,options=$3,asset_key=$4,active=$5,reorder_point=$6 WHERE product_id=$7 AND id=$8',
      [...values,id,variantId]);
    if (!update.rowCount) throw missing();
  } else await db.query(
    `INSERT INTO variants(tenant_id,sku,price,options,asset_key,active,reorder_point,product_id)
      VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7)`,[...values,id]);
  if (row.status==='PUBLISHED' && !await one(db,'SELECT id FROM variants WHERE product_id=$1 AND active LIMIT 1',[id]))
    throw conflict('Ngừng bán sản phẩm trước khi tắt toàn bộ biến thể.');
  await db.query('UPDATE products SET version=version+1 WHERE id=$1',[id]);
  return catalogRecord(db,id);
}
export async function saveGallery(db:Tx,id:string,input:Input<typeof galleryInput>,actor:Account) {
  await lockProduct(db,id,input.version,actor);
  await requireCatalogAssets(db,input.images.map(photo=>photo.key));
  await db.query('DELETE FROM product_images WHERE product_id=$1',[id]);
  for (const [index,photo] of input.images.entries()) await db.query(
    'INSERT INTO product_images(tenant_id,product_id,position,asset_key,alt) VALUES(current_tenant(),$1,$2,$3,$4)',
    [id,index,photo.key,photo.alt]);
  await db.query('UPDATE products SET version=version+1 WHERE id=$1',[id]);
  return catalogRecord(db,id);
}
export async function changeProductState(db:Tx,id:string,input:Input<typeof productStateInput>,actor:Account) {
  const item=await lockProduct(db,id,input.version,actor);
  const prior=input.action==='REOPEN'?'DISCONTINUED':'PUBLISHED';
  if (prior!==item.status) throw conflict('Trạng thái sản phẩm đã thay đổi.');
  await db.query('UPDATE products SET version=version+1,status=$1 WHERE id=$2',[input.action==='REOPEN'?'DRAFT':'DISCONTINUED',id]);
  return catalogRecord(db,id);
}
export async function approvalDetails(db:Tx,id:string) {
  const variants=(await db.query(
    'SELECT id,sku,price,active,options,asset_key AS "assetKey" FROM variants WHERE product_id=$1 ORDER BY id',[id])).rows;
  const images=(await db.query('SELECT asset_key AS key,alt FROM product_images WHERE product_id=$1 ORDER BY position',[id])).rows;
  return {variants,images};
}
