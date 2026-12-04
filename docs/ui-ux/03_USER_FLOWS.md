# Luồng người dùng

| Vai trò | Luồng và cách phục hồi |
| --- | --- |
| Khách | Tìm hoặc lọc → chi tiết → chọn biến thể → đăng nhập nếu cần → giỏ → địa chỉ → giao hàng và thanh toán → xem báo giá → xác nhận → theo dõi → đổi trả. Lỗi tồn hoặc giá làm báo giá mới. Mất kết nối sau xác nhận có tra cứu bằng khóa yêu cầu. |
| Nhân viên | Mở danh sách việc → lọc đơn → chi tiết và timeline → chuẩn bị, đóng gói hoặc giao theo quyền. Nhập hàng mở phiếu từ đơn mua, nhập số đạt/lỗi và chi phí, rồi xác nhận. |
| Chủ shop | Xem số thực theo kỳ → xem ngữ cảnh đơn/kho → thực hiện hoặc phê duyệt theo quyền → kiểm kết quả báo cáo và nhật ký. Thay đổi thương hiệu ở bản nháp màn hình và xem trước trước khi áp dụng. |
| Quản trị | Danh sách website → khai báo thông tin shop, ngành, bố cục, hostname local, chủ và quota → rà soát → tạo → kiểm trạng thái. Các màn hình quản trị dữ liệu riêng đòi phiên shop. |
| Trợ lý | Mở trợ lý → nhập câu hỏi → xem tác vụ mock, kết quả và giá/tồn → mở chi tiết sản phẩm hoặc yêu cầu nhân viên. Giai đoạn này khách tự thêm giỏ và xác nhận checkout. |

Checkout lưu riêng địa chỉ, phương thức giao và thanh toán. Bước xác nhận hiển thị tổng tiền và thời hạn. Nghĩa của bước cuối là cam kết tạo đơn. Người dùng có thể quay lại chỉnh trước khi xác nhận.
