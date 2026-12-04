ALTER TABLE ai_runs DROP CONSTRAINT ai_runs_kind_check;
ALTER TABLE ai_runs ADD CHECK (kind IN ('CHAT','RESTOCK','REPORT','PRODUCT','MARKETING','OPERATIONS','SUPPLIER','OWNER'));
ALTER TABLE domain_outbox DROP CONSTRAINT domain_outbox_name_check;
ALTER TABLE domain_outbox ADD CHECK(name IN ('ProductCreated','ProductApproved','InventoryReceived','InventoryLow',
  'OrderCreated','PaymentSucceeded','PaymentFailed','ShipmentDelayed','ShipmentFailed','OrderCompleted','ReturnRequested','ReturnCompleted'));
ALTER TABLE ai_schedules ADD COLUMN kind text NOT NULL DEFAULT 'REPORT'
  CHECK (kind IN ('REPORT','OPERATIONS','SUPPLIER','MARKETING'));

CREATE TABLE ai_business_settings (
  tenant_id uuid PRIMARY KEY REFERENCES shops(id),
  product_since timestamptz,
  operations_since timestamptz,
  version int NOT NULL DEFAULT 1 CHECK(version>0)
);
CREATE TABLE ai_product_intakes (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  product_id uuid NOT NULL,
  receipt_id uuid NOT NULL,
  variant_id uuid NOT NULL,
  run_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,product_id),
  FOREIGN KEY(tenant_id,product_id,variant_id) REFERENCES variants(tenant_id,product_id,id),
  FOREIGN KEY(tenant_id,receipt_id,variant_id) REFERENCES receipt_lines(tenant_id,receipt_id,variant_id),
  FOREIGN KEY(tenant_id,run_id) REFERENCES ai_runs(tenant_id,id)
);
CREATE TABLE ai_facebook_pages (
  tenant_id uuid PRIMARY KEY REFERENCES shops(id),
  label text NOT NULL CHECK(length(label) BETWEEN 1 AND 80),
  enabled boolean NOT NULL,
  version int NOT NULL DEFAULT 1 CHECK(version>0)
);
CREATE TABLE ai_campaigns (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL,
  product_id uuid NOT NULL,
  title text NOT NULL CHECK(length(title) BETWEEN 1 AND 100),
  publish_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,run_id),
  FOREIGN KEY(tenant_id,run_id) REFERENCES ai_runs(tenant_id,id),
  FOREIGN KEY(tenant_id,product_id) REFERENCES products(tenant_id,id)
);
CREATE INDEX ai_campaigns_calendar ON ai_campaigns(tenant_id,publish_at);
CREATE TABLE ai_marketing_preferences (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  buyer_id uuid NOT NULL,
  opted_in boolean NOT NULL,
  version int NOT NULL DEFAULT 1 CHECK(version>0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,buyer_id),
  FOREIGN KEY(tenant_id,buyer_id) REFERENCES shop_users(tenant_id,id)
);

DO $block$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['ai_business_settings','ai_product_intakes','ai_facebook_pages','ai_campaigns','ai_marketing_preferences'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',relation);
    EXECUTE format('CREATE POLICY tenant_scope ON %I TO atelier_app USING (tenant_id=current_tenant()) WITH CHECK (tenant_id=current_tenant())',relation);
    EXECUTE format('GRANT SELECT,INSERT ON %I TO atelier_app',relation);
  END LOOP;
END $block$;
GRANT UPDATE ON ai_business_settings,ai_facebook_pages,ai_marketing_preferences TO atelier_app;

-- The adopted configuration supersedes the phase-3 live flag and tenant cost fields.
UPDATE ai_shop_settings SET allow_live_aggregates=false,allow_fallback=false,monthly_cost_micros=0
  WHERE allow_live_aggregates OR allow_fallback OR monthly_cost_micros<>0;
ALTER TABLE ai_shop_settings ADD CHECK(NOT allow_live_aggregates AND NOT allow_fallback AND monthly_cost_micros=0);
