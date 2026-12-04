CREATE TABLE shops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  industry text NOT NULL CHECK (industry IN ('fashion', 'beauty', 'homeware', 'other')),
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED')),
  ai_limit int NOT NULL CHECK (ai_limit BETWEEN 0 AND 10000000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE domains (
  host text PRIMARY KEY CHECK (host = lower(host)),
  tenant_id uuid NOT NULL UNIQUE REFERENCES shops(id),
  verification text NOT NULL CHECK (verification IN ('LOCAL', 'PENDING', 'VERIFIED'))
);
CREATE TABLE platform_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE platform_sessions (
  digest text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES platform_users(id),
  host text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE TABLE platform_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES platform_users(id),
  request_id uuid,
  event text NOT NULL,
  entity_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE FUNCTION current_tenant() RETURNS uuid LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('atelier.tenant_id', true), '')::uuid $$;
CREATE TABLE shop_users (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  role text NOT NULL CHECK (role IN ('OWNER', 'STAFF', 'CUSTOMER')),
  name text NOT NULL,
  email text NOT NULL CHECK (email = lower(email)),
  password_hash text NOT NULL,
  grants text[] NOT NULL DEFAULT '{}' CHECK (
    grants <@ ARRAY['AI_RUN','AI_VIEW','CATALOG_EDIT','APPROVE','HANDOFF']::text[]
    AND (role = 'STAFF' OR cardinality(grants) = 0)
  ),
  active boolean NOT NULL DEFAULT true,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, email)
);
CREATE UNIQUE INDEX shop_single_owner ON shop_users(tenant_id) WHERE role = 'OWNER';
CREATE TABLE shop_sessions (
  tenant_id uuid NOT NULL,
  digest text NOT NULL,
  user_id uuid NOT NULL,
  host text NOT NULL,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (tenant_id, digest),
  FOREIGN KEY (tenant_id, user_id) REFERENCES shop_users(tenant_id, id)
);
CREATE TABLE tenant_assets (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  key text NOT NULL,
  fixture_file text NOT NULL CHECK (fixture_file ~ '^[a-z0-9-]{1,80}\.webp$'),
  PRIMARY KEY (tenant_id, key)
);
CREATE TABLE brands (
  tenant_id uuid PRIMARY KEY REFERENCES shops(id),
  name text NOT NULL,
  logo text NOT NULL,
  eyebrow text NOT NULL,
  headline text NOT NULL,
  description text NOT NULL,
  theme text NOT NULL CHECK (theme IN ('olive', 'clay', 'ink')),
  layout text NOT NULL CHECK (layout IN ('split', 'cover')),
  accent text NOT NULL CHECK (accent ~ '^#[a-fA-F0-9]{6}$'),
  hero_asset text,
  FOREIGN KEY (tenant_id, hero_asset) REFERENCES tenant_assets(tenant_id, key)
);
CREATE TABLE categories (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, slug)
);
CREATE TABLE products (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL,
  asset_key text,
  sku text NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  price int NOT NULL CHECK (price >= 0),
  stock int NOT NULL CHECK (stock >= 0),
  version int NOT NULL DEFAULT 1 CHECK (version > 0),
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED')),
  attributes jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(attributes) = 'array'),
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, sku),
  FOREIGN KEY (tenant_id, category_id) REFERENCES categories(tenant_id,id),
  FOREIGN KEY (tenant_id, asset_key) REFERENCES tenant_assets(tenant_id,key)
);
CREATE INDEX catalog_public ON products(tenant_id, category_id, name) WHERE status = 'PUBLISHED';
CREATE TABLE tenant_audit (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  actor_id uuid,
  request_id uuid,
  event text NOT NULL,
  entity_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, actor_id) REFERENCES shop_users(tenant_id,id)
);
CREATE INDEX tenant_audit_recent ON tenant_audit(tenant_id, created_at DESC);

DO $block$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY[
    'shop_users', 'shop_sessions', 'tenant_assets', 'brands', 'categories', 'products', 'tenant_audit'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', relation);
    EXECUTE format(
      'CREATE POLICY tenant_scope ON %I TO atelier_app USING (tenant_id = current_tenant()) WITH CHECK (tenant_id = current_tenant())',
      relation
    );
  END LOOP;
END $block$;

GRANT USAGE ON SCHEMA public TO atelier_app;
GRANT SELECT, INSERT ON shops, domains TO atelier_app;
GRANT UPDATE (status, ai_limit) ON shops TO atelier_app;
GRANT SELECT ON platform_users TO atelier_app;
GRANT SELECT, INSERT, DELETE ON platform_sessions, shop_sessions TO atelier_app;
GRANT SELECT, INSERT ON platform_audit, tenant_audit, categories TO atelier_app;
GRANT SELECT, INSERT, UPDATE ON brands, shop_users, products TO atelier_app;
GRANT SELECT ON tenant_assets TO atelier_app;
