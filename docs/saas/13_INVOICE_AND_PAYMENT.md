# Chứng từ nội bộ và thanh toán dịch vụ

Admin chốt chứng từ, owner xem chi tiết, tải CSV và mở giao dịch mô phỏng. Số tiền lấy từ số dư backend. Admin đối soát trạng thái lại bằng amount và event ID. Giao dịch trùng trả lại kết quả, sự kiện mới cho giao dịch đã chốt bị chặn. Điều chỉnh tạo chứng từ riêng có lý do, khoản hoàn mock bị giới hạn bởi giao dịch thành công. CSV thoát ký tự và bảo vệ công thức ở trường nhập.

Chứng từ mang nhãn thử nghiệm nội bộ. Hóa đơn điện tử, tài khoản ngân hàng, thuế và tiền thu thật cần phê duyệt và triển khai riêng. [API](../12_API_SPECIFICATION.md) · [Kiểm thử](../PHASE_05_TEST_REPORT.md)
