# Thiết kế bảo mật

SEC-01, TEN-02, IAM-01, APR-01. Tài sản cần giữ gồm tài khoản, PII, giá vốn, phiên, merchant secrets, dữ liệu AI, nguồn KB, execution grants và log. Các trust boundary gồm browser, edge, API/worker, database, asset store và provider.

| Tình huống | Kiểm soát GĐ1 | Kiểm chứng và phát triển tiếp |
| --- | --- | --- |
| Truy cập nhầm tenant hoặc host giả | BFF chuyển authority đã chấp nhận qua secret, whitelist trong registry, session host binding, FK và FORCE RLS. | API, DB, media và browser test với hai tenant. GĐ5 kiểm SNI, DNS và forwarded headers ở edge thật. |
| Lộ mật khẩu hay token | Scrypt salt ngẫu nhiên, time-safe comparison, mã session ngẫu nhiên và chỉ lưu digest. Secret local nằm trong thư mục ignore với ACL riêng của workspace. | Không xuất secret ra log/UI. GĐ5 dùng hệ thống secret theo environment, rotate và MFA admin. |
| CSRF, XSS, input lỗi | SameSite Strict, cookie host-only, exact Origin cho mutation BFF, JSON/strict schema, HTML escaping React, giới hạn body. | Kiểm Origin và markup. GĐ5 TLS, CSP production, rate control tại edge, scanner và DR drill. |
| Brute force | Giới hạn đăng nhập cục bộ theo host và tài khoản, server xử lý lỗi đồng nhất. | GĐ5 limiter chia sẻ và thông báo đăng nhập có rủi ro. |
| AI prompt injection và lạm quyền | Mô hình mock không nhận quyền, thông tin tenancy, SQL hay arbitrary execution. Tool allowlist, recheck actor, fixed payload và bounded output. | GĐ3 kiểm tool prompt/schema, egress deny, retrieval provenance và kiểm thử tấn công qua nội dung. |
| Phát hành lặp hoặc dữ liệu đổi | Run idempotency, per-job usage, quota transaction, quyết định trên snapshot/hash/version và audit. | GĐ3 outbox signer, at-least-once execution và trạng thái provider chưa rõ. |
| Hỗ trợ vượt quyền | Control plane chỉ có registry và audit platform. Tenant support delegation để GĐ5. | Kiểm grant theo ticket, log actor, mục đích, thời hạn và thu hồi. |

Log kỹ thuật dùng request ID và mã lỗi đã lọc. Audit DB giữ action, actor, scope, object và metadata tối thiểu. Dữ liệu tìm kiếm và handoff nằm trong bảng tenant có ACL/ràng buộc, khác với log vận hành. Phản hồi kiểm soát hoặc exception không đính kèm exception SQL hay secret. Kiểm thử tải, lưu trữ audit bất biến theo chính sách retention, cảnh báo, revocation trên nhiều node và quy trình xử lý sự cố chờ GĐ5–6.

## Kiểm soát Giai đoạn 2

RLS và FK composite bảo vệ bảng nghiệp vụ và ảnh. Checkout khóa variant và tính tiền server. IDOR đối với địa chỉ, quote, đơn, return và thread kiểm cả tenant lẫn chủ tài khoản. IPN mock xác minh MAC theo merchant, số tiền và tham chiếu, giữ inbox chống lặp. Upload giới hạn byte và pixel, chỉ chấp nhận loại ảnh hỗ trợ, mã hóa lại WebP. HMAC secret nằm trong cột server-only, control plane chỉ nhận aggregate và metadata. CSRF dùng origin tại BFF và cookie host-only. SQL dùng placeholder; đầu vào và các lựa chọn sort/action được allowlist.
