ALTER TABLE ai_providers DROP CONSTRAINT ai_providers_driver_check;
ALTER TABLE ai_providers ADD CHECK (driver IN ('MOCK','OPENAI','GROQ'));
ALTER TABLE ai_providers DROP CONSTRAINT ai_providers_secret_ref_check;
ALTER TABLE ai_providers ADD CHECK (
  (driver='MOCK' AND secret_ref IS NULL) OR
  (driver='OPENAI' AND (secret_ref IS NULL OR secret_ref ~ '^ATELIER_AI_KEY_[A-Z0-9_]{1,42}$')) OR
  (driver='GROQ' AND key='groq' AND secret_ref IS NOT DISTINCT FROM 'GROQ_API_KEY')
);
UPDATE ai_providers SET enabled=false WHERE driver='OPENAI' AND enabled;
INSERT INTO ai_providers(key,name,driver,enabled,secret_ref) VALUES('groq','Groq Free Plan','GROQ',false,'GROQ_API_KEY');
INSERT INTO ai_models(provider_key,model_id,name,enabled,capabilities,context_tokens,output_tokens,requests_per_minute,input_price,output_price)
VALUES('groq','openai/gpt-oss-20b','GPT-OSS 20B',true,ARRAY['TEXT','STRUCTURED','TOOLS','STREAM'],131072,1024,20,170000,360000);

CREATE TABLE ai_groq_control (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  enabled boolean NOT NULL DEFAULT false,
  version int NOT NULL DEFAULT 1 CHECK(version>0),
  approval_id uuid,
  approval_reference_hash text CHECK(length(approval_reference_hash)=64),
  approved_until timestamptz,
  rpm int CHECK(rpm BETWEEN 1 AND 30),
  rpd int CHECK(rpd BETWEEN 1 AND 1000),
  tpm int CHECK(tpm BETWEEN 1 AND 8000),
  tpd int CHECK(tpd BETWEEN 1 AND 200000),
  itpm int CHECK(itpm BETWEEN 1 AND 8000),
  otpm int CHECK(otpm BETWEEN 1 AND 8000),
  header_rpd int CHECK(header_rpd>=0),
  header_tpm int CHECK(header_tpm>=0),
  remaining_requests int CHECK(remaining_requests>=0),
  remaining_tokens int CHECK(remaining_tokens>=0),
  request_reset_at timestamptz,
  token_reset_at timestamptz,
  blocked_until timestamptz,
  health text,
  consecutive_errors int NOT NULL DEFAULT 0 CHECK(consecutive_errors>=0),
  CHECK(NOT enabled OR (approval_id IS NOT NULL AND approved_until IS NOT NULL AND rpm IS NOT NULL AND rpd IS NOT NULL
    AND tpm IS NOT NULL AND tpd IS NOT NULL))
);
INSERT INTO ai_groq_control DEFAULT VALUES;

-- Platform counters contain no customer content, tenant IDs, external keys or application tool parameters.
CREATE TABLE ai_groq_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  approval_id uuid NOT NULL,
  correlation_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  reserved_input int NOT NULL CHECK(reserved_input BETWEEN 1 AND 6000),
  reserved_output int NOT NULL CHECK(reserved_output BETWEEN 1 AND 1024),
  state text NOT NULL DEFAULT 'RESERVED' CHECK(state IN ('RESERVED','REPORTED','UNKNOWN','RELEASED')),
  input_tokens int CHECK(input_tokens>=0),
  output_tokens int CHECK(output_tokens>=0),
  reasoning_tokens int CHECK(reasoning_tokens BETWEEN 0 AND output_tokens),
  estimated_micros bigint CHECK(estimated_micros>=0),
  provider_request_id text,
  latency_ms int CHECK(latency_ms>=0),
  error_code text
);
CREATE INDEX ai_groq_calls_window ON ai_groq_calls(created_at);
CREATE INDEX ai_groq_calls_approval ON ai_groq_calls(approval_id);
GRANT SELECT,UPDATE ON ai_groq_control TO atelier_app;
GRANT SELECT,INSERT,UPDATE ON ai_groq_calls TO atelier_app;

ALTER TABLE ai_shop_settings ADD COLUMN daily_units int CHECK(daily_units BETWEEN 0 AND 160000);
ALTER TABLE ai_agent_settings ADD COLUMN daily_units int CHECK(daily_units BETWEEN 0 AND 160000);
CREATE INDEX ai_usage_entries_agent_window ON ai_usage_entries(tenant_id,created_at,agent);
