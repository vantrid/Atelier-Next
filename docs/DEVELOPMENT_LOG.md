# Nhật ký phát triển

## 03–04/12/2026 · Giai đoạn 0 và Giai đoạn 1

- Kiểm tra workspace trống, Node 24.19.0, npm 11.17.0, Git 2.51.0, Edge đã có. Chọn monorepo, PostgreSQL 18.7 portable, schema dùng chung có RLS, SQL migration và worker bền vững. Git mới dùng nhánh `main`, chưa cấu hình remote.
- Thiết kế 30 nhóm nghiệp vụ, quyền theo vai trò, backend tool execution, ba mức chính sách, hai luồng tiền và tiêu chí nghiệm thu GĐ2–6.
- Migration `001_core.sql` tạo registry và miền dữ liệu shop. Migration `002_ai.sql` tạo hàng đợi, approval, handoff, audit và usage. Tách tài khoản runtime, phiên host-only, fixture cho thời trang và mỹ phẩm.
- Xây bốn khu vực tiếng Việt và các luồng tạo shop, sửa brand, cấp quyền staff, danh mục, nháp, tìm AI, duyệt nội dung và handoff.
- Sửa lựa chọn module backend thành ESM theo NestJS 12. Trên Windows chuyển khởi động và dừng cụm portable sang `pg_ctl` trong dependency để đóng PostgreSQL theo chế độ fast shutdown. Bổ sung kiểm tra ACL thư mục local và xác minh role runtime khi tiến trình bắt đầu.
- Lần kiểm thử API/DB đầu đạt 13/13. Lần Playwright đầu đạt 4/5, ca admin trùng bộ chọn truy vấn giữa ô tên shop và nút cấu hình. Đã sửa bộ chọn theo tên cửa hàng.
- Điều chỉnh ca admin mở domain mới qua Edge vì Node có thể phân giải một số tên `.localhost` thành IPv6 trên Windows, trong khi launcher bind loopback IPv4. Ca trình duyệt kiểm tra cả website sau khi tạo và phản hồi 404 sau khi tạm dừng.

## Kết quả bàn giao

| Kiểm tra | Kết quả trên Windows |
| --- | --- |
| Cài từ lockfile và build | `npm.cmd ci` thành công. TypeScript contracts, API và bản build tối ưu của Next.js hoàn tất. |
| Vitest và PostgreSQL | 13/13. Hai migration áp dụng trên PostgreSQL 18.7 thật. Chạy lại không có migration mới. Runtime có 12 bảng FORCE RLS, kịch bản scope rỗng, chéo shop và khóa ngoại. |
| Playwright và Microsoft Edge | 5/5. Hai storefront desktop/mobile, provisioning, duyệt nháp, handoff, cookie và origin. |
| Chạy development | Health và ba hostname mặc định trả 200, media WebP đúng shop. Đo được khoảng 32 giây cho readiness. Fast shutdown của PostgreSQL thành công. |
| Tài liệu và dependency | 45 mã, 30 nhóm nghiệp vụ, 43 đường dẫn và 6 sơ đồ kiểm được. `npm audit` trả 0 cảnh báo trong registry tại thời điểm chạy. |

AI hoạt động ở chế độ mock. Thanh toán, thương mại, nhà cung cấp AI, production DNS/TLS và billing nằm trong các mốc tiếp theo. [Lộ trình](16_DEVELOPMENT_ROADMAP.md)

## Tài sản minh họa

Ảnh được tạo bằng ImageGen tích hợp. Hai contact sheet được tách và đóng gói WebP ở [assets/demo-media](../assets/demo-media/).

- Brief Nếp Studio. Ảnh editorial người mẫu Việt Nam mặc áo linen sáng trước sân trát vôi và lá ôliu, cùng ba ảnh sản phẩm áo linen gấp, quần linen ôliu và túi canvas kem. Lưới 2×2, ánh nắng mềm, chất liệu tự nhiên, không chữ và không logo.
- Brief Mộc Dịu. Ảnh tĩnh vật bộ serum, kem và gel làm sạch trên bục đất nung, cùng ba ảnh sản phẩm riêng. Lưới 2×2, bối cảnh tường đất tông hồng đào và ánh nắng chiều, không chữ và không logo.

<details>
<summary>Hai prompt ImageGen đã dùng</summary>

**Nếp Studio**

