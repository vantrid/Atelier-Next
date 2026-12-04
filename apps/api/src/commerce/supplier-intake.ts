import type {Account,Input,SupplierIntake,supplierIntakeDecision,supplierIntakeInput} from '@atelier/contracts';
import {can} from '../auth.js';
import {contentDigest} from '../ai.js';
import {writeProduct} from '../catalog.js';
import {audit,one,type Tx} from '../db.js';
import {conflict,denied,missing} from '../errors.js';
import {agentAllowed} from '../saas/service.js';
import {event} from './policy.js';
import {saveVariant} from './store-catalog.js';
import {supply} from './inventory.js';

const FIELDS=`id,kind,state,input,digest,target_variant AS "targetVariant",target_product AS "targetProduct",
  target_version AS "targetVersion",version,reason,created_at AS "createdAt"`;
type Entry=SupplierIntake&{targetVersion:number|null};
type Source=Input<typeof supplierIntakeInput>;

export async function supplierIntakes(db:Tx,actor:Account) {
  if(!can(actor,'PURCHASE')&&!can(actor,'APPROVE')) throw denied();
  return (await db.query<Entry>('SELECT '+FIELDS+' FROM supplier_catalog_intakes ORDER BY created_at DESC LIMIT 60')).rows;
}
async function identify(db:Tx,input:Source) {
  const source=await one(db,'SELECT id FROM suppliers WHERE id=$1 AND active FOR SHARE',[input.supplierId]);
  if(!source) throw missing();
  const matches=(await db.query<{variant:string;product:string;sku:string;active:boolean;status:string;version:number}>(`
    SELECT v.id AS variant,p.id AS product,v.sku,v.active,p.status,p.version FROM variants v JOIN products p
      ON p.tenant_id=v.tenant_id AND p.id=v.product_id WHERE upper(v.sku)=$1 OR EXISTS(
        SELECT 1 FROM supplier_items s WHERE s.tenant_id=v.tenant_id AND s.variant_id=v.id AND s.supplier_id=$2
        AND upper(s.vendor_sku)=upper($3)) ORDER BY v.id LIMIT 2`,[input.sku,input.supplierId,input.vendorSku])).rows;
  if(matches.length>1||matches[0]&&matches[0].sku.toUpperCase()!==input.sku) throw conflict('SKU nhà cung cấp và SKU cửa hàng trùng với hồ sơ khác.');
  if(matches[0]) {
    const match=matches[0];
    if(!match.active||match.status==='DISCONTINUED'||input.productId&&input.productId!==match.product)
      throw conflict('SKU đang ngừng bán hoặc thuộc sản phẩm khác.');
    return {kind:'EXISTING' as const,targetVariant:match.variant,targetProduct:match.product,targetVersion:match.version};
  }
  if(input.price===null) throw conflict('Cần giá bán do người có thẩm quyền xác nhận cho SKU mới.');
  if(input.productId) {
    const target=await one<{version:number;status:string}>(db,'SELECT version,status FROM products WHERE id=$1',[input.productId]);
    if(!target||target.status==='DISCONTINUED') throw missing();
    return {kind:'NEW_VARIANT' as const,targetVariant:null,targetProduct:input.productId,targetVersion:target.version};
  }
  if(!input.name||!input.description||!input.categoryId)
    throw conflict('Sản phẩm mới cần tên, mô tả nguồn và danh mục.');
  if(!await one(db,'SELECT id FROM categories WHERE id=$1',[input.categoryId])) throw missing();
  return {kind:'NEW_PRODUCT' as const,targetVariant:null,targetProduct:null,targetVersion:null};
}
async function skuLock(db:Tx,sku:string) {
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended(current_tenant()::text||'/'||$1,91507))",[sku]);
}
export async function prepareSupplierIntake(db:Tx,actor:Account,input:Source,trace:string) {
  if(!can(actor,'PURCHASE')||!await agentAllowed(db,'PRODUCT')) throw denied();
  await skuLock(db,input.sku);
  const prior=await one<Entry>(db,'SELECT '+FIELDS+' FROM supplier_catalog_intakes WHERE request_key=$1',[input.key]);
  if(prior) {
    if(contentDigest(prior.input)!==contentDigest(input)) throw conflict('Mã tiếp nhận đã dùng cho nội dung khác.');
    return prior;
  }
  const proposal=await identify(db,input);
  const digest=contentDigest({source:input,...proposal});
  const created=(await one<Entry>(db,`INSERT INTO supplier_catalog_intakes(tenant_id,request_key,supplier_id,vendor_sku,kind,
    input,digest,target_variant,target_product,target_version,created_by) VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
    RETURNING `+FIELDS,[input.key,input.supplierId,input.vendorSku,proposal.kind,JSON.stringify(input),digest,
    proposal.targetVariant,proposal.targetProduct,proposal.targetVersion,actor.id]))!;
  await audit(db,actor.id,created.id,'supplier_intake.prepared',trace);
  return created;
}
export async function reviewSupplierIntake(db:Tx,actor:Account,id:string,data:Input<typeof supplierIntakeDecision>,trace:string) {
  if(!can(actor,'APPROVE')||!can(actor,'CATALOG_EDIT')||!can(actor,'PURCHASE')) throw denied();
  const row=await one<Entry>(db,'SELECT '+FIELDS+' FROM supplier_catalog_intakes WHERE id=$1 FOR UPDATE',[id]);
  if(!row) throw missing();
  if(row.version!==data.version||row.digest!==data.digest||row.state!=='REVIEW') throw conflict('Hồ sơ đã được xử lý hoặc đổi phiên bản.');
  let {targetProduct,targetVariant}=row;
  if(data.decision==='APPROVE') {
    if(!await agentAllowed(db,'PRODUCT')) throw denied();
    await skuLock(db,row.input.sku);
    const source=row.input;
    const current=await identify(db,source);
    if(contentDigest({source,...current})!==row.digest) throw conflict('Sản phẩm, SKU hoặc phiên bản nguồn đã thay đổi.');
    let version=current.targetVersion;
    if(row.kind==='NEW_PRODUCT') {
      const draft=await writeProduct(db,{name:source.name,sku:source.sku,description:source.description,
        categoryId:source.categoryId!,price:source.price!,stock:0,assetKey:null,attributes:[]});
      targetProduct=draft.id;version=draft.version;
      targetVariant=(await one<{id:string}>(db,'SELECT id FROM variants WHERE product_id=$1 AND sku=$2',[draft.id,source.sku]))!.id;
      await event(db,'ProductCreated',draft.id,draft.id,{productId:draft.id,version:draft.version});
    }
    if(row.kind==='NEW_VARIANT'||row.kind==='NEW_PRODUCT'&&Object.keys(source.options).length) {
      await saveVariant(db,targetProduct!,{sku:source.sku,price:source.price!,assetKey:null,active:true,
        reorderPoint:0,options:source.options,version:version!},actor,targetVariant??undefined);
      targetVariant=(await one<{id:string}>(db,'SELECT id FROM variants WHERE product_id=$1 AND sku=$2',[targetProduct,source.sku]))!.id;
    }
    await supply(db,source.supplierId,{variantId:targetVariant!,vendorSku:source.vendorSku,unitCost:source.unitCost});
  }
  const updated=(await one<Entry>(db,`UPDATE supplier_catalog_intakes SET state=$2,reason=$3,
    reviewed_by=$4,target_product=$5,target_variant=$6,version=version+1 WHERE id=$1 RETURNING `+FIELDS,
  [id,data.decision==='APPROVE'?'APPROVED':'REJECTED',data.reason,actor.id,targetProduct,targetVariant]))!;
  await audit(db,actor.id,id,'supplier_intake.'+updated.state.toLowerCase(),trace);
  return updated;
}
