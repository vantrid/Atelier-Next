import { randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { access, chmod, mkdir, readFile, realpath, rm, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Client, escapeLiteral } from 'pg';
import { migrate } from './migrate.mjs';

export const projectRoot = fileURLToPath(new URL('..', import.meta.url));
export const localBase = resolve(projectRoot, '.atelier');
export const secret = () => randomBytes(32).toString('base64url');
const execute = promisify(execFile);
let storageReady;

export function protectLocalStorage() {
  storageReady ??= (async () => {
    await mkdir(localBase,{recursive:true,mode:0o700});
    const actualBase = await realpath(localBase);
    if (relative(await realpath(projectRoot),actualBase) !== '.atelier') {
      throw new Error('Thư mục lưu bí mật local phải nằm trong workspace.');
    }
    if (process.platform !== 'win32') {
      await chmod(localBase,0o700);
      return;
    }
    const options = {windowsHide:true,timeout:11000};
    const who = await execute('whoami.exe',['/user','/fo','csv','/nh'],options);
    const sid = who.stdout.match(/S-\d-(?:\d+-)+\d+/)?.[0];
    if (!sid) throw new Error('Không xác định được quyền file cho tài khoản Windows hiện tại.');
    await execute('icacls.exe',[localBase,'/inheritance:r','/grant:r',
      '*' + sid + ':(OI)(CI)F','*S-1-5-18:(OI)(CI)F','*S-1-5-32-544:(OI)(CI)F','/q'],options);
  })();
  return storageReady;
}

export function demoAccounts(includeHomeware=false) {
  const accounts = { admin: { email: 'admin@atelier.test', password: secret() } };
  for (const shop of includeHomeware?['nep','moc','bep']:['nep','moc']) {
    for (const role of ['owner', 'staff', 'customer']) {
      accounts[shop + role] = { email: role + '@' + shop + '.test', password: secret() };
    }
  }
  return accounts;
}
async function readOrCreate(path, generate) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const value = generate();
    try {
      await writeFile(path, JSON.stringify(value, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
      return value;
    } catch (writeError) {
      if (writeError.code !== 'EEXIST') throw writeError;
      return JSON.parse(await readFile(path, 'utf8'));
    }
  }
}
async function cluster(directory, data, port, config) {
  if (process.platform === 'win32' && process.arch === 'x64') {
    const module = fileURLToPath(import.meta.resolve('@embedded-postgres/windows-x64'));
    const binaries = resolve(dirname(module), '../native/bin');
    const command = (file, args) => execute(join(binaries,file + '.exe'),args,{windowsHide:true,timeout:25000});
    return {
      async initialise() {
        const password = join(directory, 'init-' + secret());
        await writeFile(password, config.migrator + '\n', {mode:0o600,flag:'wx'});
        try {
          await command('initdb', ['-D',data,'--username=atelier_dev_migrator','--auth=scram-sha-256',
            '--encoding=UTF8','--locale=C','--pwfile=' + password]);
        } finally { await unlink(password); }
      },
      start: () => command('pg_ctl', ['start','-D',data,'-w','-t','15','-l',join(directory,'postgres.log'),
        '-o','-h 127.0.0.1 -p ' + port]),
      stop: () => command('pg_ctl',['stop','-D',data,'-m','fast','-w','-t','15']),
    };
  }
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  return new EmbeddedPostgres({
    databaseDir: data, user: 'atelier_dev_migrator', password: config.migrator, port, persistent: true,
    authMethod: 'scram-sha-256', initdbFlags: ['--encoding=UTF8','--locale=C'],
    postgresFlags: ['-h','127.0.0.1'], autoRehydrateSymlinks: true,
    onLog: message => { if (/FATAL|PANIC/.test(message) && !/authentication failed/.test(message)) console.error('Postgres: local initialization or connection error.'); },
    onError: () => console.error('Postgres: local connection error.'),
  });
}

export async function startLocalDb(directory, port, migrationOptions) {
  directory = resolve(directory);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Cổng PostgreSQL không hợp lệ.');
  await protectLocalStorage();
  await mkdir(directory, { recursive: true });
  if (dirname(await realpath(directory)) !== await realpath(localBase)) {
    throw new Error('Database local cần một thư mục con của .atelier.');
  }
  const config = await readOrCreate(join(directory, 'pg-config.json'),
    () => ({ migrator: secret(), runtime: secret(), edge: secret() }));
  const accounts = await readOrCreate(join(directory, 'demo-accounts.json'),()=>demoAccounts(!!migrationOptions?.includeHomeware));
  const data = join(directory, 'pgdata');
  const db = await cluster(directory,data,port,config);
  try {
    try {
      await access(join(data, 'PG_VERSION'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await db.initialise();
    }
    await db.start();
  } catch (error) {
    throw new Error('Không khởi động được PostgreSQL portable ở cổng ' + port + '. Kiểm tra cổng và quyền ghi của workspace.', { cause: error });
  }
  const migrationUrl = 'postgresql://atelier_dev_migrator:' + config.migrator + '@127.0.0.1:' + port + '/postgres';
  const appUrl = 'postgresql://atelier_app:' + config.runtime + '@127.0.0.1:' + port + '/postgres';
  const bootstrap = new Client({connectionString: migrationUrl});
  try {
    await bootstrap.connect();
    const role = await bootstrap.query("SELECT 1 FROM pg_roles WHERE rolname='atelier_app'");
    if (!role.rowCount) {
      await bootstrap.query('CREATE ROLE atelier_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS PASSWORD ' + escapeLiteral(config.runtime));
    }
    await bootstrap.query('REVOKE CREATE ON SCHEMA public FROM PUBLIC');
    await bootstrap.end();
    const applied = await migrate(migrationUrl,migrationOptions);
    return { migrationUrl, appUrl, edge: config.edge, accounts, applied, stop: () => db.stop() };
  } catch (error) {
    await bootstrap.end().catch(() => undefined);
    await db.stop();
    throw error;
  }
}
export async function removeTestDirectory(directory) {
  const actual = await realpath(directory);
  const base = await realpath(localBase);
  const name = relative(base, actual);
  if (dirname(actual) !== base || !/^test-[a-zA-Z0-9-]+$/.test(name)) {
    throw new Error('Thư mục kiểm thử nằm ngoài workspace được cấp.');
  }
  await rm(actual, { recursive: true, force: true, maxRetries: 4, retryDelay: 100 });
}
