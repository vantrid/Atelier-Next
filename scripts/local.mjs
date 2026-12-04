import { spawn, execFile } from 'node:child_process';
import { join } from 'node:path';
import { once } from 'node:events';
import { promisify } from 'node:util';
import { setTimeout } from 'node:timers/promises';
import { localBase, projectRoot, startLocalDb, removeTestDirectory } from './local-db.mjs';
import { seed } from './fixtures.mjs';

const mode = process.argv[2];
if (!['dev','start','e2e'].includes(mode)) throw new Error('Chọn dev, start hoặc e2e.');
const testMode = mode === 'e2e';
const getPort = (varName, fallback) => {
  const port = Number(process.env[varName] ?? fallback);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Cổng không hợp lệ ' + varName);
  return port;
};
const webPort = getPort('ATELIER_WEB_PORT', testMode ? 4081 : 3000);
const apiPort = getPort('ATELIER_API_PORT', testMode ? 4481 : 4310);
const dbPort = getPort('ATELIER_DB_PORT', testMode ? 55481 : 55432);
const platform = process.env.ATELIER_PLATFORM_HOST || 'atelier.localhost';
const directory = join(localBase, testMode ? 'test-e2e-' + webPort : 'dev');
const killTree = promisify(execFile);
const children = [];
let database;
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
    await database?.stop();
    if (testMode && database) await removeTestDirectory(directory);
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
  database = await startLocalDb(directory, dbPort);
  if (stopRequested) await shutdown(0);
  await seed(database.migrationUrl, database.accounts, { platform, port: webPort });
  const env = {
    ...process.env, ATELIER_MODE: 'local', ATELIER_WEB_PORT: String(webPort),
    ATELIER_AI_EGRESS: testMode ? 'disabled' : process.env.ATELIER_AI_EGRESS,
    GROQ_API_KEY: testMode ? undefined : process.env.GROQ_API_KEY,
    ATELIER_API_PORT: String(apiPort), ATELIER_PLATFORM_HOST: platform,
    ATELIER_DATABASE_URL: database.appUrl, ATELIER_EDGE_SECRET: database.edge,
    ATELIER_API_URL: 'http://127.0.0.1:' + apiPort, NEXT_TELEMETRY_DISABLED: '1',
  };
  launch('apps/api/dist/main.js', [], env);
  const localServiceEnv = {...env, GROQ_API_KEY:undefined};
  launch('apps/api/dist/worker.js', [], localServiceEnv);
  launch('node_modules/next/dist/bin/next',
    [mode === 'dev' ? 'dev' : 'start', ...(mode === 'dev' ? ['--webpack'] : []), '-H','127.0.0.1','-p',String(webPort)],
    localServiceEnv, join(projectRoot, 'apps/web'));
  console.log('Nền tảng  http://' + platform + ':' + webPort + '/admin');
  console.log('Nếp Studio  http://nep.localhost:' + webPort + '/');
  console.log('Mộc Dịu  http://moc.localhost:' + webPort + '/');
  if (!testMode) console.log('Tài khoản thử nghiệm nằm trong .atelier/dev/demo-accounts.json');
} catch (error) {
  console.error(error.message ?? 'Local startup failed.');
  if (error.cause?.message) console.error(error.cause.message);
  await shutdown(1);
}
