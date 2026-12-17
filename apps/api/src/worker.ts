import 'reflect-metadata';
import {tick as integrationTick} from './integration/service.js';
import {paymentTick} from './integration/payment-queue.js';
import { setTimeout } from 'node:timers/promises';
import { Database } from './db.js';
import { workerTick } from './ai.js';
import { GATEWAY_MODE } from './ai-gateway.js';
import { automationTick } from './ai-platform/orchestrator.js';
import {assertProductionDatabase,assertProductionEnvironment} from './saas/runtime.js';
import {refreshDomainOwnership} from './saas/domains.js';

async function main() {
  assertProductionEnvironment();
  const db = new Database();
  try { await db.assertRuntimeRole(); await assertProductionDatabase(db); }
  catch (error) { await db.onModuleDestroy(); throw error; }
  const stop = new AbortController();
  process.once('SIGINT', () => stop.abort());
  process.once('SIGTERM', () => stop.abort());
  console.log(JSON.stringify({ event: 'worker.started', provider: GATEWAY_MODE }));
  let nextDnsCheck=0;
  try {
    while (!stop.signal.aborted) {
      try {
        if(process.env.ATELIER_DRILL_SCOPE&&process.env.ATELIER_MODE==='local'&&process.env.ATELIER_LAB_TENANT){
          const id=process.env.ATELIER_LAB_TENANT;
          await db.inShop(id,tx=>paymentTick(tx,id));
        }else{
        await workerTick(db); await automationTick(db);
        if(process.env.ATELIER_LAB_TENANT)await integrationTick(db);
        if(Date.now()>=nextDnsCheck) {
          nextDnsCheck=Date.now()+30000;
          await refreshDomainOwnership(db);
        }
        }
      }
      catch { console.error(JSON.stringify({ event: 'worker.poll_failed' })); }
      await setTimeout(500, undefined, { signal: stop.signal }).catch(() => undefined);
    }
  } finally { await db.onModuleDestroy(); }
}
main().catch(() => { console.error(JSON.stringify({ event: 'worker.start_failed' })); process.exitCode = 1; });
