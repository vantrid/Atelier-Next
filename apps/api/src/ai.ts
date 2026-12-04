import { randomUUID } from 'node:crypto';
import {
  type Account, type Approval, type DemoJob, type Handoff, type ToolName,
  searchInput, supportInput, publishInput,
} from '@atelier/contracts';
import { can, digest } from './auth.js';
import { product } from './catalog.js';
import { audit, Database, one, type Tx } from './db.js';
import { conflict, denied, missing, parse } from './errors.js';
import { adviseCatalog } from './ai-gateway.js';
import { approvalDetails } from './commerce/store-catalog.js';
import { event } from './commerce/policy.js';
import { commerceTick } from './commerce/orders.js';
import { shopPolicy } from './ai-platform/registry.js';
import {agentAllowed} from './saas/service.js';

type Risk = 'AUTO' | 'APPROVAL_REQUIRED' | 'HUMAN_HANDOFF';
export const TOOL_REGISTRY = {
  'catalog.search': { schema: searchInput, risk: 'AUTO' },
  'catalog.proposePublish': { schema: publishInput, risk: 'APPROVAL_REQUIRED' },
  'support.request': { schema: supportInput, risk: 'HUMAN_HANDOFF' },
} satisfies Record<ToolName, { schema: unknown; risk: Risk }>;

type Job = DemoJob & { input: unknown; attempts: number; requestId: string; lease: string | null };
const JOB_VIEW = 'id, tool, status, requested_by AS "requestedBy", created_at AS "createdAt", result, error_code AS "errorCode"';
const JOB_WORK = JOB_VIEW + ', input, attempts, lease_token AS lease, request_id AS "requestId"';
const APPROVAL_VIEW = `id, status, product_version AS "productVersion", content_hash AS "contentHash",
  snapshot, requested_by AS "requestedBy", decided_by AS "decidedBy", expires_at AS "expiresAt", reason, result`;
const HANDOFF_VIEW = 'id, status, reason, context, created_at AS "createdAt", assigned_to AS "assignedTo"';

function canonical(data: unknown): unknown {
  if (Array.isArray(data)) return data.map(canonical);
  if (data !== null && typeof data === 'object') {
    return Object.fromEntries(Object.entries(data).sort(([a],[b]) => a.localeCompare(b))
      .map(([key,value]) => [key, canonical(value)]));
  }
  return data;
}
export function contentDigest(data: unknown) { return digest(JSON.stringify(canonical(data))); }
function toolPermission(actor: Account, tool: ToolName) {
  return can(actor, 'AI_RUN') && (tool !== 'catalog.proposePublish' || can(actor, 'CATALOG_EDIT'));
}
function validInput(tool: ToolName, input: unknown) {
  if (tool === 'catalog.search') return parse(TOOL_REGISTRY[tool].schema, input);
  if (tool === 'catalog.proposePublish') return parse(TOOL_REGISTRY[tool].schema, input);
  return parse(TOOL_REGISTRY[tool].schema, input);
}

export async function enqueue(db: Tx, actor: Account, tool: ToolName, input: unknown, key: string, trace: string) {
  if (!toolPermission(actor, tool)) throw denied();
  if(tool==='catalog.proposePublish'&&!await agentAllowed(db,'PRODUCT')) throw denied();
  const args = validInput(tool,input);
  const hash = contentDigest({ tool, args });
  const created = await one<DemoJob>(db,
    `INSERT INTO ai_jobs(tenant_id,requested_by,request_id,tool,input,idempotency_key,input_hash)
     VALUES(current_tenant(),$1,$2,$3,$4,$5,$6)
     ON CONFLICT (tenant_id,requested_by,idempotency_key) DO NOTHING RETURNING ${JOB_VIEW}`,
    [actor.id,trace,tool,JSON.stringify(args),key,hash]);
  if (created) {
    await audit(db, actor.id, created.id, 'ai.queued', trace);
    return created;
  }
  const existing = await one<DemoJob & { inputHash: string }>(db,
    'SELECT ' + JOB_VIEW + ', input_hash AS "inputHash" FROM ai_jobs WHERE requested_by=$1 AND idempotency_key=$2',
    [actor.id,key]);
  if (!existing || existing.inputHash !== hash) throw conflict('Mã tác vụ đã được dùng với dữ liệu khác.');
  const { inputHash: _storedHash, ...job } = existing;
  return job;
}

