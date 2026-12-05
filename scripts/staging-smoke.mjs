import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {request} from 'node:https';
import {createServer} from 'node:net';
import {join} from 'node:path';
import {setTimeout} from 'node:timers/promises';
import {localBase} from './local-db.mjs';

async function port() {
  const server=createServer().listen(0,'127.0.0.1');
  await once(server,'listening');
  const value=server.address().port;
  await new Promise(resolve=>server.close(resolve));
  return String(value);
}
function throughTls(config,host,path,{method='GET',body,headers={}}={}) {
  return new Promise((resolve,reject)=>{
    const input=body?JSON.stringify(body):undefined;
    const req=request({hostname:'127.0.0.1',servername:host,port:config.tlsPort,path,method,ca:config.ca,
      headers:{host:host+':'+config.tlsPort,...headers,...(input?{'content-type':'application/json','content-length':Buffer.byteLength(input)}:{})}},res=>{
      let data='';res.setEncoding('utf8');res.on('data',chunk=>data+=chunk);res.on('error',reject);
      res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,data}));
    });
    req.setTimeout(3500,()=>req.destroy(new Error('TLS staging timeout')));
    req.on('error',reject);req.end(input);
  });
}

const [webPort,apiPort,dbPort,tlsPort]=await Promise.all(Array.from({length:4},()=>port()));
if(new Set([webPort,apiPort,dbPort,tlsPort]).size!==4) throw new Error('Cổng staging trùng nhau. Chạy lại phép thử.');
const start=Date.now();
const child=fork('scripts/local.mjs',['staging'],{env:{...process.env,ATELIER_STAGING_DRILL:'1',ATELIER_PLATFORM_HOST:'atelier.localhost',
  ATELIER_WEB_PORT:webPort,ATELIER_API_PORT:apiPort,ATELIER_DB_PORT:dbPort,ATELIER_STAGING_TLS_PORT:tlsPort,
  ATELIER_STAGING_HOSTS:'',ATELIER_DOMAIN_DNS:'disabled',ATELIER_DNS_RESOLVER:''},stdio:['ignore','pipe','pipe','ipc'],windowsHide:true});
const closed=once(child,'exit');
let output='';
child.stderr.on('data',()=>{});
child.stdout.on('data',chunk=>output=(output+chunk).slice(-10000));
try {
  let ca;
  for(let tries=0;tries<150;tries++) {
    if(child.exitCode!==null) throw new Error('Tiến trình staging đã dừng.');
    const path=output.match(/Chứng chỉ thử nghiệm  ([^\r\n]+)\r?\n/)?.[1];
    if(path) ca=await readFile(path);
    if(ca) {
      const probe=await throughTls({tlsPort,ca},'atelier.localhost','/healthz').catch(()=>null);
      if(probe?.status===200) break;
    }
    if(tries===149) throw new Error('Hết thời gian chờ TLS staging.');
    await setTimeout(400);
  }
  const readyMs=Date.now()-start;
  const config={tlsPort,ca};
  const storefront=await throughTls(config,'nep.localhost','/api/context');
  assert.equal(storefront.status,200);
  assert.equal(JSON.parse(storefront.data).brand.name,'Nếp Studio');
  const mismatch=await throughTls(config,'nep.localhost','/api/context',{headers:{host:'atelier.localhost:'+tlsPort}});
  assert.equal(mismatch.status,421);
  const direct=await fetch('http://127.0.0.1:'+webPort+'/api/context',{headers:{host:'nep.localhost:'+webPort}});
  assert.equal(direct.status,404);
  const account=JSON.parse(await readFile(join(localBase,'test-staging-'+webPort,'demo-accounts.json'),'utf8')).admin;
  const body={email:account.email,password:account.password};
  const wrongOrigin=await throughTls(config,'atelier.localhost','/api/auth/login',{method:'POST',body,
    headers:{origin:'http://atelier.localhost:'+tlsPort}});
  assert.equal(wrongOrigin.status,403);
  const login=await throughTls(config,'atelier.localhost','/api/auth/login',{method:'POST',body,
    headers:{origin:'https://atelier.localhost:'+tlsPort}});
  assert.equal(login.status,201);
  const cookies=Array.isArray(login.headers['set-cookie'])?login.headers['set-cookie'].join(' '):'';
  assert.equal(/__Host-atelier_session=[^;]+/i.test(cookies)&&/;\s*HttpOnly/i.test(cookies)&&
    /;\s*Secure/i.test(cookies)&&/;\s*SameSite=strict/i.test(cookies),true);
  const result={runtime:'Next.js, NestJS và PostgreSQL staging',tls:'trusted fixture certificate',webBind:'127.0.0.1',
    storefront:200,hostMismatch:421,directBypass:404,wrongOrigin:403,secureHostCookie:true,readyMs};
  for(const phase of [process.env.ATELIER_RECORD_SAAS_QA==='1'?'05':null,process.env.ATELIER_RECORD_RELEASE_QA==='1'?'06':null]) {
    if(!phase) continue;
    const folder='docs/ui-ux/evidence/phase-'+phase;await mkdir(folder,{recursive:true});
    await writeFile(join(folder,'staging-smoke.json'),JSON.stringify(result,null,2)+'\n');
  }
  console.log(JSON.stringify(result));
} catch(error) {
  console.error('Staging smoke thất bại. '+error.message);
  process.exitCode=1;
} finally {
  if(child.connected) child.send('atelier-stop');
  const stop=new AbortController();
  try {await Promise.race([closed,setTimeout(26000,undefined,{signal:stop.signal}).then(()=>{
    child.kill();process.exitCode=1;
  })]);} finally {stop.abort();}
}
