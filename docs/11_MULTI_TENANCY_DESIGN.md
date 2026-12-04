# Thiết kế multi-tenancy

TEN-01, TEN-02. Client gửi HTTP tới hostname website. Next server đọc `Host` của đường dẫn được tiếp nhận, gửi authority qua kết nối loopback với edge secret. API bỏ qua forwarded header do client gửi. Phân giải hostname chuẩn hoá qua registry server. Host admin cấu hình riêng. Storefront chỉ chạy khi domain đã xác minh hoặc là domain local của môi trường thử nghiệm, và shop ACTIVE. Backend không nhận tenant ID từ body, query hoặc model để mở scope dữ liệu. ID của shop ở API admin chỉ là đối tượng thao tác control plane sau xác thực admin.

Mỗi request tenant lấy một PG client, mở transaction, kiểm tra shop còn hoạt động rồi thiết lập `set_config('atelier.tenant_id', ..., true)`. RLS `USING` và `WITH CHECK` kiểm đối với read/write, cả khi thiếu điều kiện trong query. Không có scope thì private rows không hiện. FK composite chặn liên kết nhầm tenant. Sau commit/rollback, transaction-local setting kết thúc. Runtime không phải table owner/superuser và không có `BYPASSRLS`. Migrator giữ connection string riêng.

| Lớp | GĐ1 | Khi mở rộng |
| --- | --- | --- |
| Domain | Một host local mỗi shop. Unknown và inactive trả lỗi. | DNS challenge nonce, kiểm SSL, đổi canonical domain, tái xác minh và thu hồi. Edge chỉ chuyển host theo SNI/allowlist. |
| Auth | Cookie host-only, login per shop, hash token và hostname trong session. | TLS và __Host- cookie, MFA admin, thu hồi phiên khi cần. |
| Files | Fixture được map qua `tenant_assets` và serve theo host. | Private bucket theo tenant prefix, signed URL TTL ngắn và kiểm ownership trước ký. |
| Cache | HTTP private/no-store cho dữ liệu request. | Cache key gồm host hoặc tenant, locale, scope và revision. Thử cache poisoning tại edge. |
| Queue | Job và usage có tenant ID. Dispatcher chỉ đọc registry và mở scope riêng cho mỗi shop. | Partition và fair scheduling theo tải, event/outbox cùng tenant. |
| Knowledge | Thiết kế document/version/chunk và scope. | RLS/per-document ACL, audit truy xuất và xử lý xoá theo tenant. |
| Logs | Audit platform và tenant ở bảng riêng, không log payload thô. | Structured telemetry theo scope, RBAC và TTL, bảo toàn log sự kiện quan trọng. |

Phương án DB riêng và chi phí so sánh trong [ADR-002](09_SYSTEM_ARCHITECTURE.md). Restore từng shop trên schema dùng chung phải restore sang staging cách ly trước rồi xuất theo tenant, xác minh graph liên kết và audit trước import. Restore toàn hệ thống dùng PITR theo hạ tầng GĐ5. Tenant có yêu cầu pháp lý/hạ tầng đặc thù có thể được đưa sang cluster riêng sau đánh giá.

## Đường dữ liệu Giai đoạn 2

RLS và khóa ngoại ghép áp dụng cho SKU, sổ kho, giỏ, báo giá, đơn, merchant và quy tắc, payment inbox, đổi trả, hội thoại, ảnh và outbox. Các GET tài khoản còn lọc `buyer_id`. Commerce adapter giải merchant từ đúng shop ở phía máy chủ. Số đã dùng, số job chờ và nhịp worker được chiếu sang bảng tổng hợp cho control plane. Mô hình admin giữ nguyên giới hạn đọc dữ liệu riêng của shop.
