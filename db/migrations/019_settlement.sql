-- A claim is committed before provider I/O. Unknown outcomes retain their reservation.
CREATE TABLE settlement_operations (
  tenant_id uuid NOT NULL,
  request_key uuid NOT NULL,
  order_id uuid NOT NULL,
  return_id uuid,
  kind text NOT NULL CHECK(kind IN ('PAY','REFUND','SHIP')),
  account_code text NOT NULL CHECK(length(account_code) BETWEEN 1 AND 30),
  amount_vnd bigint NOT NULL CHECK(amount_vnd >= 0),
  snapshot_hash text NOT NULL CHECK(length(snapshot_hash)=64),
  transaction_date text CHECK(transaction_date ~ '^[0-9]{14}$'),
  approved_by uuid NOT NULL,
  state text NOT NULL DEFAULT 'APPROVED'
    CHECK(state IN ('APPROVED','SENDING','PENDING_RECONCILIATION','CONFIRMED','NOT_EXECUTED')),
  provider_ref text,
  transferred_at timestamptz,
  evidence_ref text,
  reviewed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (tenant_id,request_key),
  UNIQUE (tenant_id,kind,account_code,provider_ref),
  UNIQUE (tenant_id,evidence_ref),
  FOREIGN KEY (tenant_id,order_id) REFERENCES order_payments(tenant_id,order_id),
  FOREIGN KEY (tenant_id,order_id,return_id) REFERENCES return_cases(tenant_id,order_id,id),
  FOREIGN KEY (tenant_id,approved_by) REFERENCES shop_users(tenant_id,id),
  FOREIGN KEY (tenant_id,reviewed_by) REFERENCES shop_users(tenant_id,id),
  CHECK ((kind='REFUND')=(return_id IS NOT NULL)),
  CHECK ((kind='SHIP')=(transaction_date IS NULL)),
  CHECK ((state='CONFIRMED')=(provider_ref IS NOT NULL)),
  CHECK (state<>'NOT_EXECUTED' OR evidence_ref IS NOT NULL)
);
CREATE UNIQUE INDEX settlement_one_order ON settlement_operations(tenant_id,order_id,kind)
  WHERE kind IN ('PAY','SHIP') AND state<>'NOT_EXECUTED';
CREATE UNIQUE INDEX settlement_one_return ON settlement_operations(tenant_id,return_id)
  WHERE kind='REFUND' AND state<>'NOT_EXECUTED';
CREATE INDEX settlement_open ON settlement_operations(tenant_id,order_id,state)
  WHERE state IN ('APPROVED','SENDING','PENDING_RECONCILIATION');
ALTER TABLE settlement_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE settlement_operations FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON settlement_operations TO atelier_app
  USING (tenant_id=current_tenant()) WITH CHECK (tenant_id=current_tenant());
GRANT SELECT,INSERT,UPDATE(state,provider_ref,evidence_ref,reviewed_by,updated_at,transferred_at) ON settlement_operations TO atelier_app;

ALTER TABLE order_payments ADD COLUMN settlement_day date, ADD COLUMN settlement_tracking text;
ALTER TABLE refunds ADD COLUMN request_key uuid, ADD COLUMN request_hash text,
  ADD UNIQUE(tenant_id,request_key);
ALTER TABLE saas_service_payments ADD COLUMN review_event uuid, ADD COLUMN review_started_at timestamptz,
  ADD UNIQUE(tenant_id,review_event);
GRANT UPDATE(review_event,review_started_at) ON saas_service_payments TO atelier_app;
