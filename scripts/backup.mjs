import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
import {mkdir,readFile,realpath,writeFile} from 'node:fs/promises';
import {dirname,join,relative,resolve} from 'node:path';
import {Client} from 'pg';
import {localBase,projectRoot} from './local-db.mjs';

const FORMAT='atelier-pg-logical-v1';
const LIMIT=64*1024*1024;
const ephemeral=new Set(['platform_sessions','shop_sessions','saas_owner_invites']);
const publicMetadata=new Set(['platform_users','ai_providers','ai_models','ai_model_routes','saas_plans','saas_plan_versions','saas_pricing']);
const quote=name=>'"'+name.replaceAll('"','""')+'"';
const table=name=>'public.'+quote(name);
const checksum=body=>createHash('sha256').update(body).digest('hex');
const schema=async db=>(await db.query('SELECT name,sha256 FROM atelier_migrations ORDER BY name')).rows;
const sha=value=>checksum(JSON.stringify(value));

async function inventory(db) {
  const {rows}=await db.query(`SELECT c.relname AS name,
    array_agg(a.attname::text ORDER BY a.attnum) FILTER(WHERE a.attgenerated='') AS columns,
    array_agg(a.attname::text ORDER BY a.attnum) FILTER(WHERE a.attidentity<>'') AS identity,
    bool_or(a.attname='tenant_id') AS tenant FROM pg_class c
    JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_attribute a ON a.attrelid=c.oid
    WHERE n.nspname='public' AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped
    GROUP BY c.oid,c.relname ORDER BY c.relname`);
  return rows.filter(row=>row.name!=='atelier_migrations');
}
async function readData(db,tenant) {
  const content={};
  let bytes=0;
  for(const entry of await inventory(db)) {
    if(ephemeral.has(entry.name)||tenant&&!entry.tenant&&entry.name!=='shops') continue;
    const selection=tenant?(entry.tenant?' WHERE tenant_id=$1':' WHERE id=$1'):'';
    const columns=entry.columns.map(name=>entry.name==='ai_groq_control'&&['smoke_key_digest','grant_key_digest'].includes(name)?'NULL::text AS '+quote(name):
      entry.name==='ai_groq_control'&&name==='smoke_fixtures'?"'{}'::text[] AS "+quote(name):quote(name));
    const {rows:[row]}=await db.query('SELECT coalesce(json_agg(x),\'[]\'::json)::text AS data FROM (SELECT '+
      columns.join(',')+' FROM '+table(entry.name)+selection+') x',tenant?[tenant]:[]);
    bytes+=Buffer.byteLength(row.data);
    if(bytes>LIMIT) throw new Error('Dữ liệu vượt dung lượng công cụ backup staging.');
    content[entry.name]=row.data;
  }
  return content;
}
async function fixtureManifest(content) {
  const names=[...new Set(JSON.parse(content.tenant_assets??'[]').map(row=>row.fixture_file).filter(Boolean))].sort();
  const files={};
  for(const name of names) {
    if(!/^[a-z0-9-]+\.webp$/.test(name)) throw new Error('Tên ảnh fixture không hợp lệ.');
    files[name]=checksum(await readFile(join(projectRoot,'assets','demo-media',name)));
  }
  return files;
}
function keyBytes(encoded) {
  const key=Buffer.from(encoded??'','base64url');
  if(key.length!==32||key.toString('base64url')!==encoded) throw new Error('Cần khóa backup ngẫu nhiên 32 byte dạng base64url.');
  return key;
}
function encrypt(snapshot,encodedKey) {
  const nonce=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',keyBytes(encodedKey),nonce);
  cipher.setAAD(Buffer.from(FORMAT));
  const ciphertext=Buffer.concat([cipher.update(JSON.stringify(snapshot),'utf8'),cipher.final()]);
  return {format:FORMAT,nonce:nonce.toString('base64url'),tag:cipher.getAuthTag().toString('base64url'),
    sha256:checksum(ciphertext),ciphertext:ciphertext.toString('base64url')};
}
async function readSnapshot(path,key) {
  const envelope=JSON.parse(await readFile(path,'utf8'));
  if(envelope.format!==FORMAT) throw new Error('Định dạng backup chưa được hỗ trợ.');
  const ciphertext=Buffer.from(envelope.ciphertext,'base64url');
  if(ciphertext.length>LIMIT*2||checksum(ciphertext)!==envelope.sha256) throw new Error('Checksum backup không khớp.');
  const decipher=createDecipheriv('aes-256-gcm',keyBytes(key),Buffer.from(envelope.nonce,'base64url'));
  decipher.setAAD(Buffer.from(FORMAT));
  decipher.setAuthTag(Buffer.from(envelope.tag,'base64url'));
  return JSON.parse(Buffer.concat([decipher.update(ciphertext),decipher.final()]).toString('utf8'));
}

