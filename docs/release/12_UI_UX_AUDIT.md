# Kiểm định UI/UX bốn khu vực

Mã nguồn JSX được quét để lập danh sách form, link, nút, bảng, điều hướng, dialog, trạng thái lỗi/rỗng và thành phần AI. Ảnh và Playwright xác minh hành vi của các luồng chọn lọc trên giao diện thật. Danh mục nguồn gồm 14 route Next.js, 45 tệp có JSX được kiểm và 983 control khai báo. [Kiểm kê nguồn UI](../ui-ux/evidence/phase-06/ui-source-inventory.json)

| Khu vực | Phạm vi kiểm |
| --- | --- |
| Storefront | Ba thương hiệu có ảnh, catalog, tìm kiếm và lọc đúng thuộc tính. Đồ gia dụng có thông số, chọn SKU, giỏ, checkout COD, theo dõi và tài khoản. Các ca cũ giữ chat, hết quota, mất kết nối, đổi trả và VNPAY/GHN mock. |
| Staff | Hộp việc, đơn hàng, xử lý đến giao COD, nhập hàng và inbox. Quyền tài chính và SaaS bị ẩn và chặn tại API. |
| Owner | Tổng quan, tài chính và Service Center có dữ liệu fixture. Hồi quy gồm quản lý sản phẩm, duyệt, nhân viên, kho, Marketing, hoạt động AI và ticket. |
| Platform | Danh sách site, domain, thuê bao, đối soát, Groq và tab Sẵn sàng phát hành. Tab cho biết trạng thái backend vừa quan sát, không cấp phê duyệt triển khai. |

Giao diện dùng CSS, component và type đã có. Cải tiến chính là tab trạng thái phát hành, nguồn Groq fixture trong chat và danh sách kho ảnh lọc đúng mục đích. [Danh mục màn hình](../FINAL_SCREEN_INVENTORY.md) · [Ảnh thực tế](14_VISUAL_QA_REPORT.md)