> Use case: photorealistic-natural and product-mockup. Create one realistic ecommerce photography contact sheet for Nếp Studio, a fictional Vietnamese linen fashion brand. Strict 2 by 2 grid of four equal photos, flush together with absolutely no gaps or borders, in a 1536 by 1024 landscape image. Each quadrant is independent and will be cropped exactly at the center lines. Top left: editorial waist-up portrait of an adult Vietnamese woman with dark shoulder-length hair wearing a loose ivory linen button-down, seated in afternoon sun near olive tree foliage and pale limewashed wall, subject framed slightly right, evocative quiet fashion magazine photography, warm shade and sun. Top right: folded oatmeal linen button-up with buttons and collar clearly visible, natural cotton backdrop. Bottom left: tailored dark olive wide-leg trousers laid diagonally on limestone, simple slightly elevated overhead product photo. Bottom right: clean natural ivory canvas tote with two handles on a low travertine block, visually clear silhouette. All quadrants focus around their quadrant center, muted olive and parchment tones, editorial natural lighting, fine texture, premium restrained art direction. No text, no watermarks, no printed logos, no UI or labels.

**Mộc Dịu**

> Use case: product-mockup. Create one photorealistic ecommerce photography contact sheet for Mộc Dịu, a fictional Vietnamese skincare brand. Strict 2 by 2 grid of four equal photos, flush together with absolutely no gaps or borders, in a 1536 by 1024 landscape image. Each quadrant is independent and will be cropped exactly at the center lines. Top left: premium group of three skincare packages, low rose clay cream jar, translucent apricot dropper serum, tall neutral cream cleanser tube on honed terracotta blocks at different heights, sculptural warm afternoon light, tactile apricot stucco, tasteful minimalist still life. Top right: isolated translucent apricot glass serum dropper on matte pink terracotta pedestal. Bottom left: distinct rose clay moisturizer jar and a simple neat white cream swatch on warm salmon backdrop. Bottom right: isolated ecru unprinted cleanser tube resting on smooth warm beige river stone, soft terracotta backdrop. Center each composition within its own quadrant. Subtle soft shadows, pink and clay tones, precise realistic materials. No lettering, no labels, no logos, no watermarks, no UI.

</details>

## 04/12/2026 · Giai đoạn 2

- Tạo checkpoint riêng `refs/atelier-backups/phase2-20261203-235446`, archive có checksum. Baseline chạy 13 Vitest và 5 Playwright Edge đạt.
- Nghiên cứu UX từ tài liệu công khai của các nền tảng tham khảo, giữ CSS và tách màu điều hướng theo vai trò.
- Triển khai SKU, sổ kho, tải ảnh có kiểm định, mua hàng, giữ tồn, đơn, thanh toán, vận chuyển, đổi trả, hội thoại và báo cáo trên PostgreSQL.
- Nâng cấp trên DB test GĐ1. Sửa tên constraint tự sinh ở migration bằng tra cứu catalog schema. Sửa mapping cột merchant và đường tra cứu checkout.
- Rà soát ảnh Edge để phân biệt trạng thái đơn với trạng thái vận đơn và đưa nút xác nhận xuống sau tổng thanh toán trên mobile. Sửa locator dialog và ca kiểm thao tác tương ứng.
- Sửa hẹp bảng quản trị trong khung mobile, đọc lịch sử dạng thẻ, thêm tổng quan tài chính theo kỳ và bản nháp banner có preview. Đổi kiểm tra `.localhost` qua trình duyệt hoặc HTTP loopback tùy ca kiểm.
- Build production thành công. Lần chạy cuối đạt 20/20 Vitest và 12/12 Playwright Edge. Đã rà soát 38 ảnh, 35 phép đo chiều rộng và hai mẫu hiệu suất cục bộ. `npm audit` ghi nhận 0 lỗ hổng ở phiên chạy đó. [Bằng chứng](PHASE_02_TEST_REPORT.md)
- Tài liệu nghiệm thu, phạm vi tích hợp cục bộ và danh mục ảnh nằm trong [báo cáo GĐ2](PHASE_02_IMPLEMENTATION_REPORT.md).

## 04/12/2026 · Giai đoạn 3

