import {z} from 'zod';
import {reportInput,type Account,type Input} from '@atelier/contracts';
import {can} from '../auth.js';
import {finances} from '../commerce/finance.js';
import {one,type Tx} from '../db.js';
import {missing} from '../errors.js';

const count=z.number().int().nonnegative();
export const operationsOutput=z.object({low:count,slow:count,adjustments:count,openOrders:count,overdue:count,
  delayed:count.nullable(),failed:count.nullable(),returns:count.nullable(),tasks:count,failedWorkflows:count,
  orders:z.array(z.object({id:z.uuid(),number:z.string(),status:z.string()})).max(12)});
export async function operationsFacts(db:Tx,actor:Account) {
  const stock=await one<Pick<z.infer<typeof operationsOutput>,'low'|'slow'|'adjustments'>>(db,`SELECT
    (SELECT count(*)::int FROM variants WHERE active AND on_hand-reserved<=reorder_point) AS low,
    (SELECT count(*)::int FROM variants v JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id
      WHERE v.active AND p.status='PUBLISHED' AND v.on_hand>0 AND p.created_at<=now()-interval '30 days'
        AND NOT EXISTS(SELECT 1 FROM stock_moves s WHERE s.variant_id=v.id AND s.kind='SHIP'
          AND s.occurred_at>now()-interval '30 days')) AS slow,
    (SELECT count(*)::int FROM stock_moves m JOIN variants v ON v.tenant_id=m.tenant_id AND v.id=m.variant_id
      WHERE m.kind='ADJUST' AND m.occurred_at>now()-interval '1 day' AND abs(m.quantity)>greatest(10,v.reorder_point*2)) AS adjustments`);
  const inbox=await one<Pick<z.infer<typeof operationsOutput>,'openOrders'|'overdue'|'tasks'|'failedWorkflows'>>(db,`SELECT
    (SELECT count(*)::int FROM orders WHERE status IN ('NEW','CONFIRMED','PREPARING','PACKED')) AS "openOrders",
    (SELECT count(*)::int FROM orders WHERE status IN ('NEW','CONFIRMED','PREPARING','PACKED') AND placed_at<=now()-interval '1 day') AS overdue,
    (SELECT count(*)::int FROM ai_runs WHERE state IN ('WAITING_APPROVAL','WAITING_HUMAN')) AS tasks,
    (SELECT count(*)::int FROM ai_runs WHERE state='FAILED' AND updated_at>now()-interval '1 day') AS "failedWorkflows"`);
  const delivery=can(actor,'SHIPPING')?await one<Pick<z.infer<typeof operationsOutput>,'delayed'|'failed'>>(db,`SELECT
    count(*) FILTER(WHERE status IN ('DISPATCHED','IN_TRANSIT') AND due_at<=now())::int AS delayed,
    count(*) FILTER(WHERE status='FAILED')::int AS failed FROM shipments`):null;
  const returns=can(actor,'RETURNS')?await one<{total:number}>(db,"SELECT count(*)::int AS total FROM return_cases WHERE state IN ('REQUESTED','APPROVED','RECEIVED')"):null;
  const orders=(await db.query(`SELECT id,number,status FROM orders WHERE status IN ('NEW','CONFIRMED','PREPARING','PACKED')
      ORDER BY placed_at,id LIMIT 12`)).rows;
  return {...stock,...inbox,orders,delayed:delivery?.delayed??null,failed:delivery?.failed??null,returns:returns?.total??null};
}

export const supplierOutput=z.object({sku:z.string(),name:z.string(),available:count,reorderPoint:count,
  sold30d:count,inbound:count,quantity:count,horizonDays:count,vendors:z.array(z.object({
    name:z.string(),vendorSku:z.string(),unitCost:count,leadDays:count.nullable(),receipts:count,
  })).max(8)});
