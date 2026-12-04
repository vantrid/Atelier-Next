# Quản lý bí mật

Giữ credential Groq, database, ingress, edge secret, merchant và khóa backup ở server. BFF kiểm ingress secret trong staging và production. Runtime role PostgreSQL không có quyền DDL, superuser hoặc BYPASSRLS. Tài khoản demo, host mẫu, secret mẫu và mock giao dịch bị cổng production chặn. Ticket chỉ chia sẻ ảnh và nội dung người dùng chủ động gửi.

Luân chuyển edge và ingress theo cặp tiến trình, khởi động lại đồng bộ, kiểm health qua host tin cậy rồi thu hồi giá trị cũ. Luân chuyển database bằng role mục tiêu đã kiểm RLS; giữ kết nối migrator riêng. Thu hồi Groq bằng cổng Free Plan và thay credential cục bộ. Mỗi backup dùng nonce riêng và AES-256-GCM, khóa tách khỏi tệp. [Runtime](../../apps/api/src/saas/runtime.ts) · [Quét chữ ký](../../scripts/scan-secrets.mjs)
