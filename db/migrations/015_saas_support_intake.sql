ALTER TABLE ai_support_requests DROP CONSTRAINT ai_support_requests_topic_check;
ALTER TABLE ai_support_requests ADD CHECK(topic IN ('WORKFLOW','USAGE','PROVIDER','DOMAIN','BILLING','WEBSITE','STORAGE','OTHER')),
  ADD COLUMN subject text CHECK(length(subject) BETWEEN 1 AND 120),
  ADD COLUMN priority text NOT NULL DEFAULT 'NORMAL' CHECK(priority IN ('NORMAL','HIGH')),
  ADD COLUMN open_key uuid,
  ADD CONSTRAINT support_open_key_unique UNIQUE(tenant_id,open_key);
GRANT DELETE ON shop_media,tenant_assets TO atelier_app;

CREATE TABLE saas_support_posts (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL,
  request_key uuid NOT NULL,
  actor_role text NOT NULL CHECK(actor_role IN ('OWNER','PLATFORM_ADMIN')),
  actor_id uuid NOT NULL,
  body text NOT NULL CHECK(length(body) BETWEEN 1 AND 1200),
  asset_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,ticket_id,request_key),
  FOREIGN KEY(tenant_id,ticket_id) REFERENCES ai_support_requests(tenant_id,id),
  FOREIGN KEY(tenant_id,asset_key) REFERENCES shop_media(tenant_id,key)
);
CREATE INDEX saas_support_posts_ticket ON saas_support_posts(tenant_id,ticket_id,created_at);
ALTER TABLE saas_support_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE saas_support_posts FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON saas_support_posts TO atelier_app USING(tenant_id=current_tenant()) WITH CHECK(tenant_id=current_tenant());
GRANT SELECT,INSERT ON saas_support_posts TO atelier_app;

CREATE TABLE supplier_catalog_intakes (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  request_key uuid NOT NULL,
  supplier_id uuid NOT NULL,
  vendor_sku text NOT NULL CHECK(length(vendor_sku) BETWEEN 1 AND 60),
  kind text NOT NULL CHECK(kind IN ('EXISTING','NEW_VARIANT','NEW_PRODUCT')),
  state text NOT NULL DEFAULT 'REVIEW' CHECK(state IN ('REVIEW','APPROVED','REJECTED')),
  input jsonb NOT NULL CHECK(jsonb_typeof(input)='object'),
  digest text NOT NULL CHECK(length(digest)=64),
  target_variant uuid,
  target_product uuid,
  target_version int,
  created_by uuid NOT NULL,
  reviewed_by uuid,
  reason text,
  version int NOT NULL DEFAULT 1 CHECK(version>0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,request_key),
  FOREIGN KEY(tenant_id,supplier_id) REFERENCES suppliers(tenant_id,id),
  FOREIGN KEY(tenant_id,target_product) REFERENCES products(tenant_id,id),
  FOREIGN KEY(tenant_id,target_variant) REFERENCES variants(tenant_id,id),
  FOREIGN KEY(tenant_id,created_by) REFERENCES shop_users(tenant_id,id),
  FOREIGN KEY(tenant_id,reviewed_by) REFERENCES shop_users(tenant_id,id)
);
CREATE UNIQUE INDEX supplier_intake_pending ON supplier_catalog_intakes(tenant_id,supplier_id,upper(vendor_sku)) WHERE state='REVIEW';
ALTER TABLE supplier_catalog_intakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_catalog_intakes FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON supplier_catalog_intakes TO atelier_app USING(tenant_id=current_tenant()) WITH CHECK(tenant_id=current_tenant());
GRANT SELECT,INSERT,UPDATE ON supplier_catalog_intakes TO atelier_app;
