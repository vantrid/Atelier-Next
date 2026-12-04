# AI Supplier Assistant

Đề xuất đọc tồn bán, ngưỡng nhập, lượng đã giao trong 30 ngày, hàng đang về và các nhà cung cấp còn hoạt động gắn với SKU. So sánh unit cost hiện có. Thời gian nhận lấy trung bình lô đạt trong 90 ngày, để trống khi chưa có phiếu. [Nguồn và công thức](../../apps/api/src/ai-platform/business-facts.ts)

Tồn mục tiêu là mức lớn hơn giữa hai lần ngưỡng nhập và nhu cầu dự kiến trong 7 ngày cộng thời gian nhập quan sát được. Số lượng đề xuất trừ tồn bán và hàng đang về, tối đa 5.000. Đề xuất và lời hỏi nhà cung cấp ở dạng bản nháp nội bộ. Quyền PURCHASE và INVENTORY cần cùng có. [A4-05](../PHASE_04_TEST_REPORT.md)
