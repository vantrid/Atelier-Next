# Thiết kế UI và UX

UI-01, WEB-01. Ngôn ngữ tiếng Việt, hiển thị tiền theo vi-VN, aria-label và focus rõ, dùng form HTML và phím Enter. Giao diện có chiều rộng tối thiểu 360 CSS px, breakpoints cho thân trang, bảng và side navigation. Dữ liệu tải lại theo scope, không chia sẻ client state giữa host.

| Khu vực | Đường dẫn | Công việc chính trong GĐ1 | GĐ2–6 |
| --- | --- | --- | --- |
| Storefront | `/` ở host shop | Hero, bộ lọc, tìm kiếm, sản phẩm, giá, tồn, tài khoản và AI tìm kiếm sau đăng nhập. | Giỏ, checkout, đơn, đổi trả và hội thoại nhiều lượt. |
| Staff Portal | `/staff` | Công việc theo quyền, AI, hộp việc, bản nháp và phê duyệt đã được cấp. | Đơn, kho, vendor, ticket và Marketing. |
| Shop Owner Dashboard | `/owner` | Tổng quan, catalog, brand, staff, AI, approval, handoff và audit. | Doanh số, tồn, chi phí, lợi nhuận, subscription và hỗ trợ. |
| Platform Admin Dashboard | `/admin` | Danh sách shop, tạo shop/owner, điều phối trạng thái, quota và audit nền tảng. | Domain, provider, secret reference, giá, thuê bao và hỗ trợ. |

Brand là dữ liệu gồm tên hiển thị, logo chữ, chủ đề màu, loại bố cục, nội dung hero và asset. Catalog có category và thuộc tính có nhãn theo shop. Nếp Studio dùng tông olive và bố cục chia cột. Mộc Dịu dùng tông đất nung và hero dạng banner. Ảnh minh họa lưu trong [media](../assets/demo-media/) và được ImageGen tạo từ hai brief trong [nhật ký](DEVELOPMENT_LOG.md). Người dùng có thể đổi preset bố cục và màu mà không sửa code.

AI panel hiển thị hàng đợi, trạng thái, lỗi/handoff, đơn vị quota mô phỏng và dữ liệu tool đã trả. Approval cần snapshot đầy đủ và lý do. Màn hình đăng nhập và rào quyền hướng người dùng về vai trò đúng. Không hiển thị chỉ số demo tài chính khi chưa có giao dịch.

## Nâng cấp Giai đoạn 2

Hồ sơ thực tế chuyển sang [docs/ui-ux](ui-ux/00_UI_UX_OVERVIEW.md). Có nghiên cứu tham khảo, sơ đồ, design token, danh mục màn hình, kiểm thử desktop/mobile và ảnh từ bản chạy. UI giữ chung một codebase. Tenant và vai trò thay đổi dữ liệu, màu, bố cục và mục điều hướng.
