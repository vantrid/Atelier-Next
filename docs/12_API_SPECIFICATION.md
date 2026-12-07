# API và hợp đồng

Route từ browser bắt đầu bằng `/api`. Web BFF xác minh origin cho mutation, quản lý cookie và gửi vào NestJS `/v1` qua edge secret. Mặc định JSON, trừ media. Scheme, endpoint và mode ghi trong README. Backend ánh xạ lỗi bằng `{code, message, requestId}`. HTTP 400 sai schema, 401 thiếu xác thực, 403 sai quyền, 404 ngoài scope, 409 conflict, 429 rate limit, 503 database chưa sẵn sàng.

| Method và đường dẫn sau /api | Input và kết quả | Quyền |
| --- | --- | --- |
| GET `context` | Tên miền, realm và cấu hình brand công khai. | Đúng host |
| POST `auth/login` | Nhận email và mật khẩu. Đặt cookie và trả thông tin tài khoản tối thiểu. | Đúng realm |
| POST `auth/register` | Tên, email, mật khẩu. Tạo CUSTOMER cùng shop. | Host shop |
| GET `auth/me` | Trả vai trò, tên và quyền hoặc null nếu hết phiên. | Đúng host |
| POST `auth/logout` | Thu hồi digest session. | Đúng host |
| GET `store/catalog` | Trả danh mục và sản phẩm công khai với bộ lọc `q` và `category`. | Công khai |
| GET `media/:key` | Ảnh fixture của đúng shop. | Công khai |
| GET/PUT `shop/brand` | Thiết lập tên hiển thị, logo chữ, nội dung, theme, layout. | Chủ shop |
| GET/POST `shop/staff`, PATCH `shop/staff/:id` | Liệt kê, provision, đổi grants hoặc active. | Chủ shop |
| GET `shop/catalog`, POST `shop/categories` | Xem danh mục & sản phẩm nội bộ, thêm danh mục. | CATALOG_EDIT |
| POST `shop/products`, PUT `shop/products/:id` | Tạo/sửa nháp. Sửa cần `version`. | CATALOG_EDIT |
| GET/POST `ai/jobs`, GET `ai/jobs/:id` | Tạo bằng `tool, input, idempotencyKey`. Đọc tác vụ đã yêu cầu hoặc tất cả nếu có AI_VIEW. | Theo tool |
| GET `shop/approvals`, POST `shop/approvals/:id/decision` | Nhận `decision, reason, contentHash` và trả trạng thái cuối. | APPROVE |
| GET `shop/handoffs`, POST `shop/handoffs/:id/action` | `action` CLAIM/RESOLVE/RETURN. | HANDOFF |
| GET `shop/overview` | Thống kê quota, số job và audit tenant theo quyền. | Owner hoặc staff có quyền tương ứng |
| GET/POST `platform/shops`, PATCH `platform/shops/:id` | Xem registry, tạo owner và domain local, đổi trạng thái hoặc quota. | Platform admin |
| GET `platform/audit` | Audit control plane. | Platform admin |

Hợp đồng thực thi dùng schema Zod và các bảng tuyến bên dưới. OpenAPI sinh tự động, kiến thức, chiến dịch, billing và hỗ trợ nền tảng theo lộ trình. Với webhook Live dùng endpoint dùng chung, xác minh chữ ký, mã credential và merchant mapping trước khi tạo tenant context. Redirect thanh toán chỉ phục vụ hiển thị. Callback mock dùng hostname shop và đối chiếu merchant độc lập.

POST thành công mặc định trả 201. Replay tác vụ có cùng actor, tenant, idempotency key và payload trả bản ghi hiện tại. Cùng khóa với nội dung khác trả 409. Phê duyệt đã bị dữ liệu mới thay thế hoặc hết giờ trả trạng thái terminal `STALE` hay `EXPIRED`. Shop ID ở tuyến platform là đối tượng control plane. Các tuyến storefront và tenant phân giải shop từ host.

## API thương mại Giai đoạn 2

Browser gửi từ `/api/commerce` và `/api/platform/operations`. NestJS tiếp nhận tương ứng qua `/v1`. Các DTO nằm ở `packages/contracts/src/commerce.ts`.

