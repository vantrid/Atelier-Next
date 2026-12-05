# Giai đoạn 5 · Nghiệm thu

Phạm vi local và staging loopback đạt theo kết quả chạy build, PostgreSQL cô lập và Edge ngày 04/12/2026. Build production thành công, **66/66 Vitest**, **27/27 Playwright Edge**, **12 ảnh thực tế** và **49 phép đo responsive**. [Kết quả](ui-ux/evidence/phase-05/test-summary.txt) · [Ảnh](ui-ux/PHASE_05_VISUAL_QA_REPORT.md)

| Môi trường | Phạm vi |
| --- | --- |
| Local có PostgreSQL cô lập | Website, template, kích hoạt owner, registry/DNS fixture, thuê bao, entitlement, pricing, chứng từ và mock payment |
| Staging loopback | TLS fixture và reverse proxy, cookie bảo mật, backup khôi phục cô lập, UI bốn vai trò |
| Sandbox của nhà cung cấp | Chờ merchant, credential và phạm vi được duyệt |
| Production Live | Chờ tên miền, hạ tầng, chính sách dữ liệu, giao dịch và phê duyệt |

Các điều kiện thương mại hóa thực tế gồm khách hàng pilot, điều khoản dịch vụ, thiết lập domain/hạ tầng, khóa secrets, chứng từ tính phí và đối soát ở nguồn được phép. Chi tiết ca và giới hạn nằm ở báo cáo kiểm thử. [Kiểm thử](PHASE_05_TEST_REPORT.md) · [Các vấn đề còn lại](PHASE_05_REMAINING_ISSUES.md)

Giai đoạn 6 đối chiếu lại bản ZIP của checkpoint với bản phát hành 0.5.0, chạy đủ baseline và đóng gói lại từ commit có schema 016. [Biên bản xác minh và checksum](PHASE_06_BASELINE_VERIFICATION.md)
