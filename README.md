# Atelier AI Commerce Platform

**Cập nhật 13/12/2026** · Nguồn phát triển tiếp từ RC.3 review `ad3a3fe` có migration 019 và 020. Gói RC.3 đã phát hành vẫn ở schema 018. Xem [bàn giao](docs/handover/README.md), [tiến độ chính thức](docs/completion/MASTER_CHECKLIST.csv) và [18 quyết định](docs/handover/DECISIONS.md). Kiểm điều kiện 1.0.0 bằng `node scripts/verify-docs.mjs --release`. Lệnh trả mã khác 0 khi còn việc chưa nghiệm thu.

Nền tảng SaaS đa cửa hàng với storefront, khu vực nhân viên, khu vực chủ shop và quản trị nền tảng. Giai đoạn 4 triển khai tám nhóm Agent dùng công cụ nghiệp vụ, chiến dịch Facebook mock, kiểm soát Groq Free Plan và retention 30 ngày. Nếp Studio và Mộc Dịu dùng dữ liệu fixture. Mặc định AI, VNPAY và GHN chạy mô phỏng cục bộ.

Giai đoạn 5 thêm cung cấp website theo gói, registry domain, billing SaaS, hỗ trợ theo ticket và staging TLS. Phiên bản 0.5.0 dùng schema 016. [Xác minh bản 0.5.0](docs/PHASE_06_BASELINE_VERIFICATION.md)

Phiên bản **0.6.0-rc.3** dùng schema 018. Cụm fixture loopback có Nếp Studio, Mộc Dịu và Bếp An. Groq egress mặc định tắt. Mỗi môi trường có cổng nghiệm thu riêng. [Nghiệm thu RC.3](docs/completion/18_FINAL_ACCEPTANCE_REPORT.md) · [Ghi chú phát hành](docs/completion/RELEASE_NOTES_RC3.md) · [Nghiệm thu RC.2](docs/release/RC2_ACCEPTANCE_REPORT.md)

## Khởi chạy trên Windows

Yêu cầu Node.js 24 x64, npm 11 và một terminal ở thư mục dự án. Microsoft Edge có sẵn được dùng cho bài kiểm Playwright. PostgreSQL 18 chạy bằng binary trong dependency của dự án và chỉ lắng nghe loopback. Lần khởi động đầu tạo database, chạy migration và seed. Không cần Docker, Redis, PostgreSQL cài toàn máy hay API key.

```powershell
cd D:\Atelier-Next
npm.cmd ci
$env:ATELIER_AI_EGRESS = 'disabled'
npm.cmd run dev
```

