import { spawn, execFile } from 'node:child_process';
import { join } from 'node:path';
import { once } from 'node:events';
import { promisify } from 'node:util';
import { randomBytes } from 'node:crypto';
import {Pool} from 'pg';
import { setTimeout } from 'node:timers/promises';
import { localBase, projectRoot, startLocalDb, removeTestDirectory } from './local-db.mjs';
import { seed } from './fixtures.mjs';
import {createStagingIngress,stagingCertificate} from './staging-ingress.mjs';

const mode = process.argv[2];
if (!['dev','start','e2e','staging','pilot','load','trial'].includes(mode)) throw new Error('Chọn dev, start, staging, pilot, trial, load hoặc e2e.');
const trial=mode==='trial';
if(trial) {
  for(const key of Object.keys(process.env)) {
    if(/^(ATELIER_|GROQ_|OPENAI_|GHN_|VNPAY_|PG|DATABASE_URL$)/i.test(key)) delete process.env[key];
  }
  Object.assign(process.env,{ATELIER_AI_EGRESS:'disabled',ATELIER_DOMAIN_DNS:'disabled',
    ATELIER_WEB_PORT:'3700',ATELIER_API_PORT:'4370',ATELIER_DB_PORT:'55470'});
}
const testMode = mode === 'e2e'||mode==='load';
const staging=mode==='staging';
const pilot=mode==='pilot'||trial;
const egress=testMode||staging?'disabled':process.env.ATELIER_AI_EGRESS??'disabled';
const runtimeFixtures=pilot&&['groq-fixtures','groq-runtime-fixtures'].includes(egress);
const includeHomeware=pilot||testMode;
const stagingDrill=staging&&process.env.ATELIER_STAGING_DRILL==='1';
const getPort = (varName, fallback) => {
  const port = Number(process.env[varName] ?? fallback);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Cổng không hợp lệ ' + varName);
  return port;
};
const webPort = getPort('ATELIER_WEB_PORT', testMode ? 4081 : staging?3400:pilot?3600:3000);
const apiPort = getPort('ATELIER_API_PORT', testMode ? 4481 : staging?4344:pilot?4360:4310);
const dbPort = getPort('ATELIER_DB_PORT', testMode ? 55481 : staging?55444:pilot?55460:55432);
const tlsPort = staging?getPort('ATELIER_STAGING_TLS_PORT',3443):0;
const platform = process.env.ATELIER_PLATFORM_HOST || 'atelier.localhost';
const directory = join(localBase, testMode ? 'test-'+mode+'-' + webPort : stagingDrill?'test-staging-'+webPort:staging?'staging':
  trial?'trial':runtimeFixtures?'pilot-ai-fixtures':pilot?'pilot':'dev');
const killTree = promisify(execFile);
const children = [];
let database;
let ingress;
let registryPool;
let stopping;
let stopRequested = false;

