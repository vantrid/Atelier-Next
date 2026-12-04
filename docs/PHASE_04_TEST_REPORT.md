# Giai đoạn 4 · Kiểm thử

Baseline Windows chạy lại 37 Vitest và 19 Playwright Edge trước sửa. Kiểm thử Giai đoạn 4 sử dụng bản production, Node.js 24, PostgreSQL 18 portable trong cụm cô lập, fixture riêng và egress tắt.

Lần chạy bàn giao `npm.cmd test` ngày 04/12/2026 build thành công, đạt **56/56 Vitest** và **24/24 Playwright trên Microsoft Edge**. Vitest gồm 37 ca hồi quy, 7 ca API và PostgreSQL, 10 ca transport và 2 ca đánh giá. Edge gồm 19 ca hồi quy và 5 ca mới. [Kết quả thực thi](ui-ux/evidence/phase-04/test-summary.txt)

Một lượt kiểm nâng cấp riêng bắt đầu với migration 001–009 trên PostgreSQL cô lập. Sau khi áp dụng 010–012, cả 8 sản phẩm và 2 tin nhắn fixture giữ nguyên. Thời hạn cũ 60 ngày giảm còn 720 giờ, thời hạn 14 ngày giữ ở 336 giờ. OpenAI đã bật trong fixture được tắt, Mock vẫn hoạt động. Truy vấn bằng role ứng dụng xác nhận RLS, và chạy migrator lần nữa áp dụng 0 migration.

| Nhóm | Phạm vi kiểm chứng |
| --- | --- |
| G4-G1–G6 | Endpoint, tool tuần tự và payload tiếp nối, strict JSON, SSE, usage, reasoning field, 401/403/404/429/503, timeout và hủy |
| A4-01 | Xác nhận Free Plan, điều kiện máy chủ, limit global đồng thời, điều chỉnh theo header và chặn fallback trả phí |
| A4-02 | Giá/tồn theo ngân sách, hai tenant, cập nhật giỏ và checkout |
| A4-03–04 | Phiếu nhận, chống trùng bản nháp, approval, lịch Facebook mock, consent và opt-out |
| A4-05–06 | OrderCreated, lịch, backlog, đối chiếu nguồn cung, phân tích và quyền trợ lý chủ shop |
| A4-07 | Trần 30 ngày, cleanup lúc shop tạm dừng, giữ chứng từ và quyết toán dự trữ |
| A4-E1–E2 | Kiểm 128 tình huống có nguồn và 14 kỳ vọng phân loại |
| UX4-01–05 | Platform Groq, storefront hai shop, sản phẩm và lịch marketing, owner, staff inbox |

[API/PostgreSQL](../tests/core/foundation.test.mjs) · [Transport](../tests/core/groq.test.mjs) · [Edge](../tests/e2e/phase4.spec.ts)

Các lỗi đã sửa gồm parser SSE gom nội dung vào cuối luồng, fixture SKU bị ca trước đưa tồn về 0, bước workflow gửi dư trường vào schema tool, và constraint outbox thiếu `ShipmentFailed`. Ca Edge UX3-05 hết thời gian chờ ở lần chạy trước. Lần chạy bàn giao qua ca đó với kịch bản và giới hạn thời gian như cũ. [Visual QA](ui-ux/PHASE_04_VISUAL_QA_REPORT.md)

`npm.cmd audit --audit-level=moderate` ghi nhận 0 lỗ hổng đã biết trong lần kiểm. Quét theo chữ ký credential phát hiện 0 kết quả trong tệp nguồn, các ref Git hiện có và log đã rà soát. Giá trị khớp luôn được ẩn. Bộ hồi quy có ca về RLS, quyền của tool, phiên bản phê duyệt, egress, quota và chống xử lý trùng. [Bảo mật hệ thống](14_SECURITY_DESIGN.md)

## Truy vết 22 luồng đầu cuối

Ca A3 và A4 dùng API, worker và PostgreSQL cô lập. Ca UX4 thao tác trên trình duyệt Edge. Provider trong các luồng này là mock hoặc fixture.

| Luồng | Ca kiểm |
| --- | --- |
| 1–3. Tư vấn hai ngành, giỏ và checkout | A3-02, A4-02, UX4-02 |
| 4–5. Hết quota, chuyển giao và nhân viên phản hồi | A3-07, UX4-05 |
| 6–7. Chuẩn bị bản nháp theo phiếu nhận, duyệt và đăng | A4-03, UX4-03 |
| 8–10. Chiến dịch, soạn nội dung và phát hành Facebook mock | A3-06, A4-04, UX4-03 |
| 11–13. Tồn thấp, đề xuất nhập và đơn tồn đọng | A3-03, A4-05, UX4-04 |
| 14–15. Phân tích và tổng hợp công việc chủ shop | A3-04, A4-06, UX4-04 |
| 16–17. Kiểm soát Groq và dừng Agent | A4-01, A4-06, UX4-01 |
| 18–20. Cách ly tenant, sai phiên bản và gọi lại | A3-01, A3-03, A3-05, A4-03, A4-04 |
| 21. Dọn hội thoại hết hạn | A4-07 |
| 22. Rate limit và khóa phương án có phí | G4-G5, A4-01 |
