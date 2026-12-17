import {createPublicKey,verify} from 'node:crypto';
import {z} from 'zod';
import {hashPassword} from '../auth.js';
import {audit,one,type Tx} from '../db.js';
import {conflict,denied,missing,parse} from '../errors.js';
import {labId} from './driver.js';
import {link} from './service.js';

// The fixture issuer attests to a specific subject and destination. The
// existing local session must independently prove control of that destination.
const claim=z.strictObject({
 issuer:z.literal('fashion-fixture'),audience:z.literal('shop-lab.localhost'),tenant:z.uuid(),site:z.uuid(),
 epoch:z.int().nonnegative(),subject:z.uuid(),user:z.uuid(),role:z.enum(['OWNER','STAFF','CUSTOMER']),
 action:z.enum(['LINK','REVOKE','RENEW','RESET']),version:z.int().positive(),expires:z.int()
});
const packet=z.strictObject({body:z.string().max(1024),signature:z.string().regex(/^[A-Za-z0-9_-]{86}$/),
 password:z.string().min(12).max(128).optional()});
export async function identify(db:Tx,actor:{id:string;role:string}|null,input:unknown,trace:string){
 const pinned=process.env.ATELIER_FIXTURE_ISSUER;
 if(!pinned)throw missing();
 const {body,signature,password}=parse(packet,input);
 const key=createPublicKey({key:Buffer.from(pinned,'base64'),format:'der',type:'spki'});
 if(key.asymmetricKeyType!=='ed25519'||!verify(null,Buffer.from(body),key,Buffer.from(signature,'base64url')))throw denied();
 const c=parse(claim,JSON.parse(body));
 const l=await link(db,true);
 if(!l||l.site!==c.site||!['ACTIVE','READ_ONLY'].includes(l.state)||l.epoch!==c.epoch||c.tenant!==labId())throw denied();
 const reset=c.action==='RESET';
 if(reset?(!password||c.role!=='CUSTOMER'):(password||!actor||actor.id!==c.user||actor.role!==c.role))throw denied();
 const user=await one(db,'SELECT role FROM shop_users WHERE id=$1 AND active FOR UPDATE',[c.user]);
 if(user?.role!==c.role)throw denied();
 const old=await one(db,'SELECT * FROM integration_subjects WHERE site_id=$1 AND (user_id=$2 OR subject=$3) FOR UPDATE',[c.site,c.user,c.subject]);
 if(c.expires<=Date.now()||c.expires>Date.now()+300000)throw denied();
 if(c.action==='LINK'){
  if(old||c.version!==1)throw conflict('Liên kết đã tồn tại.');
  await db.query('INSERT INTO integration_subjects VALUES(current_tenant(),$1,$2,$3,$4,1,true)',[c.site,c.subject,c.user,c.role]);
 }else{
  if(!old||old.user_id!==c.user||old.subject!==c.subject||old.role!==c.role||old.version+1!==c.version||
     old.active===(c.action==='RENEW'))throw conflict('Bản xác minh đã dùng hoặc không còn phù hợp.');
  await db.query('UPDATE integration_subjects SET version=$1,active=$2 WHERE site_id=$3 AND subject=$4',
   [c.version,c.action!=='REVOKE',c.site,c.subject]);
  if(reset)await db.query('UPDATE shop_users SET password_hash=$2 WHERE id=$1',[c.user,await hashPassword(password!)]);
  await db.query('DELETE FROM shop_sessions WHERE user_id=$1',[c.user]);
 }
 await audit(db,c.user,c.site,'integration.identity.'+c.action.toLowerCase(),trace);
 return {active:c.action!=='REVOKE',version:c.version,role:c.role};
}
