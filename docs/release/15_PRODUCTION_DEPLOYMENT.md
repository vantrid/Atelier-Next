# Triển khai production

Trạng thái **BLOCKED**. Chủ nền tảng chưa chọn máy chủ, tên miền, nơi đặt dữ liệu, ngân sách hoặc cửa hàng pilot thật. Staging hiện kiểm bằng Node HTTPS trên loopback với chứng chỉ thử nghiệm.

1. Chuẩn bị PostgreSQL 18 hoặc phiên bản đã kiểm trên hạ tầng, giữ migration connection độc lập với role runtime atelier_app. Không đưa fixture hoặc trình khởi chạy local sang production.
2. Xác nhận domain quản trị và danh sách custom domain có xác minh còn hạn. Thiết lập Caddy từ tệp ví dụ sau khi duyệt ingress. Giữ API/Next/DB trong mạng riêng. TLS, định tuyến và header proxy phải được kiểm tra trên binary và máy chủ đích.
3. Đặt secret ingress và edge riêng. Kiểm môi trường production chặn secret mẫu, debug, host chưa xác minh và adapter chưa phê duyệt. Giữ egress tắt.
4. Cài từ lockfile, build các workspace, kiểm checksum migration và snapshot trước nâng cấp. Chạy migration bằng role được cấp, sau đó start API, worker, Next. Giữ log xoay vòng, đo backlog, TLS, database và backup.
5. Xác nhận hostname, cookie và smoke test tại môi trường đích. Chỉ mở pilot sau khi qua release gate và diễn tập rollback, email/telemetry nếu được cấp.

Node TLS loopback đã kiểm. Caddy binary, ACME công khai, rotation và giám sát môi trường đích vẫn cần xác nhận. [Caddyfile ví dụ](../../deploy/Caddyfile.production.example) · [Reverse proxy của Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) · [Cấu hình mẫu](../../deploy/production.env.example) · [Runbook](17_INCIDENT_RUNBOOK.md)
