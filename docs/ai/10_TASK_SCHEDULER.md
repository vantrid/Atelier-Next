# Lịch tự động

Owner đặt lịch báo cáo hằng ngày hoặc hằng tuần, phút trong ngày, múi giờ IANA, trạng thái và chế độ xử lý bỏ lỡ. PostgreSQL chuyển lịch giờ địa phương sang timestamp. SKIP bỏ qua sau năm phút, RUN_ONCE chạy bù một lần và tính lượt tiếp từ thời điểm hiện tại. Quyền actor được kiểm lại khi lịch đến hạn.

Một lần chạy khóa hàng lịch và dùng key lịch cộng timestamp đã đến hạn. Queue giữ nguồn là SCHEDULE. Report chọn ngày nghiệp vụ gần nhất theo giờ Việt Nam vì báo cáo thương mại đang dùng mốc này. Giờ kích hoạt có thể dùng múi giờ cấu hình của shop. [Scheduler](../../apps/api/src/ai-platform/triggers.ts)
