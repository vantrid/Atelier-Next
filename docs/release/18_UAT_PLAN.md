# Kịch bản UAT

Cụm diễn tập trên loopback có Nếp Studio, Mộc Dịu và Bếp An, từng shop có tài khoản fixture riêng, catalog, khách, nhân viên, chủ, chứng từ và quota. Trong chế độ pilot có sẵn NCC, tri thức và đơn COD tổng hợp. Dùng tài khoản được phát qua quy trình nội bộ từ máy chủ. Không điền danh tính và chữ ký khi chưa có người kiểm.

| ID | Vai trò, điều kiện | Các bước | Mong đợi | Kết quả thực tế và phản hồi |
| --- | --- | --- | --- | --- |
| UAT-C01 | Khách thuộc Bếp An | Lọc công suất, xem sản phẩm, hỏi AI, chọn SKU, đặt COD, mở đơn và yêu cầu hỗ trợ. | Nguồn SKU/giá đúng, khách xác nhận, theo dõi được. | Chờ người kiểm. |
| UAT-S01 | Staff đúng quyền | Nhận hàng từng phần, cập nhật đơn đến giao, nhận handoff và duyệt nội dung được giao. | Tồn chỉ tăng khi nhận, trạng thái được khóa và có nhật ký. | Chờ người kiểm. |
| UAT-O01 | Owner thuộc một shop | Duyệt bản chuẩn bị, xem tài chính, kiểm giá và quota, mở chứng từ và ticket. | Xem đúng phạm vi, có số liệu/chứng từ nguồn và phê duyệt đúng phiên bản. | Chờ người kiểm. |
| UAT-P01 | Platform Admin | Tạo shop từ mẫu, bàn giao link một lần, cấp quota/gói, xem trạng thái domain, công nợ và hỗ trợ. | Tạo đúng một tenant, có nhật ký, thông tin hỗ trợ theo quyền. | Chờ người kiểm. |

Mẫu phiếu thực hiện gồm ID, người kiểm và vai trò, ngày, phiên bản, shop, điều kiện, kết quả từng bước, ID lỗi, ảnh/log theo quyền, phản hồi, trạng thái và người xác nhận. Kết quả Playwright được lưu riêng. [Sử dụng theo vai trò](../FINAL_SCREEN_INVENTORY.md)
