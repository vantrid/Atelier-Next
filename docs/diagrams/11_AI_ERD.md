# Quan hệ dữ liệu AI

```mermaid
erDiagram
  SHOPS ||--o{ AI_CONVERSATIONS : "tenant"
  SHOPS ||--o{ AI_DOCUMENTS : "tenant"
  AI_DOCUMENTS ||--o{ AI_DOCUMENT_REVISIONS : "revision"
  AI_DOCUMENT_REVISIONS ||--o{ AI_CHUNKS : "chunk"
  AI_CONVERSATIONS ||--o{ AI_MESSAGES : "sequence"
  AI_CONVERSATIONS o|--o{ AI_RUNS : "chat turn"
  AI_CONVERSATIONS ||--o{ AI_CART_ACTIONS : "request key"
  AI_RUNS ||--o{ AI_RUN_STEPS : "timeline"
  AI_RUNS ||--o{ AI_USAGE_ENTRIES : "attempt"
  AI_RUNS ||--o| AI_WORKFLOW_APPROVALS : "digest"
  AI_RUNS ||--o| AI_MOCK_PUBLICATIONS : "idempotency"
  AI_RUNS o|--o{ AI_SUPPORT_REQUESTS : "grant"
  DOMAIN_OUTBOX ||--o{ AI_EVENT_DELIVERIES : "event + handler"
  AI_NOTIFICATIONS ||--o{ AI_NOTIFICATION_READS : "actor receipt"
  AI_PROVIDERS ||--o{ AI_MODELS : "driver"
  AI_MODELS ||--o{ AI_MODEL_ROUTES : "purpose"
  QUOTA_PERIODS ||--o{ AI_USAGE_ENTRIES : "tenant + period"
```

Khóa ngoại quan hệ nghiệp vụ lấy tenant trong khóa ghép. Registry provider/model và projection giám sát hoạt động ở control plane; controller kiểm realm trước khi đọc. Support grant chỉ mở trace kỹ thuật của workflow đã tham chiếu.
# Mở rộng dữ liệu Giai đoạn 4

```mermaid
erDiagram
    AI_RUNS ||--o| AI_CAMPAIGNS : "chứa lịch và nguồn"
    AI_RUNS ||--o| AI_PRODUCT_INTAKES : "chuẩn bị"
    AI_RUNS ||--o| AI_MOCK_PUBLICATIONS : "ghi hiệu ứng"
    RECEIPT_LINES ||--o{ AI_PRODUCT_INTAKES : "gắn phiếu và SKU"
    PRODUCTS ||--o{ AI_CAMPAIGNS : "sản phẩm công khai"
    SHOPS ||--o| AI_FACEBOOK_PAGES : "cấu hình mock"
    SHOPS ||--o| AI_BUSINESS_SETTINGS : "bật tự động hóa"
    SHOP_USERS ||--o| AI_MARKETING_PREFERENCES : "lựa chọn khách"
    AI_GROQ_CONTROL ||--o{ AI_GROQ_CALLS : "giới hạn và usage kỹ thuật"
```

[Migration 010](../../db/migrations/010_groq_free_tier.sql) · [Migration 011](../../db/migrations/011_agent_business.sql) · [Migration 012](../../db/migrations/012_conversation_retention.sql)
