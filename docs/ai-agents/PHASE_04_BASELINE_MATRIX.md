# Ma trận phạm vi trước triển khai Giai đoạn 4

Checkpoint `a6f7b0a` lưu trạng thái làm việc của Giai đoạn 3 bằng index độc lập. Migration 001–009 là nguồn cấu trúc hiện hành. Ma trận ghi phạm vi trước khi sửa chức năng.

| Nhóm | Đã có ở Giai đoạn 3 | Mở rộng hoặc xây mới Giai đoạn 4 |
| --- | --- | --- |
| Provider | Mock, OpenAI Responses fixture, registry, circuit và quota tháng | Adapter Groq, admission Free Plan, limiter tổ chức, smoke fixture có chủ đích |
| Sales | Chat nhiều lượt, sản phẩm, giá/tồn, giỏ chủ động | Bộ lọc ngân sách/thuộc tính, so sánh và chuyển vào checkout |
| CSKH | Tra tri thức, đọc đơn liên kết, hàng đợi hỗ trợ | Phân loại nhiệm vụ, trạng thái giao nhận, luồng đổi trả và xử lý thiếu dữ liệu |
| Product | Duyệt bản nháp có sẵn và phát hành theo phiên bản | Nhận sự kiện nhập hàng, chuẩn bị hồ sơ còn thiếu và dùng lại bản nháp của SKU |
| Marketing | Bản nháp Facebook và dấu phát hành mô phỏng | Chiến dịch, nội dung, lịch, trạng thái page mock, consent/opt-out |
| Operations | Đề xuất từ InventoryLow, sơ đồ outbox | Tồn kho và đơn tồn đọng theo lịch, cảnh báo giao nhận và trả hàng |
| Supplier | Profile và tool đọc nhà cung cấp, phiếu nhập | Công việc đề xuất nhập có nguồn cung, lượng và giả định |
| Analytics | Workflow báo cáo và số liệu tài chính thật | So sánh kỳ, mặt hàng, ghi chú nguồn và giới hạn dữ liệu |
| Owner | Trang Điều phối AI và giám sát nghiệp vụ | Trợ lý tổng hợp dựa trên quyền, điều hướng nguồn và đề xuất |
| Dữ liệu và kiểm thử | RLS, CAS approval, retention có cấu hình, 37 Vitest và 19 Edge trong bàn giao | Trần 30 ngày, kiểm xóa cascade, fixture Groq, bộ 120 tình huống, UI QA |

[Hồ sơ Giai đoạn 3](../PHASE_03_IMPLEMENTATION_REPORT.md) · [Danh mục công cụ](../07_AI_TOOLS_CATALOG.md) · [Design System](../ui-ux/02_DESIGN_SYSTEM.md)
