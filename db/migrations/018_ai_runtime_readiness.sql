ALTER TABLE ai_groq_control
  ADD COLUMN workflow_mode text CHECK (workflow_mode IN ('EVIDENCE','RUNTIME')),
  ADD COLUMN smoke_key_digest text CHECK (smoke_key_digest ~ '^[a-f0-9]{64}$'),
  ADD COLUMN smoke_fixtures text[] NOT NULL DEFAULT '{}' CHECK (smoke_fixtures <@ ARRAY['TEXT','TOOLS','STRUCTURED','STREAM']::text[]);
UPDATE ai_groq_control SET workflow_mode='EVIDENCE' WHERE fixture_tenant_id IS NOT NULL;
ALTER TABLE ai_groq_control ADD CHECK ((fixture_tenant_id IS NULL)=(workflow_mode IS NULL));

ALTER TABLE ai_groq_calls ADD COLUMN observation text NOT NULL DEFAULT 'UNSPECIFIED'
  CHECK (observation IN ('UNSPECIFIED','TRANSPORT_FIXTURE','LIVE_FIXTURE'));
