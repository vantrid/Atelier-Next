# Kiến trúc hệ thống

Phạm vi: ARC-01, TEN-01, SEC-01, OPS-01. Các quyết định dưới đây do Codex chọn cho Giai đoạn 1. Nghiệp vụ và ràng buộc sản phẩm theo [tầm nhìn](00_PRODUCT_VISION.md) và [ma trận](19_REQUIREMENTS_TRACEABILITY.csv).

## ADR-001 · Modular Monolith và worker

**Quyết định**. Một application backend NestJS với module điều phối theo nghiệp vụ, một worker dùng cùng domain services và một frontend Next.js App Router. npm workspaces chia `apps/web`, `apps/api`, `packages/contracts`. Web tiếp nhận yêu cầu, kết xuất giao diện và chuyển tiếp tới API riêng. NestJS đặt ranh giới giao dịch và có thẩm quyền nghiệp vụ. Hàng đợi và dữ liệu dùng chung PostgreSQL. Hợp đồng Zod chạy ở biên. Worker chỉ thực hiện công cụ đã đăng ký.

**Lý do**. Giao dịch giữa quota, kết quả công cụ, phê duyệt và audit có thể commit cùng nhau. Đội vận hành ít dịch vụ và dễ triển khai theo từng giai đoạn. Đổi lại, phân vùng tải API và tác vụ cần kỷ luật về pool, timeout, backlog, tenant nóng và phiên bản contract. Tách dịch vụ khi có số liệu về tải hay yêu cầu cô lập vận hành. Đã đối chiếu yêu cầu Node và triển khai cùng [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Next.js self-hosting](https://nextjs.org/docs/pages/guides/self-hosting) và [NestJS](https://docs.nestjs.com/first-steps).

## ADR-002 · PostgreSQL dùng chung, khóa theo tenant và RLS

**Quyết định**. Registry nền tảng và private rows trong một database. Mọi liên kết nghiệp vụ chứa tenant ID. Bắt buộc dùng role runtime riêng và RLS trên bảng tenant. Tenant được gắn với giao dịch sau khi xác nhận hostname ở backend. Migration SQL giúp rà soát trực tiếp quyền, index, khóa tổng hợp và RLS. `node-postgres` nhận hàm query đã tham số hoá và hỗ trợ ghim một client cho toàn giao dịch. Xem [thiết kế tenancy](11_MULTI_TENANCY_DESIGN.md) và [chính sách RLS](https://www.postgresql.org/docs/18/ddl-rowsecurity.html).

**Phương án**. Prisma có typed client, tooling schema và ergonomics tốt. Chọn SQL trực tiếp vì role, RLS, transaction-local context và queue locking vẫn cần thiết kế và kiểm thử SQL riêng. Đổi lại cần mapping kiểu dữ liệu và quản lý migration. Database riêng cho mỗi tenant cho phép backup/restore và cách ly vận hành tốt hơn, với chi phí pool, migration, routing và báo cáo cao hơn. Duy trì tenant ID trong API/data model để tương lai chuyển tenant có yêu cầu riêng sang cluster chuyên biệt.

## ADR-003 · Hạ tầng local và định hướng mở rộng

| Công nghệ | Quyết định | Lợi ích và giới hạn |
| --- | --- | --- |
| PostgreSQL | GĐ1 dùng PostgreSQL 18 portable từ dependency dự án | Chạy chính engine thật trên Windows có Node. Không đăng ký service. Giữ lớp SQL và giao thức PG để chuyển sang instance quản lý sau này. |
| Redis và BullMQ | Đánh giá lại ở GĐ3 và GĐ5 theo tải | Queue GĐ1 dùng transaction, lease và `FOR UPDATE SKIP LOCKED` trong Postgres. Redis/BullMQ hữu ích khi cần nhiều worker và lịch nâng cao. Khi tách, dùng transactional outbox và khóa idempotency ở DB. [PostgreSQL locking](https://www.postgresql.org/docs/18/sql-select.html) · [BullMQ idempotency](https://docs.bullmq.io/patterns/idempotent-jobs) |
| pgvector | GĐ3 sau search từ khóa | Bắt đầu exact search theo tenant. Đo recall trước khi bật HNSW và phân vùng index khi cần. Bản PG portable GĐ1 không cần extension. [pgvector](https://github.com/pgvector/pgvector) |
| WebSocket | GĐ3 sau khi chốt handoff realtime | GĐ1 polling theo host và principal. GĐ3 có thể dùng SSE cho status và WebSocket cho chat hai chiều với xác minh scope lúc kết nối, phân phòng và revoke. |
| S3-compatible | GĐ5, có thể thử sandbox GĐ2 | Cấp signed URL sau khi kiểm tra tenant và quyền, giới hạn thời hạn, owner, content type và prefix. GĐ1 dùng fixture media đọc qua API. [S3 presigned upload](https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html) |
| Docker và reverse proxy | GĐ5. GĐ1 chạy loopback | Container hoá API/web/worker và dùng PG volume/managed PG. Edge chấm dứt TLS, giới hạn lưu lượng, kiểm tra SNI/host và loại bỏ forwarded header từ internet. Cần kiểm thử proxy boundary trước khi Live. |
| Vitest và Playwright | GĐ1 | Kiểm thử domain, HTTP và RLS trên Postgres thật. Dùng Edge đang có trên Windows để chạy browser test. [Vitest](https://vitest.dev/guide/) · [Playwright](https://playwright.dev/docs/browsers) |

Máy triển khai có Node.js 24.19.0, npm 11.17.0 và Git 2.51.0. Không có dịch vụ PostgreSQL, Redis hay Docker trong kiểm tra ban đầu. Phiên bản package đã chốt có trong `package-lock.json`. Xem [sơ đồ kiến trúc](diagrams/01_ARCHITECTURE.md).

## ADR-004 · Thương mại cục bộ và nguồn dữ liệu GĐ2

Giữ Modular Monolith và PostgreSQL để khoá variant, giữ hàng, viết snapshot, payment, ledger và outbox trong một giao dịch. Sử dụng idempotency key và worker lease đã có. Cần theo dõi tải các khóa khi tăng số shop. Giữ đủ định danh để có thể phân vùng sau khi đo tải.

Dùng VNPAY mock HMAC-SHA512 và số tiền VND × 100, GHN mock báo phí từ chính sách shop và vận đơn thủ công. Kết quả mock là dữ liệu cục bộ. Điểm nối IPN thực và QueryDr cần thử nghiệm với merchant và credential được duyệt. [VNPAY PAY](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html) · [GHN fee](https://developer.ghn.vn/vi/docs/order/calculate-fee)

Tiếp tục CSS hiện có và component React. Native dialog cho focus/keyboard. Dữ liệu ảnh nhỏ được xác thực, tái mã hóa bằng Sharp và lưu bytea theo tenant. Giới hạn tệp giúp backup/database đơn giản ở môi trường cục bộ. Object storage production giữ nguyên mốc GĐ5. [Sharp constructor](https://sharp.pixelplumbing.com/api-constructor/) · [W3C HTML dialog](https://www.w3.org/WAI/WCAG22/Techniques/html/H102)

## ADR-005 · Checkpoint AI trên PostgreSQL

Mở rộng worker hiện tại với claim theo tenant, lease, bước đã commit, quota reserve/settle và biên nhận outbox. Giữ chung transaction cho side effect nội bộ và kết quả. Provider HTTP chờ ngoài transaction và cập nhật heartbeat có điều kiện. Chi phí hạ tầng tăng chủ yếu ở truy vấn hàng đợi và lưu telemetry. Giới hạn hiện tại phù hợp với bộ thử cô lập. Cần đo độ trễ và tải trước khi mở nhiều worker trên dữ liệu lớn.

Giữ tương thích các tuyến tác vụ và phê duyệt GĐ1–2. Điều phối mới có state machine riêng cho run nhiều bước và approval bất đồng bộ. Hành động bên ngoài trong demo dừng ở ledger mock. [Sơ đồ điều phối](diagrams/10_AI_PHASE_03.md)

## ADR-006 · Retrieval và SSE

Chọn tsvector PostgreSQL với văn bản chuẩn hóa tiếng Việt cho tài liệu. Không cần cài extension pgvector ở môi trường portable. Catalog, trạng thái và tài chính đọc qua miền nghiệp vụ. So sánh recall và độ trễ trước khi bổ sung hybrid/vector.

Chọn SSE có cửa sổ ngắn, kiểm quyền mỗi lượt và polling khi mất kết nối. SSE dễ vận hành qua BFF hiện tại và phù hợp cập nhật một chiều. Có chi phí reconnect và số request, cần benchmark khi tăng kết nối. WebSocket chỉ cân nhắc khi hiện diện và tương tác hai chiều trở thành yêu cầu đã đo. [MDN EventSource](https://developer.mozilla.org/en-US/docs/Web/API/EventSource) · [PostgreSQL text search](https://www.postgresql.org/docs/18/textsearch.html)

## ADR-007 · Adapter HTTP opt-in ở Giai đoạn 3

Mock và OpenAI Responses cùng interface. Native fetch giảm phụ thuộc và cho phép contract test có transport fixture. Quyết định ở Giai đoạn 3 giữ secret reference phía server và chỉ trả trạng thái credential. Phạm vi egress hiện hành chuyển sang ADR-008. [Tài liệu gateway](ai/01_AI_GATEWAY.md)

## ADR-008 · Groq Free Plan và giao dịch giữ suất

Giai đoạn 4 khóa egress ở Groq GPT-OSS 20B và route smoke với dữ liệu tổng hợp cố định. OpenAI Responses được giữ trong Gateway cho kiểm thử hợp đồng. Runtime cục bộ dùng công cụ nghiệp vụ và Mock Provider. Chỉ chủ nền tảng chủ động xác nhận tổ chức, số liệu Console, chính sách dữ liệu và số lượt thử. Một hàng PostgreSQL khóa giữ suất toàn tổ chức nên có thể cạnh tranh khóa khi tăng lưu lượng. Với trần dùng hiện tại, cách này giữ được tính nhất quán giữa nhiều tiến trình mà không bổ sung dịch vụ điều phối. Các tiến trình ATELIER chia sẻ tổ chức Groq dùng cùng DB. [Nghiên cứu Groq](ai-agents/GROQ_INTEGRATION_RESEARCH.md)

## ADR-009 · Agent theo nghiệp vụ và workflow hiện có

Mỗi agent dùng schema, quyền, truy vấn tenant và chứng từ từ domain services. Scheduler và outbox đi qua cùng bảng workflow, checkpoint, phê duyệt và timeline. Các đề xuất sửa dữ liệu nhạy cảm chuyển duyệt hoặc giao cho người xử lý. Tác dụng ngoài hệ thống ở Marketing chỉ ghi chứng từ Facebook mock.

## ADR-010 · Ingress và TLS

Caddy là lựa chọn cho hạ tầng dự kiến. Chứng minh staging trên reverse proxy Node và chứng chỉ OpenSSL cục bộ. API, worker và DB tiếp tục loopback. BFF xác thực ingress secret và chỉ chuyển host đã nhận qua proxy tin cậy. [Phân tích Caddy, Nginx và Traefik](saas/05_TLS_AND_REVERSE_PROXY.md)

## ADR-011 · Phiên bản gói và tách ledger thanh toán

SaaS dùng bảng subscription, kỳ, chứng từ, payment và điều chỉnh riêng. Lưu giá theo điều khoản và usage theo nguồn. PostgreSQL xử lý unique và khóa giao dịch, giữ tiền VND nguyên và đối soát mock có event ID. Entitlement đọc tại API và worker. Quyền hiện hành của shop cũ được giữ khi chưa chỉ định gói. Lưu ảnh WebP trong PostgreSQL cho staging giúp quota và backup cùng transaction, đổi lại cần đánh giá tăng dung lượng và I/O trước pilot. [Billing](saas/12_BILLING_ENGINE.md) · [Lưu trữ](saas/14_MEDIA_STORAGE.md)

## ADR-012 · Phạm vi thử workflow Groq

Giữ đường chạy nghiệp vụ và registry. Bổ sung cổng opt-in dưới launcher pilot fixture, ghim một tenant và một Agent, giữ hạn mức toàn tổ chức, tenant, Agent và lượt có phê duyệt. Hai lượt độc lập đọc công cụ rồi đánh giá số liệu. Provider chỉ nhận projection số và boolean từ dữ liệu tổng hợp. Tách loại FIXTURE khỏi billing và hủy thử nếu quyền hoặc phạm vi đã đổi. Đổi lại, tính năng chỉ chứng minh điều phối ở phạm vi cố định, cần thử Live riêng trước kết luận chất lượng. [Luồng AI](release/04_AI_EXECUTION_AUDIT.md) · [Phạm vi Groq](release/05_GROQ_LIVE_EVALUATION.md)

## ADR-013 · Điều phối tuần tự và kiểm căn cứ

Một worker xử lý cả mock, cổng kiểm căn cứ RC.1 và điều phối dữ liệu mẫu RC.2. Đường RC.2 dùng cùng adapter, ledger và state machine. Worker tạo danh sách công cụ từ nhiệm vụ, tối đa hai lựa chọn đọc rồi chuyển sang lượt JSON Schema riêng. Model chọn gợi ý từ các căn cứ đọc được. Backend dựng dữ kiện giao dịch và kiểm snapshot. Sản phẩm và Marketing cho phép soạn văn bản trong bản nháp. Thiết kế giữ phạm vi egress rõ ràng, với chi phí thêm lượt và giới hạn ngữ cảnh. Cổng tắt mặc định và có kiểm chứng smoke riêng theo credential. [Triển khai](release/RC2_AI_IMPLEMENTATION_REPORT.md)