export async function jobs(db: Tx, actor: Account, id?: string) {
  const rows = (await db.query<DemoJob>(
    `SELECT ${JOB_VIEW} FROM ai_jobs WHERE ($1 OR requested_by=$2) AND ($3::uuid IS NULL OR id=$3)
     ORDER BY created_at DESC LIMIT 50`, [can(actor,'AI_VIEW'),actor.id,id ?? null])).rows;
  if (id && !rows[0]) throw missing();
  return rows;
}
export async function approvals(db: Tx) {
  return (await db.query<Approval>('SELECT ' + APPROVAL_VIEW + ' FROM approvals ORDER BY created_at DESC LIMIT 50')).rows;
}
export async function handoffs(db: Tx) {
  return (await db.query<Handoff>('SELECT ' + HANDOFF_VIEW + ' FROM handoffs ORDER BY created_at DESC LIMIT 50')).rows;
}

async function finish(db: Tx, job: Job, status: string, result: unknown, error: string | null = null) {
  await db.query(
    'UPDATE ai_jobs SET status=$1,result=$2,error_code=$3,lease_token=NULL,lease_until=NULL WHERE id=$4',
    [status, result === null ? null : JSON.stringify(result),error,job.id]);
  await audit(db, job.requestedBy, job.id, 'ai.' + status.toLowerCase(), job.requestId);
}
async function toHandoff(db: Tx, job: Job, reason: string, text?: string) {
  const handoff = await one<{ id: string }>(db,
    'INSERT INTO handoffs(tenant_id,job_id,reason,context) VALUES(current_tenant(),$1,$2,$3) RETURNING id',
    [job.id,reason,JSON.stringify(text ? { text } : {})]);
  await audit(db, job.requestedBy,handoff!.id,'handoff.opened',job.requestId);
  await finish(db,job,'HANDED_OFF',{ handoffId: handoff!.id },reason);
}
export async function claim(db: Tx): Promise<Job | undefined> {
  const job = await one<Job>(db,
    `SELECT ${JOB_WORK} FROM ai_jobs WHERE (status='QUEUED' AND available_at <= now())
      OR (status='RUNNING' AND lease_until <= now())
      ORDER BY available_at,created_at LIMIT 1 FOR UPDATE SKIP LOCKED`);
  if (!job) return undefined;
  if (job.attempts >= 3) {
    await toHandoff(db,job,'WORKER_FAILED');
    return undefined;
  }
  return one<Job>(db,
    `UPDATE ai_jobs SET status='RUNNING',attempts=attempts+1,
       lease_token=$1,lease_until=now()+interval '30 seconds'
     WHERE id=$2 RETURNING ${JOB_WORK}`, [randomUUID(),job.id]);
}

