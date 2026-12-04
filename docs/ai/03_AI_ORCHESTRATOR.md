# Điều phối AI

API lấy tenant từ host và actor từ session. Registry phân tuyến nhiệm vụ theo workflow server sở hữu. Khi chạy từng bước, worker kiểm tài khoản còn hoạt động, quyền nghiệp vụ, chính sách shop, version Agent và giới hạn. Các tool kiểm quyền và schema riêng.

Các tác vụ có bước thu thập, tạo kết quả có schema và áp dụng. Bước cao rủi ro gồm yêu cầu duyệt, dừng, rồi thực thi khi nhận quyết định hợp lệ. Kết quả nghiệp vụ lập từ các chứng từ đã đọc. Adapter có khả năng nhận đề xuất tool và kiểm schema. Luồng demo chọn tool theo quy tắc và kết quả trung gian mà worker kiểm chứng.

Call provider chạy ngoài transaction nghiệp vụ. Một lần claim có lease, heartbeat khi chờ provider, deadline và số lượt thử giới hạn. Trace ghi mã hành động, bước, kết quả công cụ bằng metadata và correlation ID. [Orchestrator](../../apps/api/src/ai-platform/orchestrator.ts)

Bước provider nhận kết quả có schema để quyết định tiếp tục hay cần người xem xét. Nếu kết quả yêu cầu xem xét, workflow ghi lý do và thông báo cho người phụ trách. Báo cáo chỉ dùng dữ liệu do công cụ tài chính trả về. Gateway được kiểm riêng cho tool calling bằng transport fixture. Trong luồng đang chạy, bộ điều phối chọn tool từ danh sách đã xác định trước ở backend.
