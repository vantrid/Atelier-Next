DO $body$
DECLARE old_grants name;
BEGIN
  SELECT conname INTO STRICT old_grants FROM pg_constraint
    WHERE conrelid='shop_users'::regclass AND contype='c'
      AND pg_get_constraintdef(oid) LIKE '%AI_RUN%'
      AND pg_get_constraintdef(oid) LIKE '%cardinality(grants)%';
  EXECUTE format('ALTER TABLE shop_users DROP CONSTRAINT %I',old_grants);
END $body$;
ALTER TABLE shop_users ADD CONSTRAINT shop_users_grants_check CHECK (
  grants <@ ARRAY['AI_RUN','AI_VIEW','CATALOG_EDIT','APPROVE','HANDOFF','ORDERS','SHIPPING','INVENTORY',
    'PURCHASE','RETURNS','REFUNDS','FINANCE','CUSTOMERS']::text[]
  AND (role = 'STAFF' OR cardinality(grants) = 0)
);
ALTER TABLE categories ADD COLUMN parent_id uuid;
ALTER TABLE categories ADD CONSTRAINT categories_parent_fk FOREIGN KEY (tenant_id,parent_id) REFERENCES categories(tenant_id,id);
ALTER TABLE categories ADD CONSTRAINT categories_not_self CHECK (parent_id IS DISTINCT FROM id);
CREATE INDEX categories_tree ON categories(tenant_id,parent_id);
ALTER TABLE products DROP CONSTRAINT products_status_check;
ALTER TABLE products ADD CONSTRAINT products_status_check CHECK (status IN ('DRAFT','PUBLISHED','DISCONTINUED'));
ALTER TABLE products ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE tenant_assets ALTER COLUMN fixture_file DROP NOT NULL;
CREATE TABLE shop_media (
  tenant_id uuid NOT NULL,
  key text NOT NULL,
  bytes bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 1258291),
  width int NOT NULL CHECK (width BETWEEN 1 AND 1600),
  height int NOT NULL CHECK (height BETWEEN 1 AND 1600),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,key),
  FOREIGN KEY (tenant_id,key) REFERENCES tenant_assets(tenant_id,key)
);
CREATE TABLE attribute_definitions (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  key text NOT NULL,
  label text NOT NULL,
  choices text[] NOT NULL DEFAULT '{}',
  filterable bool NOT NULL DEFAULT true,
  PRIMARY KEY (tenant_id,key),
  UNIQUE (tenant_id,label)
);
CREATE TABLE variants (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL,
  sku text NOT NULL,
  options jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(options)='object'),
  price int NOT NULL CHECK (price BETWEEN 0 AND 1000000000),
  asset_key text,
  active bool NOT NULL DEFAULT true,
  legacy bool NOT NULL DEFAULT false,
  on_hand int NOT NULL DEFAULT 0 CHECK (on_hand BETWEEN 0 AND 1000000),
  reserved int NOT NULL DEFAULT 0 CHECK (reserved BETWEEN 0 AND on_hand),
  reorder_point int NOT NULL DEFAULT 2 CHECK (reorder_point BETWEEN 0 AND 1000000),
  avg_cost_micros bigint CHECK (avg_cost_micros >= 0),
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,sku),
  UNIQUE (tenant_id,product_id,id),
  FOREIGN KEY (tenant_id,product_id) REFERENCES products(tenant_id,id),
  FOREIGN KEY (tenant_id,asset_key) REFERENCES tenant_assets(tenant_id,key)
);
CREATE UNIQUE INDEX variants_default ON variants(tenant_id,product_id) WHERE legacy;
CREATE INDEX variants_product ON variants(tenant_id,product_id,active);
CREATE TABLE product_images (
  tenant_id uuid NOT NULL,
  product_id uuid NOT NULL,
  position int NOT NULL CHECK (position BETWEEN 1 AND 12),
  asset_key text NOT NULL,
  alt text NOT NULL,
  PRIMARY KEY (tenant_id,product_id,position),
  UNIQUE (tenant_id,product_id,asset_key),
  FOREIGN KEY (tenant_id,product_id) REFERENCES products(tenant_id,id),
  FOREIGN KEY (tenant_id,asset_key) REFERENCES tenant_assets(tenant_id,key)
);
CREATE TABLE shop_themes (
  tenant_id uuid PRIMARY KEY REFERENCES shops(id),
  config jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(config)='object'),
  logo_asset text,
  version int NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id,logo_asset) REFERENCES tenant_assets(tenant_id,key)
);
CREATE TABLE commerce_settings (
  tenant_id uuid PRIMARY KEY REFERENCES shops(id),
  cod bool NOT NULL DEFAULT true,
  online_mock bool NOT NULL DEFAULT true,
  manual_shipping bool NOT NULL DEFAULT true,
  ghn_mock bool NOT NULL DEFAULT true,
  manual_fee int NOT NULL DEFAULT 25000 CHECK (manual_fee BETWEEN 0 AND 2000000),
  ghn_fee int NOT NULL DEFAULT 32000 CHECK (ghn_fee BETWEEN 0 AND 2000000),
  return_days int NOT NULL DEFAULT 7 CHECK (return_days BETWEEN 0 AND 60),
  return_by_category jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(return_by_category)='object'),
  currency text NOT NULL DEFAULT 'VND' CHECK(currency='VND'),
  merchant_code text NOT NULL DEFAULT ('LOCAL-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,16))) UNIQUE,
  merchant_secret text NOT NULL DEFAULT (replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''))
);
CREATE TABLE stock_moves (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL,
  kind text NOT NULL CHECK(kind IN ('OPENING','LEGACY_DRAFT','RECEIPT','ADJUST','RESERVE','RELEASE','SHIP','RETURN','FAILED_RETURN')),
  quantity int NOT NULL,
  held int NOT NULL,
  source_id uuid NOT NULL,
  physical_balance int NOT NULL,
  held_balance int NOT NULL,
  unit_cost_micros bigint,
  note text,
  actor_id uuid,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,variant_id,kind,source_id),
  CHECK(quantity <> 0 OR held <> 0),
  CHECK(physical_balance >= held_balance AND held_balance >= 0),
  FOREIGN KEY (tenant_id,variant_id) REFERENCES variants(tenant_id,id),
  FOREIGN KEY (tenant_id,actor_id) REFERENCES shop_users(tenant_id,id)
);
CREATE INDEX stock_moves_recent ON stock_moves(tenant_id,variant_id,occurred_at DESC,id);
CREATE TABLE suppliers (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact text NOT NULL,
  email text,
  note text NOT NULL DEFAULT '',
  active bool NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,name)
);
CREATE TABLE supplier_items (
  tenant_id uuid NOT NULL,
  supplier_id uuid NOT NULL,
  variant_id uuid NOT NULL,
  vendor_sku text NOT NULL,
  unit_cost int NOT NULL CHECK(unit_cost >= 0),
  PRIMARY KEY (tenant_id,supplier_id,variant_id),
  FOREIGN KEY (tenant_id,supplier_id) REFERENCES suppliers(tenant_id,id),
  FOREIGN KEY (tenant_id,variant_id) REFERENCES variants(tenant_id,id)
);
CREATE TABLE purchase_orders (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  supplier_id uuid NOT NULL,
  state text NOT NULL DEFAULT 'ORDERED' CHECK(state IN ('ORDERED','PARTIAL','RECEIVED','CANCELLED')),
  note text NOT NULL,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  FOREIGN KEY (tenant_id,supplier_id) REFERENCES suppliers(tenant_id,id),
  FOREIGN KEY (tenant_id,created_by) REFERENCES shop_users(tenant_id,id)
);
CREATE TABLE purchase_lines (
  tenant_id uuid NOT NULL,
  purchase_id uuid NOT NULL,
  variant_id uuid NOT NULL,
  ordered int NOT NULL CHECK(ordered > 0),
  accepted int NOT NULL DEFAULT 0 CHECK(accepted >= 0),
  rejected int NOT NULL DEFAULT 0 CHECK(rejected >= 0),
  unit_cost int NOT NULL CHECK(unit_cost >= 0),
  CHECK(accepted+rejected<=ordered),
  PRIMARY KEY (tenant_id,purchase_id,variant_id),
  FOREIGN KEY (tenant_id,purchase_id) REFERENCES purchase_orders(tenant_id,id),
  FOREIGN KEY (tenant_id,variant_id) REFERENCES variants(tenant_id,id)
);
CREATE TABLE purchase_receipts (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  purchase_id uuid NOT NULL,
  request_key text NOT NULL,
  request_hash text NOT NULL,
  extra_cost int NOT NULL CHECK(extra_cost >= 0),
  note text NOT NULL,
  received_by uuid NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,purchase_id,request_key),
  UNIQUE (tenant_id,purchase_id,id),
  FOREIGN KEY (tenant_id,purchase_id) REFERENCES purchase_orders(tenant_id,id),
  FOREIGN KEY (tenant_id,received_by) REFERENCES shop_users(tenant_id,id)
);
CREATE TABLE receipt_lines (
  tenant_id uuid NOT NULL,
  purchase_id uuid NOT NULL,
  receipt_id uuid NOT NULL,
  variant_id uuid NOT NULL,
  accepted int NOT NULL CHECK(accepted >= 0),
  rejected int NOT NULL CHECK(rejected >= 0),
  unit_cost int NOT NULL CHECK(unit_cost >= 0),
  allocated_micros bigint NOT NULL CHECK(allocated_micros >= 0),
  CHECK(accepted+rejected>0),
  PRIMARY KEY (tenant_id,receipt_id,variant_id),
  FOREIGN KEY (tenant_id,purchase_id,receipt_id) REFERENCES purchase_receipts(tenant_id,purchase_id,id),
  FOREIGN KEY (tenant_id,purchase_id,variant_id) REFERENCES purchase_lines(tenant_id,purchase_id,variant_id)
);

