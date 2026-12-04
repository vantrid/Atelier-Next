import { fork } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout } from 'node:timers/promises';

export default async function setup() {
  const port = process.env.ATELIER_E2E_WEB_PORT ?? '4081';
  const config = {
    ...process.env, ATELIER_WEB_PORT:port, ATELIER_API_PORT:process.env.ATELIER_E2E_API_PORT ?? '4481',
    ATELIER_DB_PORT:process.env.ATELIER_E2E_DB_PORT ?? '55481',ATELIER_PLATFORM_HOST:'atelier.localhost',
  };
  const child = fork('scripts/local.mjs',['e2e'],{env:config,stdio:['ignore','inherit','inherit','ipc'],windowsHide:true});
  const closed = once(child,'exit');
  const stop = async () => {
    if (!child.connected) return;
    child.send('atelier-stop');
    const timeout = new AbortController();
    try {
      await Promise.race([closed,setTimeout(24000,null,{signal:timeout.signal}).then(()=>{
        if (child.exitCode===null) child.kill();
        throw new Error('Phiên kiểm thử không đóng đúng thời hạn.');
      })]);
    } finally {timeout.abort();}
  };
  try {
    for (let i=0;i<180;i++) {
      if (child.exitCode!==null) throw new Error('Ứng dụng kiểm thử dừng trước khi sẵn sàng.');
      const status = await fetch('http://127.0.0.1:'+port+'/healthz',{signal:AbortSignal.timeout(900)}).catch(()=>null);
      if (status?.ok) return stop;
      await setTimeout(350);
    }
    throw new Error('Hết thời gian đợi ứng dụng kiểm thử.');
  } catch (error) { await stop(); throw error; }
}