export async function backupDatabase(db,{file,key,tenant=null}) {
  keyBytes(key);
  await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  let snapshot;
  try {
    await db.query('SET LOCAL row_security=off');
    const {rows:[{capturedAt}]}=await db.query('SELECT transaction_timestamp() AS "capturedAt"');
    const data=await readData(db,tenant);
    if(tenant&&JSON.parse(data.shops??'[]').length!==1) throw new Error('Tenant cần sao lưu không tồn tại.');
    snapshot={tenant,capturedAt,schema:await schema(db),data,fixtures:await fixtureManifest(data)};
    await db.query('COMMIT');
  } catch(error) {await db.query('ROLLBACK');throw error;}
  const envelope=encrypt(snapshot,key);
  await writeFile(file,JSON.stringify(envelope),{mode:0o600,flag:'wx',flush:true});
  const verified=await readSnapshot(file,key);
  if(sha(verified)!==sha(snapshot)) throw new Error('Nội dung đọc lại khác bản chụp.');
  await db.query(`INSERT INTO saas_backup_checks(scope,action,tables,digest) VALUES($1,'BACKUP',$2,$3)`,
    [tenant?'TENANT':'FULL',Object.keys(snapshot.data).length,envelope.sha256]);
  return {sha256:envelope.sha256,capturedAt:snapshot.capturedAt,tables:Object.keys(snapshot.data).length,
    fixtures:Object.keys(snapshot.fixtures).length,encrypted:true,readBack:true};
}

// One invocation per scheduled job. Retention and offsite replication require separate approval.
export async function backupJob(db,{directory,key,tenant=null}) {
  keyBytes(key);
  if(dirname(resolve(directory))!==localBase) throw new Error('Cần thư mục backup riêng dưới .atelier.');
  await mkdir(directory,{mode:0o700,recursive:true});
  if(await realpath(directory)!==join(await realpath(localBase),relative(localBase,directory)))
    throw new Error('Thư mục backup bị chuyển hướng.');
  const name=(tenant?'tenant-':'full-')+new Date().toISOString().replaceAll(':','-')+'-'+randomBytes(6).toString('hex')+'.atbackup';
  const file=join(directory,name);
  const info=await backupDatabase(db,{file,key,tenant});
  const manifest={name,...info,fileSha256:checksum(await readFile(file))};
  await writeFile(file+'.json',JSON.stringify(manifest)+'\n',{flag:'wx',mode:0o600,flush:true});
  return manifest;
}