- Giữ snapshot độc lập tại ref `refs/atelier-backups/phase3-20261204-115031`. Chạy lại 20 Vitest và 12 Playwright Edge trước thay đổi. Rà chữ ký credential theo lịch sử Git và log trong repo mới.
- Dùng PostgreSQL Queue và worker hiện có. Bổ sung migration 006–009 cho Gateway, tri thức, hội thoại, workflow, phê duyệt, usage và grant hỗ trợ. Đối chiếu migration 001–005 với checkpoint và nâng cấp dữ liệu từ snapshot GĐ2 trong PostgreSQL kiểm thử.
- Dùng Mock Provider mặc định. Adapter OpenAI Responses có fixture transport và cổng cho phép egress dữ liệu tổng hợp. Kho tri thức dùng chỉ mục từ khóa. SSE kiểm scope theo cửa sổ ngắn và chuyển sang polling ở lỗi kết nối.
- Sửa dispatcher dùng khóa giao dịch theo tenant để outbox giữ quyền chỉ ghi thêm. Tách quota fixture của ca GĐ1 và GĐ3. Vòng kiểm Edge xác nhận khôi phục SSE, hạn chế tràn chiều rộng và thao tác trong chat mobile.
- Rà soát ảnh thấy nút gửi chat ở dưới mép màn hình. Đưa nút gửi sát ô nhập và gọn thông báo đã gửi. Playwright kiểm các nút chat và khôi phục focus trên mobile. Đổi ca kiểm quyền về fetch trong Edge để dùng đúng trình phân giải hostname local.
- Lần chạy nghiệm thu build thành công, đạt 37/37 Vitest và 19/19 Playwright Edge. Rà soát 19 ảnh, 35 phép đo responsive và ba mẫu thời gian tương tác. Ma trận có 76 yêu cầu truy vết. [Minh chứng](ui-ux/evidence/phase-03/test-summary.txt) · [Visual QA](ui-ux/PHASE_03_VISUAL_QA_REPORT.md)
- [Triển khai](PHASE_03_IMPLEMENTATION_REPORT.md) · [Kiểm thử và lỗi đã sửa](PHASE_03_TEST_REPORT.md) · [Nghiệm thu](PHASE_03_ACCEPTANCE_REPORT.md) · [Các quyết định cần xác nhận](18_OPEN_QUESTIONS.md)


## 04/12/2026 · Giai đoạn 4

- Checkpoint `a6f7b0a` và ZIP kiểm SHA-256. Baseline 37/37 Vitest, 19/19 Playwright Edge.
- 4A triển khai Groq transport, limiter, chính sách 0 VNĐ, tư vấn ngân sách và UI Platform. Lần kiểm 49 core đạt. Sửa việc chuyển delta SSE và khôi phục giá trị tồn test trước ca tư vấn.
- 4B triển khai nhận hàng, intake, consent và lịch Facebook mock. Lần kiểm 51 core đạt. Cắt payload workflow trước khi chuyển vào schema tool nghiêm ngặt.
- 4C triển khai sự kiện, vận hành, nguồn cung, so sánh kỳ và trợ lý. Phát hiện và bổ sung constraint cho ShipmentFailed bằng migration mới để giữ hồi quy giao nhận.
- 4D thêm retention 30 ngày, bộ 128 tình huống, UI QA bốn vai trò và báo cáo nghiệm thu. [Kết quả](PHASE_04_TEST_REPORT.md)
- Bản bàn giao build thành công, đạt 56/56 Vitest và 24/24 Playwright Edge. Rà soát 13 ảnh, đo 35 trường hợp responsive và ghi 80 ms khi mở mục Groq trên Edge cục bộ. Ma trận truy vết gồm 100 yêu cầu. Groq Live chờ xác nhận tài khoản và dữ liệu. [Minh chứng](ui-ux/evidence/phase-04/test-summary.txt) · [Nghiệm thu](PHASE_04_ACCEPTANCE_REPORT.md)

## Giai đoạn 5

- Tạo checkpoint `9cd300b` bằng index riêng. Baseline kiểm lại 56/56 Vitest và 24/24 Edge.
- 5A thêm wizard, ba mẫu, invite có TTL, domain registry và rollback khi host trùng. Kiểm fixture hai yêu cầu đồng thời.
- 5B thêm version gói, kỳ, entitlement, metering và billing mock. Sửa fixture kiểm cap staff theo số tài khoản đã tạo ở các ca trước, và truy vấn tiền hàng dùng khóa đúng.
- 5C thêm ingress TLS loopback, backup mã hóa, khôi phục, cổng production và Support Desk. Sửa parse kiểu name[] trong restore và chạy lại với schema cố định sau khi cổng checksum chặn lệch migration.
- 5D bổ sung intake từ NCC, UI bốn vai trò, hồ sơ và truy vết. Edge lần đầu sai locator ở native select và dùng lại phiên owner khi chuyển vai trò. Ca mới dùng combobox có tên và phiên staff riêng. [Kiểm thử](PHASE_05_TEST_REPORT.md) · [Nghiệm thu](PHASE_05_ACCEPTANCE_REPORT.md)
- Chốt version 0.5.0 sau khi sửa làm mới công nợ và chụp lại chứng từ đã đối soát. `npm.cmd test` build thành công với 66/66 Vitest và 27/27 Edge. Kiểm 12 ảnh, 49 viewport và 145 yêu cầu truy vết trong tổng số 30 nhóm. TLS smoke và restore drill đạt trên cụm loopback. [Kết quả chạy](ui-ux/evidence/phase-05/test-summary.txt)

