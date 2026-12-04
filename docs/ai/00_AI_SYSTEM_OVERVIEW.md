# Trung tâm điều phối AI

Giai đoạn 3 bổ sung pipeline tạo việc, đọc tri thức và chứng từ, kiểm quyền, gọi gateway, lưu checkpoint, duyệt hoặc chuyển người xử lý. Worker NestJS hiện tại đọc PostgreSQL và mở transaction theo tenant. Các tuyến Giai đoạn 1–2 vẫn phục vụ tra cứu nhanh, phê duyệt cũ và hộp thư thủ công.

| Luồng | Nguồn kích hoạt | Kết quả |
| --- | --- | --- |
| Bán hàng | Tin nhắn cùng hội thoại | Nguồn tri thức, thẻ SKU theo giá và tồn hiện tại, hỗ trợ chọn số lượng giỏ |
| Vận hành | InventoryLow đã commit | Đề xuất nhập và thông báo nội bộ |
| Phân tích | Lịch hoặc yêu cầu owner | Báo cáo ngày từ tài chính Giai đoạn 2 |
| Sản phẩm | Chọn bản nháp đã có | Phê duyệt hash và worker đăng |
| Marketing | Chọn sản phẩm được công bố | Soạn nội dung từ danh mục và số liệu, phê duyệt và ghi chứng từ Facebook mock |
| Hỗ trợ | Khách yêu cầu, không đủ dữ kiện hoặc lỗi | Hội thoại chờ, phân công, trả lời và bàn giao lại |

[Kiến trúc và ADR](../09_SYSTEM_ARCHITECTURE.md) · [Gateway](01_AI_GATEWAY.md) · [Sơ đồ](../diagrams/10_AI_PHASE_03.md)