async function execute(db: Tx, claimed: Job, limit: number) {
  const job = await one<Job>(db,
    `SELECT ${JOB_WORK} FROM ai_jobs WHERE id=$1 AND status='RUNNING' AND lease_token=$2 AND lease_until>now() FOR UPDATE`,
    [claimed.id,claimed.lease]);
  if (!job) return;
  const actor = await one<Account>(db, 'SELECT id, role, grants, name, email FROM shop_users WHERE id=$1 AND active FOR SHARE',
    [job.requestedBy]);
  if (!actor || !toolPermission(actor,job.tool)) {
    await finish(db,job,'CANCELLED',null,'PERMISSION_REVOKED');
    return;
  }
  const risk = TOOL_REGISTRY[job.tool].risk;
  if(risk!=='HUMAN_HANDOFF'&&(!(await shopPolicy(db)).enabled||
    !await agentAllowed(db,risk==='AUTO'?'SHOPPING':'PRODUCT'))) {
    if(risk==='AUTO') return toHandoff(db,job,'AI_DISABLED');
    return finish(db,job,'CANCELLED',null,'AI_DISABLED');
  }
  if (risk === 'AUTO') {
    const provider=await one<{enabled:boolean}>(db,"SELECT enabled FROM ai_providers WHERE key='local-mock'");
    const agent=await one<{enabled:boolean}>(db,"SELECT enabled FROM ai_agent_settings WHERE agent='SHOPPING'");
    if(!provider?.enabled||agent?.enabled===false) return toHandoff(db,job,'AI_DISABLED');
    const { query } = parse(searchInput,job.input);
    const advice = await adviseCatalog(db,job.id,query,limit);
    if (advice.failure) return toHandoff(db,job,advice.failure,query);
    return finish(db,job,'COMPLETED',advice);
  }
  if (risk === 'HUMAN_HANDOFF') {
    const { message } = parse(supportInput,job.input);
    return toHandoff(db,job,'REQUESTED_HUMAN',message);
  }
  const { productId } = parse(publishInput,job.input);
  const record = await product(db,productId,true);
  if (!record || record.status !== 'DRAFT') return toHandoff(db,job,'DRAFT_UNAVAILABLE');
  const details = await approvalDetails(db,productId);
  if(!details.variants.some(variant=>variant.active)) return toHandoff(db,job,'DRAFT_UNAVAILABLE');
  const snapshot={...record,...details};
  const approval = await one<{ id: string }>(db,
    `INSERT INTO approvals(tenant_id,job_id,product_id,product_version,snapshot,content_hash,requested_by,expires_at)
      VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,now()+interval '24 hours') RETURNING id`,
    [job.id,productId,record.version,JSON.stringify(snapshot),contentDigest(snapshot),actor.id]);
  await audit(db,actor.id,approval!.id,'approval.requested',job.requestId);
  return finish(db,job,'WAITING_APPROVAL',{ approvalId: approval!.id });
}

async function retry(db: Tx, claimed: Job) {
  const job = await one<Job>(db, `SELECT ${JOB_WORK} FROM ai_jobs WHERE id=$1 AND status='RUNNING' AND lease_token=$2 FOR UPDATE`,
    [claimed.id,claimed.lease]);
  if (!job) return;
  if (job.attempts >= 3) return toHandoff(db,job,'WORKER_FAILED');
  await db.query(
    `UPDATE ai_jobs SET status='QUEUED',lease_token=NULL,lease_until=NULL,error_code='RETRY_PENDING',
       available_at=now()+attempts*interval '2 seconds' WHERE id=$1`, [job.id]);
  await audit(db,job.requestedBy,job.id,'ai.retry_scheduled',job.requestId);
}

async function expire(db: Tx) {
  const expired = (await db.query<{ id: string; jobId: string }>(
    `UPDATE approvals SET status='EXPIRED',decided_at=now(),reason='Hết thời hạn xét duyệt'
       WHERE id IN (SELECT id FROM approvals WHERE status='PENDING' AND expires_at <= now()
         ORDER BY expires_at LIMIT 12 FOR UPDATE SKIP LOCKED)
       RETURNING id,job_id AS "jobId"`)).rows;
  for (const item of expired) {
    await db.query("UPDATE ai_jobs SET status='CANCELLED',error_code='APPROVAL_EXPIRED' WHERE id=$1", [item.jobId]);
    await audit(db,null,item.id,'approval.expired',randomUUID());
  }
}

export async function workerTick(database: Database) {
  const tenants = (await database.pool.query<{ id: string }>("SELECT id FROM shops WHERE status='ACTIVE' ORDER BY id")).rows;
  for (const tenant of tenants) {
    try {
      const job = await database.inShop(tenant.id, async db => { await expire(db); await commerceTick(db); return claim(db); });
      if (!job) continue;
      try {
        await database.inShop(tenant.id, (db, limit) => execute(db,job,limit));
      } catch (error) {
        await database.inShop(tenant.id, db => retry(db,job));
        console.error(JSON.stringify({ event: 'worker.execution_error', jobId: job.id, tenantId: tenant.id }));
      }
    } catch (error) {
      if ((error as { code?: string })?.code !== 'NOT_FOUND') {
        console.error(JSON.stringify({ event: 'worker.tenant_error', tenantId: tenant.id }));
      }
    }
  }
}

