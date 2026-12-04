# Giai đoạn 3 · Nghiệm thu nền tảng cục bộ

Ngày 04/12/2026, `npm.cmd test` build thành công và đạt **37 Vitest**, **19 Playwright Edge**. Test chạy với PostgreSQL thật được tạo riêng từ migration 001–009. Có 19 ảnh và 35 kết quả đo chiều rộng ở bảy viewport. [Log kiểm thử](ui-ux/evidence/phase-03/test-summary.txt) · [Visual QA](ui-ux/PHASE_03_VISUAL_QA_REPORT.md)

| Tiêu chí | Triển khai | Bằng chứng |
| --- | --- | --- |
| 1–3 | Provider interface, mock và adapter OpenAI Responses opt-in | A3-G1–G5 |
| 4–7 | Workflow nhiều bước, policy/schema, KB hai tenant và chat nhiều lượt | A3-01–02, A3-09, A3-12, UX3-02–03 |
| 8–10 | Outbox, lịch, lease, dedupe và phục hồi | A3-03–04, A3-10 |
| 11–13 | Phê duyệt theo phiên bản, handoff có claim và thông báo nội bộ | A3-05–07, UX3-04–05 |
| 14–16 | Quota và nguồn usage, sáu luồng chứng minh, UI điều phối | A3-02–08, UX3-01–07 |
| 17–20 | Hồi quy thương mại, RLS, phạm vi mock, tài liệu, ảnh và bằng chứng | Bộ test GĐ1–3, ma trận, Visual QA |

Các luồng kiểm chứng dùng dữ liệu fixture, logic điều phối xác định và Mock Provider. Adapter OpenAI Responses được kiểm qua transport fixture. Mốc Live chờ nhà cung cấp, ngân sách, chính sách dữ liệu và đợt đánh giá riêng. Công việc chuyên biệt Giai đoạn 4 có tiêu chí riêng.

[Triển khai](PHASE_03_IMPLEMENTATION_REPORT.md) · [Kiểm thử](PHASE_03_TEST_REPORT.md) · [Các giới hạn](PHASE_03_REMAINING_ISSUES.md)