| Tuyến | Hành động | Quyền |
| --- | --- | --- |
| GET `catalog`, `products/:id`, `theme`, `settings` | Tìm, lọc, phân trang, thông tin công khai và phương thức được cấp | Host shop |
| PUT `profile`, GET/POST/PUT/DELETE `addresses` | Hồ sơ và địa chỉ theo ID tài khoản. Sửa/xóa dùng `addresses/:id`. | CUSTOMER_SELF |
| GET/PUT `cart`, POST `quotes`, POST `checkout`, GET `recovery` | Cart theo SKU, báo giá TTL, xác nhận và tra cứu theo key | CUSTOMER_SELF |
| GET `orders`, `orders/:id`, POST `orders/:id/action` | Danh sách, chi tiết và hủy khi đủ điều kiện | CUSTOMER_SELF |
| POST `orders/:id/mock-payment`, `payment-notices/mock` | Khởi tạo kết quả mock và xử lý IPN HMAC, amount, merchant, replay. Chỉ bật ở chế độ local. | Khách của đơn hoặc IPN ký đúng host |
| POST `returns`, GET `returns/:id` | Yêu cầu và theo dõi đổi trả | CUSTOMER_SELF |
| GET/POST `threads`, GET `threads/:id`, POST `threads/:id/action` | Tạo/đọc/trả lời hội thoại | CUSTOMER_SELF |
| GET `manage/work`, `manage/orders`, `manage/orders/:id`, POST `manage/orders/:id/action` | Việc chờ, trạng thái, giao nhận, hủy, đối soát | Quyền theo thao tác |
| GET/POST `manage/inventory`, GET `manage/inventory/:id` | Đọc tồn, kiểm kê, sổ SKU | INVENTORY/PURCHASE theo tuyến |
| GET/POST `manage/suppliers`, PUT `manage/suppliers/:id`, GET/PUT `manage/suppliers/:id/items` | Hồ sơ và hàng cung cấp | PURCHASE |
| GET/POST `manage/purchases`, GET `manage/purchases/:id`, POST `manage/purchases/:id/receive` | Đơn nhập và phiếu nhận | PURCHASE |
| GET `manage/returns`, `manage/returns/:id`, POST `manage/returns/:id/action` | Duyệt, kiểm nhận, hoàn và đóng | RETURNS hoặc REFUNDS theo thao tác |
| GET/POST `manage/categories`, GET/PUT `manage/attributes` | Phân cấp và cấu hình thuộc tính | CATALOG_EDIT |
| GET `manage/products/:id`, POST `manage/products/:id/variants`, PUT `manage/products/:id/variants/:variant` | Đọc thông tin quản trị, tạo và sửa SKU theo revision. | CATALOG_EDIT |
| PUT `manage/products/:id/gallery`, POST `manage/products/:id/state` | Album và trạng thái sản phẩm. | CATALOG_EDIT hoặc OWNER theo thao tác |
| GET/POST `manage/media`, GET `/api/media/:key` | Thư viện, upload có kiểm định và đọc tài nguyên. | CATALOG_EDIT với thư viện. Đọc ảnh theo asset và tenant. |
| PUT `manage/settings`, PUT `manage/theme` | Phương thức, phí, chính sách và theme | OWNER |
| GET `manage/finance`, POST `manage/expenses`, `manage/finance/review` | Báo cáo theo kỳ và chứng từ chi phí | FINANCE và owner review |
| GET `manage/customers`, `manage/threads`, `manage/threads/:id`, POST action | Khách hàng và hộp thư | CUSTOMERS hoặc HANDOFF |
| GET `manage/events`, `/api/platform/operations` | Outbox thuộc shop hoặc telemetry tổng hợp của nền tảng | OWNER hoặc PLATFORM_ADMIN |

Token và raw merchant secret nằm phía máy chủ. Callback sai chữ ký trả 403. Tiền sai, giá đổi, vượt tồn, hết hạn, khóa trùng với nội dung khác hoặc trạng thái trái quy tắc trả 409. Tạo đơn có thể replay đúng quote và idempotency key. `payment-adapters.ts` chứa cấu hình tạo giao dịch, thời hạn giữ tồn và kiểm định callback. `shipping.ts` chứa báo phí và sinh mã vận đơn.

