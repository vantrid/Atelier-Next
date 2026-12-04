# AI Operations

Quy trình theo sự kiện đọc OrderCreated, InventoryLow, ShipmentDelayed, ShipmentFailed và ReturnRequested. Lịch chạy dùng Jobs hiện có. Dashboard đếm tồn dưới ngưỡng, SKU công khai chưa xuất 30 ngày, điều chỉnh kho lớn, đơn chờ hơn 24 giờ, giao chậm, giao thất bại, đổi trả và workflow lỗi. Ngưỡng điều chỉnh là trên mức lớn hơn giữa 10 và hai lần ngưỡng nhập. [Số liệu vận hành](../../apps/api/src/ai-platform/business-facts.ts)

Tác vụ đọc chứng từ, tổng hợp dữ liệu và thông báo nội bộ. Nhân viên cần quyền tương ứng để thấy kho, đơn, giao nhận và đổi trả. Thời hạn nghiệp vụ và việc xử lý khi có chênh lệch thuộc shop. [Quyền](11_AGENT_PERMISSION_MATRIX.md) · [A4-05](../PHASE_04_TEST_REPORT.md)
