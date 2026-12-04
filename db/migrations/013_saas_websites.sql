ALTER TABLE domains DROP CONSTRAINT domains_tenant_id_key;
ALTER TABLE domains ADD COLUMN registry_id uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  ADD COLUMN primary_host boolean NOT NULL DEFAULT true,
  ADD COLUMN kind text NOT NULL DEFAULT 'LOCAL' CHECK(kind IN ('LOCAL','CUSTOM')),
  ADD COLUMN version int NOT NULL DEFAULT 1 CHECK(version>0),
  ADD COLUMN challenge_hash text CHECK(challenge_hash ~ '^[0-9a-f]{64}$'),
  ADD COLUMN challenge_expires_at timestamptz,
  ADD COLUMN checked_at timestamptz,
  ADD COLUMN dns_result text CHECK(dns_result IN ('MATCH','MISSING','MISMATCH','UNAVAILABLE','EXPIRED','REVOKED')),
  ADD COLUMN revoked_at timestamptz;
UPDATE domains SET kind='CUSTOM' WHERE verification<>'LOCAL';
CREATE UNIQUE INDEX domains_primary_tenant ON domains(tenant_id) WHERE primary_host;
CREATE INDEX domains_by_tenant ON domains(tenant_id,host);
GRANT UPDATE (primary_host,version,challenge_hash,challenge_expires_at,checked_at,dns_result,verification,revoked_at) ON domains TO atelier_app;
GRANT DELETE ON domains TO atelier_app;

CREATE TABLE saas_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK(code ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(code)<=32),
  name text NOT NULL CHECK(length(name) BETWEEN 1 AND 80),
  description text NOT NULL CHECK(length(description)<=320),
  available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE saas_plan_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES saas_plans(id),
  version int NOT NULL CHECK(version>0),
  monthly_vnd bigint NOT NULL CHECK(monthly_vnd BETWEEN 0 AND 1000000000),
  currency text NOT NULL DEFAULT 'VND' CHECK(currency='VND'),
  staff_limit int NOT NULL CHECK(staff_limit BETWEEN 0 AND 1000),
  storage_bytes bigint NOT NULL CHECK(storage_bytes BETWEEN 0 AND 1099511627776),
  ai_units int NOT NULL CHECK(ai_units BETWEEN 0 AND 10000000),
  agents text[] NOT NULL CHECK(agents <@ ARRAY['SHOPPING','SUPPORT','PRODUCT','MARKETING','OPERATIONS','SUPPLIER','ANALYTICS','OWNER']::text[]),
  custom_domain boolean NOT NULL,
  marketing boolean NOT NULL,
  reports boolean NOT NULL,
  integrations boolean NOT NULL,
  support_level text NOT NULL CHECK(support_level IN ('STANDARD','PRIORITY')),
  grace_days int NOT NULL CHECK(grace_days BETWEEN 0 AND 30),
  fixture boolean NOT NULL DEFAULT true CHECK(fixture),
  effective_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(plan_id,version)
);
GRANT SELECT,INSERT ON saas_plans,saas_plan_versions TO atelier_app;
GRANT UPDATE (available) ON saas_plans TO atelier_app;

CREATE TABLE saas_websites (
  tenant_id uuid PRIMARY KEY REFERENCES shops(id),
  request_key uuid NOT NULL UNIQUE,
  request_hash text NOT NULL CHECK(length(request_hash)=64),
  template text NOT NULL CHECK(template IN ('FASHION_EDITORIAL','BEAUTY_ATELIER','HOMEWARE_SPEC')),
  lifecycle text NOT NULL DEFAULT 'READY' CHECK(lifecycle IN ('READY','MAINTENANCE','ARCHIVED')),
  locale text NOT NULL DEFAULT 'vi-VN' CHECK(locale='vi-VN'),
  currency text NOT NULL DEFAULT 'VND' CHECK(currency='VND'),
  billing_timezone text NOT NULL CHECK(billing_timezone IN ('Asia/Ho_Chi_Minh','UTC')),
  version int NOT NULL DEFAULT 1 CHECK(version>0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE saas_owner_invites (
  tenant_id uuid NOT NULL,
  digest text NOT NULL CHECK(digest ~ '^[0-9a-f]{64}$'),
  owner_id uuid NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  PRIMARY KEY(tenant_id,digest),
  FOREIGN KEY(tenant_id,owner_id) REFERENCES shop_users(tenant_id,id)
);
CREATE TABLE saas_subscriptions (
  tenant_id uuid PRIMARY KEY REFERENCES shops(id),
  standing text NOT NULL DEFAULT 'OPEN' CHECK(standing IN ('OPEN','SUSPENDED','CANCELLED')),
  next_plan_version uuid REFERENCES saas_plan_versions(id),
  anchor_day int NOT NULL CHECK(anchor_day BETWEEN 1 AND 31),
  revision int NOT NULL DEFAULT 1 CHECK(revision>0),
  changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE saas_periods (
  tenant_id uuid NOT NULL REFERENCES saas_subscriptions(tenant_id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL REFERENCES saas_plan_versions(id),
  previous_id uuid,
  request_key uuid NOT NULL,
  started_on date NOT NULL,
  ended_on date NOT NULL CHECK(ended_on>started_on),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL CHECK(ends_at>starts_at),
  kind text NOT NULL CHECK(kind IN ('TRIAL','PAID')),
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,request_key),
  UNIQUE(tenant_id,started_on),
  UNIQUE(tenant_id,previous_id),
  FOREIGN KEY(tenant_id,previous_id) REFERENCES saas_periods(tenant_id,id)
);
CREATE INDEX saas_period_scope ON saas_periods(tenant_id,starts_at DESC,ends_at);
CREATE TABLE saas_service_requests (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  request_key uuid NOT NULL,
  requested_by uuid NOT NULL,
  kind text NOT NULL CHECK(kind IN ('RENEWAL','CHANGE_PLAN')),
  note text NOT NULL CHECK(length(note) BETWEEN 1 AND 500),
  state text NOT NULL DEFAULT 'OPEN' CHECK(state IN ('OPEN','RESOLVED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,request_key),
  FOREIGN KEY(tenant_id,requested_by) REFERENCES shop_users(tenant_id,id)
);
DO $block$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['saas_websites','saas_owner_invites','saas_subscriptions','saas_periods','saas_service_requests'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',relation);
    EXECUTE format('CREATE POLICY tenant_scope ON %I TO atelier_app USING (tenant_id=current_tenant()) WITH CHECK (tenant_id=current_tenant())',relation);
    EXECUTE format('GRANT SELECT,INSERT ON %I TO atelier_app',relation);
  END LOOP;
END $block$;
GRANT UPDATE (lifecycle,version) ON saas_websites TO atelier_app;
GRANT UPDATE (used_at),DELETE ON saas_owner_invites TO atelier_app;
GRANT UPDATE ON saas_subscriptions TO atelier_app;
GRANT UPDATE (state) ON saas_service_requests TO atelier_app;

-- The request key is a control-plane index. The tenant transaction still checks the private request hash.
CREATE TABLE saas_provisioning_keys (
  request_key uuid PRIMARY KEY,
  tenant_id uuid NOT NULL UNIQUE REFERENCES shops(id)
);
GRANT SELECT,INSERT ON saas_provisioning_keys TO atelier_app;
