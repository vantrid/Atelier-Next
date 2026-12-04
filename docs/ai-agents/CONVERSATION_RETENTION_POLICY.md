# Retention hội thoại

Hội thoại mặc định hết hạn sau 720 giờ kể từ lúc tạo. Cấu hình shop có thể giảm thời hạn. Tin nhắn mới không kéo dài thời gian này. API và SSE ẩn hội thoại khi đã hết hạn. Worker dọn theo lô, gồm shop đang tạm dừng. [Migration 012](../../db/migrations/012_conversation_retention.sql)

Xóa hội thoại kéo theo messages, summary, context, công cụ lưu trong message, cart action, workflow chứa checkpoint, trace cấp cho workflow và thông báo liên quan. Worker giải phóng quota chưa dùng trước khi xóa. Dữ liệu tổng hợp usage và audit tối thiểu giữ metadata riêng. Đơn hàng, thanh toán và chứng từ không phụ thuộc vào việc giữ hội thoại.

Môi trường ứng dụng hiện dùng dữ liệu trực tiếp từ PostgreSQL, với SSE và no-store. Dọn backup, lưu trữ lâu dài và quy trình phục hồi cần chính sách OQ-09. Kiểm thử thay thời điểm trong DB cô lập để chứng minh hiệu lực và kiểm chứng chứng từ đơn còn đọc được. [A4-07](../PHASE_04_TEST_REPORT.md)
