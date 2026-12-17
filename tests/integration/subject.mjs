import {sign,randomUUID,createPrivateKey} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

export async function exercise({v,owner,staff,customer,database,login,mark}){
 const key=createPrivateKey(readFileSync(0));
 const proof=(claim)=>{
  const body=JSON.stringify({issuer:'fashion-fixture',audience:'shop-lab.localhost',tenant:v.tenant,site:v.site,epoch:v.epoch,
    expires:Date.now()+120000,...claim});
  return {body,signature:sign(null,Buffer.from(body),key).toString('base64url')};
 };
 const account=async actor=>(await actor.request('auth/me')).data.account;
 const address=randomUUID()+'@example.test';
 const user={email:address,password:randomUUID()};
 const input={...user,name:'Khách mẫu'};
 assert.equal((await customer.request('auth/register',input)).code,201);
 assert.equal((await customer.request('auth/register',input)).code,409);
 const first=await login('customer','shop-lab',user),second=await login('customer','shop-lab',user);
 const a=await account(first);
 assert.equal(a.role,'CUSTOMER');
 const claim={user:a.id,subject:randomUUID(),role:a.role,action:'LINK',version:1};
 const code=proof(claim);
 for(const fields of [{tenant:randomUUID()},{site:randomUUID()},{epoch:v.epoch+1},{expires:Date.now()-1},{role:'OWNER'}])
  await first.api('identity',proof({...claim,...fields}),403);
 await first.api('identity',{...code,signature:'A'.repeat(86)},403);
 await first.api('identity',proof({...claim,role:'PLATFORM_ADMIN'}),400);
 await first.api('identity',proof({...claim,session:'excluded'}),400);
 await customer.api('identity',code,403);
 const link=await Promise.all([first,second].map(x=>x.request('integration/identity',code)));
 assert.deepEqual(link.map(x=>x.code).sort(),[201,409]);
 await first.api('identity',code,409);
 await first.api('identity',proof({...claim,subject:randomUUID()}),409);
 await customer.api('identity',proof({...claim,user:(await account(customer)).id}),409);
 await first.api('identity',proof({...claim,action:'REVOKE',version:2}));
 for(const actor of [first,second])assert.equal(await account(actor),null);
 const renewed=await login('customer','shop-lab',user);
 const renew=proof({...claim,action:'RENEW',version:3});
 await renewed.api('identity',renew);
 assert.equal(await account(renewed),null);
 const reset={...proof({...claim,action:'RESET',version:4}),password:randomUUID()};
 await renewed.api('identity',reset);
 await renewed.api('identity',reset,409);
 assert.equal((await renewed.request('auth/login',user)).code,401);
 const fresh=await login('customer','shop-lab',{email:address,password:reset.password});
 assert.equal((await account(fresh)).id,a.id);
 await fresh.api('shop',null,403);
 await fresh.api('identity',proof({...claim,action:'REVOKE',version:5}));
 assert.equal(await account(fresh),null);
 // Only the disposable new CUSTOMER is disabled, never a launcher account.
 await database.query('BEGIN');
 await database.query("SELECT set_config('atelier.tenant_id',$1,true)",[v.tenant]);
 assert.equal((await database.query(`UPDATE shop_users SET active=false WHERE id=$1 AND email=$2 AND role='CUSTOMER'
  AND EXISTS(SELECT 1 FROM integration_subjects WHERE user_id=$1 AND NOT active AND version=5)`,[a.id,address])).rowCount,1);
 await database.query('COMMIT');
 assert.equal((await fresh.request('auth/login',{email:address,password:reset.password})).code,401);
 await fresh.api('identity',{...proof({...claim,action:'RESET',version:6}),password:randomUUID()},403);
 for(const actor of [owner,staff]){
  const {id,role}=await account(actor);
  await database.query('BEGIN');
  await database.query("SELECT set_config('atelier.tenant_id',$1,true)",[v.tenant]);
  const [prior]=(await database.query('SELECT * FROM integration_subjects WHERE user_id=$1',[id])).rows;
  await database.query('ROLLBACK');
  const scoped={user:id,role,subject:prior?.subject??randomUUID(),version:(prior?.version??0)+1};
  const result=await actor.api('identity',proof({...scoped,action:prior?'RENEW':'LINK'}));
  assert.equal(result.role,role);
  const live=prior?await login(role.toLowerCase()):actor;
  await live.api('identity',{...proof({...scoped,version:scoped.version+1,action:'RESET'}),password:randomUUID()},403);
  await live.api('identity',proof({...scoped,version:scoped.version+1,action:'REVOKE'}));
  assert.equal(await account(live),null);
 }
 assert.equal((await database.query('SELECT 1 FROM integration_subjects')).rowCount,0);
 await database.query('BEGIN');
 await database.query("SELECT set_config('atelier.tenant_id',(SELECT id::text FROM shops WHERE slug='nep'),true)");
 assert.equal((await database.query('SELECT 1 FROM integration_subjects')).rowCount,0);
 await database.query('ROLLBACK');
 mark('IT08.DM11',{roles:['CUSTOMER','OWNER','STAFF'],issuer:'synthetic Ed25519',activation:[201,409],
  duplicateEmail:409,revokedSessions:2,invalidScope:403,expired:403,replay:409,wrongPassword:401,
  renewal:true,reset:true,platformDenied:true,foreignRows:0,disabledLogin:401,disabledReset:403});
}
