CREATE TABLE customer_addresses (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL,
  recipient text NOT NULL,
  phone text NOT NULL,
  street text NOT NULL,
  ward text NOT NULL,
  city text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,buyer_id,id),
  FOREIGN KEY (tenant_id,buyer_id) REFERENCES shop_users(tenant_id,id)
);
CREATE TABLE carts (
  tenant_id uuid NOT NULL,
  buyer_id uuid NOT NULL,
  revision int NOT NULL DEFAULT 1,
  PRIMARY KEY (tenant_id,buyer_id),
  FOREIGN KEY (tenant_id,buyer_id) REFERENCES shop_users(tenant_id,id)
);
CREATE TABLE cart_lines (
  tenant_id uuid NOT NULL,
  buyer_id uuid NOT NULL,
  variant_id uuid NOT NULL,
  quantity int NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  seen_price int NOT NULL CHECK (seen_price >= 0),
  PRIMARY KEY (tenant_id,buyer_id,variant_id),
  FOREIGN KEY (tenant_id,buyer_id) REFERENCES carts(tenant_id,buyer_id),
  FOREIGN KEY (tenant_id,variant_id) REFERENCES variants(tenant_id,id)
);
CREATE TABLE checkout_quotes (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL,
  cart_revision int NOT NULL,
  payload jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,buyer_id,id),
  FOREIGN KEY (tenant_id,buyer_id) REFERENCES carts(tenant_id,buyer_id)
);
CREATE TABLE orders (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  number text NOT NULL,
  buyer_id uuid NOT NULL,
  quote_id uuid NOT NULL,
  request_key text NOT NULL,
  status text NOT NULL DEFAULT 'NEW' CHECK(status IN ('NEW','CONFIRMED','PREPARING','PACKED','HANDED_OVER','IN_TRANSIT','DELIVERED','DELIVERY_FAILED','CANCELLED','COMPLETED')),
  stock_state text NOT NULL DEFAULT 'HELD' CHECK(stock_state IN ('HELD','RELEASED','CONSUMED','RESTOCKED')),
  hold_until timestamptz,
  address jsonb NOT NULL CHECK(jsonb_typeof(address)='object'),
  subtotal bigint NOT NULL CHECK(subtotal>=0),
  delivery_fee int NOT NULL CHECK(delivery_fee>=0),
  total bigint NOT NULL CHECK(total=subtotal+delivery_fee),
  currency text NOT NULL DEFAULT 'VND' CHECK(currency='VND'),
  delivery_method text NOT NULL CHECK(delivery_method IN ('MANUAL','GHN_MOCK')),
  placed_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz,
  PRIMARY KEY (tenant_id,id),
  UNIQUE (tenant_id,number),
  UNIQUE (tenant_id,buyer_id,request_key),
  UNIQUE (tenant_id,quote_id),
  FOREIGN KEY (tenant_id,buyer_id,quote_id) REFERENCES checkout_quotes(tenant_id,buyer_id,id)
);
CREATE INDEX orders_buyer ON orders(tenant_id,buyer_id,placed_at DESC);
CREATE INDEX orders_hold ON orders(tenant_id,hold_until) WHERE hold_until IS NOT NULL AND stock_state='HELD';
CREATE INDEX orders_work ON orders(tenant_id,status,placed_at DESC);
CREATE TABLE order_lines (
  tenant_id uuid NOT NULL,
  order_id uuid NOT NULL,
  variant_id uuid NOT NULL,
  snapshot jsonb NOT NULL,
  quantity int NOT NULL CHECK(quantity BETWEEN 1 AND 99),
  unit_price int NOT NULL CHECK(unit_price>=0),
  cogs_micros bigint CHECK(cogs_micros>=0),
  PRIMARY KEY (tenant_id,order_id,variant_id),
  FOREIGN KEY (tenant_id,order_id) REFERENCES orders(tenant_id,id),
  FOREIGN KEY (tenant_id,variant_id) REFERENCES variants(tenant_id,id)
);
CREATE TABLE order_history (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  event text NOT NULL,
  status text NOT NULL,
  note text,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  FOREIGN KEY (tenant_id,order_id) REFERENCES orders(tenant_id,id),
  FOREIGN KEY (tenant_id,actor_id) REFERENCES shop_users(tenant_id,id)
);
CREATE INDEX order_history_recent ON order_history(tenant_id,order_id,created_at,id);
CREATE TABLE order_payments (
  tenant_id uuid NOT NULL,
  order_id uuid NOT NULL,
  provider text NOT NULL CHECK(provider IN ('COD','VNPAY_MOCK')),
  reference uuid NOT NULL DEFAULT gen_random_uuid(),
  status text NOT NULL CHECK(status IN ('COD_PENDING','AWAITING','PAID','FAILED','EXPIRED','CANCELLED','PARTIAL_REFUND','REFUNDED')),
  amount bigint NOT NULL CHECK(amount>=0),
  captured bigint NOT NULL DEFAULT 0 CHECK(captured BETWEEN 0 AND amount),
  refunded bigint NOT NULL DEFAULT 0 CHECK(refunded BETWEEN 0 AND captured),
  paid_at timestamptz,
  reconciled_at timestamptz,
  reconciliation_ref text,
  PRIMARY KEY(tenant_id,order_id),
  UNIQUE(tenant_id,reference),
  UNIQUE(tenant_id,reconciliation_ref),
  FOREIGN KEY(tenant_id,order_id) REFERENCES orders(tenant_id,id)
);
CREATE TABLE payment_inbox (
  tenant_id uuid NOT NULL,
  event_id text NOT NULL,
  order_id uuid NOT NULL,
  payload_hash text NOT NULL,
  outcome text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,event_id),
  FOREIGN KEY(tenant_id,order_id) REFERENCES orders(tenant_id,id)
);
CREATE TABLE shipments (
  tenant_id uuid NOT NULL,
  order_id uuid NOT NULL,
  provider text NOT NULL CHECK(provider IN ('MANUAL','GHN_MOCK')),
  tracking text NOT NULL,
  status text NOT NULL CHECK(status IN ('DISPATCHED','IN_TRANSIT','DELIVERED','FAILED','RETURNED')),
  dispatched_at timestamptz NOT NULL DEFAULT now(),
  due_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,order_id),
  UNIQUE(tenant_id,provider,tracking),
  FOREIGN KEY(tenant_id,order_id) REFERENCES orders(tenant_id,id)
);
CREATE TABLE return_cases (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  state text NOT NULL DEFAULT 'REQUESTED' CHECK(state IN ('REQUESTED','APPROVED','REJECTED','RECEIVED','REFUNDED','CLOSED')),
  reason text NOT NULL,
  decision_note text,
  approved_by uuid,
  received_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,order_id,id),
  FOREIGN KEY(tenant_id,order_id) REFERENCES orders(tenant_id,id),
  FOREIGN KEY(tenant_id,approved_by) REFERENCES shop_users(tenant_id,id)
);
CREATE INDEX returns_recent ON return_cases(tenant_id,state,created_at DESC);
CREATE TABLE return_lines (
  tenant_id uuid NOT NULL,
  order_id uuid NOT NULL,
  return_id uuid NOT NULL,
  variant_id uuid NOT NULL,
  quantity int NOT NULL CHECK(quantity BETWEEN 1 AND 99),
  received int NOT NULL DEFAULT 0 CHECK(received BETWEEN 0 AND quantity),
  restocked int NOT NULL DEFAULT 0 CHECK(restocked BETWEEN 0 AND received),
  PRIMARY KEY(tenant_id,return_id,variant_id),
  FOREIGN KEY(tenant_id,order_id,return_id) REFERENCES return_cases(tenant_id,order_id,id),
  FOREIGN KEY(tenant_id,order_id,variant_id) REFERENCES order_lines(tenant_id,order_id,variant_id)
);
CREATE TABLE refunds (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  return_id uuid,
  amount bigint NOT NULL CHECK(amount>0),
  approved_by uuid NOT NULL,
  reason text NOT NULL,
  reference text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,return_id),
  UNIQUE(tenant_id,reference),
  FOREIGN KEY(tenant_id,order_id) REFERENCES order_payments(tenant_id,order_id),
  FOREIGN KEY(tenant_id,order_id,return_id) REFERENCES return_cases(tenant_id,order_id,id),
  FOREIGN KEY(tenant_id,approved_by) REFERENCES shop_users(tenant_id,id)
);
CREATE TABLE shop_expenses (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  posting_date date NOT NULL,
  amount int NOT NULL CHECK(amount>0),
  note text NOT NULL,
  actor_id uuid NOT NULL,
  PRIMARY KEY(tenant_id,id),
  FOREIGN KEY(tenant_id,actor_id) REFERENCES shop_users(tenant_id,id)
);
CREATE INDEX expenses_period ON shop_expenses(tenant_id,posting_date);
CREATE TABLE report_reviews (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  start_day date NOT NULL,
  end_day date NOT NULL CHECK(end_day>=start_day),
  actor_id uuid NOT NULL,
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,start_day,end_day),
  FOREIGN KEY(tenant_id,actor_id) REFERENCES shop_users(tenant_id,id)
);
CREATE TABLE support_threads (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL,
  order_id uuid,
  subject text NOT NULL,
  assigned_to uuid,
  status text NOT NULL DEFAULT 'WAITING' CHECK(status IN ('WAITING','HUMAN','CLOSED')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,id),
  FOREIGN KEY(tenant_id,buyer_id) REFERENCES shop_users(tenant_id,id),
  FOREIGN KEY(tenant_id,order_id) REFERENCES orders(tenant_id,id),
  FOREIGN KEY(tenant_id,assigned_to) REFERENCES shop_users(tenant_id,id)
);
CREATE TABLE support_messages (
  tenant_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,id),
  FOREIGN KEY(tenant_id,thread_id) REFERENCES support_threads(tenant_id,id),
  FOREIGN KEY(tenant_id,actor_id) REFERENCES shop_users(tenant_id,id)
);
CREATE TABLE domain_outbox (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK(name IN ('ProductCreated','ProductApproved','InventoryReceived','InventoryLow',
    'OrderCreated','PaymentSucceeded','PaymentFailed','ShipmentDelayed','OrderCompleted','ReturnRequested','ReturnCompleted')),
  entity_id uuid NOT NULL,
  dedupe_key text NOT NULL,
  payload jsonb NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,id),
  UNIQUE(tenant_id,name,dedupe_key)
);
CREATE INDEX outbox_recent ON domain_outbox(tenant_id,occurred_at DESC,id);

