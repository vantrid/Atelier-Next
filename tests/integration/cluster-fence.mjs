import {Client} from 'pg';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';

// Tables and triggers exist only on this disposable PostgreSQL restore.
export async function install({db,tenant,database,history,mark}){
 assert.match(database,/^atelier_restore_[a-f0-9]{12}$/);
 assert.equal((await db.query('SELECT current_database() d')).rows[0].d,database);
 assert(history?.digest);
 const q=(s,a)=>db.query(s,a);
 await q('BEGIN');
 try{
  await q(readFileSync(new URL('../../db/integration/026_delivery_session.sql',import.meta.url),'utf8'));
  await q(`CREATE TABLE drill_gate(scope text PRIMARY KEY,epoch int NOT NULL,state text NOT NULL,
   digest text NOT NULL,probe boolean NOT NULL DEFAULT false);
   CREATE TABLE drill_skus(tenant_id uuid NOT NULL,source_product uuid NOT NULL,source_variant text NOT NULL,
    variant uuid NOT NULL,PRIMARY KEY(tenant_id,source_product,source_variant),UNIQUE(tenant_id,variant),
    FOREIGN KEY(tenant_id,variant) REFERENCES variants(tenant_id,id));
   CREATE TABLE drill_baskets(tenant_id uuid NOT NULL,subject text NOT NULL,lane text CHECK(lane IN ('SHOP','CHAT')),
    revision int NOT NULL DEFAULT 0,items jsonb NOT NULL DEFAULT '[]',ticket text,expires timestamptz,
    buyer uuid,epoch int,PRIMARY KEY(tenant_id,subject,lane),UNIQUE(tenant_id,ticket));
   CREATE TABLE drill_history(tenant_id uuid NOT NULL,origin_id uuid NOT NULL,kind text NOT NULL,
    opening jsonb NOT NULL,PRIMARY KEY(tenant_id,origin_id),UNIQUE(tenant_id,kind));
   CREATE TABLE drill_events(tenant_id uuid NOT NULL,origin_id uuid NOT NULL,action text NOT NULL,
    actor uuid NOT NULL,epoch int NOT NULL,body jsonb NOT NULL,created timestamptz DEFAULT clock_timestamp(),
    PRIMARY KEY(tenant_id,origin_id,action),FOREIGN KEY(tenant_id,origin_id) REFERENCES drill_history,
    FOREIGN KEY(tenant_id,actor) REFERENCES shop_users);
   GRANT SELECT,UPDATE(probe) ON drill_gate TO atelier_app;
   GRANT UPDATE ON drill_baskets TO atelier_app`);
  for(const table of ['drill_skus','drill_baskets','drill_history','drill_events']){
   await q('ALTER TABLE '+table+' ENABLE ROW LEVEL SECURITY; ALTER TABLE '+table+' FORCE ROW LEVEL SECURITY; '+
    'CREATE POLICY tenant_scope ON '+table+' TO atelier_app USING (tenant_id=current_tenant()) WITH CHECK(tenant_id=current_tenant()); GRANT SELECT,INSERT ON '+table+' TO atelier_app');
  }
  await q("INSERT INTO drill_gate(scope,epoch,state,digest) VALUES($1,1,'FROZEN',$2)",[database,history.digest]);
  assert.equal(history.opening.length,8);
  for(const row of history.opening){
   assert(!['UNKNOWN','CONFLICT'].includes(row.settlement));
   await q('INSERT INTO drill_history VALUES($1,$2,$3,$4)',[tenant,row.id,row.kind,row]);
  }
  await q(`CREATE FUNCTION public.drill_fence() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
    SET search_path=pg_catalog,public AS $$
    DECLARE g public.drill_gate;
    BEGIN
     SELECT * INTO STRICT g FROM public.drill_gate WHERE scope=current_database() FOR SHARE;
     IF g.state<>'NEXT' OR g.epoch::text IS DISTINCT FROM current_setting('atelier.drill_epoch',true) THEN
       RAISE EXCEPTION 'STALE_COMMERCE_EPOCH';
     END IF;
     RETURN NULL;
    END $$`);
  const tables=(await q("SELECT quote_ident(tablename) t FROM pg_tables WHERE schemaname='public' AND tablename<>'drill_gate' ORDER BY tablename")).rows;
  for(const {t} of tables)await q('CREATE TRIGGER zz_drill BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.'+t+' FOR EACH STATEMENT EXECUTE FUNCTION public.drill_fence()');
  assert.equal((await q("UPDATE drill_gate SET state='NEXT',epoch=2 WHERE scope=$1 AND digest=$2 AND state='FROZEN'",[database,history.digest])).rowCount,1);
  await q('COMMIT');
  mark('commerceGate',{scope:database,tables:tables.length,epoch:2,opening:history.digest});
 }catch(e){await q('ROLLBACK');throw e}
}
export async function admitHistory(db,history,owner,mark){
 const {opening,price}=history;
 const decisions=[];
 for(const row of opening){
  if(row.kind==='unknown'){assert.equal(row.settlement,'CANCELLED');continue}
  const cancel=row.kind==='held',paid=row.kind==='paid';
  const returned=['shipping','return_requested'].includes(row.kind);
  const action=cancel?'CANCEL':'COMPLETE';
  const body={origin:'FASHION',writer:'NEXT',id:row.id,prior:row.status,kind:row.kind,
   status:cancel?'cancelled':'completed',recorded:cancel||paid?0:price,
   codDelta:cancel||paid?0:price-row.collected,refund:returned?price:0,stockDelta:cancel||row.kind==='shipping'?1:0};
  const insert=async payload=>{
   const r=await db.query(`INSERT INTO drill_events(tenant_id,origin_id,action,actor,epoch,body)
     SELECT current_tenant(),h.origin_id,$2,u.id,g.epoch,$4 FROM drill_history h CROSS JOIN drill_gate g
     JOIN shop_users u ON u.id=$3 AND u.role='OWNER' AND u.active
     WHERE h.origin_id=$1 AND g.scope=current_database() AND h.opening->>'status'=$5 AND g.digest=$6
     ON CONFLICT DO NOTHING`,[row.id,action,owner.id,payload,row.status,history.digest]);
   if(!r.rowCount){
    const prior=(await db.query('SELECT body FROM drill_events WHERE origin_id=$1 AND action=$2',[row.id,action])).rows[0];
    if(!prior||JSON.stringify(Object.entries(prior.body).sort())!==JSON.stringify(Object.entries(payload).sort()))throw Error('DELTA_CONFLICT');
   }
   return r.rowCount;
  };
  assert.equal(await insert(body),1);assert.equal(await insert(body),0);
  await assert.rejects(insert({...body,refund:price+1}),/DELTA_CONFLICT/);
  decisions.push(body);
 }
 assert.equal(decisions.length,7);
 mark('historyActions',{actor:'OWNER',origin:'FASHION',epoch:2,events:decisions,duplicates:0});
}
export async function drain({admin,conn,tenant,database,mark}){
 const client=options=>new Client({...conn,database,options});
 for(const setting of ['','-c atelier.drill_epoch=1']){
  const stale=client(setting);await stale.connect();
  try{
   await stale.query('BEGIN');await stale.query("SELECT set_config('atelier.tenant_id',$1,true)",[tenant]);
   await assert.rejects(stale.query('UPDATE variants SET price=price'),/STALE_COMMERCE_EPOCH/);
  }finally{await stale.end()}
 }
 const worker=client('-c atelier.drill_epoch=2');await worker.connect();
 try{
  await worker.query('BEGIN');await worker.query("SELECT set_config('atelier.tenant_id',$1,true)",[tenant]);
  const pid=(await worker.query('SELECT pg_backend_pid() pid')).rows[0].pid;
  // Opening a write statement takes the same shared fence as a job executing after a restart.
  const change=await worker.query("UPDATE drill_baskets SET expires=null,ticket=null WHERE lane='CHAT'");
  assert(change.rowCount>0);
  const blocker=(await admin.query('SELECT pg_backend_pid() pid')).rows[0].pid;
  const wait=admin.query("UPDATE drill_gate SET state='FROZEN',epoch=3 WHERE epoch=2 AND state='NEXT'");
  let blocked=false;
  for(let n=0;n<40;n++){
   if((await worker.query('SELECT $1::int=ANY(pg_blocking_pids($2)) blocked',[pid,blocker])).rows[0].blocked){blocked=true;break}
   await delay(15);
  }
  await worker.query('COMMIT');
  assert.equal((await wait).rowCount,1);assert(blocked);
  await assert.rejects(worker.query('UPDATE drill_baskets SET expires=null'),/STALE_COMMERCE_EPOCH/);
  mark('drain',{epoch:3,blocked,missingDenied:true,oldDenied:true,lateDenied:true});
 }finally{await worker.end()}
}
