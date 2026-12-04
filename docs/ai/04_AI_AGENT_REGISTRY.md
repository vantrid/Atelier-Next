# Danh mục nhóm AI

| Nhóm | Luồng chứng minh |
| --- | --- |
| Bán hàng | Multi-turn catalog, kiểm SKU và giỏ có thao tác rõ ràng của khách |
| Chăm sóc khách | Tra cứu chính sách và chuyển hội thoại cho người xử lý |
| Sản phẩm | Chuẩn bị nội dung từ bản nháp và duyệt đăng |
| Vận hành | Đề xuất nhập từ InventoryLow |
| Phân tích | Đọc báo cáo nghiệp vụ và tổng hợp theo lịch |
| Marketing | Soạn bài Facebook, duyệt và ghi chứng từ mock |
| Nhà cung cấp | Cấu hình và tool đọc nhà cung cấp, phiếu nhập. Luồng Agent chuyên biệt ở GĐ4. |
| Trợ lý chủ shop | Cấu hình, nguồn tài chính và tồn kho. Luồng chuyên biệt ở GĐ4. |

Profile khai báo mục đích, version prompt, phạm vi tri thức, allowlist tool và nhóm chính sách. Chủ shop có thể tạm dừng và điều chỉnh số lượt tool trong shop. Platform quản lý model và cấu hình tenant. Thay đổi version làm tác vụ đang chạy phải kiểm lại. [Danh mục runtime](../../apps/api/src/ai-platform/tools.ts)
