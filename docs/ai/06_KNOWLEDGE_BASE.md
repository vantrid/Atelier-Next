# Kho tri thức

Chủ shop có thể tạo bản nháp văn bản hoặc Markdown và nạp nội dung từ tệp .txt/.md. Contract giới hạn 8.000 ký tự và 12 KB UTF-8, chặn ký tự điều khiển. Hệ thống lưu dưới dạng văn bản. Nội dung hiển thị qua React escape và được lập chỉ mục bằng chuẩn hóa tiếng Việt.

Tài liệu có nhóm nội dung, phạm vi PUBLIC/STAFF/OWNER, lịch sử phiên bản và bản đang kích hoạt. Bản nháp mới giữ bản cũ đang dùng cho đến khi chủ shop xác nhận kích hoạt. Lập chỉ mục lại, ngừng dùng và xóa tài liệu đã ngừng đều có quyền theo tenant và audit. Xóa gỡ document, phiên bản và đoạn tìm kiếm. [Kho tri thức](../../apps/api/src/ai-platform/knowledge.ts)
