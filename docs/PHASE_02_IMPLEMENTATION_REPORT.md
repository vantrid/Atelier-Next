# Giai đoạn 2 · Báo cáo triển khai

## Kiến trúc và chạy thử

Giữ Next.js, NestJS, TypeScript, PostgreSQL 18 portable, SQL Migration, RLS và worker hiện tại. CSS, Lucide và component HTML của dự án tiếp tục được dùng. Sharp 0.35.6 được khai báo cho API để giới hạn pixel, đọc ảnh hợp lệ và tái mã hóa WebP. CSDL chạy local. VNPAY và GHN là adapter `MOCK_LOCAL`. [Kiến trúc](09_SYSTEM_ARCHITECTURE.md) · [Sharp constructor](https://sharp.pixelplumbing.com/api-constructor/)

Checkpoint trước thay đổi nằm ở `refs/atelier-backups/phase2-20261203-235446`, commit `35144f9`. Archive ở `.atelier/phase2-backup-20261203-235446/source.zip`. Nhánh làm việc và index ban đầu được giữ nguyên trong lúc sao lưu. Bộ kiểm thử chạy trên cluster cô lập.

## Phạm vi chức năng

| Nhóm | Chức năng | Mã |
| --- | --- | --- |
| Catalog và theme | Danh mục nhiều cấp, định nghĩa thuộc tính, variant, SKU, ảnh/album, trạng thái ngừng bán, preview, phân trang và bộ lọc | `commerce/store-catalog.ts`, `commerce/media.ts`, `commerce/catalog-admin.tsx` |
| Nhập kho | Nhà cung cấp, hàng cung cấp, đơn nhập, nhận từng phần, hàng lỗi, chi phí nhập và giá vốn | `commerce/inventory.ts` |
| Mua hàng | Địa chỉ, giỏ, báo giá, chống lặp, tra cứu, giữ tồn và lịch sử đơn | `commerce/checkout.ts`, `commerce/orders.ts` |
| Thanh toán và giao nhận | Adapter COD/VNPAY mock, IPN có chữ ký, mã vận đơn thủ công/GHN mock, chuyển trạng thái, quá hạn và đối soát | `commerce/payment-adapters.ts`, `commerce/payments.ts`, `commerce/orders.ts`, `commerce/shipping.ts` |
| Hậu mãi và finance | Đổi trả, kiểm nhận, hoàn tiền, chi phí, doanh thu, dòng tiền và báo cáo | `commerce/returns.ts`, `commerce/finance.ts`, `commerce/support.ts` |
| Giao diện | Storefront, Staff, Owner và Admin. Dashboard kinh doanh theo kỳ, xem trước trang chủ, tải ảnh bìa, wizard và quản trị theo quyền. | [Danh mục màn hình](ui-ux/05_SCREEN_INVENTORY.md) |
| Chuẩn bị AI | Outbox có tenant, schema dữ liệu, giữ luồng duyệt phiên bản và giữ nguyên cổng mock | `packages/contracts/src/commerce-tools.ts` |

Mã backend Phase 2 ở `apps/api/src/commerce`, component ở `apps/web/src/components/commerce`. Browser gọi BFF kiểm origin và cookie rồi chuyển hostname tin cậy cho NestJS. Mọi command ghi theo scope tenant sau khi backend kiểm quyền và trạng thái.

## Dữ liệu và quy tắc

- Migration `003_commerce_catalog_inventory.sql` thêm variant, media, quyền, sổ kho, cấu hình và mua hàng. Backfill SKU, giá và số dư từ dữ liệu GĐ1. Giá vốn đầu kỳ không rõ được giữ null.
- Migration `004_commerce_orders.sql` thêm địa chỉ, giỏ, báo giá, đơn, thanh toán, IPN, vận chuyển, đổi trả, báo cáo, hỗ trợ, outbox và nhịp worker.
- Migration `005_return_freight.sql` bổ sung snapshot chính sách hoàn phí giao hàng.
- Bảng mới có khóa ghép tenant, RLS hoặc quyền đọc tổng hợp theo thiết kế, constraint số lượng và tiền, index phục vụ danh sách và worker. Migration cũ giữ nguyên checksum.
- Báo giá 10 phút. Đơn online giữ tồn 15 phút và COD mới giữ tối đa 24 giờ trước khi xác nhận. Xuất hàng trừ tồn thực tế tại bàn giao. Worker giải phóng giữ tồn quá hạn.
- Nhận đạt cộng tồn. Hàng lỗi ghi theo phiếu. Giá vốn bình quân lưu micros VND. Sổ kho ghi nguồn và số dư sau thao tác. Khi giá vốn gốc còn thiếu, chi phí kỳ cần được xác minh để hiển thị lợi nhuận.
- Chính sách hoàn phí giao tùy shop và snapshot vào đơn. Khi trả hàng, chỉ nhập lại phần đã kiểm đạt. Hoàn tiền ghi nhận ledger mô phỏng và kiểm số đã thu còn có thể hoàn.

[Tài liệu API](12_API_SPECIFICATION.md) · [Quy tắc](04_BUSINESS_RULES.md) · [ERD](diagrams/08_COMMERCE_ERD.md) · [Chạy thử](../README.md)
