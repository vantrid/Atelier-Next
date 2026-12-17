// Offline, synthetic-only review. No customer secrets, payment actions or account creation.
import {z} from 'zod';
import {createHash} from 'node:crypto';
const id=z.string().regex(/^[a-z0-9-]{1,64}$/);
const money=z.int().min(0).max(1_000_000_000);
const header={id,shop:id,at:z.iso.datetime({offset:true}).refine(s=>/(Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/.test(s))};
const amount={currency:z.literal('VND'),total:money};
const schema=z.discriminatedUnion('kind',[
 z.strictObject({...header,kind:z.literal('account'),email:z.email().max(254),role:z.literal('CUSTOMER')}),
 z.strictObject({...header,kind:z.literal('order'),...amount,buyer:id,key:id,fee:money,
  lines:z.array(z.strictObject({sku:id,image:z.hash('sha256'),quantity:z.int().min(1).max(1000),price:money})).min(1).max(40)}),
 z.strictObject({...header,kind:z.literal('payment'),...amount,order:id,key:id,state:z.enum(['COD_RECEIVED','UNKNOWN'])}),
 z.strictObject({...header,kind:z.literal('refund'),...amount,payment:id,key:id})
]);
const hash=value=>createHash('sha256').update(value).digest('hex');
export function review(input,shop,products){
 const groups=new Map();
 const rows=input.map((raw,index)=>{
  const row={line:index+1,digest:hash(raw),reason:'ACCEPT'};
  let obj;
  try{obj=JSON.parse(raw)}catch{return {...row,reason:'JSON'}}
  const parsed=schema.safeParse(obj);
  if(!parsed.success)return {...row,reason:'SCHEMA'};
  const data=parsed.data;
  if(data.shop!==shop)return {...row,reason:'TENANT'};
  for(const k of ['id','email','key']){
   if(!data[k])continue;
   const key=k+':'+data[k].toLowerCase();
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(row);
  }
  row.data=data;
  return row;
 });
 for(const group of groups.values())if(group.length>1)for(const row of group)row.reason='DUPLICATE';
 const accepted=new Map(),refunded=new Map();
 for(const kind of ['account','order','payment','refund']){
  for(const r of rows.filter(x=>x.data?.kind===kind&&x.reason==='ACCEPT')){
   const d=r.data;
   const parent=accepted.get(d.buyer??d.order??d.payment);
   if(parent&&Date.parse(d.at)<Date.parse(parent.at)){r.reason='CHRONOLOGY';continue}
   if(kind==='order'){
    if(parent?.kind!=='account')r.reason='BUYER';
    else if(d.lines.some(l=>products.get(l.sku)?.shop!==shop||products.get(l.sku).image!==l.image))r.reason='ASSET_OR_SKU';
    else if(new Set(d.lines.map(l=>l.sku)).size!==d.lines.length)r.reason='DUPLICATE_LINE';
    else if(d.lines.reduce((n,l)=>n+l.price*l.quantity,d.fee)!==d.total)r.reason='AMOUNT';
   }else if(kind==='payment'){
    if(parent?.kind!=='order')r.reason='ORDER';
    else if(d.state==='UNKNOWN')r.reason='UNKNOWN';
    else if(parent.total!==d.total)r.reason='AMOUNT';
   }else if(kind==='refund'){
    if(parent?.kind!=='payment')r.reason='PAYMENT';
    else refunded.set(d.payment,(refunded.get(d.payment)??0)+d.total);
   }
   if(r.reason==='ACCEPT')accepted.set(d.id,d);
  }
  if(kind==='payment'){
   // One COD settlement per order in this contract. Quarantine every
   // candidate when a second document or an unknown result is present.
   const counts=new Map();
   for(const r of rows)if(r.data?.kind===kind)counts.set(r.data.order,1+(counts.get(r.data.order)??0));
   for(const r of rows)if(r.data?.kind===kind&&r.reason==='ACCEPT'&&counts.get(r.data.order)>1){
    r.reason='MULTIPLE_SETTLEMENTS';accepted.delete(r.data.id);
   }
  }
 }
 for(const r of rows)if(r.data?.kind==='refund'&&r.reason==='ACCEPT'&&refunded.get(r.data.payment)>accepted.get(r.data.payment).total)r.reason='EXCESS';
 return rows.map(({data,...r})=>({...r,kind:data?.kind??null}));
}

// Persist only the reviewed manifest. A changed input or policy requires a new journal.
export function stage(db,rows,afterWrite=()=>{}){
 const digest=hash(JSON.stringify(rows));
 db.exec('CREATE TABLE IF NOT EXISTS manifest(id INTEGER PRIMARY KEY CHECK(id=1), digest TEXT NOT NULL, cursor INTEGER NOT NULL) STRICT; CREATE TABLE IF NOT EXISTS review(line INTEGER PRIMARY KEY,digest TEXT,kind TEXT,reason TEXT) STRICT');
 db.prepare('INSERT OR IGNORE INTO manifest VALUES(1,?,0)').run(digest);
 let inserted=0;
 for(const row of rows){
  db.exec('BEGIN IMMEDIATE');
  try{
   const cursor=db.prepare('SELECT cursor FROM manifest WHERE digest=?').get(digest)?.cursor;
   if(cursor===undefined)throw Error('MANIFEST');
   if(row.line<=cursor){
    const prior=db.prepare('SELECT * FROM review WHERE line=?').get(row.line);
    if(!prior||['digest','kind','reason'].some(k=>prior[k]!==row[k]))throw Error('CONFLICT');
   }else{
    if(row.line!==cursor+1)throw Error('GAP');
    db.prepare('INSERT INTO review VALUES(?,?,?,?)').run(row.line,row.digest,row.kind,row.reason);
    afterWrite(row.line);
    db.prepare('UPDATE manifest SET cursor=?').run(row.line);
    inserted++;
   }
   db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error}
 }
 return inserted;
}
