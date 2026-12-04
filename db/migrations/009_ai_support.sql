CREATE TABLE ai_support_requests (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  requested_by uuid NOT NULL,
  topic text NOT NULL CHECK(topic IN ('WORKFLOW','USAGE','PROVIDER')),
  run_id uuid,
  trace_until timestamptz,
  state text NOT NULL DEFAULT 'OPEN' CHECK(state IN ('OPEN','IN_PROGRESS','RESOLVED')),
  assigned_to uuid REFERENCES platform_users(id),
  version int NOT NULL DEFAULT 1 CHECK(version>0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  FOREIGN KEY (tenant_id,requested_by) REFERENCES shop_users(tenant_id,id),
  FOREIGN KEY (tenant_id,run_id) REFERENCES ai_runs(tenant_id,id) ON DELETE SET NULL (run_id)
);
CREATE INDEX ai_support_recent ON ai_support_requests(tenant_id,created_at DESC);
ALTER TABLE ai_support_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_support_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY ticket_read ON ai_support_requests FOR SELECT TO atelier_app USING (
  tenant_id=current_tenant() OR current_setting('atelier.support_platform',true)='allowed'
);
CREATE POLICY ticket_create ON ai_support_requests FOR INSERT TO atelier_app WITH CHECK(tenant_id=current_tenant());
CREATE POLICY ticket_update ON ai_support_requests FOR UPDATE TO atelier_app
  USING (tenant_id=current_tenant() OR current_setting('atelier.support_platform',true)='allowed')
  WITH CHECK (tenant_id=current_tenant() OR current_setting('atelier.support_platform',true)='allowed');
GRANT SELECT,INSERT,UPDATE ON ai_support_requests TO atelier_app;
