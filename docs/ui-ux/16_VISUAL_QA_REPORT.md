# Visual QA · Giai đoạn 2

38 ảnh PNG được chụp từ Edge qua Playwright trên bản production chạy cục bộ và đã được rà soát trực quan. Viewport ảnh desktop là 1440 × 920, ảnh mobile là 390 × 844 CSS px. Một số ảnh cuộn toàn trang. Ảnh sản phẩm dùng fixture đã tạo ở GĐ1. Mã đơn, người liên hệ và địa chỉ trong ảnh là dữ liệu kiểm thử.

| Khu vực | Ảnh |
| --- | --- |
| Trang chủ | [Nếp desktop](screenshots/01-nep-trang-chu-desktop.png) · [Nếp mobile](screenshots/01-nep-trang-chu-mobile.png) · [Mộc desktop](screenshots/01-moc-trang-chu-desktop.png) · [Mộc mobile](screenshots/01-moc-trang-chu-mobile.png) |
| Danh mục và chi tiết | [Danh mục Nếp](screenshots/02-nep-danh-muc-desktop.png) · [Bộ lọc Mộc mobile](screenshots/02-moc-bo-loc-mobile.png) · [Chi tiết Nếp mobile](screenshots/03-nep-chi-tiet-mobile.png) |
| Mua hàng | [Giỏ](screenshots/04-nep-gio-hang-mobile.png) · [Checkout](screenshots/05-nep-checkout-mobile.png) · [Kết quả COD](screenshots/06-nep-ket-qua-mobile.png) · [Lịch sử](screenshots/07-nep-lich-su-mobile.png) · [Kết quả VNPAY mock](screenshots/09-moc-ket-qua-vnpay.png) |
| Trợ lý AI và trạng thái lỗi | [Drawer desktop](screenshots/08-moc-tro-ly-ai.png) · [Drawer mobile](screenshots/08-moc-tro-ly-ai-mobile.png) · [Mất kết nối ở giỏ](screenshots/04-moc-gio-mat-ket-noi.png) |
| Staff | [Tổng quan](screenshots/10-staff-tong-quan.png) · [Danh sách đơn](screenshots/11-staff-danh-sach-don.png) · [Chi tiết đơn](screenshots/12-staff-chi-tiet-don.png) · [Nhập hàng](screenshots/13-staff-nhap-hang.png) · [Kho](screenshots/14-staff-ton-kho.png) · [Hội thoại](screenshots/15-staff-hoi-thoai.png) · [Hộp việc mobile](screenshots/16-staff-hop-viec-mobile.png) |
| Owner | [Tổng quan](screenshots/20-owner-tong-quan.png) · [Tổng quan mobile](screenshots/20-owner-tong-quan-mobile.png) · [Sản phẩm](screenshots/21-owner-san-pham.png) · [Tài chính](screenshots/22-owner-tai-chinh.png) · [Nhân viên](screenshots/23-owner-nhan-vien.png) · [AI](screenshots/24-owner-trung-tam-ai.png) · [Phê duyệt](screenshots/25-owner-phe-duyet.png) · [Thương hiệu](screenshots/26-owner-thuong-hieu.png) · [Preview nội dung](screenshots/27-owner-preview.png) · [Preview trang chủ](screenshots/28-owner-preview-trang-chu.png) |
| Platform | [Tổng quan](screenshots/30-admin-tong-quan.png) · [Tổng quan mobile](screenshots/30-admin-tong-quan-mobile.png) · [Website](screenshots/31-admin-website.png) · [Wizard](screenshots/32-admin-wizard.png) · [Quota](screenshots/33-admin-han-muc.png) · [Giám sát](screenshots/34-admin-giam-sat.png) |

## Rà soát và chỉnh sửa

- Checkout mobile đặt tổng thanh toán trước xác nhận. Mã đơn, thanh toán và vận đơn có nhãn riêng. Phần ảnh hero Mộc được chụp sau khi tải nội dung và ảnh.
- Danh sách đơn mobile dùng thẻ để giữ nguyên mã đơn và đưa ba trạng thái vào trong màn hình. Bảng portal rộng có vùng cuộn riêng. Thanh điều hướng có thể cuộn và gập.
- Sản phẩm chưa có ảnh hiển thị placeholder. Biểu đồ và các số liệu có nguồn từ giao dịch trong cùng cụm kiểm thử. Ảnh không chứa mật khẩu, merchant secret hoặc token.

[Cách tái chụp](../../README.md#chụp-lại-minh-chứng-giai-đoạn-2) · [Kịch bản](../../tests/e2e/phase2.spec.ts) · [Danh mục màn hình và quyền](05_SCREEN_INVENTORY.md)
