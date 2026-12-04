# Giám sát và audit

Control Center đọc nhịp worker, provider health, backlog, lỗi, số kết quả, số chờ duyệt/chuyển giao, model và aggregate usage. Dashboard nền tảng dùng projection chỉ chứa metadata. Timeline chi tiết trong shop có mốc kích hoạt, bước, tên tool và mã lỗi, dùng cùng correlation ID với audit.

Log worker dùng event ID và mã lỗi chuẩn hóa. Body hội thoại, prompt thô và credential không được đưa vào snapshot của Platform. UI model trả trạng thái credential, độ trễ đã đo và cấu hình bảng giá. [Trung tâm giám sát](../../apps/web/src/components/ai-platform/platform-center.tsx)

Owner có thể gửi yêu cầu hỗ trợ kèm workflow và cho phép người phụ trách xem trace kỹ thuật trong một giờ. Chỉ platform admin đã tiếp nhận và có grant còn hiệu lực đọc được timeline đã lọc. Hết giờ, thu hồi hoặc đóng ticket dừng quyền truy cập. Mỗi lần đọc ghi audit ở nền tảng và shop. [Hỗ trợ kỹ thuật](../../apps/api/src/ai-platform/support.ts)