export async function supplierFacts(db:Tx,variantId:string) {
  const item=await one<{sku:string;name:string;available:number;reorderPoint:number;active:boolean}>(db,`SELECT v.sku,p.name,
    v.on_hand-v.reserved AS available,v.reorder_point AS "reorderPoint",v.active
    FROM variants v JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id WHERE v.id=$1`,[variantId]);
  if(!item) throw missing();
  const flow=await one<{sold30d:number;inbound:number}>(db,`SELECT
    (SELECT coalesce(sum(l.quantity),0)::int FROM order_lines l JOIN orders o ON o.tenant_id=l.tenant_id AND o.id=l.order_id
      WHERE l.variant_id=$1 AND o.delivered_at>=now()-interval '30 days') AS "sold30d",
    (SELECT coalesce(sum(l.ordered-l.accepted-l.rejected),0)::int FROM purchase_lines l
      JOIN purchase_orders p ON p.tenant_id=l.tenant_id AND p.id=l.purchase_id
      WHERE l.variant_id=$1 AND p.state IN ('ORDERED','PARTIAL')) AS inbound`,[variantId]);
  const vendors=(await db.query<z.infer<typeof supplierOutput>['vendors'][number]>(`SELECT s.name,i.vendor_sku AS "vendorSku",
      i.unit_cost AS "unitCost",e.days AS "leadDays",e.receipts
    FROM supplier_items i JOIN suppliers s ON s.tenant_id=i.tenant_id AND s.id=i.supplier_id
    CROSS JOIN LATERAL(SELECT ceil(avg(extract(epoch FROM (r.received_at-p.created_at))/86400))::int AS days,count(*)::int AS receipts
      FROM purchase_orders p JOIN purchase_receipts r ON r.tenant_id=p.tenant_id AND r.purchase_id=p.id
      JOIN receipt_lines l ON l.tenant_id=r.tenant_id AND l.receipt_id=r.id AND l.variant_id=i.variant_id
      WHERE p.supplier_id=s.id AND l.accepted>0 AND r.received_at>=p.created_at AND r.received_at>=now()-interval '90 days') e
    WHERE i.variant_id=$1 AND s.active ORDER BY i.unit_cost,s.id LIMIT 8`,[variantId])).rows;
  const horizonDays=7+Math.min(30,vendors[0]?.leadDays??0);
  const sold30d=flow!.sold30d;
  const inbound=flow!.inbound;
  const target=Math.max(item.reorderPoint*2,Math.ceil(sold30d*horizonDays/30));
  return {...item,sold30d,inbound,vendors,horizonDays,quantity:item.active?Math.min(5000,Math.max(0,target-item.available-inbound)):0};
}

const comparisonSummary=z.object({from:z.iso.date(),to:z.iso.date(),orders:count,revenue:z.number(),expenses:z.number(),profit:z.number().nullable()});
export const comparisonOutput=z.object({current:comparisonSummary,previous:comparisonSummary,
  changes:z.object({orders:z.number(),revenue:z.number(),expenses:z.number(),profit:z.number().nullable()}),
  best:z.array(z.object({name:z.string(),quantity:count})),slow:z.array(z.object({sku:z.string(),name:z.string(),available:count})).max(6),
  trend:z.array(z.object({day:z.string(),revenue:z.number()})),hypothesis:z.string().nullable()});
export async function compareFacts(db:Tx,input:Input<typeof reportInput>) {
  const current=await finances(db,input);
  const from=Date.parse(input.from+'T00:00:00Z');
  const to=Date.parse(input.to+'T00:00:00Z');
  const day=86400000;
  const previous=await finances(db,{from:new Date(from-(to-from+day)).toISOString().slice(0,10),
    to:new Date(from-day).toISOString().slice(0,10),bucket:input.bucket});
  const slow=(await db.query(`SELECT v.sku,p.name,v.on_hand-v.reserved AS available
    FROM variants v JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id
    WHERE v.active AND p.status='PUBLISHED' AND v.on_hand>v.reserved AND NOT EXISTS(
      SELECT 1 FROM order_lines l JOIN orders o ON o.tenant_id=l.tenant_id AND o.id=l.order_id
      WHERE l.variant_id=v.id AND (o.delivered_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN $1::date AND $2::date)
    ORDER BY v.sku LIMIT 6`,[input.from,input.to])).rows;
  return {current,previous,changes:{orders:current.orders-previous.orders,revenue:current.revenue-previous.revenue,
    expenses:current.expenses-previous.expenses,profit:current.profit!==null&&previous.profit!==null?current.profit-previous.profit:null},
    best:current.best,slow,trend:current.trend,hypothesis:current.revenue<previous.revenue?
      'Doanh thu đã giảm. Kiểm tra số đơn giao thành công và tiền hoàn trước khi kết luận nguyên nhân.':null};
}