async function assertIsolated(db) {
  const {rows:[row]}=await db.query(`SELECT current_database() AS database,
    current_setting('data_directory') AS directory,host(inet_server_addr()) AS address`);
  if(!/^atelier_restore_[a-f0-9]{12}$/.test(row.database)||row.address!=='127.0.0.1')
    throw new Error('Chỉ khôi phục vào database restore drill trên loopback.');
  const actual=await realpath(row.directory);
  const base=await realpath(localBase);
  const cluster=dirname(actual);
  if(dirname(cluster)!==base||relative(cluster,actual)!=='pgdata'||!/^test-restore-[a-z0-9]+$/i.test(relative(base,cluster)))
    throw new Error('Cụm đích nằm ngoài thư mục restore drill cô lập.');
}
async function tableOrder(db,entries) {
  const remaining=new Map(entries.map(entry=>[entry.name,entry]));
  const {rows:edges}=await db.query(`SELECT c.relname AS child,p.relname AS parent FROM pg_constraint k
    JOIN pg_class c ON c.oid=k.conrelid JOIN pg_class p ON p.oid=k.confrelid
    WHERE k.contype='f' AND NOT k.condeferrable AND c.oid<>p.oid AND c.relnamespace='public'::regnamespace`);
  const ordered=[];
  while(remaining.size) {
    const ready=[...remaining.values()].filter(row=>!edges.some(edge=>edge.child===row.name&&remaining.has(edge.parent)));
    if(!ready.length) throw new Error('Chưa xác định thứ tự khóa ngoại cho schema này.');
    for(const row of ready) {ordered.push(row);remaining.delete(row.name);}
  }
  return ordered;
}
async function rebuildSequences(db,entries) {
  for(const row of entries) for(const column of row.identity??[]) {
    const {rows:[{seq}]}=await db.query('SELECT pg_get_serial_sequence($1,$2) AS seq',[table(row.name),column]);
    if(seq) await db.query('SELECT setval($1,to_greatest.v,true) FROM (SELECT greatest(coalesce(max('
      +quote(column)+'),0),1)::bigint AS v FROM '+table(row.name)+') to_greatest',[seq]);
  }
}
async function purgeExpired(db,tenant) {
  const {retentionTick}=await import('../apps/api/dist/ai-platform/triggers.js');
  const {rows:tenants}=await db.query(
    'SELECT DISTINCT tenant_id AS id FROM ai_conversations WHERE expires_at<=now() AND ($1::uuid IS NULL OR tenant_id=$1)',[tenant]);
  for(const {id} of tenants) {
    await db.query("SELECT set_config('atelier.tenant_id',$1,true)",[id]);
    for(;;) {
      const {rowCount}=await db.query('SELECT 1 FROM ai_conversations WHERE tenant_id=current_tenant() AND expires_at<=now() LIMIT 1');
      if(!rowCount) break;
      await retentionTick(db);
    }
  }
  await db.query("SELECT set_config('atelier.tenant_id','',true)");
}

