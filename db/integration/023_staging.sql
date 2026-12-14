-- Lab only. The staged catalog is never a sales or inventory ledger.
CREATE TABLE integration_batches(
 tenant_id uuid NOT NULL, site_id uuid NOT NULL, digest text NOT NULL CHECK(length(digest)=64),
 mapping_version integer NOT NULL CHECK(mapping_version=1), expected integer NOT NULL CHECK(expected>0),
 progress integer NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND expected),
 state text NOT NULL CHECK(state IN ('STAGING','VERIFIED','ROLLED_BACK')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id,site_id,digest),FOREIGN KEY(tenant_id,site_id) REFERENCES site_links
);
CREATE TABLE integration_items(
 tenant_id uuid NOT NULL, site_id uuid NOT NULL, digest text NOT NULL,
 kind text NOT NULL DEFAULT 'product' CHECK(kind='product'),
 target_id uuid NOT NULL, body jsonb NOT NULL CHECK(jsonb_typeof(body)='object'),
 PRIMARY KEY(tenant_id,site_id,digest,target_id),
 FOREIGN KEY(tenant_id,site_id,digest) REFERENCES integration_batches,
 FOREIGN KEY(tenant_id,kind,target_id) REFERENCES external_ids(tenant_id,kind,target_id)
);
ALTER TABLE integration_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_batches FORCE ROW LEVEL SECURITY;
ALTER TABLE integration_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_items FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON integration_batches USING(tenant_id=current_tenant()) WITH CHECK(tenant_id=current_tenant());
CREATE POLICY tenant_scope ON integration_items USING(tenant_id=current_tenant()) WITH CHECK(tenant_id=current_tenant());
GRANT SELECT,INSERT,UPDATE ON integration_batches TO atelier_app;
GRANT SELECT,INSERT ON integration_items TO atelier_app;
