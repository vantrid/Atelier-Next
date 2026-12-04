import { type StockVariant, type Supplier, type Purchase, type Input, type adjustInput,
  type purchaseInput,type receiptInput,type supplierInput,type supplyInput } from '@atelier/contracts';
import { contentDigest } from '../ai.js';
import { one,type Tx } from '../db.js';
import { conflict,Failure,missing } from '../errors.js';
import { event } from './policy.js';

type Locked = {id:string;sku:string;productId:string;physical:number;held:number;reorderPoint:number;avgCost:string|null;active:boolean};
const LOCK_VIEW = 'id,sku,product_id AS "productId",on_hand AS physical,reserved AS held,reorder_point AS "reorderPoint",avg_cost_micros AS "avgCost",active';
const STOCK_VIEW = `v.id,v.sku,v.product_id AS "productId",v.options,v.price,v.asset_key AS "assetKey",v.active,
  v.on_hand AS physical,v.reserved AS held,(v.on_hand-v.reserved) AS available,v.reorder_point AS "reorderPoint",
  v.avg_cost_micros AS "avgCost",p.name AS "productName"`;
type Movement = 'LEGACY_DRAFT'|'RECEIPT'|'ADJUST'|'RESERVE'|'RELEASE'|'SHIP'|'RETURN'|'FAILED_RETURN';
const scale = 1_000_000n;

