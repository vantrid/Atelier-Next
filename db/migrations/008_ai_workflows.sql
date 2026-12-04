CREATE TABLE ai_runs (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  requested_by uuid NOT NULL,
  request_id uuid NOT NULL,
  kind text NOT NULL CHECK(kind IN ('CHAT','RESTOCK','REPORT','PRODUCT','MARKETING')),
  trigger text NOT NULL CHECK(trigger IN ('USER','EVENT','SCHEDULE')),
  trigger_id uuid,
  conversation_id uuid,
  dedupe_key text NOT NULL CHECK(length(dedupe_key) BETWEEN 1 AND 160),
  input_hash text NOT NULL CHECK(length(input_hash)=64),
  input jsonb NOT NULL,
  working jsonb NOT NULL DEFAULT '{}',
  state text NOT NULL DEFAULT 'QUEUED' CHECK(state IN
    ('QUEUED','RUNNING','WAITING_APPROVAL','WAITING_HUMAN','RETRYING','COMPLETED','FAILED','CANCELLED')),
  step int NOT NULL DEFAULT 0 CHECK(step BETWEEN 0 AND 8),
  attempts int NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 3),
  tool_calls int NOT NULL DEFAULT 0 CHECK(tool_calls BETWEEN 0 AND 12),
  agent_version int,
  model_id uuid REFERENCES ai_models(id),
  lease uuid,
  lease_until timestamptz,
  available_at timestamptz NOT NULL DEFAULT now(),
  deadline timestamptz NOT NULL DEFAULT now()+interval '3 minutes',
  result jsonb,
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,dedupe_key),
  FOREIGN KEY (tenant_id,requested_by) REFERENCES shop_users(tenant_id,id),
  FOREIGN KEY (tenant_id,conversation_id) REFERENCES ai_conversations(tenant_id,id) ON DELETE CASCADE,
  CHECK((kind='CHAT')=(conversation_id IS NOT NULL)),
  CHECK((state='RUNNING')=(lease IS NOT NULL AND lease_until IS NOT NULL))
);
CREATE INDEX ai_runs_ready ON ai_runs(tenant_id,available_at,created_at) WHERE state IN ('QUEUED','RETRYING','RUNNING');
CREATE INDEX ai_runs_recent ON ai_runs(tenant_id,created_at DESC);
CREATE UNIQUE INDEX ai_runs_one_chat ON ai_runs(tenant_id,conversation_id)
  WHERE state IN ('QUEUED','RETRYING','RUNNING');

CREATE TABLE ai_run_steps (
  tenant_id uuid NOT NULL,
  run_id uuid NOT NULL,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  step int NOT NULL,
  stage text NOT NULL,
  tool text,
  code text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (tenant_id,run_id,seq),
  FOREIGN KEY (tenant_id,run_id) REFERENCES ai_runs(tenant_id,id) ON DELETE CASCADE
);
CREATE TABLE ai_run_signals (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  run_id uuid NOT NULL,
  request_id uuid NOT NULL,
  kind text NOT NULL,
  state text NOT NULL,
  step int NOT NULL,
  attempts int NOT NULL,
  error_code text,
  model_id uuid REFERENCES ai_models(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,run_id),
  FOREIGN KEY (tenant_id,run_id) REFERENCES ai_runs(tenant_id,id) ON DELETE CASCADE
);
CREATE INDEX ai_run_signals_recent ON ai_run_signals(updated_at DESC,tenant_id);
CREATE TABLE ai_workflow_approvals (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL,
  kind text NOT NULL CHECK(kind IN ('PRODUCT','MARKETING')),
  entity_id uuid NOT NULL,
  snapshot jsonb NOT NULL,
  digest text NOT NULL CHECK(length(digest)=64),
  requested_by uuid NOT NULL,
  decided_by uuid,
  reason text,
  state text NOT NULL DEFAULT 'PENDING' CHECK(state IN
    ('PENDING','APPROVED','REJECTED','CHANGES_REQUESTED','REVOKED','STALE','EXPIRED','EXECUTED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  decided_at timestamptz,
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,run_id),
  FOREIGN KEY (tenant_id,run_id) REFERENCES ai_runs(tenant_id,id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id,entity_id) REFERENCES products(tenant_id,id),
  FOREIGN KEY (tenant_id,requested_by) REFERENCES shop_users(tenant_id,id),
  FOREIGN KEY (tenant_id,decided_by) REFERENCES shop_users(tenant_id,id)
);
CREATE INDEX ai_workflow_approvals_expiry ON ai_workflow_approvals(tenant_id,expires_at) WHERE state IN ('PENDING','APPROVED');
CREATE TABLE ai_mock_publications (
  tenant_id uuid NOT NULL,
  run_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  content text NOT NULL,
  channel text NOT NULL CHECK(channel='FACEBOOK_MOCK'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,run_id),
  FOREIGN KEY (tenant_id,run_id) REFERENCES ai_runs(tenant_id,id)
);

CREATE TABLE ai_event_deliveries (
  tenant_id uuid NOT NULL,
  event_id uuid NOT NULL,
  handler text NOT NULL,
  run_id uuid,
  status text NOT NULL CHECK(status IN ('ENQUEUED','IGNORED','FAILED')),
  code text,
  handled_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,event_id,handler),
  FOREIGN KEY (tenant_id,event_id) REFERENCES domain_outbox(tenant_id,id),
  FOREIGN KEY (tenant_id,run_id) REFERENCES ai_runs(tenant_id,id)
);
CREATE TABLE ai_schedules (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  title text NOT NULL CHECK(length(title) BETWEEN 1 AND 80),
  frequency text NOT NULL CHECK(frequency IN ('DAILY','WEEKLY')),
  weekday int NOT NULL CHECK(weekday BETWEEN 0 AND 6),
  minute_of_day int NOT NULL CHECK(minute_of_day BETWEEN 0 AND 1439),
  timezone text NOT NULL,
  missed text NOT NULL CHECK(missed IN ('SKIP','RUN_ONCE')),
  enabled boolean NOT NULL,
  version int NOT NULL DEFAULT 1,
  last_at timestamptz,
  next_at timestamptz NOT NULL,
  PRIMARY KEY (tenant_id,id),
  FOREIGN KEY (tenant_id,actor_id) REFERENCES shop_users(tenant_id,id)
);
CREATE INDEX ai_schedules_due ON ai_schedules(tenant_id,next_at) WHERE enabled;
CREATE TABLE ai_notifications (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  priority text NOT NULL CHECK(priority IN ('INFO','IMPORTANT','URGENT')),
  entity_id uuid NOT NULL,
  resource text NOT NULL CHECK(resource IN ('WORKFLOW','APPROVAL','CONVERSATION','USAGE')),
  permission text NOT NULL CHECK(permission IN ('AI_VIEW','APPROVE','HANDOFF','INVENTORY','FINANCE')),
  dedupe_key text NOT NULL,
  title text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,dedupe_key)
);
CREATE INDEX ai_notifications_recent ON ai_notifications(tenant_id,created_at DESC);
CREATE TABLE ai_notification_reads (
  tenant_id uuid NOT NULL,
  notification_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,notification_id,actor_id),
  FOREIGN KEY (tenant_id,notification_id) REFERENCES ai_notifications(tenant_id,id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id,actor_id) REFERENCES shop_users(tenant_id,id)
);

