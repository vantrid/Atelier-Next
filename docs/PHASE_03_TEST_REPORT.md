# Giai đoạn 3 · Báo cáo kiểm thử

## Baseline và môi trường

Windows, Node.js 24.19.0, npm 11.17.0, PostgreSQL 18.7 portable, Vitest và Edge. Baseline trước thay đổi đạt 20/20 Vitest và 12/12 Playwright. Snapshot Git độc lập giữ nguyên index và trạng thái làm việc. Hai commit trong lịch sử repo mới, log kiểm thử và file text đã được rà soát bằng chữ ký credential, không có mẫu khớp. Kết quả quét chỉ giữ số lượng và tên nhóm.

## Kết quả ngày 04/12/2026

- `npm.cmd test` thành công. Contract và API build bằng TypeScript, web production build thành công. Vitest đạt **37/37**, gồm 20 kiểm thử cũ, 12 ca PostgreSQL Giai đoạn 3 và 5 ca Gateway với transport fixture.
- **19/19 Playwright Edge** đạt, gồm 12 ca cũ và 7 ca Giai đoạn 3. Kiểm thử lưu 19 ảnh bản chạy thực tế và 35 phép đo chiều rộng. Các ca Giai đoạn 3 kiểm lỗi JavaScript không xử lý trên trang chính.
- `npm.cmd run verify:docs` kiểm 76 yêu cầu, 111 đường dẫn và 11 sơ đồ. `npm.cmd audit --audit-level=moderate` ghi nhận 0 lỗ hổng ở lần chạy này.
- Bản nâng cấp PostgreSQL giữ nguyên hàng sản phẩm từ Giai đoạn 2. Kiểm thử đối chiếu RLS, quyền theo tenant và scope của trace hỗ trợ. Các file migration 001–005 khớp nội dung checkpoint.
- Quét kết thúc kiểm 222 tệp text, 196 blob text của hai commit trong repo mới và 18 tệp log. Không có mẫu credential khớp theo bộ chữ ký đã dùng.

[Log trích](ui-ux/evidence/phase-03/test-summary.txt) · [Visual QA](ui-ux/PHASE_03_VISUAL_QA_REPORT.md) · [Kết quả responsive](ui-ux/PHASE_03_RESPONSIVE_REPORT.md)

## Danh mục ca

| Nhóm | Phạm vi |
| --- | --- |
| A3-01–02 | Nâng cấp, ACL bản đang dùng, tenant, đối chiếu giá/tồn hai ngành, hỏi tiếp và idempotency giỏ |
| A3-03–04 | Tồn thấp, worker mất lease, dedupe, thông báo, scheduler và số liệu khớp finance |
| A3-05–07 | Hash, stale, thu hồi, hết hạn, đăng, Facebook mock và handoff hết quota |
| A3-08–12 | Quota đồng thời, quyền bị thu hồi, schema, retry, support grant, prompt/doc và SSE |
| A3-G1–G5 | Hợp đồng OpenAI bằng transport fixture, structured/tool schema, SSE, usage, timeout, hủy, fallback |
| UX3-01–07 | Platform, owner, staff, storefront, responsive, form, trace, lỗi phiên và các luồng UI |

[API/DB](../tests/core/foundation.test.mjs) · [Gateway](../tests/core/ai-gateway.test.mjs) · [Edge](../tests/e2e/phase3.spec.ts)

## Lỗi đã phát hiện trong lần chạy

Truy vấn khóa hàng outbox cần quyền cập nhật dù chỉ đọc nội dung sự kiện. Dispatcher được đổi sang advisory lock theo tenant để quyền outbox chỉ ghi thêm. Fixture Giai đoạn 3 đặt lại hạn mức thử nghiệm cho Mộc Dịu sau ca kiểm hết quota của Giai đoạn 1.

Ảnh ở 390 px phát hiện nút gửi nằm bên dưới vùng nhìn. Bố cục ô nhập và nút gửi được gộp cùng hàng, đồng thời giữ vùng cuộn transcript. UI test kiểm nút thao tác và focus Escape của dialog. Ca kiểm quyền truy cập dùng fetch của Edge vì DNS của Node trên Windows trong môi trường kiểm thử không phân giải hostname `.localhost` của shop.

[Mẫu đánh giá AI](ai/19_AI_EVALUATION.md) · [Báo cáo UI/UX](ui-ux/PHASE_03_UI_UX_REPORT.md)