## API điều phối Giai đoạn 3

| Namespace | Tuyến | Quyền |
| --- | --- | --- |
| /api/ai-center | GET overview, agents, usage, workflows, workflows/:id | AI_VIEW |
| /api/ai-center | POST workflows, POST workflows/:id/cancel | Scope và quyền thao tác. Tạo từ product hiện hành hoặc báo cáo. |
| /api/ai-center | GET/PUT settings, PUT agents/:code, GET/POST schedules, PUT schedules/:id | Owner |
| /api/ai-center | GET/POST knowledge, GET/PUT/DELETE knowledge/:id, POST knowledge/:id/action | Owner. GET knowledge/search lọc audience theo phiên. |
| /api/ai-center | GET/POST conversations, GET/DELETE conversations/:id, POST messages/actions/cart | Buyer cùng shop hoặc HANDOFF theo state và assignment. Ghi giỏ thuộc khách. |
| /api/ai-center | GET conversations/:id/events | SSE theo quyền đọc và session được kiểm lại. |
| /api/ai-center | GET approvals, POST approvals/:id/decision | APPROVE, hash bắt buộc |
| /api/ai-center | GET notifications, POST notifications/:id/read | Owner hoặc staff, scope theo loại notice |
| /api/ai-center | GET/POST support, POST support/:id/action | Owner, có quyền thu hồi trace |
| /api/platform/ai-center | GET overview/providers/models/model-routes/usage/workflows, PUT providers/models/:id/model-routes/:code, POST models | Platform Admin, response chỉ có metadata khi giám sát |
| /api/platform/ai-center | POST models/:id/probe, GET/PUT shops/:id/policy, GET/PUT shops/:id/agents | Platform Admin. Probe chạy mock. PUT Agent có hậu tố /:code. |
| /api/platform/ai-center | GET support, POST support/:id/action, GET support/:id/trace | Platform Admin. Trace cần grant và người phụ trách. |

Zod DTO ở packages/contracts/src/ai-platform.ts. BFF giữ hostname, cookie, giới hạn body và Origin. Các route động dùng UUID và liên kết cùng tenant. Một lần chấp thuận chỉ xếp bước thực hiện. SSE phía browser khác stream provider. [Scopes và bảo mật AI](ai/18_AI_SECURITY.md)


## API Agent Giai đoạn 4

| Base | Method và tài nguyên | Kiểm soát |
| --- | --- | --- |
| /api/platform/ai-center | GET/PUT groq | Platform Admin. Chỉ xem trạng thái secret, token, egress và usage. PUT dùng version và xác nhận Free Plan. |
| /api/platform/ai-center | POST groq/probe | Platform Admin, fixture enum, xác nhận, quá trình riêng có quota và trace. |
| /api/ai-center | GET business | AI_VIEW. Nội dung intake và campaign theo quyền; owner xem thống kê consent. |
| /api/ai-center | PUT business/automation, PUT business/facebook | Owner. CAS và tenant từ host. |
| /api/ai-center | POST business/campaigns | Owner. Sản phẩm công khai, Page mock đang bật, giờ trong 30 ngày và idempotency key. |
| /api/ai-center | POST business/tasks | AI_RUN và quyền nghiệp vụ. OPERATIONS, SUPPLIER, OWNER, COMPARE. |
| /api/ai-center | GET/PUT business/consent | Khách chính chủ, trạng thái opt-in hoặc opt-out. |
| /api/ai-center | GET workflows, POST workflows/:id/cancel, GET/POST schedules, PUT schedules/:id | Loại tác vụ, workflow theo scope và bảo vệ quyền FINANCE. |

Form và kết quả ở [hợp đồng AI Agents](../packages/contracts/src/ai-agents.ts). Tool, model và tenant không lấy trực tiếp quyền từ prompt. [Ma trận quyền](05_PERMISSION_MATRIX.md)

