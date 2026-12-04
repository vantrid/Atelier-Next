# AI Product

Shop bật tự động hóa sản phẩm trong Điều phối AI. Nhân viên kiểm nhận bằng nghiệp vụ mua hàng, sau đó InventoryReceived đọc lại dòng phiếu nhận đạt. Workflow chuẩn bị một hồ sơ cho mỗi sản phẩm nháp, liên kết receipt, SKU và task. SKU đã công khai đi qua nhập bổ sung. SKU mới cần hồ sơ nháp trong catalog để làm tham chiếu hợp lệ cho chứng từ nhập. [Nhập hàng](../../apps/api/src/commerce/inventory.ts) · [Intake](../../apps/api/src/ai-platform/business.ts)

Đề xuất chuẩn hóa mô tả đã có, gợi ý tiêu đề tìm kiếm và liệt kê dữ liệu cần bổ sung. Giá, ảnh và thuộc tính lấy từ hồ sơ hiện tại. Approval gắn digest với đúng sản phẩm và đề xuất. Worker kiểm lại quyền và phiên bản rồi phát hành. [A4-03](../PHASE_04_TEST_REPORT.md) · [Quy tắc duyệt](../08_APPROVAL_MATRIX.md)
