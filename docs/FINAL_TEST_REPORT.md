# Kết quả kiểm định ATELIER 0.6.0-rc.1

Kiểm trên Windows với Node.js 24.19.0, npm 11.17.0, PostgreSQL portable 18.7 và Microsoft Edge. Cụm local và TLS chỉ lắng nghe loopback. Dữ liệu trong các bài kiểm là fixture. Backend, database, worker và luồng duyệt được chạy. Groq Live có 0 lượt yêu cầu.

| Phép kiểm | Kết quả quan sát | Bằng chứng |
| --- | --- | --- |
| Baseline 0.5.0 | Build từ lockfile. 66/66 Vitest, 27/27 Playwright Edge, schema 001–016, TLS staging đạt. | [Xác minh baseline](PHASE_06_BASELINE_VERIFICATION.md) |
| RC và migration | Build contracts, NestJS API và Next.js. Migration 001–016 giữ nguyên checksum. Kiểm nâng cấp 016 → 017, áp dụng lại và giữ dữ liệu. | [Schema](FINAL_DATABASE_DESIGN.md) · [Bài kiểm](../tests/core/phase6.test.mjs) |
| Hồi quy RC | 7 tệp Vitest, 72/72 ca. Playwright Edge 30/30. Bao gồm thanh toán, đối soát, warehouse, billing, session, queue, approval và retention. | [Kết quả dòng lệnh](ui-ux/evidence/phase-06/test-summary.txt) · [Bài kiểm trình duyệt](../tests/e2e/phase6.spec.ts) |
| Cách ly dữ liệu | Ba tenant và bốn vai trò. Kiểm session, RLS, quyền owner/staff/admin, truy cập media, file hỗ trợ và giới hạn theo gói. | [Bằng chứng theo vai trò](ui-ux/evidence/phase-06/three-tenant-controls.json) · [Phạm vi bảo mật](release/07_SECURITY_AUDIT.md) |
| VNPAY và GHN | Hợp đồng VNPAY tạo PAY, IPN, QueryDr và chữ ký. Hợp đồng GHN kiểm địa chỉ, tính phí, vận đơn, tra cứu, hủy và COD. COD nội bộ có luồng từ giỏ tới giao thành công. | [Contract test](../tests/core/phase6-contracts.test.mjs) · [Tình trạng Sandbox](release/06_INTEGRATION_READINESS.md) |
| AI contract và chính sách | 8/8 nhóm Agent đi qua transport fixture. 16 lượt mô phỏng, 0 lượt provider thật. Thử giới hạn request và thu hồi quyền giữa hai lượt. Dataset có 128 tình huống, 14 kỳ vọng phân loại đã chạy và đạt, 114 chưa có kết quả từng ca. | [Transport](ui-ux/evidence/phase-06/agent-transport.json) · [Đánh giá từng ID](ui-ux/evidence/phase-06/ai-evaluation.json) |
| Diễn tập một ngày cửa hàng | 9/9 workflow hoàn tất qua 6 bước, 2 lượt duyệt, 1 chuyển giao. Tổng thời gian các bước 1.011 ms với clock và provider mô phỏng. | [Kết quả diễn tập](ui-ux/evidence/phase-06/day-drill.json) |
| TLS staging | Sẵn sàng sau 35.450 ms. Storefront 200, host/SNI lệch 421, đi thẳng BFF 404, sai origin 403 và cookie HTTPS đạt. | [Smoke loopback](ui-ux/evidence/phase-06/staging-smoke.json) |
| Phục hồi cô lập | 112 ms sao lưu, 586 ms phục hồi toàn cụm, 52 ms phục hồi một tenant. Kiểm 8 tệp media, checksum, chứng từ, RLS, dữ liệu shop khác và xóa hội thoại hết hạn. Kiểm cả lỗi khóa giải mã. | [Số đo](ui-ux/evidence/phase-06/restore-drill.json) · [Giới hạn logical staging](release/16_BACKUP_DISASTER_RECOVERY.md) |
| Kiểm tải | 10, 25 và 50 người dùng đồng thời. Ở mức 50, 2.045 request, P95 239 ms, P99 293 ms, 0 lỗi và queue về 0. | [Điều kiện đo](release/10_LOAD_TEST_REPORT.md) · [Số liệu từng tuyến](ui-ux/evidence/phase-06/load.json) |
| UX và accessibility | 30 ảnh đã rà. 112 phép đo responsive ở 360–1920 px, không ghi nhận tràn ngang toàn trang. Kiểm focus của drawer, bàn phím, reduced motion và tương phản của sáu tiêu đề. | [Visual QA](release/14_VISUAL_QA_REPORT.md) · [Accessibility](release/13_ACCESSIBILITY_REPORT.md) |
| Dependencies và credential | `npm audit --audit-level=moderate` ghi nhận 0 cảnh báo trong registry lúc kiểm. Quét mẫu credential ở cây nguồn, lịch sử Git và log trong phạm vi bàn giao ghi nhận 0 dấu hiệu khớp. | [Dependency audit](ui-ux/evidence/phase-06/dependency-audit.json) · [Kết quả quét đã che dữ liệu](ui-ux/evidence/phase-06/credential-scan.json) · [Bảo mật](release/07_SECURITY_AUDIT.md) |

## Kết quả lần kiểm lại

- Ca 8 Agent ban đầu dừng ở Marketing do Bếp An có gói Business thiếu entitlement. Fixture diễn tập chuyển sang Professional. Kiểm lại luồng Marketing đi qua phê duyệt, đồng thời giữ kiểm từ chối khi gói thiếu quyền.
- Playwright lần đầu đạt 1/3 màn hình mới. Bổ sung bước chọn địa chỉ để nút báo giá được kích hoạt và cập nhật bộ định vị tên gói có phiên bản. Kiểm lại đủ ba ca rồi chạy hồi quy đủ 30 ca.
- Lượt kiểm tải đầu dừng vì lỗi cú pháp SQL trong script. Đã chạy lại trọn ba mức tải sau khi sửa.
- Rà ảnh nhận thấy ảnh giỏ và tài chính bắt trạng thái đang tải. Lần chụp bổ sung đạt 2/3 ca. Ca còn lại tìm người gửi theo tên trên địa chỉ nhận hàng. Đã đổi sang tên tài khoản do hộp thư AI hiển thị, đợi giỏ và báo cáo tải dữ liệu rồi chạy lại Playwright.
- Mã nguồn phát hiện hai tuyến liệt kê media trùng nhau. Kiểm lại định tuyến staff và ranh giới tệp hỗ trợ sau khi sửa theo mục đích tệp, kể cả truy cập trực tiếp media và gắn ảnh vào sản phẩm.

Groq Live, Sandbox chính thức, Caddy/production, phục hồi PITR production, UAT có người dùng, pilot thật, screen reader trên thiết bị thật và kiểm định WCAG đầy đủ có cổng nghiệm thu riêng. [Kết luận theo môi trường](FINAL_ACCEPTANCE_REPORT.md) · [Điều kiện phát hành](release/20_RELEASE_READINESS.md)
