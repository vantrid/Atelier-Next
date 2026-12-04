# Xác minh DNS

Tên miền nhập qua URL IDNA thành ASCII, hạ chữ và bỏ dấu chấm cuối. Backend từ chối scheme, port, IP, host dành cho quản trị và suffix local. Sinh TXT 48 giờ ở _atelier-verification.<tên miền>. Server chỉ lưu SHA-256. Xác minh nối các phần của một TXT và đối chiếu bằng resolver đã cấu hình.

Verified có hiệu lực bảy ngày kể từ lần khớp. Khi resolver được bật có chủ đích, worker xét lại một tên miền quá 24 giờ theo nhịp kiểm. Thiếu hoặc sai TXT đưa domain về Pending. Lỗi resolver giữ kết quả tới hết hiệu lực vừa xác minh. Quản trị có thể cấp mã mới hoặc thu hồi ngay. [DNS resolver](https://nodejs.org/docs/latest-v24.x/api/dns.html#resolverresolvetxthostname-callback) · [Mã nguồn](../../apps/api/src/saas/domains.ts) · [Migration](../../db/migrations/016_saas_operational_checks.sql)
