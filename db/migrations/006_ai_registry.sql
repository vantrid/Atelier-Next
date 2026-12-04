CREATE TABLE ai_providers (
  key text PRIMARY KEY CHECK (key ~ '^[a-z][a-z0-9-]{1,39}$'),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  driver text NOT NULL CHECK (driver IN ('MOCK','OPENAI')),
  enabled boolean NOT NULL DEFAULT false,
  secret_ref text CHECK (secret_ref ~ '^ATELIER_AI_KEY_[A-Z0-9_]{1,42}$'),
  version int NOT NULL DEFAULT 1 CHECK (version>0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (driver<>'MOCK' OR secret_ref IS NULL)
);
INSERT INTO ai_providers(key,name,driver,enabled) VALUES
  ('local-mock','Mô phỏng cục bộ','MOCK',true), ('openai','OpenAI','OPENAI',false);

CREATE TABLE ai_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_key text NOT NULL REFERENCES ai_providers(key),
  model_id text NOT NULL CHECK (length(model_id) BETWEEN 1 AND 100),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  enabled boolean NOT NULL DEFAULT false,
  capabilities text[] NOT NULL CHECK (capabilities <@ ARRAY['TEXT','STRUCTURED','TOOLS','STREAM','EMBEDDINGS']::text[]),
  context_tokens int NOT NULL CHECK (context_tokens BETWEEN 128 AND 2000000),
  output_tokens int NOT NULL CHECK (output_tokens BETWEEN 1 AND context_tokens),
  requests_per_minute int NOT NULL CHECK (requests_per_minute BETWEEN 1 AND 10000),
  input_price bigint NOT NULL CHECK (input_price BETWEEN 0 AND 100000000000),
  output_price bigint NOT NULL CHECK (output_price BETWEEN 0 AND 100000000000),
  price_version int NOT NULL DEFAULT 1 CHECK (price_version>0),
  version int NOT NULL DEFAULT 1 CHECK (version>0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider_key,model_id)
);
INSERT INTO ai_models(provider_key,model_id,name,enabled,capabilities,context_tokens,output_tokens,
 requests_per_minute,input_price,output_price)
VALUES('local-mock','deterministic-v1','Điều phối mô phỏng',true,
  ARRAY['TEXT','STRUCTURED','TOOLS','STREAM'],8192,512,300,0,0);

CREATE TABLE ai_model_routes (
  purpose text PRIMARY KEY CHECK (purpose IN ('SHOPPING','SUPPORT','PRODUCT','OPERATIONS','ANALYTICS','MARKETING','SUPPLIER','OWNER')),
  model_id uuid NOT NULL REFERENCES ai_models(id),
  fallback_id uuid REFERENCES ai_models(id),
  version int NOT NULL DEFAULT 1 CHECK(version>0),
  CHECK (fallback_id IS NULL OR fallback_id<>model_id)
);
INSERT INTO ai_model_routes(purpose,model_id)
SELECT purpose,m.id FROM ai_models m CROSS JOIN unnest(ARRAY['SHOPPING','SUPPORT','PRODUCT','OPERATIONS','ANALYTICS','MARKETING','SUPPLIER','OWNER']) purpose
WHERE m.provider_key='local-mock';

CREATE TABLE ai_model_health (
  model_id uuid PRIMARY KEY REFERENCES ai_models(id),
  window_start timestamptz NOT NULL DEFAULT date_trunc('minute',now()),
  requests int NOT NULL DEFAULT 0 CHECK (requests>=0),
  consecutive_errors int NOT NULL DEFAULT 0 CHECK (consecutive_errors>=0),
  open_until timestamptz,
  last_error text,
  latency_ms int CHECK (latency_ms>=0),
  observed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai_shop_settings (
  tenant_id uuid PRIMARY KEY REFERENCES shops(id),
  enabled boolean NOT NULL DEFAULT true,
  platform_enabled boolean NOT NULL DEFAULT true,
  inventory_events boolean NOT NULL DEFAULT false,
  allow_live_aggregates boolean NOT NULL DEFAULT false,
  allow_fallback boolean NOT NULL DEFAULT false,
  monthly_cost_micros bigint NOT NULL DEFAULT 0 CHECK(monthly_cost_micros BETWEEN 0 AND 100000000000),
  concurrent_limit int NOT NULL DEFAULT 2 CHECK(concurrent_limit BETWEEN 1 AND 8),
  retention_days int NOT NULL DEFAULT 30 CHECK(retention_days BETWEEN 7 AND 90),
  version int NOT NULL DEFAULT 1 CHECK(version>0)
);
CREATE TABLE ai_agent_settings (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  agent text NOT NULL CHECK(agent IN ('SHOPPING','SUPPORT','PRODUCT','OPERATIONS','ANALYTICS','MARKETING','SUPPLIER','OWNER')),
  enabled boolean NOT NULL DEFAULT true,
  max_tools int NOT NULL DEFAULT 6 CHECK(max_tools BETWEEN 1 AND 12),
  version int NOT NULL DEFAULT 1 CHECK(version>0),
  PRIMARY KEY (tenant_id,agent)
);
ALTER TABLE quota_periods ADD COLUMN reserved_units int NOT NULL DEFAULT 0 CHECK(reserved_units>=0);
ALTER TABLE quota_periods ADD COLUMN reserved_cost bigint NOT NULL DEFAULT 0 CHECK(reserved_cost>=0);
ALTER TABLE quota_periods ADD COLUMN estimated_cost bigint NOT NULL DEFAULT 0 CHECK(estimated_cost>=0);

DO $block$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['ai_shop_settings','ai_agent_settings'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',relation);
    EXECUTE format('CREATE POLICY tenant_scope ON %I TO atelier_app USING (tenant_id=current_tenant()) WITH CHECK (tenant_id=current_tenant())',relation);
  END LOOP;
END $block$;
GRANT SELECT,INSERT,UPDATE ON ai_shop_settings,ai_agent_settings TO atelier_app;
GRANT SELECT,INSERT,UPDATE ON ai_providers,ai_models,ai_model_routes,ai_model_health TO atelier_app;
