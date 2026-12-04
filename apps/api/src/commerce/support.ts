import type { Account,Input,threadInput,threadActionInput } from '@atelier/contracts';
import { one,type Tx } from '../db.js';
import { conflict,denied,missing } from '../errors.js';

const FIELDS=`t.id,t.subject,t.status,t.buyer_id AS "buyerId",t.assigned_to AS "assignedTo",
  u.name AS customer,t.order_id AS "orderId",o.number AS "orderNumber",t.updated_at AS "updatedAt"`;
const FROM=` FROM support_threads t JOIN shop_users u ON u.tenant_id=t.tenant_id AND u.id=t.buyer_id
  LEFT JOIN orders o ON o.tenant_id=t.tenant_id AND o.id=t.order_id `;
export async function threads(db:Tx,buyer?:string) {
  return (await db.query('SELECT '+FIELDS+FROM+' WHERE ($1::uuid IS NULL OR t.buyer_id=$1) ORDER BY t.updated_at DESC LIMIT 60',[buyer??null])).rows;
}
export async function thread(db:Tx,id:string,buyer?:string) {
  const row=await one(db,'SELECT '+FIELDS+FROM+' WHERE t.id=$1 AND ($2::uuid IS NULL OR t.buyer_id=$2)',[id,buyer??null]);
  if(!row) throw missing();
  const messages=(await db.query(
    `SELECT m.id,m.body,m.created_at AS "createdAt",u.name AS author,u.role FROM support_messages m
      JOIN shop_users u ON u.tenant_id=m.tenant_id AND u.id=m.actor_id
      WHERE thread_id=$1 ORDER BY m.created_at,m.id LIMIT 100`,[id])).rows;
  return {...row,messages};
}
async function message(db:Tx,id:string,actor:string,body:string) {
  await db.query('INSERT INTO support_messages(tenant_id,thread_id,actor_id,body) VALUES(current_tenant(),$1,$2,$3)',[id,actor,body]);
  await db.query('UPDATE support_threads SET updated_at=now() WHERE id=$1',[id]);
}
export async function createThread(db:Tx,buyer:string,input:Input<typeof threadInput>) {
  if(input.orderId&&!await one(db,'SELECT id FROM orders WHERE id=$1 AND buyer_id=$2',[input.orderId,buyer])) throw missing();
  const row=await one<{id:string}>(db,
    'INSERT INTO support_threads(tenant_id,buyer_id,order_id,subject) VALUES(current_tenant(),$1,$2,$3) RETURNING id',
    [buyer,input.orderId,input.subject]);
  await message(db,row!.id,buyer,input.text);
  return thread(db,row!.id,buyer);
}
export async function actThread(db:Tx,id:string,input:Input<typeof threadActionInput>,actor:Account) {
  const row=await one<{buyerId:string;assignedTo:string|null;status:string}>(db,
    'SELECT buyer_id AS "buyerId",assigned_to AS "assignedTo",status FROM support_threads WHERE id=$1 FOR UPDATE',[id]);
  const customer=actor.role==='CUSTOMER';
  if(!row||(customer&&row.buyerId!==actor.id)) throw missing();
  if(row.status==='CLOSED') throw conflict('Hội thoại đã đóng.');
  if(customer&&input.action!=='REPLY') throw denied();
  if(input.action==='CLAIM') {
    if(row.status!=='WAITING') throw conflict('Đã có nhân viên tiếp nhận.');
    await db.query("UPDATE support_threads SET status='HUMAN',assigned_to=$1,updated_at=now() WHERE id=$2",[actor.id,id]);
  } else {
    if(!customer&&row.assignedTo!==actor.id) throw denied();
    if(input.action==='REPLY') {
      if(!input.text) throw conflict('Nhập nội dung cần gửi.');
      await message(db,id,actor.id,input.text);
    } else await db.query("UPDATE support_threads SET status='CLOSED',updated_at=now() WHERE id=$1",[id]);
  }
  return thread(db,id,customer?actor.id:undefined);
}
