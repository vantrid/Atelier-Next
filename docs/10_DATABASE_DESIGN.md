# Thiết kế cơ sở dữ liệu

Giai đoạn 3 thêm registry AI và khóa quota (006), tài liệu/hội thoại (007), workflow, event/lịch, approval, notification/usage (008) và quyền hỗ trợ theo ticket (009). Các bảng tenant dùng khóa ghép và FORCE RLS. Tín hiệu kỹ thuật có projection riêng với dữ liệu tối thiểu. [ERD Giai đoạn 3](diagrams/11_AI_ERD.md)

TEN-02, ARC-01. Schema cài đặt có [migration lõi](../db/migrations/001_core.sql) và [migration AI](../db/migrations/002_ai.sql). Migration lưu tên và checksum, chạy theo thứ tự trong advisory lock. Tài khoản runtime dùng quyền hẹp trên từng bảng. Mọi khóa tham chiếu chéo giữa bảng nghiệp vụ mang `tenant_id`. PostgreSQL dùng UUID, `timestamptz` UTC, chu kỳ quota `date` và số tiền catalog theo VND nguyên.

| Phạm vi | Quan hệ GĐ1 | Invariant |
| --- | --- | --- |
| Control plane | `shops, domains, platform_users, platform_sessions, platform_audit` | Host duy nhất, enum kiểm chứng, nền tảng định danh riêng. |
| Identity | `shop_users, shop_sessions` | `(tenant_id,email)` duy nhất, session digest và hostname, tham chiếu composite. |
| Website | `brands, tenant_assets` | Một brand/shop. File minh họa có owner và access qua route tenant. |
| Catalog | `categories, products` | Slug/category và SKU/product duy nhất trong shop. Brand và ảnh tham chiếu tenant asset. Sản phẩm khóa và tăng revision khi duyệt. |
| AI | `ai_jobs, quota_periods, ai_usage` | Idempotency key theo actor/tenant. Job lease, deadline, retry và usage event duy nhất. |
| Điều hành | `approvals, handoffs, tenant_audit` | Một approval/handoff theo job và tenant. Lưu người duyệt/tiếp nhận theo FK. |

**Thiết kế mở rộng**. GĐ2 thêm variants và inventory movement, supplier và purchase receipt, cart snapshots, orders và order items, payment intent và provider event, shipment và return, consent ledger, finance postings. GĐ3 thêm message, conversation, assignment, schedule, event inbox/outbox, document/versions/chunks và provider run ledger. GĐ4 thêm campaign, content versions, approved audience references và metrics. GĐ5 thêm plan version, subscription, invoice, invoice lines, payment/reconciliation SaaS, integration/secret references, support grants, domain proofs và retention policies.

Index nghiệp vụ ưu tiên tenant đứng đầu, sau đó khóa tra cứu hay trạng thái/thời gian. Queue truy vấn job đến hạn theo trạng thái và thời gian. Rà soát query plan khi tăng cardinality. Từng giai đoạn có migration forward, backup/restore drill và kịch bản dữ liệu cũ. Xem [ERD](diagrams/04_ERD.md).

## CSDL Giai đoạn 2

Migration `003` thêm variants, định nghĩa thuộc tính, ảnh và stock ledger. Migration `004` thêm thương mại, payment ledger và vận hành. Migration `005` chụp quy tắc hoàn phí giao lúc tạo đơn. Đọc [ERD](diagrams/08_COMMERCE_ERD.md) và [Báo cáo triển khai](PHASE_02_IMPLEMENTATION_REPORT.md).

Tồn ghép `(tenant_id, variant_id)`. Source ID trên stock move chỉ về phiếu nhận, phiếu kiểm kê, đơn hoặc phiếu đổi trả. Order snapshot ghi SKU, variant, giá, số lượng, người nhận, phí, currency và chính sách. Chi phí hàng bán chốt khi bàn giao. Tiền VND dùng số nguyên. Giá vốn nội bộ dùng micros VND. Nhật ký phiếu nhận và outbox chỉ append theo quyền role runtime. Platform signals chỉ gồm tổng đếm đã chiếu từ worker.


## Dữ liệu Agent Giai đoạn 4

SQL 010 tạo ai_groq_control và ai_groq_calls. Dữ liệu là hạn mức tổ chức, mã lượt, trạng thái và usage kỹ thuật của fixture. SQL 011 bổ sung ai_campaigns, ai_facebook_pages, ai_marketing_preferences và ai_product_intakes. Các bảng shop bật RLS và khóa ngoại ghép. SQL 012 cắt trần expiry và dọn thông báo hội thoại. Các bảng usage aggregate giữ metadata theo kỳ.

[ERD](diagrams/11_AI_ERD.md) · [Báo cáo migration](PHASE_04_IMPLEMENTATION_REPORT.md)

## ERD và migration SaaS

```mermaid
erDiagram
  SHOPS ||--o{ DOMAINS : routes
  SHOPS ||--o| SAAS_WEBSITES : configures
  SHOPS ||--o| SAAS_SUBSCRIPTIONS : subscribes
  SAAS_PLANS ||--|{ SAAS_PLAN_VERSIONS : versions
  SAAS_SUBSCRIPTIONS ||--|{ SAAS_PERIODS : bills
  SAAS_PLAN_VERSIONS ||--o{ SAAS_PERIODS : fixes_terms
  SAAS_PERIODS ||--o| SAAS_STATEMENTS : settles
  SAAS_PRICING ||--o{ SAAS_STATEMENTS : references
  SAAS_STATEMENTS ||--o{ SAAS_SERVICE_PAYMENTS : reconciles
  SAAS_STATEMENTS ||--o{ SAAS_STATEMENT_ADJUSTMENTS : corrects
  AI_SUPPORT_REQUESTS ||--o{ SAAS_SUPPORT_POSTS : exchanges
  SUPPLIERS ||--o{ SUPPLIER_CATALOG_INTAKES : sources
```

Migration 013 mở registry và thuê bao, 014 thêm billing độc lập, 015 thêm hỗ trợ và nguồn SKU, 016 thêm thời hạn DNS và quan sát backup. RLS áp dụng cho profile, invite, kỳ, chứng từ, payment, adjustment, bài hỗ trợ và intake. Khóa ngoại ghép các dòng tenant. Plan, price và tên miền dùng registry chung; API control plane kiểm platform admin trước khi bind tenant. Checkout của khách giữ bảng tiền hàng hiện tại. [Các sơ đồ](diagrams/13_PHASE_05_SAAS.md) · [Chi tiết migration](PHASE_05_IMPLEMENTATION_REPORT.md)

RC.2 dùng migration 018. `ai_groq_control` lưu loại cổng thử, fingerprint credential và tập kiểu smoke đã xác nhận. `ai_groq_calls.observation` phân biệt transport fixture, Live fixture và lịch sử chưa phân loại. Dữ liệu nghiệp vụ và nguồn kết quả giữ trong bảng workflow, snapshot phê duyệt và conversation có RLS. Backup logic bỏ fingerprint và chứng cứ smoke. Khôi phục xóa phê duyệt egress. [Migration 018](../db/migrations/018_ai_runtime_readiness.sql)
