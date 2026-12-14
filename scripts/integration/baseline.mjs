import { startLocalDb,secret } from '../local-db.mjs';
import { seed } from '../fixtures.mjs';
import { backupDatabase,restoreDatabase,makeRestoreTarget } from '../backup.mjs';
import { migrate } from '../migrate.mjs';
import { Client } from 'pg';
import { DatabaseSync } from 'node:sqlite';
import { mkdir,readFile,writeFile,realpath } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const root=await realpath('.');
assert(root.endsWith('integration-lab\\next'));
const fashion=resolve('../fashion');
const out=resolve('../baseline-'+Date.now());
await mkdir(out);
const hash=b=>createHash('sha256').update(b).digest('hex');
const stats={};
const {backupShop,restoreShop}=await import(pathToFileURL(join(fashion,'scripts/backup-library.mjs')));
const {default:processEnv}=await import('./environment.mjs');
const origin='http://127.0.0.1:3801';
async function run(dbPath,check){
 const app=spawn(process.execPath,['server/index.mjs'],{cwd:fashion,windowsHide:true,env:{...processEnv(),DB_PATH:dbPath,PORT:'3801',AI_TEST_PROVIDER:'fixture',NODE_ENV:'test',ADMIN_PASSWORD:secret()}});
 const exited=once(app,'exit');
 try{
  for(let i=0;i<70;i++){
   if(app.exitCode!==null)throw Error('Fashion stopped');
   if((await fetch(origin+'/api/health').catch(()=>null))?.ok)break;
   await delay(200);
  }
  const products=await (await fetch(origin+'/api/products')).json();
  assert(products.length>0);
  await check(products);
 }finally{app.kill();await exited}
}
const source=join(out,'source/shop.sqlite'),restored=join(out,'restore/shop.sqlite');
await run(source,async products=>{
 stats.catalog=hash(JSON.stringify(products));
 stats.products=products.length;
 const browser=await chromium.launch({channel:'chrome',args:['--no-proxy-server']});
 try{
  const page=await browser.newPage();
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  for(const width of [375,768,1024,1440]){
   await page.setViewportSize({width,height:900});
   await page.goto(origin+'/shop');
   await page.getByText(products[0].name,{exact:true}).first().waitFor({timeout:12000});
   await page.screenshot({path:join(out,'store-'+width+'.png'),fullPage:true});
  }
 }finally{await browser.close()}
});
const image=await readFile(join(fashion,'public/products/demo/shirt.webp'));
await writeFile(join(out,'source/uploads/fixture.webp'),image);
await backupShop(source,join(out,'sqlite-backup'));
await restoreShop(join(out,'sqlite-backup'),restored);
assert.equal(hash(await readFile(join(out,'restore/uploads/fixture.webp'))),hash(image));
await run(restored,async products=>assert.equal(hash(JSON.stringify(products)),stats.catalog));
const sqlite=new DatabaseSync(restored,{readOnly:true});
stats.columns=sqlite.prepare("select m.name as t,p.name as c from sqlite_schema m,pragma_table_info(m.name) p where m.type='table' and m.name not like 'sqlite_%'").all().length;
sqlite.close();
const cluster=await startLocalDb(resolve('.atelier/test-restore-'+Date.now()),55480,{includeHomeware:true});
try{
 await seed(cluster.migrationUrl,cluster.accounts,{includeHomeware:true,pilot:true});
 const db=new Client({connectionString:cluster.migrationUrl});
 await db.connect();
 const sql='select slug,(select count(*) from products where tenant_id=shops.id) as products,(select count(*) from orders where tenant_id=shops.id) as orders from shops order by slug';
 const file=join(out,'pg.atbackup'),key=secret();
 await writeFile(resolve('.atelier/baseline-key-'+out.split('-').pop()),key,{flag:'wx'});
 try{
  stats.demo=(await db.query(sql)).rows;
  assert.deepEqual(stats.demo.map(x=>x.slug),['bep','moc','nep']);
  stats.schema=(await db.query("select count(*) tables,count(*) filter(where relforcerowsecurity) forced from pg_class where relnamespace='public'::regnamespace and relkind='r'")).rows[0];
  await backupDatabase(db,{file,key});
 }finally{await db.end()}
 const target=await makeRestoreTarget(cluster);
 await migrate(target);
 const copy=new Client({connectionString:target});
 await copy.connect();
 try{
  stats.restore=await restoreDatabase(copy,{file,key});
  assert.deepEqual((await copy.query(sql)).rows,stats.demo);
 }finally{await copy.end()}
}finally{await cluster.stop()}
await writeFile(join(out,'baseline.json'),JSON.stringify(stats,null,2));
console.log(out,stats);