Platform API shop policy và Agent hỗ trợ `dailyUnits` từ 0 đến 160.000, hoặc null để dùng quota tháng. `dailyUnits=0` chặn giữ thêm đơn vị. Giữ trường cũ trong hợp đồng chuyển tiếp tại giá trị ngân sách 0, fallback false và liveAggregates false. [DTO](../packages/contracts/src/ai-platform.ts)

## API SaaS Giai đoạn 5

| Base | Method và tài nguyên | Quyền và thực thi |
| --- | --- | --- |
| /api/platform/saas | GET/POST websites, PATCH websites/:id, POST websites/:id/invite | Platform Admin, idempotency, CAS, kích hoạt dùng một lần |
| /api/platform/saas | GET/POST domains, POST domains/:id/action | Platform Admin, gói có custom domain, DNS resolver và version |
| /api/platform/saas | GET/POST plans, POST plans/:id/versions, PATCH plans/:id | Phiên bản gói bất biến và trạng thái mở đăng ký |
| /api/platform/saas | GET shops, GET shops/:tenant, POST shops/:tenant/subscription | Tenant mục tiêu được chọn sau khi xác thực Platform Admin; phân trang 20 shop |
| /api/platform/saas | GET/POST pricing, POST shops/:tenant/statements | Bảng giá fixture và chốt kỳ đã bắt đầu |
| /api/platform/saas | GET statements/:tenant/:id, GET statements/:tenant/:id/csv, POST statements/:tenant/:id/adjust | Chứng từ bất biến, xuất CSV và điều chỉnh |
| /api/platform/saas | POST payments/:tenant/:id/reconcile | Adapter mock, so khớp amount và chống event trùng |
| /api/platform/saas | GET summary, GET monitor, POST requests/:tenant/:id/decision | Chỉ số quan sát và yêu cầu dịch vụ |
| /api/saas | POST activate-owner, GET service, POST requests | Kích hoạt dùng một lần, owner trong host được cấp |
| /api/saas | GET statements/:id, GET statements/:id/csv, POST payments | Owner, đọc và thanh toán mock theo tenant |
| /api/saas và /api/platform/saas | GET support, GET support/:id, POST support/:id/reply, GET support/:id/file/:post | Owner hoặc Platform Admin đã tiếp nhận. Owner có POST support và admin có POST support/:id/action. |
| /api/commerce/manage | GET/POST intakes, POST intakes/:id/review, GET media, DELETE media/:key | Quyền mua hàng/duyệt/catalog, owner xóa tệp chưa dùng |

Tất cả POST/PUT/PATCH/DELETE từ BFF kiểm Origin và JSON cùng host. HTTP ghi nhận trạng thái 409 với xung đột phiên bản, quota, receipt hoặc idempotency. Phiếu CSV có Content-Type và attachment header. [Hợp đồng](../packages/contracts/src/saas.ts) · [Controller](../apps/api/src/saas/controller.ts)
# Danh mục phiên bản RC

Các tuyến đang khai báo được trích trực tiếp từ NestJS tại [FINAL_API_CATALOG](FINAL_API_CATALOG.md). Giai đoạn 6 thêm GET /v1/platform/saas/readiness cho Platform Admin, trả mode, thời điểm và điều kiện quan sát được. PUT /v1/platform/ai-center/groq bổ sung workflowAgent và approvedCalls. Kho danh mục qua một GET /v1/commerce/manage/media, lọc purpose CATALOG và quyền CATALOG_EDIT. Tệp dịch vụ dùng endpoint ticket có scope riêng.

### Hợp đồng bổ sung RC.2

`GET /v1/platform/ai-center/groq` trả chế độ fixture, bằng chứng smoke của credential hiện tại cùng số phản hồi Groq thật và transport ở 24 giờ gần nhất. `PUT` kiểm `dataControls`, `processingRegion` và `evaluationApproved` khi cấp chế độ Runtime. API quản trị giữ fingerprint phía máy chủ. Chat trả nguồn và tên công cụ đã dùng trong `resources`. Chi tiết workflow, hồ sơ duyệt và Business Center hiện nguồn ở bản ghi thành công. Các tuyến giữ scope và cách xác thực cũ. [Hợp đồng Groq](../packages/contracts/src/ai-agents.ts) · [Hợp đồng kết quả chat](../packages/contracts/src/ai-platform.ts)

