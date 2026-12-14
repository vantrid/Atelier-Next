-- Local fixture only. Never transmit the requesting principal or session to Fashion.
ALTER TABLE integration_deliveries
 ADD COLUMN principal uuid,
 ADD COLUMN session_proof text,
 ADD COLUMN acknowledged_at timestamptz,
 ADD CONSTRAINT integration_request_proof CHECK (
   (principal IS NULL AND session_proof IS NULL) OR
   (principal IS NOT NULL AND session_proof IS NOT NULL AND session_proof ~ '^[a-f0-9]{64}$')
 );
CREATE INDEX integration_delivery_trace ON integration_deliveries(tenant_id,site_id,principal,created_at);