## 05/12/2026 · Giai đoạn 6

- 6A lưu checkpoint `8db05c7` bằng Git index riêng. SHA người dùng báo khớp bản trước Giai đoạn 5 từ checkpoint `9cd300b`. Đối chiếu 458 tệp của bản 0.5.0 với tree phát hành và working tree. Bản 0.5.0 giải nén độc lập đạt lại 66/66 Vitest và 27/27 Edge. Đóng gói lại với manifest, rồi build từ ZIP mới. [Xác minh](PHASE_06_BASELINE_VERIFICATION.md)
- 6B kiểm định 20 yêu cầu sản phẩm, 204 tuyến API và mã nguồn bốn khu vực. Migration 017 tách media hỗ trợ. Hợp nhất route danh sách media, kiểm quyền gói khi thao tác giỏ từ hội thoại và kiểm cách ly trên ba tenant. [Kiểm định nghiệp vụ](release/02_FUNCTIONAL_AUDIT.md) · [Truy vết](release/22_FINAL_TRACEABILITY.csv)
- 6C nối Groq qua Orchestrator, một công cụ đọc và quyết định có schema. Kiểm giới hạn, quyền và phê duyệt ở backend. Tám Agent đi qua 16 lượt transport fixture. Chạy 14 ca phân loại trong tập 128 tình huống. Egress mặc định tắt, Groq Live đang chờ phê duyệt. [Kết quả AI](release/05_GROQ_LIVE_EVALUATION.md)
- 6D thêm contract VNPAY và GHN, kiểm thanh toán SaaS độc lập và giữ Facebook Mock. Kiểm VNPAY, GHN chính thức chờ credential Sandbox. [Tích hợp](release/06_INTEGRATION_READINESS.md)
- 6E kiểm TLS loopback, khôi phục DB/media, quyền runtime và ngày diễn tập. Đo tải đến 50 người dùng đồng thời trong fixture. Thêm trang báo cáo điều kiện phát hành đọc bằng chứng quan sát và ghi rõ việc còn chờ. [Kiểm tải](release/10_LOAD_TEST_REPORT.md) · [Khôi phục](release/16_BACKUP_DISASTER_RECOVERY.md)
- 6F chuẩn bị cụm local ba shop, ảnh mẫu Bếp An, kịch bản UAT và kế hoạch pilot cho một cửa hàng. UAT có người dùng và pilot thực tế đang chờ. [UAT](release/18_UAT_PLAN.md) · [Pilot](release/19_PILOT_PLAN.md)
- 6G build RC và kiểm hồi quy 72/72 Vitest, 30/30 Edge. Rà ảnh bốn khu vực. Bổ sung điểm đợi dữ liệu cho ảnh giỏ, tài chính và ngữ cảnh chuyển giao. Hồ sơ cuối có kết quả, hướng dẫn theo vai trò và điều kiện nghiệm thu cho từng môi trường. [Kiểm định](FINAL_TEST_REPORT.md) · [Nghiệm thu](FINAL_ACCEPTANCE_REPORT.md)

## 07/12/2026 · Release candidate 2

- Xác minh SHA-256, manifest, schema 017 và cây nguồn RC.1. Giữ checkpoint `fc647ff` bằng index riêng. Build, 72 Vitest, 30 Edge và smoke TLS chạy lại từ ZIP RC.1. [Kiểm định baseline](release/RC2_AI_RUNTIME_AUDIT.md)
- Thêm migration 018 và Runtime đọc theo tool cho tám Agent. Giữ đường kiểm căn cứ RC.1. Tách mẫu đã duyệt, kiểm nguồn, phê duyệt Groq theo credential và ledger fixture. [Kiến trúc](release/RC2_AI_IMPLEMENTATION_REPORT.md)
- Bài kiểm đầu chạm hai bộ giới hạn phút vì fixture dồn nhiều Agent. Mỗi nhóm thử được tách cửa sổ giả lập, giữ kiểm 429 và trần lượt. Sửa trạng thái thu hồi Agent bị rollback trong bước dự trữ. Chuẩn hóa báo cáo thời gian Groq và fixture số liệu. [Kiểm thử](release/RC2_TEST_REPORT.md)
- Thêm bộ chạy theo ID, ấn định nguồn mock và transport fixture trên giao diện và kiểm bảy viewport. Egress mặc định tắt. [Đánh giá](release/RC2_AI_EVALUATION_REPORT.md) · [Điều kiện Groq thật](release/RC2_AI_LIVE_SETUP.md)