function launch(relativeScript, args, env, cwd = projectRoot) {
  const child = spawn(process.execPath, [join(projectRoot,relativeScript), ...args], {
    cwd, env, stdio: ['ignore','inherit','inherit'], windowsHide: true,
  });
  children.push(child);
  child.on('error', error => { console.error('Không mở được tiến trình', error.code); void shutdown(1); });
  child.on('exit', code => { if (!stopping) void shutdown(code ?? 1); });
  return child;
}
async function shutdown(code) {
  if (stopping) return;
  stopping = true;
  ingress?.close();
  await Promise.all(children.filter(child => child.pid && child.exitCode === null && child.signalCode === null).map(async child => {
    if (process.platform === 'win32') {
      await killTree('taskkill.exe', ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true }).catch(() => undefined);
    } else {
      const closed = once(child, 'exit');
      child.kill('SIGTERM');
      await Promise.race([closed, setTimeout(3500)]);
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    }
  }));
  try {
    await registryPool?.end();
    await database?.stop();
    if ((testMode||stagingDrill) && database) await removeTestDirectory(directory);
  } catch {
    console.error('Không đóng được database local. Kiểm tra log của phiên đang chạy.');
    code = 1;
  }
  process.exit(code);
}
function signal(code) {
  return () => {
    stopRequested = true;
    if (database) void shutdown(code);
  };
}
process.on('SIGTERM', signal(0));
process.on('SIGINT', signal(0));
if (process.send) process.on('message', value => { if (value === 'atelier-stop') signal(0)(); });
try {
  database = await startLocalDb(directory, dbPort,{includeHomeware});
  if (stopRequested) await shutdown(0);
  if (!testMode) console.log(JSON.stringify({event:'local.database.ready',port:dbPort,migrationsApplied:database.applied.length}));
  await seed(database.migrationUrl,database.accounts,{platform,port:webPort,includeHomeware,pilot:pilot||mode==='load',runtimeFixtures});
  if (!testMode) console.log(JSON.stringify({event:'local.fixtures.ready',shops:includeHomeware?3:2}));
  const hosts=[...new Set([platform,'nep.localhost','moc.localhost',...(process.env.ATELIER_STAGING_HOSTS??'').split(',').filter(Boolean)])];
  const tls=staging?await stagingCertificate(join(directory,'tls'),hosts):null;
  const ingressSecret=staging?randomBytes(32).toString('base64url'):undefined;
  let fixtureTenant;
  if(['groq-runtime-fixtures','groq-workflow-fixtures'].includes(egress)) {
    const slug=process.env.ATELIER_GROQ_WORKFLOW_SHOP;
    if(!pilot||!['nep','moc','bep'].includes(slug))
      throw new Error('Chọn một shop fixture của phiên pilot trước khi cấu hình Groq workflow.');
    const pool=new Pool({connectionString:database.appUrl,max:1});
    try {fixtureTenant=(await pool.query('SELECT id FROM shops WHERE slug=$1',[slug])).rows[0]?.id;}
    finally {await pool.end();}
    if(!fixtureTenant) throw new Error('Chưa tìm thấy shop fixture đã chọn.');
  }
  const env = {
    ...process.env, ATELIER_MODE: staging?'staging':'local', ATELIER_WEB_PORT: String(webPort),
    ATELIER_AI_EGRESS: egress,ATELIER_PILOT_FIXTURES:pilot?'1':'0',
    ATELIER_GROQ_WORKFLOW_FIXTURE_TENANT:fixtureTenant,
    ATELIER_LOAD_MOCK_LATENCY_MS:mode==='load'?'35':undefined,
    GROQ_API_KEY: egress === 'disabled' ? undefined : process.env.GROQ_API_KEY,
    ATELIER_API_PORT: String(apiPort), ATELIER_PLATFORM_HOST: platform,
    ATELIER_DATABASE_URL: database.appUrl, ATELIER_EDGE_SECRET: database.edge,
    ATELIER_API_URL: 'http://127.0.0.1:' + apiPort, NEXT_TELEMETRY_DISABLED: '1',
    ATELIER_INGRESS_SECRET:ingressSecret,ATELIER_STAGING_TLS_HOSTS:tls?hosts.join(','):undefined,ATELIER_STAGING_TLS_EXPIRES:tls?.expires,
  };
  launch('apps/api/dist/main.js', [], env);
  const localServiceEnv = {...env, GROQ_API_KEY:undefined};
  launch('apps/api/dist/worker.js', [], fixtureTenant?env:localServiceEnv);
  launch('node_modules/next/dist/bin/next',
    [mode === 'dev' ? 'dev' : 'start', ...(mode === 'dev' ? ['--webpack'] : []), '-H','127.0.0.1','-p',String(webPort)],
    localServiceEnv, join(projectRoot, 'apps/web'));
  if(tls) {
    registryPool=new Pool({connectionString:database.appUrl,max:2,statement_timeout:1500,connectionTimeoutMillis:2000});
    registryPool.on('error',()=>console.error('Staging DNS registry chưa sẵn sàng.'));
    const resolveAlias=async host=>{
      const {rows}=await registryPool.query(`SELECT primary_domain.host FROM domains alias_domain
        JOIN domains primary_domain ON primary_domain.tenant_id=alias_domain.tenant_id AND primary_domain.primary_host
        JOIN shops ON shops.id=alias_domain.tenant_id AND shops.status='ACTIVE'
        WHERE alias_domain.host=$1 AND NOT alias_domain.primary_host AND alias_domain.kind='CUSTOM'
          AND alias_domain.verification='VERIFIED' AND primary_domain.verification='VERIFIED'
          AND alias_domain.verified_until>now() AND primary_domain.verified_until>now()
          AND alias_domain.revoked_at IS NULL AND primary_domain.revoked_at IS NULL`,[host]);
      return rows[0]?.host;
    };
    const options={certificate:tls.certificate,key:tls.key,hosts,targetPort:webPort,ingressSecret,resolveAlias};
    ingress=createStagingIngress(options);
    ingress.listen(tlsPort,'127.0.0.1');
    await once(ingress,'listening');
    console.log('TLS staging  https://'+platform+':'+tlsPort+'/admin');
    console.log('Chứng chỉ thử nghiệm  '+tls.path);
  } else {
    console.log('Nền tảng  http://' + platform + ':' + webPort + '/admin');
    console.log('Nếp Studio  http://nep.localhost:' + webPort + '/');
    console.log('Mộc Dịu  http://moc.localhost:' + webPort + '/');
    if(pilot) console.log('Bếp An  http://bep.localhost:' + webPort + '/');
  }
  if (!testMode) console.log('Tài khoản thử nghiệm nằm trong '+join(directory,'demo-accounts.json'));
  if(trial) console.log('Dữ liệu mẫu riêng · AI cục bộ · Không nhập dữ liệu thật · Ctrl+C để dừng.');
} catch (error) {
  console.error(error.message ?? 'Local startup failed.');
  if (error.cause?.message) console.error(error.cause.message);
  await shutdown(1);
}
