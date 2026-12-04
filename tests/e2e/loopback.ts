import {request} from 'node:http';
import type {Page} from '@playwright/test';

// Test browser-owned cookies and navigation using Chromium's own .localhost resolution.
export async function browserStatus(page:Page,url:string) {
  const probe=await page.context().newPage();
  try {return (await probe.goto(url))?.status();}
  finally {await probe.close();}
}

// Raw HTTP is used only for deliberate Origin and cookie overrides in negative tests.
export function loopbackStatus(url:string,options:{headers?:Record<string,string>;body?:unknown}={}) {
  const target=new URL(url);
  const body=options.body===undefined?undefined:JSON.stringify(options.body);
  const headers={...options.headers,host:target.host,...(body?{'content-type':'application/json','content-length':String(Buffer.byteLength(body))}:{})};
  return new Promise<number|undefined>((resolve,reject)=>{
    const outgoing=request({hostname:'127.0.0.1',port:target.port,path:target.pathname+target.search,
      method:body?'POST':'GET',headers,timeout:5000},response=>{
      response.resume();
      response.once('end',()=>resolve(response.statusCode));
      response.once('error',reject);
    });
    outgoing.once('timeout',()=>outgoing.destroy(new Error('Loopback API request timed out.')));
    outgoing.once('error',reject);
    outgoing.end(body);
  });
}
