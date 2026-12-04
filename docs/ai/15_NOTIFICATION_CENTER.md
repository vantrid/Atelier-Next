# Thông báo nội bộ

Các sự kiện có thông báo gồm yêu cầu duyệt, handoff, thiếu quota, ngưỡng 80%, lỗi provider, quy trình thất bại, tồn thấp và hoàn tất công việc nội bộ. Mỗi mục có mức ưu tiên, quyền xem, entity ID và khóa chống lặp. Mỗi nhân viên có trạng thái đọc riêng. Đích điều hướng chỉ mở trong tenant và module actor được quyền xem.

Thông báo nội bộ hiển thị trên owner và staff. Không cấu hình gửi SMS, email hay thông điệp bên ngoài trong luồng thử. [Thông báo](../../apps/api/src/ai-platform/notifications.ts)
