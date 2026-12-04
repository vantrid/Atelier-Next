CREATE TABLE saas_pricing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version int NOT NULL UNIQUE CHECK(version>0),
  meter text NOT NULL CHECK(meter IN ('TOKENS','REQUEST','TASK')),
  rate_micros_vnd bigint NOT NULL CHECK(rate_micros_vnd BETWEEN 0 AND 1000000000000),
  included_units int NOT NULL CHECK(included_units BETWEEN 0 AND 10000000),
  allow_overage boolean NOT NULL,
  effective_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT ON saas_pricing TO atelier_app;

CREATE TABLE saas_statements (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL,
  number text NOT NULL UNIQUE,
  payer_name text NOT NULL CHECK(length(payer_name) BETWEEN 1 AND 80),
  pricing_id uuid REFERENCES saas_pricing(id),
  amount_vnd bigint NOT NULL CHECK(amount_vnd BETWEEN 0 AND 5000000000),
  currency text NOT NULL DEFAULT 'VND' CHECK(currency='VND'),
  input_hash text NOT NULL CHECK(length(input_hash)=64),
  lines jsonb NOT NULL CHECK(jsonb_typeof(lines)='array' AND jsonb_array_length(lines) BETWEEN 1 AND 16),
  usage_summary jsonb NOT NULL CHECK(jsonb_typeof(usage_summary)='object'),
  issued_at timestamptz NOT NULL DEFAULT now(),
  due_at timestamptz NOT NULL,
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,period_id),
  FOREIGN KEY(tenant_id,period_id) REFERENCES saas_periods(tenant_id,id)
);
CREATE TABLE saas_service_payments (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  statement_id uuid NOT NULL,
  request_key uuid NOT NULL,
  amount_vnd bigint NOT NULL CHECK(amount_vnd BETWEEN 1 AND 5000000000),
  adapter text NOT NULL DEFAULT 'SERVICE_MOCK' CHECK(adapter='SERVICE_MOCK'),
  state text NOT NULL DEFAULT 'PENDING' CHECK(state IN ('PENDING','SUCCEEDED','FAILED')),
  event_key uuid,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  settled_at timestamptz,
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,request_key),
  UNIQUE(tenant_id,event_key),
  FOREIGN KEY(tenant_id,statement_id) REFERENCES saas_statements(tenant_id,id)
);
CREATE UNIQUE INDEX saas_payment_pending ON saas_service_payments(tenant_id,statement_id) WHERE state='PENDING';
CREATE INDEX saas_payment_statement ON saas_service_payments(tenant_id,statement_id);
CREATE TABLE saas_statement_adjustments (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  statement_id uuid NOT NULL,
  request_key uuid NOT NULL,
  payment_id uuid,
  kind text NOT NULL CHECK(kind IN ('CREDIT','REFUND')),
  amount_vnd bigint NOT NULL CHECK(amount_vnd BETWEEN 1 AND 5000000000),
  reason text NOT NULL CHECK(length(reason) BETWEEN 5 AND 320),
  acted_by uuid NOT NULL REFERENCES platform_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,request_key),
  CHECK ((kind='REFUND')=(payment_id IS NOT NULL)),
  FOREIGN KEY(tenant_id,statement_id) REFERENCES saas_statements(tenant_id,id),
  FOREIGN KEY(tenant_id,payment_id) REFERENCES saas_service_payments(tenant_id,id)
);
DO $block$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['saas_statements','saas_service_payments','saas_statement_adjustments'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',relation);
    EXECUTE format('CREATE POLICY tenant_scope ON %I TO atelier_app USING (tenant_id=current_tenant()) WITH CHECK (tenant_id=current_tenant())',relation);
    EXECUTE format('GRANT SELECT,INSERT ON %I TO atelier_app',relation);
  END LOOP;
END $block$;
GRANT UPDATE (state,event_key,settled_at) ON saas_service_payments TO atelier_app;
GRANT SELECT (name) ON atelier_migrations TO atelier_app;

INSERT INTO saas_plans(code,name,description) VALUES
  ('starter','Starter','Gói thử nghiệm cho cửa hàng nhỏ'),
  ('business','Business','Gói thử nghiệm có vận hành và phân tích'),
  ('professional','Professional','Gói thử nghiệm đủ tám nhóm Agent');
INSERT INTO saas_plan_versions(plan_id,version,monthly_vnd,staff_limit,storage_bytes,ai_units,agents,
  custom_domain,marketing,reports,integrations,support_level,grace_days)
SELECT p.id,1,f.price,f.staff,f.bytes,f.units,f.agents,f.domain,f.marketing,f.reports,f.integrations,f.support,7
FROM saas_plans p JOIN (VALUES
  ('starter',150000,2,16777216,2500,ARRAY['SHOPPING','SUPPORT'],false,false,false,false,'STANDARD'),
  ('business',490000,8,67108864,9000,ARRAY['SHOPPING','SUPPORT','PRODUCT','OPERATIONS','SUPPLIER','ANALYTICS','OWNER'],true,false,true,true,'STANDARD'),
  ('professional',990000,20,268435456,20000,ARRAY['SHOPPING','SUPPORT','PRODUCT','MARKETING','OPERATIONS','SUPPLIER','ANALYTICS','OWNER'],true,true,true,true,'PRIORITY')
) f(code,price,staff,bytes,units,agents,domain,marketing,reports,integrations,support) ON f.code=p.code;
