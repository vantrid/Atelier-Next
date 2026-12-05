# Kiểm định bảo mật

Phạm vi kiểm định phòng vệ gồm mã nguồn, hợp đồng quyền, PostgreSQL RLS và API/Edge loopback. Dữ liệu từ ba tenant Nếp, Mộc và Bếp là tổng hợp. Không có kiểm thử xâm nhập từ Internet hoặc xác nhận pentest độc lập.

| Nhóm | Kiểm soát quan sát hoặc kiểm lại |
| --- | --- |
| Auth, session, activation | scrypt, hash token, phiên gắn host và tuổi phiên, role nhận từ DB, rate limit đăng nhập tại tiến trình. Owner invite băm và dùng một lần. |
| RBAC, IDOR, tenant, RLS | Actor và host xác thực trước transaction. Vai trò DB giới hạn. P6-01 kiểm tenant và tài nguyên, khách, staff, owner và Platform Admin. |
| SQL và XSS | Query theo tham số và hằng nội bộ, schema Zod, CSS/React render văn bản, CSV bảo vệ trường công thức. KB, tên và chat chỉ đưa vào giao diện dạng text. |
| Host, DNS, CSRF, SSRF | BFF kiểm Origin, HTTPS trusted ingress secret, role runtime và danh sách host production. Domain TXT hết hạn hoặc bị thu hồi không route. Endpoint provider cố định. |
| Upload và support | Tệp ảnh mã hóa lại WebP, quota, loại tệp và kích thước. Schema 017 phân tệp ticket khỏi catalog. Admin chỉ đọc chi tiết ticket theo phân công và trace theo cấp quyền có hạn. |
| Billing, replay, quota, approval | Khóa transaction, idempotency, hash duyệt, kiểm lại quyền và quota theo tenant/toàn tổ chức. Mock API bị chặn tại cấu hình và nhánh thao tác production. |
| Secret, logs, backup | Quét chữ ký nguồn đã bàn giao, Git refs riêng, log kiểm thử. Log lỗi tổng hợp theo mã. Backup mã hóa và drill cô lập, loại session và owner invite. |

Vấn đề đã khắc phục gồm tuyến media trùng, tệp ảnh hỗ trợ cần ranh giới riêng và kiểm entitlement khi thao tác giỏ từ chat. Thử production guard cho domain, secret, debug và adapter mock. Login throttle dùng bộ nhớ tiến trình, cần đánh giá phối hợp khi vận hành nhiều API instance. Báo cáo dependency audit là kết quả kiểm theo lockfile. [Kiểm 3 tenant](../ui-ux/evidence/phase-06/three-tenant-controls.json) · [Kiểm hạ tầng](../../tests/core/phase5-infra.test.mjs) · [Bảo mật AI](08_AI_SECURITY_AUDIT.md)
