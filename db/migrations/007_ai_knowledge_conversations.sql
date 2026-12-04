CREATE TABLE ai_documents (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK(length(title) BETWEEN 1 AND 100),
  kind text NOT NULL CHECK(kind IN ('POLICY','FAQ','PRODUCT_GUIDE','BRAND','OPERATIONS')),
  audience text NOT NULL CHECK(audience IN ('PUBLIC','STAFF','OWNER')),
  revision int NOT NULL DEFAULT 1 CHECK(revision>0),
  active_revision int CHECK(active_revision BETWEEN 1 AND revision),
  status text NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','ACTIVE','ARCHIVED')),
  created_by uuid NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,id),
  FOREIGN KEY (tenant_id,created_by) REFERENCES shop_users(tenant_id,id),
  CHECK((status='ACTIVE')=(active_revision IS NOT NULL))
);
CREATE TABLE ai_document_revisions (
  tenant_id uuid NOT NULL,
  document_id uuid NOT NULL,
  revision int NOT NULL CHECK(revision>0),
  title text NOT NULL,
  kind text NOT NULL,
  audience text NOT NULL,
  content text NOT NULL CHECK(length(content) BETWEEN 1 AND 8000),
  format text NOT NULL CHECK(format IN ('TEXT','MARKDOWN')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,document_id,revision),
  FOREIGN KEY (tenant_id,document_id) REFERENCES ai_documents(tenant_id,id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id,created_by) REFERENCES shop_users(tenant_id,id)
);
ALTER TABLE ai_documents ADD FOREIGN KEY (tenant_id,id,active_revision)
  REFERENCES ai_document_revisions(tenant_id,document_id,revision) DEFERRABLE INITIALLY DEFERRED;
CREATE TABLE ai_chunks (
  tenant_id uuid NOT NULL,
  document_id uuid NOT NULL,
  revision int NOT NULL,
  position int NOT NULL CHECK(position BETWEEN 0 AND 30),
  body text NOT NULL,
  normalized text NOT NULL,
  search tsvector GENERATED ALWAYS AS (to_tsvector('simple',normalized)) STORED,
  PRIMARY KEY (tenant_id,document_id,revision,position),
  FOREIGN KEY (tenant_id,document_id,revision)
    REFERENCES ai_document_revisions(tenant_id,document_id,revision) ON DELETE CASCADE
);
CREATE INDEX ai_chunks_search ON ai_chunks USING gin(search);

CREATE TABLE ai_conversations (
  tenant_id uuid NOT NULL REFERENCES shops(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL,
  order_id uuid,
  assigned_to uuid,
  state text NOT NULL DEFAULT 'AI' CHECK(state IN ('AI','WAITING','HUMAN','CLOSED')),
  reason text,
  summary text,
  revision int NOT NULL DEFAULT 1 CHECK(revision>0),
  next_sequence int NOT NULL DEFAULT 1 CHECK(next_sequence>0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (tenant_id,id),
  FOREIGN KEY (tenant_id,buyer_id) REFERENCES shop_users(tenant_id,id),
  FOREIGN KEY (tenant_id,order_id) REFERENCES orders(tenant_id,id),
  FOREIGN KEY (tenant_id,assigned_to) REFERENCES shop_users(tenant_id,id),
  CHECK (state<>'HUMAN' OR assigned_to IS NOT NULL)
);
CREATE INDEX ai_conversations_recent ON ai_conversations(tenant_id,buyer_id,updated_at DESC);
CREATE INDEX ai_conversations_queue ON ai_conversations(tenant_id,state,updated_at DESC);
CREATE INDEX ai_conversations_retention ON ai_conversations(tenant_id,expires_at);
CREATE TABLE ai_messages (
  tenant_id uuid NOT NULL,
  conversation_id uuid NOT NULL,
  seq int NOT NULL CHECK(seq>0),
  actor_id uuid,
  role text NOT NULL CHECK(role IN ('CUSTOMER','HUMAN','AI','SYSTEM')),
  body text NOT NULL CHECK(length(body) BETWEEN 1 AND 2200),
  resources jsonb NOT NULL DEFAULT '{}',
  idempotency_key uuid,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id,conversation_id,seq),
  UNIQUE (tenant_id,conversation_id,idempotency_key),
  FOREIGN KEY (tenant_id,conversation_id) REFERENCES ai_conversations(tenant_id,id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id,actor_id) REFERENCES shop_users(tenant_id,id),
  CHECK ((role IN ('CUSTOMER','HUMAN'))=(actor_id IS NOT NULL))
);
CREATE TABLE ai_cart_actions (
  tenant_id uuid NOT NULL,
  conversation_id uuid NOT NULL,
  request_key uuid NOT NULL,
  input_hash text NOT NULL,
  outcome jsonb NOT NULL,
  PRIMARY KEY (tenant_id,conversation_id,request_key),
  FOREIGN KEY (tenant_id,conversation_id) REFERENCES ai_conversations(tenant_id,id) ON DELETE CASCADE
);

DO $block$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['ai_documents','ai_document_revisions','ai_chunks','ai_conversations','ai_messages','ai_cart_actions'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',relation);
    EXECUTE format('CREATE POLICY tenant_scope ON %I TO atelier_app USING (tenant_id=current_tenant()) WITH CHECK (tenant_id=current_tenant())',relation);
    EXECUTE format('GRANT SELECT,INSERT ON %I TO atelier_app',relation);
  END LOOP;
END $block$;
GRANT UPDATE,DELETE ON ai_documents,ai_conversations TO atelier_app;
GRANT DELETE ON ai_chunks TO atelier_app;