export async function lockStock(db:Tx,ids:string[]) {
  const rows = (await db.query<Locked>(
    'SELECT '+LOCK_VIEW+' FROM variants WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE',[ids])).rows;
  if (rows.length!==new Set(ids).size) throw missing();
  return new Map(rows.map(row=>[row.id,row]));
}
export async function move(db:Tx,variant:Locked,change:{
  kind:Movement; physical:number; held:number; source:string; actor?:string; note?:string; incomingMicros?:bigint|null;
}) {
  const physical = variant.physical + change.physical;
  const held = variant.held + change.held;
  if (held<0 || physical<held || physical>1000000) {
    throw new Failure(409,'STOCK_CONFLICT','Số lượng vượt tồn có thể bán hoặc tồn đã thay đổi.');
  }
  if (change.physical===0 && change.held===0) return variant;
  const previous = variant.avgCost === null ? null : BigInt(variant.avgCost);
  let cost = previous;
  if (change.physical>0) {
    const landed = change.incomingMicros;
    if (landed === undefined || landed === null || (variant.physical>0 && previous===null)) cost=null;
    else {
      const numerator = BigInt(variant.physical)*(previous??0n)+landed;
      const divisor = BigInt(physical);
      cost=(numerator+divisor/2n)/divisor;
    }
  } else if (physical===0) cost=null;
  await db.query('UPDATE variants SET on_hand=$1,reserved=$2,avg_cost_micros=$3 WHERE id=$4',
    [physical,held,cost?.toString()??null,variant.id]);
  await db.query(
    `INSERT INTO stock_moves(tenant_id,variant_id,kind,quantity,held,source_id,physical_balance,held_balance,unit_cost_micros,note,actor_id)
     VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [variant.id,change.kind,change.physical,change.held,change.source,physical,held,
      (change.physical<0?previous:cost)?.toString()??null,change.note??null,change.actor??null]);
  const available = physical-held;
  if (variant.physical-variant.held>variant.reorderPoint && available<=variant.reorderPoint) {
    await event(db,'InventoryLow',variant.id,change.kind+'/'+change.source+'/'+variant.id,{variantId:variant.id,available});
  }
  return {...variant,physical,held,avgCost:cost?.toString()??null};
}
export async function inventory(db:Tx,q:string,page:number,low=false) {
  const query = ` FROM variants v JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id
    WHERE (strpos(lower(v.sku || ' ' || p.name), lower($1)) > 0) AND (NOT $2 OR v.on_hand-v.reserved<=v.reorder_point)`;
  const total=Number((await one<{total:string}>(db,'SELECT count(*) AS total'+query,[q,low]))!.total);
  const rows=(await db.query<StockVariant>('SELECT '+STOCK_VIEW+query+' ORDER BY v.sku LIMIT 20 OFFSET $3',[q,low,(page-1)*20])).rows;
  return {rows,page,pages:Math.max(1,Math.ceil(total/20)),total};
}
export async function movements(db:Tx,variantId:string) {
  return (await db.query(
    `SELECT id,kind,quantity,held,source_id AS "sourceId",physical_balance AS physical,held_balance AS reserved,note,
       occurred_at AS "occurredAt" FROM stock_moves WHERE variant_id=$1 ORDER BY occurred_at DESC,id LIMIT 80`,[variantId])).rows;
}
export async function adjust(db:Tx,input:Input<typeof adjustInput>,actor:string) {
  const variant=(await lockStock(db,[input.variantId])).get(input.variantId)!;
  const replay=await one<{physical:number;quantity:number;note:string}>(db,
    "SELECT physical_balance AS physical,quantity,note FROM stock_moves WHERE variant_id=$1 AND kind='ADJUST' AND source_id=$2",
    [variant.id,input.key]);
  if (replay) {
    if (replay.physical!==input.physical || replay.physical-replay.quantity!==input.expectedPhysical || replay.note!==input.reason)
      throw conflict('Mã phiếu kiểm kê đã được dùng cho dữ liệu khác.');
    return replay;
  }
  if (variant.physical!==input.expectedPhysical) throw conflict('Tồn đã thay đổi. Kiểm lại số thực tế trước khi lưu.');
  if (input.physical===variant.physical) return {physical:variant.physical,quantity:0};
  return move(db,variant,{kind:'ADJUST',physical:input.physical-variant.physical,held:0,source:input.key,actor,note:input.reason});
}

const SUPPLIER_VIEW = 'id,name,contact,coalesce(email,\'\') AS email,note,active';
export async function suppliers(db:Tx) {
  return (await db.query<Supplier>('SELECT '+SUPPLIER_VIEW+' FROM suppliers ORDER BY name LIMIT 150')).rows;
}
export async function supplier(db:Tx,input:Input<typeof supplierInput>,id?:string) {
  const values=[input.name,input.contact,input.email||null,input.note,input.active];
  const row=id ? await one<Supplier>(db,
    'UPDATE suppliers SET name=$1,contact=$2,email=$3,note=$4,active=$5 WHERE id=$6 RETURNING '+SUPPLIER_VIEW,[...values,id])
    : await one<Supplier>(db,
      'INSERT INTO suppliers(tenant_id,name,contact,email,note,active) VALUES(current_tenant(),$1,$2,$3,$4,$5) RETURNING '+SUPPLIER_VIEW,values);
  if (!row) throw missing();
  return row;
}
export async function supply(db:Tx,supplierId:string,input:Input<typeof supplyInput>) {
  await db.query(
    `INSERT INTO supplier_items(tenant_id,supplier_id,variant_id,vendor_sku,unit_cost) VALUES(current_tenant(),$1,$2,$3,$4)
     ON CONFLICT(tenant_id,supplier_id,variant_id) DO UPDATE SET vendor_sku=excluded.vendor_sku,unit_cost=excluded.unit_cost`,
    [supplierId,input.variantId,input.vendorSku,input.unitCost]);
  return supplies(db,supplierId);
}
export async function supplies(db:Tx,supplierId:string) {
  return (await db.query(
    `SELECT i.variant_id AS "variantId",v.sku,i.vendor_sku AS "vendorSku",i.unit_cost AS "unitCost"
       FROM supplier_items i JOIN variants v ON v.tenant_id=i.tenant_id AND v.id=i.variant_id
       WHERE i.supplier_id=$1 ORDER BY v.sku LIMIT 150`,[supplierId])).rows;
}

const PURCHASE_VIEW = 'o.id,o.supplier_id AS "supplierId",s.name AS supplier,o.state,o.note,o.created_at AS "createdAt"';
const PURCHASE_JOIN = ' FROM purchase_orders o JOIN suppliers s ON s.tenant_id=o.tenant_id AND s.id=o.supplier_id ';
export async function purchases(db:Tx) {
  return (await db.query<Omit<Purchase,'lines'|'receipts'>>('SELECT '+PURCHASE_VIEW+PURCHASE_JOIN+'ORDER BY o.created_at DESC LIMIT 120')).rows;
}
export async function purchase(db:Tx,id:string):Promise<Purchase> {
  const row=await one<Omit<Purchase,'lines'|'receipts'>>(db,'SELECT '+PURCHASE_VIEW+PURCHASE_JOIN+'WHERE o.id=$1',[id]);
  if (!row) throw missing();
  const lines=(await db.query<Purchase['lines'][number]>(
    `SELECT l.variant_id AS "variantId",v.sku,l.ordered,l.accepted,l.rejected,l.unit_cost AS "unitCost"
      FROM purchase_lines l JOIN variants v ON v.tenant_id=l.tenant_id AND v.id=l.variant_id WHERE purchase_id=$1 ORDER BY v.sku`,[id])).rows;
  const receipts=(await db.query<Purchase['receipts'][number]>(
    `SELECT id,extra_cost AS "extraCost",note,received_at AS "receivedAt" FROM purchase_receipts
      WHERE purchase_id=$1 ORDER BY received_at DESC`,[id])).rows;
  return {...row,lines,receipts};
}
export async function createPurchase(db:Tx,input:Input<typeof purchaseInput>,actor:string) {
  const valid=await one<{id:string}>(db,'SELECT id FROM suppliers WHERE id=$1 AND active FOR SHARE',[input.supplierId]);
  if (!valid) throw missing();
  const row=await one<{id:string}>(db,
    'INSERT INTO purchase_orders(tenant_id,supplier_id,note,created_by) VALUES(current_tenant(),$1,$2,$3) RETURNING id',
    [input.supplierId,input.note,actor]);
  for (const line of input.lines) await db.query(
    'INSERT INTO purchase_lines(tenant_id,purchase_id,variant_id,ordered,unit_cost) VALUES(current_tenant(),$1,$2,$3,$4)',
    [row!.id,line.variantId,line.quantity,line.unitCost]);
  return purchase(db,row!.id);
}
export async function receive(db:Tx,id:string,input:Input<typeof receiptInput>,actor:string) {
  const target=await one<{id:string;state:string}>(db,'SELECT id,state FROM purchase_orders WHERE id=$1 FOR UPDATE',[id]);
  if (!target) throw missing();
  const requestHash=contentDigest(input);
  const previous=await one<{hash:string}>(db,'SELECT request_hash AS hash FROM purchase_receipts WHERE purchase_id=$1 AND request_key=$2',[id,input.key]);
  if (previous) {
    if(previous.hash!==requestHash) throw conflict('Mã phiếu nhận đã được dùng với dữ liệu khác.');
    return purchase(db,id);
  }
  if (!['ORDERED','PARTIAL'].includes(target.state)) throw conflict('Đơn nhập đã đóng.');
  const open = await purchase(db,id);
  const lines=new Map(open.lines.map(line=>[line.variantId,line]));
  for (const item of input.lines) {
    const line=lines.get(item.variantId);
    if (!line || item.accepted+item.rejected>line.ordered-line.accepted-line.rejected) throw conflict('Số nhận vượt số còn lại trong đơn nhập.');
  }
  const accepted=input.lines.reduce((sum,line)=>sum+line.accepted,0);
  if (!accepted && input.extraCost) throw conflict('Phụ phí nhận cần ít nhất một sản phẩm đạt kiểm nhận.');
  const locked=await lockStock(db,input.lines.map(item=>item.variantId));
  const receipt=await one<{id:string}>(db,
    `INSERT INTO purchase_receipts(tenant_id,purchase_id,request_key,request_hash,extra_cost,note,received_by)
      VALUES(current_tenant(),$1,$2,$3,$4,$5,$6) RETURNING id`,[id,input.key,requestHash,input.extraCost,input.note,actor]);
  const totalMicros=BigInt(input.extraCost)*scale;
  let cumulative=0n;
  let allocated=0n;
  for (const item of [...input.lines].sort((a,b)=>a.variantId.localeCompare(b.variantId))) {
    const line=lines.get(item.variantId)!;
    cumulative+=BigInt(item.accepted);
    const next=accepted?totalMicros*cumulative/BigInt(accepted):0n;
    const portion=next-allocated;
    allocated=next;
    await db.query(
      `INSERT INTO receipt_lines(tenant_id,purchase_id,receipt_id,variant_id,accepted,rejected,unit_cost,allocated_micros)
       VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7)`,
      [id,receipt!.id,item.variantId,item.accepted,item.rejected,line.unitCost,portion.toString()]);
    await db.query(
      'UPDATE purchase_lines SET accepted=accepted+$1,rejected=rejected+$2 WHERE purchase_id=$3 AND variant_id=$4',
      [item.accepted,item.rejected,id,item.variantId]);
    if (item.accepted) await move(db,locked.get(item.variantId)!,{kind:'RECEIPT',physical:item.accepted,held:0,source:receipt!.id,actor,
      incomingMicros:BigInt(line.unitCost)*BigInt(item.accepted)*scale+portion});
  }
  await db.query(
    `UPDATE purchase_orders SET state=CASE WHEN EXISTS(SELECT 1 FROM purchase_lines WHERE purchase_id=$1 AND accepted+rejected<ordered)
       THEN 'PARTIAL' ELSE 'RECEIVED' END WHERE id=$1`,[id]);
  await event(db,'InventoryReceived',receipt!.id,receipt!.id,
    {purchaseId:id,lines:input.lines.map(line=>({variantId:line.variantId,accepted:line.accepted,rejected:line.rejected}))});
  return purchase(db,id);
}
