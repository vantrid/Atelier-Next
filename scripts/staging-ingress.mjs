import {createServer as httpsServer} from 'node:https';
import {request as upstreamRequest} from 'node:http';
import {X509Certificate,randomBytes} from 'node:crypto';
import {execFile} from 'node:child_process';
import {readFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {promisify} from 'node:util';

const execute=promisify(execFile);
const hostPattern=/^[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?$/;
const forbidden=new Set(['connection','transfer-encoding','keep-alive','proxy-connection','proxy-authenticate',
  'proxy-authorization','upgrade','te','trailer','forwarded']);
const BODY_LIMIT=1_570_000;
function validateHosts(hosts) {
  if(!hosts.length||hosts.length>30||hosts.some(host=>!hostPattern.test(host)||host.includes('..')))
    throw new Error('Danh sách hostname TLS staging không hợp lệ.');
}
export async function stagingCertificate(directory,hosts) {
  validateHosts(hosts);
  await mkdir(directory,{recursive:true,mode:0o700});
  const prefix=randomBytes(8).toString('hex');
  const key=join(directory,prefix+'-tls.pem');
  const cert=join(directory,prefix+'-cert.pem');
  await execute(process.env.ATELIER_OPENSSL||'openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','2',
    '-keyout',key,'-out',cert,'-subj','/CN='+hosts[0],'-addext','subjectAltName='+hosts.map(host=>'DNS:'+host).join(','),
    '-addext','basicConstraints=critical,CA:FALSE','-addext','extendedKeyUsage=serverAuth'],{timeout:15000,windowsHide:true});
  const certificate=await readFile(cert);
  const expires=new X509Certificate(certificate).validToDate.toISOString();
  return {key:await readFile(key),certificate,path:cert,expires};
}

function sanitize(headers) {
  const connection=String(headers.connection??'').toLowerCase().split(',').map(part=>part.trim());
  return Object.fromEntries(Object.entries(headers).filter(([name])=>!forbidden.has(name)&&!connection.includes(name)
    &&!name.startsWith('x-forwarded-')&&!name.startsWith('x-atelier-')));
}
function responseError(res,status,message) {
  if(res.headersSent) {res.destroy();return;}
  res.writeHead(status,{'cache-control':'no-store','content-type':'text/plain; charset=utf-8'});
  res.end(message);
}
export function createStagingIngress({certificate,key,hosts,targetPort,ingressSecret,aliases={},resolveAlias}) {
  validateHosts(hosts);
  if(!Number.isInteger(targetPort)||targetPort<1024||targetPort>65535||typeof ingressSecret!=='string'||ingressSecret.length<32)
    throw new Error('Cấu hình staging ingress không hợp lệ.');
  const parsed=new X509Certificate(certificate);
  if(hosts.some(host=>!parsed.checkHost(host))) throw new Error('Chứng chỉ staging thiếu SAN yêu cầu.');
  const allowed=new Set(hosts);
  for(const [host,destination] of Object.entries(aliases))
    if(!allowed.has(host)||!allowed.has(destination)||host===destination||aliases[destination]) throw new Error('Alias staging không hợp lệ.');
  return httpsServer({key,cert:certificate,minVersion:'TLSv1.2',requestTimeout:12000,headersTimeout:8000,maxHeaderSize:16384},async(req,res)=>{
    const rawHost=req.headers.host??'';
    const authority=/^([a-z0-9][a-z0-9.-]*)(?::([0-9]{1,5}))?$/i.exec(rawHost);
    const host=authority?.[1].toLowerCase();
    const port=authority?.[2]?Number(authority[2]):443;
    if(!host||!allowed.has(host)||host!==req.socket.servername?.toLowerCase()||port!==req.socket.localPort||
      req.rawHeaders.filter((name,index)=>index%2===0&&name.toLowerCase()==='host').length!==1)
      return responseError(res,421,'Tên miền không khớp kết nối TLS.');
    if(!req.url?.startsWith('/')||req.url.startsWith('//')||req.url.includes('\\')) return responseError(res,400,'Đường dẫn không hợp lệ.');
    if(req.method==='GET'||req.method==='HEAD') {
      let destination=aliases[host];
      if(!destination&&resolveAlias&&!host.endsWith('.localhost')) {
        try {destination=await resolveAlias(host);}
        catch {return responseError(res,503,'Chưa kiểm tra được tên miền staging.');}
      }
      if(destination&&allowed.has(destination)&&destination!==host) {
        res.writeHead(308,{location:'https://'+destination+(port===443?'':':'+port)+req.url,'cache-control':'no-store'});
        return res.end();
      }
    }
    const size=req.headers['content-length'];
    if(size!==undefined&&Number(size)>BODY_LIMIT) return responseError(res,413,'Yêu cầu quá lớn.');
    const headers={...sanitize(req.headers),host:rawHost,'x-atelier-ingress-key':ingressSecret};
    const request=upstreamRequest({hostname:'127.0.0.1',port:targetPort,path:req.url,method:req.method,headers},reply=>{
      res.writeHead(reply.statusCode??502,sanitize(reply.headers));
      reply.pipe(res);
    });
    request.setTimeout(30000,()=>request.destroy());
    request.on('error',()=>{if(!res.writableEnded) responseError(res,502,'Web staging chưa sẵn sàng.');});
    req.on('aborted',()=>request.destroy());
    res.on('close',()=>{if(!res.writableEnded) request.destroy();});
    let seen=0;
    req.on('data',chunk=>{
      seen+=chunk.length;
      if(seen>BODY_LIMIT) {
        req.unpipe(request);responseError(res,413,'Yêu cầu quá lớn.');request.destroy();
      }
    });
    req.pipe(request);
  });
}