export async function decide(db: Tx, actor: Account, id: string,
  input: { decision: 'APPROVE' | 'REJECT'; reason: string; contentHash: string }, trace: string) {
  const approval = await one<Approval & { jobId: string; productId: string; expired: boolean }>(db,
    `SELECT ${APPROVAL_VIEW}, job_id AS "jobId", product_id AS "productId", expires_at<=clock_timestamp() AS expired
     FROM approvals WHERE id=$1 FOR UPDATE`, [id]);
  if (!approval) throw missing();
  if(input.decision==='APPROVE'&&(!(await shopPolicy(db)).enabled||!await agentAllowed(db,'PRODUCT'))) throw denied();
  if (approval.contentHash !== input.contentHash) throw conflict('Nội dung xét duyệt không trùng với phiên bản đã xem.');
  if (approval.status !== 'PENDING') throw conflict('Yêu cầu đã được xử lý.');
  let status = 'REJECTED';
  let result = null;
  if (approval.expired) {
    status = 'EXPIRED';
  } else if (input.decision === 'APPROVE') {
    const current = await product(db,approval.productId,true);
    const snapshot=current && ('variants' in approval.snapshot ? {...current,...await approvalDetails(db,approval.productId)} : current);
    if (!current || current.status !== 'DRAFT' || current.version !== approval.productVersion
        || contentDigest(snapshot) !== approval.contentHash) {
      status = 'STALE';
    } else if ((await one<{ expired: boolean }>(db,
      'SELECT expires_at<=clock_timestamp() AS expired FROM approvals WHERE id=$1', [id]))?.expired) {
      status = 'EXPIRED';
    } else {
      const published = await one<{ id: string; version: number; status: string }>(db,
        "UPDATE products SET status='PUBLISHED',version=version+1 WHERE id=$1 AND version=$2 AND status='DRAFT' RETURNING id,version,status",
        [current.id,current.version]);
      if (published?.status !== 'PUBLISHED') throw conflict('Không xác minh được kết quả đăng.');
      status = 'EXECUTED';
      result = published;
      await event(db,'ProductApproved',current.id,current.id+'/'+published.version,{productId:current.id,version:published.version});
    }
  }
  const updated = await one<Approval>(db,
    `UPDATE approvals SET status=$1,decided_by=$2,decided_at=now(),reason=$3,result=$4
      WHERE id=$5 RETURNING ${APPROVAL_VIEW}`, [status,actor.id,input.reason,result,id]);
  await db.query('UPDATE ai_jobs SET status=$1,error_code=$2 WHERE id=$3',
    [status === 'EXECUTED' ? 'COMPLETED' : 'CANCELLED', status === 'EXECUTED' ? null : 'APPROVAL_' + status,approval.jobId]);
  await audit(db,actor.id,id,'approval.' + status.toLowerCase(),trace);
  return updated!;
}

export async function actOnHandoff(db: Tx, actor: Account, id: string, action: 'CLAIM' | 'RESOLVE' | 'RETURN', trace: string) {
  const selected = await one<Handoff>(db, 'SELECT ' + HANDOFF_VIEW + ' FROM handoffs WHERE id=$1 FOR UPDATE', [id]);
  if (!selected) throw missing();
  const status = { CLAIM: 'CLAIMED', RESOLVE: 'RESOLVED', RETURN: 'RETURNED' }[action];
  if (action === 'CLAIM' ? selected.status !== 'OPEN' : selected.status !== 'CLAIMED') throw conflict('Hộp việc đã thay đổi trạng thái.');
  if (action !== 'CLAIM' && selected.assignedTo !== actor.id && actor.role !== 'OWNER') throw denied();
  const handoff = await one<Handoff>(db,
    `UPDATE handoffs SET status=$1,assigned_to=$2 WHERE id=$3 RETURNING ${HANDOFF_VIEW}`,
    [status,action === 'CLAIM' ? actor.id : selected.assignedTo,id]);
  await audit(db,actor.id,id,'handoff.' + status.toLowerCase(),trace);
  return handoff!;
}
