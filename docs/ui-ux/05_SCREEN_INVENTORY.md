# Danh mục màn hình

| Khu vực và màn hình | Quyền | Trạng thái chính | Vị trí mã |
| --- | --- | --- | --- |
| Trang chủ, danh sách, chi tiết | Công khai theo hostname | Tìm, lọc, biến thể hết hàng, không kết quả | `apps/web/src/app/page.tsx`, `app/products` |
| Giỏ, checkout, kết quả | CUSTOMER cùng shop | Giỏ trống, báo giá mới/cũ, giữ hàng, thanh toán và tra cứu | `app/cart`, `app/checkout`, `app/orders/[id]` |
| Tài khoản, địa chỉ, lịch sử, AI và hỗ trợ | CUSTOMER | Bản ghi trống, lỗi phiên, hỗ trợ chờ/đang xử lý | `app/account`, `components/commerce/account-ui.tsx` |
| Staff việc chờ, đơn, vận chuyển | ORDERS, SHIPPING và quyền liên quan | Danh sách, timeline, thao tác theo trạng thái | `app/staff`, `components/commerce/order-ui.tsx` |
| Nhập hàng, kho và nhà cung cấp | PURCHASE hoặc INVENTORY | Chờ nhận, nhận một phần, kiểm kê, chứng từ | `components/commerce/inventory-ui.tsx` |
| Đổi trả, tài chính và khách hàng | RETURNS, REFUNDS, FINANCE, CUSTOMERS | Duyệt/nhận/hoàn, thiếu giá vốn, lọc kỳ | `components/commerce/management.tsx` |
| AI, phê duyệt, nhân viên, thương hiệu | Theo quyền AI và owner | Mock, chờ, quyền hạn, duyệt đúng bản, xem trước | `components/shop-workspace.tsx`, `components/commerce/catalog-admin.tsx` |
| Hộp thư và hộp việc | HANDOFF | Chờ, đã tiếp nhận, đóng. AI giữ trạng thái job riêng | `components/commerce/support-ui.tsx`, `components/shop-workspace.tsx` |
| Website, quota, wizard, giám sát | PLATFORM_ADMIN trên host nền tảng | Tạo, hoạt động, tạm dừng, nhịp worker, nhật ký | `app/admin`, `components/admin-workspace.tsx` |

Đường dẫn tương đối trong bảng lấy từ `apps/web/src` cho các mục rút gọn. Xem [luồng](03_USER_FLOWS.md) và [ảnh kiểm tra](16_VISUAL_QA_REPORT.md).

## Màn hình Giai đoạn 3

| Khu vực | Màn hình và quyền | Nơi thực hiện |
| --- | --- | --- |
| Storefront/Account | Hội thoại CUSTOMER, tình trạng chờ, thẻ SKU, nguồn, giỏ, xóa hội thoại | ai-platform/chat.tsx |
| Staff | Hộp thư HANDOFF, thông báo đọc/chưa đọc, phê duyệt APPROVE và ngữ cảnh | ai-platform/chat.tsx, shop-center.tsx |
| Owner | Quy trình, tri thức, lịch, phê duyệt, usage, cấu hình Agent, gửi hỗ trợ | ai-platform/shop-center.tsx, knowledge-ui.tsx, support-ui.tsx |
| Platform | AI Control Center, provider/model/route, Agent theo shop, usage, workflow, audit và trace hỗ trợ đang cấp quyền | ai-platform/platform-center.tsx, support-ui.tsx |

Các file trong bảng nằm dưới apps/web/src/components. Các module AI đã có từ Giai đoạn 1–2 vẫn hiện trong khu vực cũ và dùng cùng giới hạn quota. [Hồ sơ QA Giai đoạn 3](PHASE_03_UI_UX_REPORT.md)


## Màn hình Giai đoạn 4

Platform thêm Groq Free Plan và workflow monitor có nhóm tác vụ. Khu vực shop thêm Sản phẩm AI, Marketing, Vận hành AI và Trợ lý chủ shop theo quyền. Staff dùng Hộp thư AI và màn hình công việc được cấp. Storefront có thẻ biến thể, luồng checkout và theo dõi đơn từ hội thoại. Hồ sơ khách có opt-out. [Ảnh và luồng](PHASE_04_VISUAL_QA_REPORT.md)
