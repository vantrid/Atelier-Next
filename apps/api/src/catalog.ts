import type { Brand, Catalog, Category, Product, ProductInput } from '@atelier/contracts';
import { type Tx, one } from './db.js';
import { conflict, missing } from './errors.js';
import { randomUUID } from 'node:crypto';
import { lockStock, move } from './commerce/inventory.js';
import { requireCatalogAssets } from './commerce/media.js';

const BRAND = 'name, logo, eyebrow, headline, description, theme, layout, accent, hero_asset AS "heroAsset"';
const PRODUCT = `p.id, p.sku, p.name, p.description, p.price, p.stock, p.attributes,
  p.version, p.status, p.asset_key AS "assetKey", p.category_id AS "categoryId", c.name AS category`;
const FROM_PRODUCT = ' FROM products p JOIN categories c ON c.id=p.category_id AND c.tenant_id=p.tenant_id ';
const live = ` JOIN LATERAL (SELECT min(v.price) AS price,coalesce(sum(v.on_hand-v.reserved),0)::int AS stock
  FROM variants v WHERE v.tenant_id=p.tenant_id AND v.product_id=p.id AND v.active) availability ON availability.price IS NOT NULL `;
const searchable =
  "strpos(lower(p.name || ' ' || p.description || ' ' || p.sku || ' ' || c.name), lower($1)) > 0";

export async function brand(db: Tx) {
  const row = await one<Brand>(db, 'SELECT ' + BRAND + ' FROM brands');
  if (!row) throw missing();
  return row;
}
export async function writeBrand(db: Tx, input: Brand, create = false) {
  await requireCatalogAssets(db,[input.heroAsset]);
  const values = [input.name,input.logo,input.eyebrow,input.headline,input.description,
    input.theme,input.layout,input.accent,input.heroAsset];
  if (create) {
    await db.query(
      `INSERT INTO brands(tenant_id,name,logo,eyebrow,headline,description,theme,layout,accent,hero_asset)
       VALUES (current_tenant(),$1,$2,$3,$4,$5,$6,$7,$8,$9)`, values);
  } else {
    await db.query(
      'UPDATE brands SET name=$1,logo=$2,eyebrow=$3,headline=$4,description=$5,theme=$6,layout=$7,accent=$8,hero_asset=$9',
      values);
  }
  return brand(db);
}
export async function catalog(db: Tx, q = '', category?: string, privateView = false): Promise<Catalog> {
  const categories = (await db.query<Category>('SELECT id,name,slug FROM categories ORDER BY name,id LIMIT 100')).rows;
  const visibility = privateView ? '' : " AND p.status='PUBLISHED'";
  const view=privateView ? PRODUCT : PRODUCT.replace('p.price, p.stock','availability.price, availability.stock');
  const products = (await db.query<Product>(
    'SELECT ' + view + FROM_PRODUCT + (privateView?'':live) + 'WHERE ' + searchable + ' AND ($2::text IS NULL OR c.slug=$2)' + visibility
    + ' ORDER BY p.name,p.id LIMIT 100',
    [q,category ?? null])).rows;
  return { categories, products };
}
export async function searchCatalog(db: Tx, query: string) {
  return (await db.query<Pick<Product, 'id' | 'name' | 'price' | 'stock'>>(
    'SELECT p.id, p.name, availability.price, availability.stock' + FROM_PRODUCT + live + "WHERE p.status='PUBLISHED' AND "
    + searchable + ' ORDER BY p.name,p.id LIMIT 6', [query])).rows;
}
export function product(db: Tx, id: string, lock = false) {
  return one<Product>(db, 'SELECT ' + PRODUCT + FROM_PRODUCT + 'WHERE p.id=$1' + (lock ? ' FOR UPDATE OF p' : ''), [id]);
}
export async function writeProduct(db: Tx, input: ProductInput, change?: { id: string; version: number }) {
  await requireCatalogAssets(db,[input.assetKey]);
  const values = [input.name,input.sku,input.description,input.categoryId,input.price,
    input.stock,input.assetKey,JSON.stringify(input.attributes)];
  if (change) {
    const before=await product(db,change.id,true);
    if(!before) throw missing();
    const result = await db.query(
      `UPDATE products SET name=$1,sku=$2,description=$3,category_id=$4,price=$5,stock=$6,asset_key=$7,
          attributes=$8,version=version+1 WHERE id=$9 AND version=$10 AND status='DRAFT'`,
      [...values,change.id,change.version]);
    if (!result.rowCount) {
      if (!await product(db, change.id)) throw missing();
      throw conflict('Sản phẩm đã thay đổi hoặc đã được đăng.');
    }
    const baseline=await one<{id:string;sku:string}>(db,'SELECT id,sku FROM variants WHERE product_id=$1 AND legacy',[change.id]);
    if(baseline) {
      if(input.stock!==before.stock) {
        const used=await one(db,"SELECT id FROM stock_moves WHERE variant_id=$1 AND kind NOT IN ('OPENING','LEGACY_DRAFT') LIMIT 1",[baseline.id]);
        if(used) throw conflict('Dùng Kho hàng để điều chỉnh SKU đã có chứng từ kho.');
        const locked=(await lockStock(db,[baseline.id])).get(baseline.id)!;
        await move(db,locked,{kind:'LEGACY_DRAFT',physical:input.stock-locked.physical,held:0,source:randomUUID(),note:'Cập nhật số dư nháp'});
      }
      await db.query(`UPDATE variants SET sku=CASE WHEN $1 THEN $2 ELSE sku END,
        price=CASE WHEN $3 THEN $4 ELSE price END,asset_key=CASE WHEN $5 THEN $6 ELSE asset_key END WHERE id=$7`,
        [input.sku!==before.sku,input.sku,input.price!==before.price,input.price,input.assetKey!==before.assetKey,input.assetKey,baseline.id]);
    }
    return (await product(db, change.id))!;
  }
  const created = await one<{ id: string }>(db,
    `INSERT INTO products(tenant_id,name,sku,description,category_id,price,stock,asset_key,attributes)
      VALUES (current_tenant(),$1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, values);
  return (await product(db, created!.id))!;
}
