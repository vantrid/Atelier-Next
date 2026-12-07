# Danh mục công cụ AI

Registry Giai đoạn 3 dùng input/output schema, scope, permission, giới hạn tool/timeout, idempotency và audit. Bảng tool thực thi và chính sách theo checkpoint nằm trong [hồ sơ Giai đoạn 3](ai/05_AI_TOOLS.md). API và tool Giai đoạn 1 tiếp tục được hỗ trợ.

AI-01, AI-02, AI-05, HOF-01. Input dùng schema strict và không có tenant ID. Mọi handler nhận tenant context từ worker được xác minh. Bất kỳ tên công cụ chưa đăng ký hoặc thuộc tính lạ đều bị từ chối.

| Tool / giai đoạn | Input | Quyền và risk | Kết quả và chống lặp |
| --- | --- | --- | --- |
| `catalog.search` / 1 | `query` 1–120 ký tự | Customer trong shop, owner hoặc staff `AI_RUN`. AUTO. | Tối đa sáu sản phẩm đăng, giá và số lượng từ backend. Kết quả không khớp vào handoff. Debit usage duy nhất theo run. |
| `catalog.proposePublish` / 1 | `productId` UUID | Owner hoặc staff `AI_RUN + CATALOG_EDIT`. APPROVAL_REQUIRED. | Lưu snapshot draft, version, hash và TTL. Mỗi run tối đa một approval. |
| `support.request` / 1 | `message` 1–300 ký tự | Customer, owner hoặc staff `AI_RUN`. HUMAN_HANDOFF. | Một việc cho mỗi run, payload có ngữ cảnh tối thiểu. |
| `cart.prepare` / 4 | `items[]` SKU và số lượng giới hạn | Khách đã đăng nhập, AUTO chuẩn bị. | Backend kiểm giá/tồn. Checkout cần khách xác nhận. Kết quả có TTL của giỏ. |
| `orders.status` / 3 | `orderId` | Chủ đơn hoặc staff theo quyền. AUTO. | Trạng thái rút gọn, không đoán thông tin giao hàng. |
| `knowledge.search` / 3 | `query, limit` | Theo audience và tenant. AUTO. | Dẫn nguồn theo phiên bản. Mô hình chỉ nhận đoạn tối thiểu cần thiết. |
| `inventory.adjust`, `refund.prepare` / 4 | ID bản ghi, số lượng/tiền, lý do | APPROVAL_REQUIRED hoặc HUMAN_HANDOFF theo policy. | Người duyệt xem chênh lệch. Backend kiểm tồn, tổng đã hoàn và revision. |
| `marketing.publish` / 4 | `draftId, revision, channel` | APPROVAL_REQUIRED. | Kiểm tra consent, lịch, ngân sách và merchant/channel tại execution. |
| `analytics.read` / 4 | `metric, period, dimensions` | Staff được cấp hoặc owner. AUTO. | Chỉ metric allowlist, phân loại nguồn, không nhận SQL tự do. |

Tool catalog có phiên bản schema, permission, limit khối lượng, deadline, side effects và verifier. GĐ1 không gọi mạng từ model. Khi mở provider, output cần schema riêng, tool arguments không thực thi cho đến khi server xác minh. Nội dung web, email và KB được xử lý như dữ liệu không đáng tin.

## Hợp đồng chuẩn bị ở Giai đoạn 2

`packages/contracts/src/commerce-tools.ts` khai báo schema strict, audience, loại thao tác và giới hạn. Giá và tồn chỉ dùng variant hiện hành. Tra cứu đơn đòi đúng chủ đơn hoặc quyền ORDERS. Giỏ/quote ở mức chuẩn bị cho CUSTOMER_SELF. Báo cáo cần FINANCE và một kỳ tối đa 366 ngày. Đề nghị nhập cần PURCHASE. Yêu cầu hỗ trợ dùng hội thoại tenant. Yêu cầu xét duyệt nêu ID và phiên bản. Registry thực thi đang chạy tiếp tục dùng tool mock GĐ1.

`domain_outbox` lưu ProductCreated, ProductApproved, InventoryReceived, InventoryLow, OrderCreated, PaymentSucceeded, PaymentFailed, ShipmentDelayed, OrderCompleted, ReturnRequested và ReturnCompleted trong transaction nghiệp vụ. Payload có version, ID và dữ liệu tối thiểu. Checkout xác nhận, SQL tùy ý, hoàn và giao dịch tiền nằm ngoài hợp đồng Agent.


## Công cụ và Agent Giai đoạn 4

Registry đang thực thi có 21 tool. Bốn hợp đồng mới là operations.snapshot, supplier.analysis, finance.compare và owner.activity. catalog.search thêm bộ lọc VND/tồn và biến thể. order.status trả dữ liệu vận đơn và danh số yêu cầu trả ở đơn chính chủ. Công cụ truyền quyền, schema input/output, timeout cho truy vấn, scope, idempotency key cho ghi và audit theo timeline. Smoke fixture có một tool riêng chỉ đọc mẫu tổng hợp.

[Registry triển khai](../apps/api/src/ai-platform/tools.ts) · [Ma trận quyền Agent](ai-agents/11_AGENT_PERMISSION_MATRIX.md)
## Bổ sung tại RC

Registry giữ 21 công cụ nghiệp vụ. Groq workflow fixture cung cấp một tên công cụ đọc mặt giao tiếp, ánh xạ về công cụ đã đăng ký và kiểm lại schema, Agent, quyền và tenant. Không có công cụ mua/thanh toán thay người dùng hoặc publish ngoài quy trình duyệt. [Kiểm định thực thi](release/04_AI_EXECUTION_AUDIT.md)

Trong RC.2, 11 tên hàm Groq cho quyền đọc có giới hạn qua cùng Registry. `search_products` ánh xạ `catalog.search`, `check_stock` ánh xạ `inventory.available`. `read_order` chỉ nhận đơn đã gắn với chat. `read_finance` chọn báo cáo hoặc so kỳ theo loại workflow. `read_stock`, `read_supplier`, `read_operations`, `read_activity`, `read_product`, `search_policy` và `read_cart` giữ quyền của tool nghiệp vụ. Mã tham chiếu trong prompt chỉ có hiệu lực trong lượt của tenant. [Hợp đồng và ánh xạ](../apps/api/src/ai-platform/runtime-evidence.ts) · [Ma trận Agent](release/RC2_AI_CAPABILITY_MATRIX.md)

