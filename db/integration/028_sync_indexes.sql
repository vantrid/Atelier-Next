-- Only the isolated integration schema. Keep ACK history and both audit streams intact.
CREATE INDEX integration_unsettled ON integration_deliveries(tenant_id,seq) WHERE state <> 'ACK';
CREATE INDEX integration_audit_window ON tenant_audit(tenant_id,created_at DESC) INCLUDE(event) WHERE event LIKE 'integration.%';
