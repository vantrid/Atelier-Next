# Công cụ AI

Công cụ thực thi nằm trong registry TypeScript và dùng Zod cho input/output. Mỗi lần gọi kiểm allowlist của nhóm, actor, quyền, chế độ rủi ro, giới hạn thời gian, idempotency và ghi bước. Các truy vấn dùng miền tenant đang gắn vào transaction.

| Loại | Tên thực thi | Ranh giới |
| --- | --- | --- |
| Sản phẩm | catalog.search, catalog.price, inventory.available | Chỉ SKU đang mở bán, giá và tồn mới nhất |
| Tri thức | knowledge.search | Bản kích hoạt và audience theo vai trò |
| Giỏ/đơn | cart.read, cart.set, order.prepare, order.status | Chính chủ. Ghi giỏ và tạo báo giá cần thao tác rõ ràng từ khách. |
| Kho/nhập | stock.sku, stock.low, purchases.read, suppliers.read, purchases.suggest | Quyền kho hoặc mua hàng. Đề xuất là dữ liệu nội bộ. |
| Đơn việc | orders.pending | Quyền đơn hàng, dữ liệu giới hạn cho tác vụ |
| Tài chính | finance.report | Quyền FINANCE và báo cáo có chứng từ |
| Nội dung | product.draft | Quyền sửa catalog, dữ liệu nguồn và snapshot |
| Hỗ trợ | notifications.internal | Quyền xem tác vụ. Thông báo nội bộ có dedupe. |

Đăng sản phẩm, phát hành mock, yêu cầu phê duyệt và handoff là hành động của workflow hoặc controller có cổng riêng. Cổng duyệt kiểm hash và nguồn ngay trước khi ghi. Hợp đồng tạo báo giá và tra cứu đơn được đăng ký với quyền chính chủ. Demo storefront dùng tìm, giá, tồn, tri thức, giỏ và trạng thái đơn khi hội thoại gắn đơn. Xác nhận mua vẫn thuộc checkout. [Registry](../../apps/api/src/ai-platform/tools.ts)
