import {Client} from 'pg';
import {readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {verifyBuild} from './build-proof.mjs';
import assert from 'node:assert/strict';
const lab=resolve(import.meta.dirname,'../../.atelier/integration-lab/m2/.atelier/integration-lab');
assert.equal(realpathSync('.atelier/integration-lab'),lab);
const storage=join(lab,'next/.atelier/bridge');
const cfg=JSON.parse(readFileSync(join(storage,'pg-config.json')));
const db=new Client({user:'atelier_dev_migrator',password:cfg.migrator,host:'127.0.0.1',port:55480,database:'postgres'});
const rows=async sql=>(await db.query(sql)).rows;
await db.connect();
try{
 assert.equal(realpathSync((await rows('SHOW data_directory'))[0].data_directory),join(storage,'pgdata'));
 await rows('BEGIN READ ONLY');
 const migrations=await rows('SELECT name,sha256 FROM atelier_migrations ORDER BY name');
 assert.equal(migrations.length,28);
 for(const {name,sha256} of migrations){
  assert.match(name,/^(integration\/)?\d{3}_[a-z0-9_]+\.sql$/);
  const sql=readFileSync(join(lab,'next/db',name.startsWith('integration/')?name:'migrations/'+name),'utf8');
  assert.equal(createHash('sha256').update(sql.replaceAll('\r\n','\n')).digest('hex'),sha256,name);
 }
 const [counts]=await rows("SELECT count(*)::int tables,count(*) FILTER (WHERE relrowsecurity AND relforcerowsecurity)::int forced FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind='r'");
 assert.deepEqual(counts,{tables:108,forced:91});
 await rows("SET LOCAL ROLE atelier_app");
 await rows("SELECT set_config('atelier.tenant_id',(SELECT id FROM shops WHERE slug='shop-lab')::text,true)");
 const [site]=await rows('SELECT state,epoch,watermark,digest FROM site_links');
 const scopes=await rows('SELECT domain,authority,epoch FROM integration_scopes ORDER BY domain');
 const queue=await rows('SELECT state,count(*) n FROM integration_deliveries GROUP BY state');
 assert.equal(site.state,'READ_ONLY');
 assert.equal(scopes.length,3);
 assert(scopes.every(x=>x.authority==='FASHION'));
 assert.deepEqual(queue,[{state:'ACK',n:site.watermark}]);
 await rows('COMMIT');
 const path=join(lab,'state-'+Date.now()+'.json');
 writeFileSync(path,JSON.stringify({build:verifyBuild(lab).sum,counts,migrations,site,scopes,queue},null,2),{flag:'wx'});
 console.log(path,counts,site.state,site.epoch,queue);
}finally{await db.end()}
