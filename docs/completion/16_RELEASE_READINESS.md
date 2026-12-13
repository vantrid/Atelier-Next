# Sẵn sàng phát hành

Xem [tiến độ chính thức](MASTER_CHECKLIST.csv) và [hồ sơ kiểm tra mới](../handover/VERIFICATION.md). Chạy `node scripts/verify-docs.mjs --release` để kiểm tra cổng 1.0.0. Mã thoát 1 cho biết còn ID chưa đạt hoặc hồ sơ không hợp lệ.

| Cổng | Mức | Trạng thái | Điều kiện tiếp theo |
| --- | --- | --- | --- |
| Mã nguồn, migration, lockfile và ZIP | P0 | PASS | So checksum và biên bản build từ ZIP đi kèm release. |
| Nghiệp vụ, hồi quy, bảo mật trong phạm vi local | P0 | PASS | Duy trì bộ ca và dữ liệu chứng minh. |
| HTTPS, tải và restore loopback | P1 | PASS | Số đo và giới hạn được ghi riêng, cần benchmark đích. |
| Groq Live và chất lượng tám Agent | P1 | BLOCKED | Khóa thay thế, tổ chức/project, hạn mức, dữ liệu và quyền từng phiên. |
| VNPAY và GHN Sandbox | P1 | BLOCKED | Merchant/ShopId, secret, đối soát và phạm vi thử do shop duyệt. |
| Production nghiệp vụ và hạ tầng | P0 | BLOCKED | Tên miền, hạ tầng, Caddy, giám sát, triển khai, provisioning và payment được duyệt. |
| Production kiểm định trên cấu hình đích | P0 | NOT TESTED | Sau khi có hạ tầng đích mới đo bảo mật, tải, restore và rollback. |
| Thu tiền và hóa đơn chính thức | P0 | BLOCKED | Điều khoản, giá, thuế, phân quyền tài chính và merchant chính thức. |
| UAT người dùng | P1 | BLOCKED | Chỉ định người dùng và ghi phiếu. |
| Pilot thật | P0 | BLOCKED | Cửa hàng đồng ý, chính sách dữ liệu, hỗ trợ, rollback và mọi cổng áp dụng. |
| Đăng Facebook thật | P3 | NOT APPLICABLE | Cấu hình xác nhận là Facebook Mock. |

Trạng thái này chỉ cấp bàn giao mức **Release Candidate**. Quyết định 1.0.0 và rollout thuộc chủ nền tảng khi các cổng bắt buộc đã đạt. [Checklist chi tiết](MASTER_CHECKLIST.csv) · [Vấn đề còn mở](17_REMAINING_ISSUES.md)
