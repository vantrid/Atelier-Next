# Danh mục màn hình

Tên route động đi theo hostname được backend xác minh. Khu vực quản trị có các tab nội bộ. Gắn nhãn truy cập và trạng thái ở các component dùng chung. [Kiểm kê toàn bộ JSX và route](ui-ux/evidence/phase-06/ui-source-inventory.json)

| Route | Vai trò và quyền | Chức năng, trạng thái và nguồn | Kiểm thử và ảnh |
| --- | --- | --- | --- |
| / | Khách theo shop | Trang chủ, banner, danh mục, chính sách, tìm kiếm và chat theo session. | UX6-01 [Nếp](ui-ux/screenshots/phase-06/nep-desktop.png) · [Mộc](ui-ux/screenshots/phase-06/moc-desktop.png) · [Bếp](ui-ux/screenshots/phase-06/bep-desktop.png) |
| /products | Khách theo shop | Lọc thuộc tính, tìm kiếm, sắp xếp, phân trang, drawer mobile và kết quả rỗng. | UX6-01 [Catalog đồ gia dụng](ui-ux/screenshots/phase-06/bep-catalog.png) |
| /products/[id] | Khách theo shop | Ảnh có alt, thuộc tính SKU, giá/tồn từ backend, vào giỏ khi đã đăng nhập. | UX6-02 [Chi tiết](ui-ux/screenshots/phase-06/bep-product-mobile.png) |
| /cart | Khách đã đăng nhập | Số lượng, subtotal và thông báo cập nhật hoặc trống. | UX6-02 [Giỏ mobile](ui-ux/screenshots/phase-06/bep-cart-mobile.png) |
| /checkout | Khách đã đăng nhập | Địa chỉ, phí giao hàng, COD/mock, báo giá, hết hạn và khôi phục giao dịch. | UX6-02 và UX2 [Thanh toán](ui-ux/screenshots/phase-06/bep-checkout-mobile.png) |
| /orders/[id] | Khách là chủ đơn | Theo dõi, chi tiết, yêu cầu đổi trả, thanh toán hoặc hỗ trợ. | UX6-02 [Chi tiết đơn](ui-ux/screenshots/phase-06/bep-order-mobile.png) |
| /account | Khách đăng nhập | Hồ sơ, địa chỉ, lịch sử, hỗ trợ và đồng ý Marketing. | UX6-02 [Tài khoản](ui-ux/screenshots/phase-06/bep-account-mobile.png) |
| /login | Khách hoặc vai trò quản lý | Đăng nhập, đăng ký theo realm, lỗi credentials/gắn session đúng hostname. | Tất cả nhóm Playwright xác thực |
| /activate | Chủ shop có mã còn hạn | Đặt mật khẩu và trạng thái dùng một lần. | UX5-01 [Bàn giao](ui-ux/screenshots/phase-05/03-website-handover.png) |
| /staff | STAFF | Tổng quan, sản phẩm, đơn/giao nhận, tồn/nhập/NCC, đổi trả, Điều phối AI, inbox, phê duyệt theo grant. | UX2, UX3, UX4, UX6 [Đơn](ui-ux/screenshots/phase-06/staff-order.png) · [Inbox](ui-ux/screenshots/phase-06/staff-inbox.png) · [AI chuyển giao](ui-ux/screenshots/phase-06/staff-ai-handoff.png) |
| /owner | OWNER | Dashboard, tài chính, khách, nhân viên, biên bản, kho, AI/Marketing, duyệt, brand, tích hợp, Service Center và hỗ trợ. | UX4, UX5, UX6 [Tài chính](ui-ux/screenshots/phase-06/owner-finance.png) · [Dịch vụ](ui-ux/screenshots/phase-06/owner-service.png) |
| /admin | PLATFORM_ADMIN | Website, cửa hàng, wizard, domain, plan, thuê bao, chứng từ, AI, quota, support, giám sát, nhật ký và readiness. | UX5–6 [Tên miền](ui-ux/screenshots/phase-06/admin-domains.png) · [Readiness](ui-ux/screenshots/phase-06/admin-release.png) |
| /api/[...parts] | Theo API và realm | BFF giữ phiên, CSRF và lỗi chuẩn hóa. | AT-02, S5-06, P6-01 |
| /healthz | Probe local và ingress | Readiness web theo môi trường. | Staging smoke |

Ảnh drawer, chat, bảng, trạng thái rỗng và nội dung mobile được đối chiếu với [Visual QA](release/14_VISUAL_QA_REPORT.md). Vấn đề quan sát và sửa gồm tuyến kho ảnh trùng, sai ranh giới tệp hỗ trợ và các locator địa chỉ/gói trong kịch bản mới. Danh mục tĩnh ghi vị trí tệp và dòng của control được khai báo. Test thực thi các luồng đã ghi ở cột cuối.
