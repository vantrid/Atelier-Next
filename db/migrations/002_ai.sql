CREATE TABLE ai_jobs (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  requested_by uuid NOT NULL,
  request_id uuid NOT NULL,
  tool text NOT NULL CHECK (tool IN ('catalog.search', 'catalog.proposePublish', 'support.request')),
  input jsonb NOT NULL,
  idempotency_key text NOT NULL,
  input_hash text NOT NULL,
  status text NOT NULL DEFAULT 'QUEUED' CHECK (status IN (
    'QUEUED','RUNNING','COMPLETED','WAITING_APPROVAL','HANDED_OFF','CANCELLED'
  )),
  result jsonb,
  error_code text,
  attempts int NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 3),
  lease_token uuid,
  lease_until timestamptz,
  available_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, requested_by, idempotency_key),
  FOREIGN KEY (tenant_id, requested_by) REFERENCES shop_users(tenant_id, id),
  CHECK ((status = 'RUNNING') = (lease_token IS NOT NULL AND lease_until IS NOT NULL))
);
CREATE INDEX ai_jobs_ready ON ai_jobs(tenant_id, available_at, created_at) WHERE status IN ('QUEUED', 'RUNNING');
CREATE INDEX ai_jobs_recent ON ai_jobs(tenant_id, created_at DESC);

CREATE TABLE quota_periods (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  period_start date NOT NULL,
  used_units int NOT NULL DEFAULT 0 CHECK (used_units >= 0),
  PRIMARY KEY (tenant_id, period_start)
);
CREATE TABLE ai_usage (
  tenant_id uuid NOT NULL,
  job_id uuid NOT NULL,
  period_start date NOT NULL,
  mode text NOT NULL CHECK (mode = 'MOCK'),
  units int NOT NULL CHECK (units > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, job_id),
  FOREIGN KEY (tenant_id, job_id) REFERENCES ai_jobs(tenant_id, id),
  FOREIGN KEY (tenant_id, period_start) REFERENCES quota_periods(tenant_id, period_start)
);
CREATE TABLE approvals (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL,
  product_id uuid NOT NULL,
  product_version int NOT NULL,
  snapshot jsonb NOT NULL,
  content_hash text NOT NULL,
  requested_by uuid NOT NULL,
  decided_by uuid,
  reason text,
  result jsonb,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','EXECUTED','REJECTED','STALE','EXPIRED')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, job_id),
  FOREIGN KEY (tenant_id, job_id) REFERENCES ai_jobs(tenant_id, id),
  FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id),
  FOREIGN KEY (tenant_id, requested_by) REFERENCES shop_users(tenant_id, id),
  FOREIGN KEY (tenant_id, decided_by) REFERENCES shop_users(tenant_id, id)
);
CREATE INDEX approvals_pending ON approvals(tenant_id, expires_at) WHERE status = 'PENDING';
CREATE TABLE handoffs (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL,
  reason text NOT NULL,
  context jsonb NOT NULL,
  assigned_to uuid,
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','CLAIMED','RESOLVED','RETURNED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, job_id),
  FOREIGN KEY (tenant_id, job_id) REFERENCES ai_jobs(tenant_id, id),
  FOREIGN KEY (tenant_id, assigned_to) REFERENCES shop_users(tenant_id,id)
);
CREATE INDEX handoffs_recent ON handoffs(tenant_id, created_at DESC);

DO $block$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['ai_jobs', 'quota_periods', 'ai_usage', 'approvals', 'handoffs'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', relation);
    EXECUTE format(
      'CREATE POLICY tenant_scope ON %I TO atelier_app USING (tenant_id = current_tenant()) WITH CHECK (tenant_id = current_tenant())',
      relation
    );
  END LOOP;
END $block$;

GRANT SELECT, INSERT ON ai_usage TO atelier_app;
GRANT SELECT, INSERT ON approvals TO atelier_app;
GRANT UPDATE (status, decided_by, reason, result, decided_at) ON approvals TO atelier_app;
GRANT SELECT, INSERT, UPDATE ON ai_jobs, quota_periods, handoffs TO atelier_app;
