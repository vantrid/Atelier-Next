import {spawnSync,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,realpathSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import environment from './integration/environment.mjs';

const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
const base=join(root,'.atelier','integration-lab');
const onboarding=process.argv.find(a=>a.startsWith('--onboard'));
if(onboarding&&(!process.argv.includes('--rehearse')||!/^--onboard=\d{13}$/.test(onboarding)))
 throw Error('Use --rehearse --onboard=<13 digit fixture id>');
const lab=process.argv.includes('--rehearse')?join(base,onboarding?'onboard-'+onboarding.slice(10):'m2','.atelier','integration-lab'):base;
const next=join(lab,'next'),fashion=join(lab,'fashion');
const mode=process.argv[2];
const env=environment();
if(mode==='start'&&process.argv.includes('--rehearse')&&process.env.ATELIER_FIXTURE_ISSUER)
 env.ATELIER_FIXTURE_ISSUER=process.env.ATELIER_FIXTURE_ISSUER;
if(!['build','start','stop','health','drill'].includes(mode))throw Error('build | start | stop | health | drill');
function assertLocal(p){
 if(realpathSync.native(p).toLowerCase()!==p.toLowerCase())throw Error('Đường dẫn chuyển hướng ngoài lab');
}
if(mode==='build')mkdirSync(lab,{recursive:true});
assertLocal(lab);
const last=join(lab,'session.json'),manifest=join(lab,'build.json');
const session=existsSync(last)?JSON.parse(readFileSync(last)):null;
function run(cwd,args){
 const r=spawnSync(process.execPath,args,{cwd,env,windowsHide:true,stdio:'inherit'});
 if(r.status!==0)process.exit(r.status??1);
}
if(mode==='stop'){
 if(session?.running)writeFileSync(join(lab,'stop.request'),session.run);
 console.log(session?.running?'Đã yêu cầu dừng. Chờ launcher xác nhận.':'Không có phiên chạy.');
}else if(mode==='health'){
 if(!session?.running)throw Error('Lab này chưa chạy.');
 const processes=[session.worker,session.server,session.web,session.fashion];
 for(const pid of processes){
  if(!Number.isSafeInteger(pid)||pid<=0)throw Error('Không xác minh được tiến trình. Khởi động lại lab.');
  process.kill(pid,0);
 }
 console.log('Đang chạy · API, worker, Web và Fashion');
 for(const [port,path] of [[4380,'/health'],[3800,'/healthz'],[3801,'/api/health']]){
  const status=await fetch('http://127.0.0.1:'+port+path,{signal:AbortSignal.timeout(2000)}).then(r=>r.status).catch(()=>0);
  console.log(port,status||'offline');
  if(status!==200)process.exitCode=1;
 }
}else{
 if(session?.running)throw Error('Dừng phiên lab trước khi thay đổi.');
 const files={};
 for(const [source,target] of [[root,next],[resolve(root,'../Atelier/fashion'),fashion]]){
  if(!existsSync(target)&&mode==='build')execFileSync('git',['clone','--local','--no-hardlinks',source,target],{windowsHide:true});
  assertLocal(target);
  for(const d of [target,join(target,'apps/web')])for(const file of ['.env','.env.local','.env.production','.env.production.local','.env.test','.env.test.local']){
   if(existsSync(join(d,file)))throw Error('Lab không đọc .env');
  }
  const paths=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:source,encoding:'utf8'}).split('\0');
  for(const path of paths){
   if(!/^(apps|packages|db|scripts|server|public|src)\/|^(package(-lock)?\.json|tsconfig.*\.json|vite\.config\.ts|index\.html)$/.test(path))continue;
   if(!/\.(tsx?|mts|mjs|js|css|html|sql|json|webmanifest|webp|svg|png)$/.test(path)||path.includes('/.env'))continue;
   const file=join(source,path),dst=join(target,path);
   assertLocal(file);
   const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
   const sha=hash(file);
   if(mode==='build'){
    mkdirSync(dirname(dst),{recursive:true});assertLocal(dirname(dst));
    if(existsSync(dst))assertLocal(dst);
    if(!existsSync(dst)||hash(dst)!==sha)copyFileSync(file,dst);
   }
   if(!existsSync(dst)||hash(dst)!==sha)throw Error('Cần build lại '+path);
   files[(target===next?'next/':'fashion/')+path]=sha;
  }
  if(mode==='build'&&!existsSync(join(target,'node_modules'))){
   const npm=process.env.npm_execpath;
   if(!npm)throw Error('Dùng npm.cmd run integration:build để cài từ cache offline.');
   run(target,[npm,'ci','--offline','--no-audit','--no-fund']);
  }
 }
 const sum=createHash('sha256').update(JSON.stringify(Object.entries(files).sort())).digest('hex');
 if(mode==='build'){
  const npm=process.env.npm_execpath;
  if(!npm)throw Error('Dùng npm.cmd run integration:build');
  for(const d of [fashion,next])run(d,[npm,'run','build']);
  writeFileSync(manifest,JSON.stringify({sum,files}));
 }else{
  if(JSON.parse(readFileSync(manifest)).sum!==sum)throw Error('Hãy chạy integration:build');
  run(next,['scripts/integration/'+({start:'cluster',drill:'baseline'})[mode]+'.mjs']);
 }
}
