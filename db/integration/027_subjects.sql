-- Synthetic only. No names, email addresses, remote passwords or session material.
CREATE TABLE integration_subjects (
 tenant_id uuid NOT NULL, site_id uuid NOT NULL, subject uuid NOT NULL,
 user_id uuid NOT NULL, role text NOT NULL CHECK(role IN ('OWNER','STAFF','CUSTOMER')),
 version integer NOT NULL CHECK(version>0), active boolean NOT NULL,
 PRIMARY KEY (tenant_id,site_id,subject), UNIQUE(tenant_id,site_id,user_id),
 FOREIGN KEY (tenant_id,site_id) REFERENCES site_links,
 FOREIGN KEY (tenant_id,user_id) REFERENCES shop_users
);
ALTER TABLE integration_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_subjects FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON integration_subjects TO atelier_app
 USING(tenant_id=current_tenant()) WITH CHECK(tenant_id=current_tenant());
GRANT SELECT,INSERT,UPDATE(version,active) ON integration_subjects TO atelier_app;
