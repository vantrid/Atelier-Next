import 'reflect-metadata';
import { setTimeout } from 'node:timers/promises';
import { Database } from './db.js';
import { workerTick } from './ai.js';
import { GATEWAY_MODE } from './ai-gateway.js';
import { automationTick } from './ai-platform/orchestrator.js';

async function main() {
  const db = new Database();
  try { await db.assertRuntimeRole(); }
  catch (error) { await db.onModuleDestroy(); throw error; }
  const stop = new AbortController();
  process.once('SIGINT', () => stop.abort());
  process.once('SIGTERM', () => stop.abort());
  console.log(JSON.stringify({ event: 'worker.started', provider: GATEWAY_MODE }));
  try {
    while (!stop.signal.aborted) {
      try { await workerTick(db); await automationTick(db); }
      catch { console.error(JSON.stringify({ event: 'worker.poll_failed' })); }
      await setTimeout(500, undefined, { signal: stop.signal }).catch(() => undefined);
    }
  } finally { await db.onModuleDestroy(); }
}
main().catch(() => { console.error(JSON.stringify({ event: 'worker.start_failed' })); process.exitCode = 1; });
