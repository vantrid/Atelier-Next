import {readFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertProductionEnvironment} from '../apps/api/dist/saas/runtime.js';

// Offline consistency check only. No DNS, database connection, file writes or credential output.
const roles=['api','worker','web','caddy','migrate','backup'];
const secrets={
  ATELIER_DATABASE_URL:['api','worker'], ATELIER_MIGRATION_URL:['migrate','backup'],
  ATELIER_BACKUP_KEY:['backup'], ATELIER_EDGE_SECRET:['api','worker','web'],
  ATELIER_INGRESS_SECRET:['api','worker','web','caddy'],
};
export function inspectDeployment(config) {
  const errors=new Set();
  for(const role of roles) {
    const env=config[role];
    if(!env) {errors.add(role+'.missing');continue;}
    for(const [key,allowed] of Object.entries(secrets)) {
      if(allowed.includes(role)?!env[key]:Object.hasOwn(env,key)) errors.add(role+'.'+key);
    }
    if(Object.keys(env).some(name=>/^(GROQ_|OPENAI_|VNPAY_|GHN_|ATELIER_(GROQ_|VNPAY_|GHN_|PILOT_|LOAD_))/.test(name)))
      errors.add(role+'.provider_or_fixture');
    if(['api','worker','web'].includes(role)) {
      if(env.ATELIER_MODE!=='production'||env.NODE_ENV!=='production') errors.add(role+'.mode');
      if(env.ATELIER_AI_EGRESS!=='disabled'||env.ATELIER_ENABLE_MOCKS!=='0') errors.add(role+'.adapters');
    }
    if(['api','worker'].includes(role)) {
      try {assertProductionEnvironment(env);} catch {errors.add(role+'.runtime');}
    }
  }
  const {api={},worker={},web={},backup={},migrate={}}=config;
  for(const [key,allowed] of Object.entries(secrets)) {
    if(key!=='ATELIER_MIGRATION_URL'&&allowed.some(role=>config[role]?.[key]!==config[allowed[0]]?.[key]))
      errors.add('mismatch.'+key);
  }
  if(worker.ATELIER_PLATFORM_HOST!==api.ATELIER_PLATFORM_HOST) errors.add('mismatch.platform');
  const hosts=env=>(env?.ATELIER_CONFIRMED_HOSTS??'').split(/[\s,]+/).filter(Boolean).sort().join(',');
  if(['web','worker','caddy'].some(role=>hosts(config[role])!==hosts(api))) errors.add('mismatch.hosts');
  const port=Number(api.ATELIER_API_PORT??4310);
  if(!Number.isInteger(port)||port<1||port>65535||web.ATELIER_API_URL!=='http://127.0.0.1:'+port)
    errors.add('web.api_origin');
  try {
    const runtime=new URL(api.ATELIER_DATABASE_URL);
    for(const env of [migrate,backup]) {
      const url=new URL(env.ATELIER_MIGRATION_URL);
      if(!['postgres:','postgresql:'].includes(url.protocol)||url.host!==runtime.host||url.pathname!==runtime.pathname||
        !url.username||decodeURIComponent(url.username)==='atelier_app'||!url.password)
        errors.add('database.target_or_role');
    }
  } catch {errors.add('database.url');}
  const key=Buffer.from(backup.ATELIER_BACKUP_KEY??'','base64url');
  if(key.length!==32||key.toString('base64url')!==backup.ATELIER_BACKUP_KEY||
    [api.ATELIER_EDGE_SECRET,api.ATELIER_INGRESS_SECRET].includes(backup.ATELIER_BACKUP_KEY)) errors.add('backup.key');
  return {scope:'offline-config',valid:errors.size===0,errors:[...errors]};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const path=process.argv[2];
  const config={};
  if(path) for(const role of roles) {
    try {config[role]=parseEnv(await readFile(join(path,role+'.env'),'utf8'));} catch { /* report role only */ }
  }
  const report=inspectDeployment(config);
  console.log(JSON.stringify(report));
  if(!report.valid) process.exitCode=1;
}
