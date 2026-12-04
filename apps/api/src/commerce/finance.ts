import type { Input, Report, expenseInput, reportInput } from '@atelier/contracts';
import { one,type Tx } from '../db.js';

const zone="AT TIME ZONE 'Asia/Ho_Chi_Minh'";
const between = (field:string) => '('+field+' '+zone+')::date BETWEEN $1::date AND $2::date';
export async function finances(db:Tx,input:Input<typeof reportInput>):Promise<Report> {
  const args=[input.from,input.to];
  const summary=await one<{
    orders:number;orderValue:number;gross:number;cod:number;online:number;reconciled:number;refunds:number;revenueRefunds:number;expenses:number;
    cost:number;costRestored:number;unknownCostLines:number;expenseReviewed:boolean;
  }>(db,`SELECT
    (SELECT count(*)::int FROM orders WHERE ${between('placed_at')}) AS orders,
    (SELECT coalesce(sum(total),0)::float8 FROM orders WHERE status NOT IN ('CANCELLED','DELIVERY_FAILED') AND ${between('placed_at')}) AS "orderValue",
    (SELECT coalesce(sum(total),0)::float8 FROM orders WHERE ${between('delivered_at')}) AS gross,
    (SELECT coalesce(sum(captured),0)::float8 FROM order_payments WHERE provider='COD' AND ${between('paid_at')}) AS cod,
    (SELECT coalesce(sum(captured),0)::float8 FROM order_payments WHERE provider='VNPAY_MOCK' AND ${between('paid_at')}) AS online,
    (SELECT coalesce(sum(captured),0)::float8 FROM order_payments WHERE ${between('reconciled_at')}) AS reconciled,
    (SELECT coalesce(sum(amount),0)::float8 FROM refunds WHERE ${between('created_at')}) AS refunds,
    (SELECT coalesce(sum(r.amount),0)::float8 FROM refunds r JOIN orders o ON o.tenant_id=r.tenant_id AND o.id=r.order_id
      WHERE o.delivered_at IS NOT NULL AND ${between('r.created_at')}) AS "revenueRefunds",
    (SELECT coalesce(sum(amount),0)::float8 FROM shop_expenses WHERE posting_date BETWEEN $1::date AND $2::date) AS expenses,
    (SELECT coalesce(sum(l.cogs_micros),0)::float8/1000000 FROM order_lines l JOIN orders o ON o.tenant_id=l.tenant_id AND o.id=l.order_id
       WHERE ${between('o.delivered_at')}) AS cost,
    (SELECT coalesce(sum(l.cogs_micros::numeric*r.restocked/l.quantity),0)::float8/1000000
       FROM return_lines r JOIN return_cases c ON c.tenant_id=r.tenant_id AND c.id=r.return_id
       JOIN order_lines l ON l.tenant_id=r.tenant_id AND l.order_id=r.order_id AND l.variant_id=r.variant_id
       WHERE ${between('c.received_at')}) AS "costRestored",
    ((SELECT count(*) FROM order_lines l JOIN orders o ON o.tenant_id=l.tenant_id AND o.id=l.order_id
       WHERE l.cogs_micros IS NULL AND ${between('o.delivered_at')}) +
     (SELECT count(*) FROM return_lines r JOIN return_cases c ON c.tenant_id=r.tenant_id AND c.id=r.return_id
       JOIN order_lines l ON l.tenant_id=r.tenant_id AND l.order_id=r.order_id AND l.variant_id=r.variant_id
       WHERE l.cogs_micros IS NULL AND r.restocked>0 AND ${between('c.received_at')}))::int AS "unknownCostLines",
    EXISTS(SELECT 1 FROM report_reviews WHERE start_day=$1::date AND end_day=$2::date) AS "expenseReviewed"`,args);
  const trend=(await db.query<Report['trend'][number]>(
    `WITH changes AS (
       SELECT delivered_at AS happened,total AS value FROM orders WHERE ${between('delivered_at')}
       UNION ALL SELECT r.created_at,-r.amount FROM refunds r JOIN orders o ON o.tenant_id=r.tenant_id AND o.id=r.order_id
       WHERE o.delivered_at IS NOT NULL AND ${between('r.created_at')}
     ) SELECT date_trunc($3,(happened ${zone}))::date::text AS day,sum(value)::float8 AS revenue
       FROM changes GROUP BY 1 ORDER BY 1`,[...args,input.bucket??'day'])).rows;
  const best=(await db.query<Report['best'][number]>(
    `SELECT max(l.snapshot->>'name') AS name,sum(l.quantity)::int AS quantity,sum(l.quantity::bigint*l.unit_price)::float8 AS revenue
       FROM order_lines l JOIN orders o ON o.tenant_id=l.tenant_id AND o.id=l.order_id
       WHERE ${between('o.delivered_at')} GROUP BY l.snapshot->>'productId'
       ORDER BY quantity DESC,name LIMIT 8`,args)).rows;
  const s=summary!;
  const revenue=s.gross-s.revenueRefunds;
  const cogs=s.unknownCostLines?null:Math.round(s.cost-s.costRestored);
  return {from:input.from,to:input.to,orders:s.orders,orderValue:s.orderValue,revenue,cogs,expenses:s.expenses,cod:s.cod,online:s.online,reconciled:s.reconciled,
    refunds:s.refunds,profit:cogs!==null&&s.expenseReviewed?revenue-cogs-s.expenses:null,
    unknownCostLines:s.unknownCostLines,expenseReviewed:s.expenseReviewed,trend,best};
}
export async function expense(db:Tx,input:Input<typeof expenseInput>,actor:string) {
  const row=await one<{id:string}>(db,`INSERT INTO shop_expenses(tenant_id,posting_date,amount,note,actor_id)
    VALUES(current_tenant(),$1,$2,$3,$4) RETURNING id`,[input.day,input.amount,input.note,actor]);
  await db.query('DELETE FROM report_reviews WHERE $1::date BETWEEN start_day AND end_day',[input.day]);
  return row!;
}
export async function closeExpenses(db:Tx,input:Input<typeof reportInput>,actor:string) {
  await db.query(`INSERT INTO report_reviews(tenant_id,start_day,end_day,actor_id)
    VALUES(current_tenant(),$1,$2,$3) ON CONFLICT(tenant_id,start_day,end_day) DO UPDATE SET actor_id=excluded.actor_id,reviewed_at=now()`,
    [input.from,input.to,actor]);
  return finances(db,input);
}