| Khu vực | Địa chỉ | Tài khoản trong file local |
| --- | --- | --- |
| Quản trị nền tảng | [atelier.localhost:3000/admin](http://atelier.localhost:3000/admin) | `admin` |
| Storefront thời trang | [nep.localhost:3000](http://nep.localhost:3000/) | Khách vãng lai hoặc `nepcustomer` |
| Storefront mỹ phẩm | [moc.localhost:3000](http://moc.localhost:3000/) | Khách vãng lai hoặc `moccustomer` |
| Chủ shop | `/owner` ở host shop | `nepowner`, `mocowner` |
| Nhân viên | `/staff` ở host shop | `nepstaff`, `mocstaff` |

Xem email và mật khẩu ngẫu nhiên trong `.atelier/dev/demo-accounts.json` sau khi launcher sẵn sàng. File nằm trong thư mục riêng của workspace, được Git bỏ qua và giữ giữa các lần chạy. Quản trị có thể tạo shop ngành bất kỳ trong danh sách ngành và đặt thông tin khởi tạo cho owner. Người dùng có thể đăng ký tài khoản khách tại host shop.

### Cung cấp website và thử thuê bao

1. Đăng nhập quản trị, mở **Website → Tạo website SaaS**. Chọn một trong ba template, nhập brand và owner, chọn gói và quota. Mẫu đồ gia dụng tạo sẵn danh mục thông số.
2. Sau khi xác nhận, gửi riêng liên kết thiết lập mật khẩu cho chủ shop. Liên kết có hạn 24 giờ và dùng một lần. Mở **Tên miền** nếu có TXT cần xác minh.
3. Mở **Thuê bao** để lên lịch đổi gói hoặc gia hạn. Mở **Chứng từ và đối soát** để lập chứng từ nội bộ cho kỳ. Chủ shop dùng **Dịch vụ nền tảng** để xem CSV và tạo thanh toán mock. Quản trị xác nhận kết quả tại chứng từ.
4. Chủ shop tạo yêu cầu hỗ trợ trong **Dịch vụ nền tảng**. Quản trị mở **Hỗ trợ dịch vụ**, tiếp nhận, trả lời và đóng yêu cầu.

### Staging HTTPS và backup

```powershell
npm.cmd run build
npm.cmd run staging
```

Staging dùng DB, tài khoản và chứng chỉ riêng. Qua trust anchor của chứng chỉ fixture được in khi chạy, kiểm tại `https://atelier.localhost:3443/admin`. `npm.cmd run staging:smoke` tự kiểm trên một cụm staging cô lập và đóng cụm sau khi chạy. Khóa backup nhập cục bộ bằng giá trị ngẫu nhiên 32 byte base64url, tách khỏi tệp. `npm.cmd run db:backup -- .atelier/backups/sample.atbackup` nhận `ATELIER_MIGRATION_URL` và `ATELIER_BACKUP_KEY` trong môi trường máy chủ. Tạo thư mục backups dưới .atelier trước khi chạy. [Triển khai](docs/saas/17_DEPLOYMENT_GUIDE.md) · [Sao lưu và phục hồi](docs/saas/16_BACKUP_RESTORE.md) · [Kiểm release](docs/saas/18_CI_CD.md)

Dừng phiên foreground bằng `Ctrl+C`. API và worker được biên dịch trước khi chạy. Sau khi sửa backend hoặc contract, dừng rồi chạy lại `npm.cmd run dev`. Frontend có hot reload. Cổng mặc định web 3000, API 4310, DB 55432. Dùng [.env.example](.env.example) nếu cần đổi cổng. Kiểm tra sẵn sàng qua `http://127.0.0.1:3000/healthz`. Host trình duyệt nên đúng bảng trên để giữ phạm vi cookie và branding.

Đợi terminal in URL rồi kiểm tra `/healthz`. Trên Windows, launcher kiểm tra chủ sở hữu và ACL của `.atelier` trước khi PostgreSQL khởi động. Khi báo lỗi ACL, dùng thông tin bước kiểm tra, mã Windows và thời gian chờ trong terminal để xác định sự cố. [Kiểm định khởi động Windows](docs/release/RC2_WINDOWS_STARTUP_FIX.md)

### Diễn tập ba cửa hàng

Chạy npm.cmd run pilot để tạo cụm dữ liệu tổng hợp trên loopback, cổng web 3600. Quản trị tại atelier.localhost:3600/admin và ba website tại nep.localhost:3600, moc.localhost:3600 và bep.localhost:3600. Tài khoản riêng của cụm này nằm dưới .atelier/pilot. [Hướng dẫn cho các vai trò](docs/FINAL_SCREEN_INVENTORY.md) · [UAT](docs/release/18_UAT_PLAN.md)

## Build và kiểm thử

```powershell
npm.cmd run build
npm.cmd run start
```

Chạy kiểm thử từ terminal riêng. Bộ test tạo database, tài khoản và dịch vụ riêng trong `.atelier/test-*`, sau đó đóng và dọn các bản riêng này.

```powershell
npm.cmd test
npm.cmd run verify:docs
npm.cmd audit --audit-level=moderate
```

`npm.cmd run test:core` kiểm RLS, API, queue và workflow. `npm.cmd run test:e2e` dùng bản build đã tạo để chạy Edge. Có thể đặt `ATELIER_E2E_BROWSER=chrome` nếu đã cài Google Chrome. Cổng e2e mặc định web 4081, API 4481, DB 55481. Các biến `ATELIER_E2E_WEB_PORT`, `ATELIER_E2E_API_PORT`, `ATELIER_E2E_DB_PORT` cho phép đổi cổng của lần chạy đó.

## Luồng thử chức năng chính

1. Dùng tài khoản admin để xem hai shop seed. Tạo shop ngành đồ gia dụng, sau đó mở URL theo mã cửa hàng.
2. Đăng nhập bằng owner trên một shop. Đổi màu, logo chữ hoặc bố cục trong **Thương hiệu**. Tạo danh mục, tạo bản nháp hoặc dùng bản nháp seed.
3. Chọn **Đề nghị đăng**. Mở **Duyệt nội dung** để xem snapshot. Nhập lý do và chọn **Duyệt và đăng**. Sản phẩm vừa duyệt xuất hiện ở storefront. Sửa bản nháp sau khi tạo yêu cầu sẽ biến yêu cầu cũ thành bản đã lỗi thời.
4. Đăng nhập khách. Tìm `linen` ở Nếp Studio hoặc `tinh chất` ở Mộc Dịu. Kết quả công cụ lấy trực tiếp từ catalog của shop. Gửi yêu cầu nhân viên hoặc thử một từ khóa không khớp rồi kiểm tra **Hộp việc** ở khu vực nhân viên.
5. Thay quota tháng của một shop thành 0 trên dashboard nền tảng để thử chuyển giao khi cạn quota. Khôi phục quota thử nghiệm sau khi kiểm tra.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `apps/web` | Next.js App Router, storefront, portal, dashboard và BFF quản lý cookie. |
| `apps/api` | NestJS, xác thực, catalog, quản trị, RBAC, AI tool, approval và worker. |
| `packages/contracts` | TypeScript và schema dùng chung. |
| `db/migrations` | SQL tuần tự, RLS, khóa tenant, approval, queue và usage. |
| `scripts` | Launcher, migration, fixture và kiểm tra tài liệu. |
| `tests/core`, `tests/e2e` | Kiểm thử PostgreSQL/NestJS và kiểm thử trình duyệt. |
| `assets/demo-media` | Hình minh họa WebP được phục vụ qua route theo shop. |
| `docs` | Hồ sơ thiết kế, sơ đồ, ADR, lộ trình, ma trận và nhật ký. |

Migrator và runtime dùng hai danh tính khác nhau. `npm.cmd run db:migrate` dùng `ATELIER_MIGRATION_URL` của role có quyền DDL và thực hiện backfill trên bảng bật RLS. Role ứng dụng `atelier_app` cần LOGIN, NOSUPERUSER, NOBYPASSRLS, NOCREATEDB, NOCREATEROLE và tách khỏi role sở hữu bảng. Dữ liệu cục bộ mặc định ở `.atelier/dev/pgdata`. Tạo bản sao qua công cụ backup PostgreSQL bên ngoài tiến trình ghi. Production deployment, backup/restore drill và TLS thuộc GĐ5–6.

## Phạm vi và bàn giao

Giai đoạn 2 dùng PostgreSQL chung với RLS. Migration `003` chuyển sản phẩm GĐ1 thành SKU mặc định và mở quản lý biến thể, kho, nhập hàng, ảnh. Migration `004` thêm quy trình mua hàng và hậu mãi. Migration `005` lưu snapshot hoàn phí giao. Giữ các migration GĐ1 đã áp dụng. Runtime local hiện có được nâng cấp khi launcher chạy.

### Chạy thử thương mại

1. Đăng nhập khách ở mỗi shop. Mở **Sản phẩm**, chọn SKU còn hàng, thêm giỏ, thêm địa chỉ rồi chọn giao và thanh toán. Đọc báo giá trước khi xác nhận.
2. Đơn COD đi vào **Đơn hàng** của shop. Dùng tài khoản owner hoặc staff có quyền tương ứng để xác nhận, chuẩn bị, đóng gói, bàn giao, giao thành công và ghi đối soát.
3. Với VNPAY mock, mở **Thanh toán mô phỏng** trên chi tiết đơn và chọn kết quả. Backend xử lý IPN nội bộ đã ký. GHN mock sinh mã giao thử. Phương thức và phí có thể cấu hình riêng tại **Tích hợp**.
4. Ở **Nhà cung cấp** và **Nhập hàng**, tạo đơn rồi lập phiếu nhận. Hàng đạt vào tồn, hàng lỗi lưu trên chứng từ. Kiểm **Kho hàng** để xem sổ biến động.
5. Khách có thể yêu cầu đổi trả từ đơn đã giao. Nhân viên duyệt và kiểm nhận. Người có quyền hoàn ghi số tiền và chứng từ. **Tài chính và báo cáo** phân biệt giá trị đơn, doanh thu, khoản thu, đối soát, tiền hoàn và chi phí.

### Chạy thử điều phối AI

1. Chủ shop mở **Điều phối AI → Tri thức**, tạo tài liệu văn bản và xác nhận bản công khai. Khách đăng nhập trên cùng shop, mở **Trò chuyện AI**, tạo hội thoại rồi hỏi tên sản phẩm và hỏi tiếp giá hoặc tồn.
2. Trong **Điều phối AI → Tổng quan**, bật đề xuất tồn thấp. Dùng **Kho hàng** để đưa SKU qua ngưỡng trong dữ liệu thử. Kết quả xuất hiện ở **Quy trình** và **Thông báo AI**.
3. Trong **Lịch tự động**, đặt giờ và múi giờ cho báo cáo nội bộ. Có thể chạy ngay bằng **Quy trình → Tạo công việc AI → Tổng hợp kinh doanh**.
4. Tạo công việc đăng sản phẩm từ một bản nháp hoặc tạo bài Facebook từ sản phẩm công khai. Đọc nội dung trong **Phê duyệt AI** rồi quyết định. Worker kiểm hash và nguồn trước khi ghi kết quả.
5. Trong chat, chọn **Chuyển nhân viên**. Nhân viên có HANDOFF vào **Điều phối AI → Hộp thư AI**, tiếp nhận và trả lời. Chủ shop có thể mở **Hỗ trợ kỹ thuật** để chia sẻ trace trong một giờ.
6. Quản trị nền tảng vào **Trung tâm AI** để kiểm provider, model, giới hạn shop, mức sử dụng, workflow và nhật ký. Chức năng kiểm kết nối trên model mặc định dùng Mock Provider.

Migration 006–009 thêm dữ liệu AI và mở rộng quota chung. Migration 010–012 thêm Groq Free Plan, dữ liệu Agent và retention. Adapter OpenAI Responses được giữ để kiểm hợp đồng. Cấu hình hiện hành tắt egress theo mặc định, chỉ mở smoke Groq khi đủ điều kiện. Bộ kiểm thử dùng transport fixture, mock và PostgreSQL cô lập. [Điều kiện Live](docs/ai-agents/16_LIVE_PROVIDER_SETUP.md)

### Chạy thử Giai đoạn 4

1. Mở **Trung tâm AI → Groq Free Plan** trên host quản trị để xem model và giới hạn. Mặc định nút kiểm tra Live bị khóa.
2. Dùng tài khoản khách ở hai shop. Hỏi “Áo linen Nắng dưới 700.000 đồng” hoặc “Tinh chất Hổ Phách dưới 500k”. Từ chat, chọn SKU, cập nhật giỏ và mở checkout.
3. Dùng tài khoản owner. Vào **Điều phối AI → Sản phẩm AI**, bật tự động hóa nhận hàng, kiểm một phiếu nhận SKU nháp đã có trong catalog rồi duyệt đúng bản.
4. Vào **Marketing**, đặt Page mock, tạo chiến dịch và thời điểm rồi duyệt. **Vận hành AI** có kiểm đơn/tồn và đề xuất nhập. **Trợ lý chủ shop** có tổng hợp theo câu hỏi và so sánh kỳ.
5. Chọn **Hộp thư AI** bằng tài khoản nhân viên để nhận hội thoại đã chuyển giao. Dùng mục **Hồ sơ** của khách để thử consent và opt-out.

[Nghiệm thu Giai đoạn 4](docs/PHASE_04_ACCEPTANCE_REPORT.md) · [Các giới hạn](docs/PHASE_04_REMAINING_ISSUES.md) · [Bộ Agent](docs/ai-agents/00_AGENT_SYSTEM_OVERVIEW.md)

### Chụp minh chứng Giai đoạn 4

    npm.cmd run build
    $env:ATELIER_RECORD_AGENT_QA='1'
    npm.cmd run test:e2e

Ảnh nằm dưới `docs/ui-ux/screenshots/phase-04`. Số đo nằm dưới `docs/ui-ux/evidence/phase-04`. Tài khoản test được tạo trong cụm kiểm thử, với egress tắt. [Danh sách ảnh](docs/ui-ux/PHASE_04_VISUAL_QA_REPORT.md)

### Chụp minh chứng Giai đoạn 3

    npm.cmd run build
    $env:ATELIER_RECORD_AI_QA='1'
    npm.cmd run test:e2e

Ảnh lưu ở docs/ui-ux/screenshots/phase-03. Số liệu lưu ở docs/ui-ux/evidence/phase-03. Xem [hồ sơ AI](docs/ai/00_AI_SYSTEM_OVERVIEW.md), [nghiệm thu Giai đoạn 3](docs/PHASE_03_ACCEPTANCE_REPORT.md) và [Visual QA](docs/ui-ux/PHASE_03_VISUAL_QA_REPORT.md).

### Chụp lại minh chứng Giai đoạn 2

```powershell
npm.cmd run build
$env:ATELIER_RECORD_QA='1'
npm.cmd run test:e2e
```

Ảnh và số liệu được lưu trong `docs/ui-ux/screenshots` và `docs/ui-ux/evidence`. Bộ test dùng tài khoản và PostgreSQL cô lập. Các môi trường merchant Sandbox và dịch vụ thật cần cấu hình và phê duyệt riêng.

- [Hồ sơ thiết kế](docs/00_PRODUCT_VISION.md)
- [Kiến trúc và ADR](docs/09_SYSTEM_ARCHITECTURE.md)
- [Ma trận truy vết](docs/19_REQUIREMENTS_TRACEABILITY.csv)
- [Nhật ký và kết quả kiểm thử](docs/DEVELOPMENT_LOG.md)
- [Kế hoạch Giai đoạn 2 đến 6](docs/16_DEVELOPMENT_ROADMAP.md)
- [Các quyết định cần xác nhận](docs/18_OPEN_QUESTIONS.md)
- [Báo cáo triển khai Giai đoạn 2](docs/PHASE_02_IMPLEMENTATION_REPORT.md)
- [Kiểm thử và nghiệm thu Giai đoạn 2](docs/PHASE_02_ACCEPTANCE_REPORT.md)
- [Hồ sơ UI/UX](docs/ui-ux/00_UI_UX_OVERVIEW.md)
