# Phiếu nghiệm thu người dùng

UAT người dùng thật **BLOCKED** cho đến khi chủ nền tảng chọn người đại diện và cho phép môi trường. Các cột thực tế dành cho người được chỉ định. Kết quả tự động nằm ở hồ sơ kiểm thử, ảnh và diễn tập.

| Mã | Vai trò và điều kiện | Thao tác | Mong đợi | Kết quả thực tế | Người thử | Lỗi | Phản hồi | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT-C01 | Khách, quyền shop thử và SKU có hàng | Lọc thuộc tính, hỏi AI, chọn biến thể, xác nhận COD, xem đơn, yêu cầu hỗ trợ hoặc đổi trả | Đúng giá/tồn, khách tự xác nhận, lịch sử và hỗ trợ đúng đơn | Chờ UAT | Chưa chỉ định | Chờ UAT | Chờ UAT | BLOCKED |
| UAT-S01 | Staff đúng quyền kho, giao nhận và handoff | Nhận hàng một phần, xử lý đơn, nhận chuyển giao, duyệt nội dung | Tồn theo lượng nhận, đúng trạng thái và quyền, có nhật ký | Chờ UAT | Chưa chỉ định | Chờ UAT | Chờ UAT | BLOCKED |
| UAT-O01 | Owner một shop | Đổi thông tin thương hiệu, phê duyệt, xem tài chính, chứng từ, tạo hỗ trợ | Dữ liệu và quyền đúng shop, nguồn số liệu và chứng từ đầy đủ | Chờ UAT | Chưa chỉ định | Chờ UAT | Chờ UAT | BLOCKED |
| UAT-P01 | Platform Admin, gói fixture | Tạo website, bàn giao link, cấp quota, xem domain và công nợ, nhận hỗ trợ | Hành vi idempotent, link một lần, grant hỗ trợ giới hạn | Chờ UAT | Chưa chỉ định | Chờ UAT | Chờ UAT | BLOCKED |

Khi thực hiện, ghi ngày, browser/thiết bị, tenant, phiên bản, kết quả mỗi bước, báo cáo lỗi và quyết định người duyệt. Bằng chứng ảnh/log phải loại credential và dữ liệu ngoài quyền. [Kịch bản chi tiết](../release/18_UAT_PLAN.md) · [Hồi quy tự động](15_FINAL_TEST_REPORT.md)
