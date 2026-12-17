import assert from 'node:assert/strict';
export async function workspace({lab,db,q,first,buyer,actors,order,snapshot,p,v,item,variantId,id,app,mark,cat,owner,results,storefront,combined,extended,chatCart}){
  const {retentionTick}=await app('ai-platform/triggers');
  const {quota}=await app('ai-platform/ledger');
  const access=await (await app('saas/service')).serviceAccess(db);
  assert(access.managed&&access.salesAllowed&&access.aiUnits>0);
  assert.equal(access.marketing,extended);
  const sandbox={async inShop(tenant,work){assert.equal(tenant,id);return work(db,access.aiUnits)}};
  const session=()=>first('SELECT txid_current() AS tx,pg_backend_pid() AS pid,current_tenant() AS tenant');
  const binding=await session();
  if(storefront){
   if(!combined)assert(!extended);
   await (await import('./fashion-chat.mjs')).chatDrill({lab,db,first,buyer,actors,order,snapshot,p,v,item,variantId,id,sandbox,app,mark,chatCart});
  }
  if(combined||process.argv.includes('--portal')){
   const draft=await first("INSERT INTO products(tenant_id,category_id,name,description,sku,price,stock,status) VALUES(current_tenant(),$1,$2,$3,$4,$5,0,'DRAFT') RETURNING id",[cat.id,p.name,p.description,'DRAFT-LAB',p.price]);
   await (await import('./portal.mjs')).portalDrill({lab,db,first,q,owner,actors,item,id,sandbox,app,mark,extended,draft});
  }
  const usage=await first('SELECT count(*) calls,coalesce(sum(estimated_cost),0) cost FROM ai_usage_entries');
  assert.equal(Number(usage.cost),0);assert(Number(usage.calls)>0);
  const check=await quota(db,access.aiUnits);
  assert.equal(check.reserved,0);
  assert.equal(check.used,Number((await first('SELECT sum(units) n FROM ai_usage_entries')).n));
  mark('quota',{...usage,used:check.used,reserved:check.reserved});
  if(combined){
   assert.deepEqual(await session(),binding);
   assert.equal(binding.tenant,id);
   assert.equal(results.inbox.complete,true);
   assert.equal(results.portal.complete,true);
   assert.equal(results.fashionChat.followUpWithoutBot,true);
   assert.equal(results.streamRecovery.sameKeyRuns,1);
   const agents=new Set([...results.fashionChat.runs.map(x=>x.agent),...results.portal.runs.map(x=>x.kind)]);
   assert.deepEqual([...agents].sort(),['MARKETING','OPERATIONS','OWNER','PRODUCT','REPORT','SHOPPING','SUPPLIER','SUPPORT']);
   const marketing=results.portal.runs.find(x=>x.kind==='MARKETING');
   assert.equal(marketing.state,extended?'WAITING_APPROVAL':'DENIED_PLAN');
   const handoff=await first("SELECT id FROM ai_conversations WHERE state='HUMAN' AND order_id=$1",[order.id]);
   assert(handoff);
   await q("UPDATE ai_conversations SET expires_at=now()-interval '1 second' WHERE id=$1",[handoff.id]);
   await retentionTick(db);
   assert.equal((await first("SELECT count(*)::int n FROM ai_messages WHERE conversation_id=$1",[handoff.id])).n,0);
   assert.equal((await first("SELECT count(*)::int n FROM ai_conversations WHERE id=$1",[handoff.id])).n,0);
   mark('combined',{sameTransaction:true,tenant:id,order:order.id,agents:[...agents],expiredMessages:0});
  }
}
