ALTER TABLE tenant_assets ADD COLUMN purpose text NOT NULL DEFAULT 'CATALOG'
  CHECK (purpose IN ('CATALOG','SERVICE_SUPPORT'));
UPDATE tenant_assets a SET purpose='SERVICE_SUPPORT'
WHERE EXISTS (SELECT 1 FROM saas_support_posts p WHERE p.tenant_id=a.tenant_id AND p.asset_key=a.key);
GRANT INSERT (purpose) ON tenant_assets TO atelier_app;

ALTER TABLE ai_groq_control
  ADD COLUMN fixture_tenant_id uuid REFERENCES shops(id),
  ADD COLUMN fixture_agent text CHECK(fixture_agent IN ('SHOPPING','SUPPORT','PRODUCT','MARKETING','OPERATIONS','SUPPLIER','ANALYTICS','OWNER')),
  ADD COLUMN approved_calls int NOT NULL DEFAULT 10 CHECK(approved_calls BETWEEN 1 AND 10),
  ADD CHECK ((fixture_tenant_id IS NULL)=(fixture_agent IS NULL));
ALTER TABLE ai_groq_calls ADD COLUMN purpose text NOT NULL DEFAULT 'SMOKE'
  CHECK(purpose IN ('SMOKE','WORKFLOW_FIXTURE'));

ALTER TABLE ai_usage_entries DROP CONSTRAINT ai_usage_entries_usage_kind_check,
  ADD CHECK(usage_kind IN ('RESERVED','MOCK','REPORTED','UNKNOWN','RELEASED','FIXTURE'));
ALTER TABLE ai_usage_signals DROP CONSTRAINT ai_usage_signals_usage_kind_check,
  ADD CHECK(usage_kind IN ('MOCK','REPORTED','UNKNOWN','RELEASED','FIXTURE'));