INSERT INTO commerce_settings(tenant_id) SELECT id FROM shops;
INSERT INTO shop_themes(tenant_id) SELECT id FROM shops;
INSERT INTO variants(tenant_id,product_id,sku,price,asset_key,on_hand,legacy)
  SELECT tenant_id,id,sku,price,asset_key,stock,true FROM products;
INSERT INTO stock_moves(tenant_id,variant_id,kind,quantity,held,source_id,physical_balance,held_balance,note)
  SELECT tenant_id,id,'OPENING',on_hand,0,product_id,on_hand,0,'Số dư chuyển từ Giai đoạn 1'
  FROM variants WHERE on_hand>0;

CREATE FUNCTION create_default_variant() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $body$
DECLARE sku_id uuid;
BEGIN
  INSERT INTO variants(tenant_id,product_id,sku,price,asset_key,on_hand,legacy)
  VALUES(NEW.tenant_id,NEW.id,NEW.sku,NEW.price,NEW.asset_key,NEW.stock,true) RETURNING id INTO sku_id;
  IF NEW.stock>0 THEN
    INSERT INTO stock_moves(tenant_id,variant_id,kind,quantity,held,source_id,physical_balance,held_balance,note)
    VALUES(NEW.tenant_id,sku_id,'OPENING',NEW.stock,0,NEW.id,NEW.stock,0,'Số dư khởi tạo sản phẩm');
  END IF;
  RETURN NEW;
END $body$;
CREATE TRIGGER products_default_variant AFTER INSERT ON products FOR EACH ROW EXECUTE FUNCTION create_default_variant();

DO $body$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['shop_media','attribute_definitions','variants','product_images','shop_themes',
    'commerce_settings','stock_moves','suppliers','supplier_items','purchase_orders','purchase_lines','purchase_receipts','receipt_lines']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', relation);
    EXECUTE format('CREATE POLICY tenant_scope ON %I TO atelier_app USING (tenant_id=current_tenant()) WITH CHECK (tenant_id=current_tenant())',relation);
    EXECUTE format('GRANT SELECT, INSERT ON %I TO atelier_app',relation);
  END LOOP;
END $body$;
GRANT UPDATE ON attribute_definitions,variants,shop_themes,commerce_settings,suppliers,supplier_items,purchase_orders,purchase_lines TO atelier_app;
GRANT DELETE ON product_images TO atelier_app;
GRANT INSERT (tenant_id,key) ON tenant_assets TO atelier_app;
