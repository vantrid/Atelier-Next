-- Secondary keys accepted while the original payment is pending must still
-- resolve to that same payment after reconciliation, including a failure.
CREATE TABLE saas_payment_replays (
  tenant_id uuid NOT NULL,
  request_key uuid NOT NULL,
  payment_id uuid NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,request_key),
  FOREIGN KEY (tenant_id,payment_id) REFERENCES saas_service_payments(tenant_id,id)
);
CREATE INDEX saas_payment_replay_payment ON saas_payment_replays(tenant_id,payment_id);
ALTER TABLE saas_payment_replays ENABLE ROW LEVEL SECURITY;
ALTER TABLE saas_payment_replays FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON saas_payment_replays TO atelier_app
  USING (tenant_id=current_tenant()) WITH CHECK (tenant_id=current_tenant());
GRANT SELECT,INSERT ON saas_payment_replays TO atelier_app;