ALTER TABLE shops ADD COLUMN owner_name text;
UPDATE shops s SET owner_name = u.name FROM shop_users u WHERE u.tenant_id=s.id AND u.role='OWNER';
GRANT UPDATE (owner_name) ON shops TO atelier_app;

CREATE TABLE platform_signals (
  tenant_id uuid PRIMARY KEY REFERENCES shops(id),
  queued int NOT NULL CHECK(queued>=0),
  running int NOT NULL CHECK(running>=0),
  failures int NOT NULL CHECK(failures>=0),
  used int NOT NULL CHECK(used>=0),
  observed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE platform_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_signals FORCE ROW LEVEL SECURITY;
CREATE POLICY signal_read ON platform_signals FOR SELECT TO atelier_app USING (true);
CREATE POLICY signal_insert ON platform_signals FOR INSERT TO atelier_app WITH CHECK(tenant_id=current_tenant());
CREATE POLICY signal_update ON platform_signals FOR UPDATE TO atelier_app USING(tenant_id=current_tenant()) WITH CHECK(tenant_id=current_tenant());
GRANT SELECT, INSERT, UPDATE ON platform_signals TO atelier_app;

DO $body$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['customer_addresses','carts','cart_lines','checkout_quotes','orders','order_lines',
    'order_history','order_payments','payment_inbox','shipments','return_cases','return_lines','refunds','shop_expenses',
    'report_reviews','support_threads','support_messages','domain_outbox']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',relation);
    EXECUTE format('CREATE POLICY tenant_scope ON %I TO atelier_app USING (tenant_id=current_tenant()) WITH CHECK (tenant_id=current_tenant())',relation);
    EXECUTE format('GRANT SELECT,INSERT ON %I TO atelier_app',relation);
  END LOOP;
END $body$;
GRANT UPDATE ON customer_addresses,carts,cart_lines,orders,order_lines,order_payments,shipments,return_cases,
  return_lines,report_reviews,support_threads TO atelier_app;
GRANT DELETE ON customer_addresses,cart_lines,report_reviews TO atelier_app;
