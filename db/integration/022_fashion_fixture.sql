-- Applied explicitly by the lab after schema 021. Not part of trial migrations.
CREATE TABLE external_sites (
 tenant_id uuid NOT NULL REFERENCES shops(id),
 id uuid NOT NULL DEFAULT gen_random_uuid(),
 driver text NOT NULL CHECK(driver='fashion-v1'),
 source_shop text NOT NULL CHECK(source_shop='fashion-fixture'),
 host text NOT NULL CHECK(host='fashion-lab.localhost'),
 prefix text NOT NULL CHECK(prefix='/'),
 client_ref text NOT NULL CHECK(client_ref='lab-session'),
 config_version integer NOT NULL CHECK(config_version=1),
 PRIMARY KEY(tenant_id,id), UNIQUE(host,prefix), UNIQUE(tenant_id), UNIQUE(driver,source_shop)
);
CREATE TABLE site_links (
 tenant_id uuid NOT NULL, site_id uuid NOT NULL,
 state text NOT NULL CHECK(state IN ('READ_ONLY','PREPARING','FROZEN','TRANSFERRING','ACTIVE','PAUSED','REVOKED','DETACHED')),
 epoch bigint NOT NULL DEFAULT 0 CHECK(epoch>=0),
 watermark bigint NOT NULL DEFAULT 0,
 snapshot jsonb NOT NULL,
 digest text NOT NULL,
 synced_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id,site_id), FOREIGN KEY(tenant_id,site_id) REFERENCES external_sites
);
CREATE TABLE integration_scopes (
 tenant_id uuid NOT NULL, site_id uuid NOT NULL,
 domain text NOT NULL CHECK(domain IN ('content','commerce','ai')),
 authority text NOT NULL CHECK(authority IN ('FASHION','NEXT','FROZEN')),
 epoch bigint NOT NULL DEFAULT 0 CHECK(epoch>=0),
 CHECK (domain='content' OR authority='FASHION'),
 PRIMARY KEY(tenant_id,site_id,domain), FOREIGN KEY(tenant_id,site_id) REFERENCES site_links
);
CREATE TABLE external_ids (
 tenant_id uuid NOT NULL, site_id uuid NOT NULL,
 kind text NOT NULL, source_id text NOT NULL, target_id uuid NOT NULL DEFAULT gen_random_uuid(),
 PRIMARY KEY(tenant_id,site_id,kind,source_id), UNIQUE(tenant_id,kind,target_id),
 FOREIGN KEY(tenant_id,site_id) REFERENCES site_links
);
CREATE TABLE integration_runs (
 tenant_id uuid NOT NULL REFERENCES shops, id uuid NOT NULL DEFAULT gen_random_uuid(),
 digest text NOT NULL, actor uuid NOT NULL, preview jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), approved_at timestamptz,
 PRIMARY KEY(tenant_id,id)
);
CREATE TABLE integration_inbox (
 tenant_id uuid NOT NULL, site_id uuid NOT NULL, event_id uuid NOT NULL,
 digest text NOT NULL, received_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id,site_id,event_id), FOREIGN KEY(tenant_id,site_id) REFERENCES site_links
);
CREATE TABLE integration_deliveries (
 tenant_id uuid NOT NULL, site_id uuid NOT NULL, event_id uuid NOT NULL DEFAULT gen_random_uuid(),
 seq bigint NOT NULL CHECK(seq>0), epoch bigint NOT NULL, payload jsonb NOT NULL,
 state text NOT NULL DEFAULT 'PENDING' CHECK(state IN ('PENDING','ACK','UNKNOWN','DEAD')),
 attempts int NOT NULL DEFAULT 0, next_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(), last_error text,
 PRIMARY KEY(tenant_id,site_id,event_id), UNIQUE(tenant_id,site_id,seq),
 FOREIGN KEY(tenant_id,site_id) REFERENCES site_links
);
CREATE INDEX integration_due ON integration_deliveries(tenant_id,next_at) WHERE state='PENDING';
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['external_sites','site_links','integration_scopes','external_ids','integration_runs','integration_inbox','integration_deliveries']
 LOOP
   EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
   EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
   EXECUTE format('CREATE POLICY tenant_scope ON %I USING(tenant_id=current_tenant()) WITH CHECK(tenant_id=current_tenant())',t);
   EXECUTE format('GRANT SELECT,INSERT,UPDATE ON %I TO atelier_app',t);
 END LOOP;
END $$;
