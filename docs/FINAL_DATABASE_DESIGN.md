# Cơ sở dữ liệu toàn dự án

PostgreSQL 18 portable cho fixture và staging. Bảng shop dùng tenant_id, khóa ngoại hợp thành, index, khóa transaction và RLS bắt buộc. Tài khoản nền tảng và registry là phạm vi nền tảng. Các bảng quan sát sức khỏe tổng hợp được đọc theo quyền admin. Role atelier_app có quyền hẹp, không bypass RLS. DB migration do tài khoản riêng chạy.

| Migration | Phạm vi |
| --- | --- |
| 001–002 | Shop, hostname, auth, catalog, audit và AI ban đầu |
| 003–005 | SKU, tồn, nhập hàng, catalog/media, giỏ/order/payment, vận chuyển, đổi trả |
| 006–009 | Agent, registry, chat, knowledge, workflow, schedule, outbox, notification, trace |
| 010–012 | Groq global caps, nhiệm vụ Agent và TTL hội thoại |
| 013–016 | Provisioning, domain, subscription, entitlement, billing, ticket, SKU intake và backup |
| 017 | Mục đích ảnh hỗ trợ, phạm vi thử Groq theo tenant/Agent và usage FIXTURE |

Tên và mã migration kiểm qua SHA-256, nâng cấp giữ nguyên 001–016. Snapshot schema 016 được nâng cấp và kiểm backfill ảnh ticket. Usage fixture và chứng từ dịch vụ tách riêng tiền hàng. Cột planning của nhà cung cấp giữ khả năng đối soát, thanh toán giả lập không tạo giao dịch ngoài.

[ERD](diagrams/14_PHASE_06_RELEASE.md) · [Thiết kế DB lịch sử](10_DATABASE_DESIGN.md) · [Schema 017](../db/migrations/017_release_boundaries.sql) · [Diễn tập phục hồi](release/16_BACKUP_DISASTER_RECOVERY.md)