CREATE TABLE ai_usage_entries (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL,
  model_id uuid NOT NULL REFERENCES ai_models(id),
  request_id uuid NOT NULL,
  agent text NOT NULL,
  attempt_key text NOT NULL,
  period_start date NOT NULL,
  reserved int NOT NULL CHECK(reserved>0),
  max_cost bigint NOT NULL CHECK(max_cost>=0),
  usage_kind text NOT NULL DEFAULT 'RESERVED' CHECK(usage_kind IN ('RESERVED','MOCK','REPORTED','UNKNOWN','RELEASED')),
  units int CHECK(units>=0),
  input_tokens int CHECK(input_tokens>=0),
  output_tokens int CHECK(output_tokens>=0),
  other_tokens int CHECK(other_tokens>=0),
  estimated_cost bigint CHECK(estimated_cost>=0),
  price_version int NOT NULL,
  latency_ms int CHECK(latency_ms>=0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,run_id,attempt_key),
  FOREIGN KEY (tenant_id,run_id) REFERENCES ai_runs(tenant_id,id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id,period_start) REFERENCES quota_periods(tenant_id,period_start)
);
CREATE INDEX ai_usage_entries_period ON ai_usage_entries(tenant_id,period_start,created_at DESC);
CREATE TABLE ai_usage_signals (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  period_start date NOT NULL,
  usage_day date NOT NULL,
  agent text NOT NULL,
  model_id uuid NOT NULL REFERENCES ai_models(id),
  usage_kind text NOT NULL CHECK(usage_kind IN ('MOCK','REPORTED','UNKNOWN','RELEASED')),
  units bigint NOT NULL DEFAULT 0,
  input_tokens bigint NOT NULL DEFAULT 0,
  output_tokens bigint NOT NULL DEFAULT 0,
  estimated_cost bigint NOT NULL DEFAULT 0,
  calls int NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id,period_start,usage_day,agent,model_id,usage_kind)
);

DO $block$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['ai_runs','ai_run_steps','ai_workflow_approvals','ai_mock_publications','ai_event_deliveries',
    'ai_schedules','ai_notifications','ai_notification_reads','ai_usage_entries'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',relation);
    EXECUTE format('CREATE POLICY tenant_scope ON %I TO atelier_app USING (tenant_id=current_tenant()) WITH CHECK (tenant_id=current_tenant())',relation);
    EXECUTE format('GRANT SELECT,INSERT ON %I TO atelier_app',relation);
  END LOOP;
  FOREACH relation IN ARRAY ARRAY['ai_run_signals','ai_usage_signals'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',relation);
    EXECUTE format('CREATE POLICY signal_read ON %I FOR SELECT TO atelier_app USING(true)',relation);
    EXECUTE format('CREATE POLICY signal_insert ON %I FOR INSERT TO atelier_app WITH CHECK(tenant_id=current_tenant())',relation);
    EXECUTE format('CREATE POLICY signal_update ON %I FOR UPDATE TO atelier_app USING(tenant_id=current_tenant()) WITH CHECK(tenant_id=current_tenant())',relation);
    EXECUTE format('GRANT SELECT,INSERT,UPDATE ON %I TO atelier_app',relation);
  END LOOP;
END $block$;
GRANT UPDATE ON ai_runs,ai_workflow_approvals,ai_schedules,ai_usage_entries TO atelier_app;