export async function restoreDatabase(db,{file,key,registryOnly=false}) {
  await assertIsolated(db);
  const snapshot=await readSnapshot(file,key);
  const fixtures=await fixtureManifest(snapshot.data);
  if(sha(fixtures)!==sha(snapshot.fixtures)) throw new Error('Ảnh fixture đích không khớp backup.');
  if(sha(snapshot.schema)!==sha(await schema(db))) throw new Error('Checksum schema đích không khớp backup.');
  if(registryOnly&&snapshot.tenant) throw new Error('Cần snapshot toàn nền tảng để tạo registry staging.');
  await db.query('BEGIN');
  try {
    await db.query('SET LOCAL row_security=off');
    await db.query('SET CONSTRAINTS ALL DEFERRED');
    const known=await inventory(db);
    const entries=known.filter(row=>Object.hasOwn(snapshot.data,row.name)&&(!registryOnly||publicMetadata.has(row.name)));
    if(!snapshot.tenant) {
      const active=await db.query('SELECT 1 FROM shops LIMIT 1');
      if(active.rowCount) throw new Error('Full restore cần đích cô lập chưa có cửa hàng.');
      await db.query('TRUNCATE '+known.map(row=>table(row.name)).join(','));
      if(registryOnly) await db.query('INSERT INTO ai_groq_control DEFAULT VALUES');
    } else {
      const source=JSON.parse(snapshot.data.shops??'[]')[0];
      if(source?.id!==snapshot.tenant) throw new Error('Snapshot tenant không hợp lệ.');
      if((await db.query('SELECT 1 FROM shops WHERE id=$1 OR slug=$2',[source.id,source.slug])).rowCount)
        throw new Error('Khôi phục tenant cần đích chưa có cùng ID hoặc slug.');
    }
    const order=await tableOrder(db,entries);
    if(order.some(row=>row.name==='products')) await db.query('ALTER TABLE products DISABLE TRIGGER products_default_variant');
    for(const row of order) {
      const name=table(row.name);
      const columns=row.columns.map(quote).join(',');
      const scoped=snapshot.tenant?' WHERE '+quote(row.tenant?'tenant_id':'id')+'=$2::uuid':'';
      const parameters=snapshot.tenant?[snapshot.data[row.name],snapshot.tenant]:[snapshot.data[row.name]];
      await db.query('INSERT INTO '+name+' ('+columns+') OVERRIDING SYSTEM VALUE SELECT '+columns+
        ' FROM json_populate_recordset(NULL::'+name+',$1::json)'+scoped,parameters);
    }
    if(order.some(row=>row.name==='products')) await db.query('ALTER TABLE products ENABLE TRIGGER products_default_variant');
    // Another instance may have sent the request after this snapshot was taken.
    if(order.some(row=>row.name==='settlement_operations')) await db.query(
      `UPDATE settlement_operations SET state='PENDING_RECONCILIATION',updated_at=clock_timestamp()
       WHERE state IN ('APPROVED','SENDING') AND ($1::uuid IS NULL OR tenant_id=$1)`,[snapshot.tenant]);
    if(!snapshot.tenant) {
      await db.query("UPDATE ai_providers SET enabled=false WHERE driver IN ('GROQ','OPENAI')");
      await db.query(`UPDATE ai_groq_control SET enabled=false,approved_until=NULL,approval_id=NULL,approval_reference_hash=NULL,
        fixture_tenant_id=NULL,fixture_agent=NULL,workflow_mode=NULL,smoke_key_digest=NULL,smoke_fixtures='{}'`);
    }
    await rebuildSequences(db,entries);
    await purgeExpired(db,snapshot.tenant);
    if(!registryOnly) await db.query(`INSERT INTO saas_backup_checks(scope,action,tables)
      VALUES($1,'RESTORE',$2)`,[snapshot.tenant?'TENANT':'FULL',entries.length]);
    await db.query('COMMIT');
    return {scope:registryOnly?'registry':snapshot.tenant?'tenant':'full',tables:entries.length,fixtures:Object.keys(fixtures).length,
      ageMs:Date.now()-Date.parse(snapshot.capturedAt)};
  } catch(error) {await db.query('ROLLBACK');throw error;}
}

export async function makeRestoreTarget(cluster,tag=randomBytes(6).toString('hex')) {
  if(!/^[a-f0-9]{12}$/.test(tag)) throw new Error('Mã restore drill không hợp lệ.');
  const admin=new Client({connectionString:cluster.migrationUrl});
  await admin.connect();
  const name='atelier_restore_'+tag;
  try {await admin.query('CREATE DATABASE '+quote(name));}
  finally {await admin.end();}
  const url=new URL(cluster.migrationUrl);
  url.pathname='/'+name;
  return url.toString();
}

if(process.argv[1]&&resolve(process.argv[1])===resolve(projectRoot,'scripts','backup.mjs')) {
  const target=resolve(process.argv[2]??'');
  const db=new Client({connectionString:process.env.ATELIER_MIGRATION_URL,connectionTimeoutMillis:5000});
  try {
    const job=process.argv[2]==='--job';
    if(!process.env.ATELIER_MIGRATION_URL||(!job&&(!target.endsWith('.atbackup')||
      dirname(await realpath(dirname(target)))!==await realpath(localBase))))
      throw new Error('Dùng tệp .atbackup trong thư mục con đã tạo dưới .atelier.');
    await db.connect();
    const input={key:process.env.ATELIER_BACKUP_KEY,tenant:process.argv[3]??null};
    const summary=job?await backupJob(db,{...input,directory:join(localBase,'backups')}):await backupDatabase(db,{...input,file:target});
    console.log(JSON.stringify(summary));
  } catch(error) {
    console.error('Sao lưu thất bại. Kiểm tra cấu hình, quyền và đường dẫn. Mã '+(error.code??'BACKUP_FAILED'));
    process.exitCode=1;
  } finally {await db.end();}
}
