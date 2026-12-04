import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Client } from 'pg';

export async function migrate(connectionString,{through}={}) {
  if (!connectionString) throw new Error('ATELIER_MIGRATION_URL cần được cấu hình.');
  const db = new Client({ connectionString, connectionTimeoutMillis: 5000 });
  await db.connect();
  try {
    await db.query('SELECT pg_advisory_lock(320417201)');
    const hasRole = await db.query("SELECT 1 FROM pg_roles WHERE rolname='atelier_app' AND NOT rolbypassrls AND NOT rolsuper");
    if (!hasRole.rowCount) throw new Error('Cần tạo role atelier_app với NOSUPERUSER NOBYPASSRLS trước khi migrate.');
    await db.query('CREATE TABLE IF NOT EXISTS atelier_migrations (name text PRIMARY KEY, sha256 text NOT NULL, applied_at timestamptz DEFAULT now())');
    const directory = new URL('../db/migrations/', import.meta.url);
    const applied = [];
    for (const name of (await readdir(directory)).filter(name => /^\d+_.*\.sql$/.test(name)).sort()) {
      if (through && name > through) break;
      const sql = await readFile(new URL(name, directory), 'utf8');
      const sha = createHash('sha256').update(sql.replaceAll('\r\n', '\n')).digest('hex');
      const prior = await db.query('SELECT sha256 FROM atelier_migrations WHERE name = $1', [name]);
      if (prior.rows[0]) {
        if (prior.rows[0].sha256 !== sha) throw new Error('Migration đã áp dụng khác checksum ' + name);
        continue;
      }
      await db.query('BEGIN');
      try {
        // A migrator with insufficient rights must fail instead of silently skipping RLS-protected backfills.
        await db.query('SET LOCAL row_security = off');
        await db.query(sql);
        await db.query('INSERT INTO atelier_migrations (name, sha256) VALUES ($1,$2)', [name, sha]);
        await db.query('COMMIT');
        applied.push(name);
      } catch (error) {
        await db.query('ROLLBACK');
        throw new Error('Migration thất bại ' + name + ' (' + (error.code ?? 'DB') + ')', { cause: error });
      }
    }
    return applied;
  } finally {
    await db.end();
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === pathToFileURL(fileURLToPath(import.meta.url)).href) {
  migrate(process.env.ATELIER_MIGRATION_URL)
    .then(names => console.log(names.length ? names.join(', ') : 'Migration hiện hành.'))
    .catch(error => { console.error(error.message); process.exitCode = 1; });
}
