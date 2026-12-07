# Nghiệm thu ATELIER 0.6.0-rc.2

| Phạm vi | Điều kiện nghiệm thu và bằng chứng |
| --- | --- |
| Mã nguồn và build | PASS trong phạm vi RC. Kiểm lockfile, checksum migration và build lại từ ZIP trong thư mục cô lập. Manifest và biên bản build đi cùng ZIP. |
| Nghiệp vụ local | PASS trong phạm vi kiểm. Regression Vitest và Edge, đơn mua quyền xác nhận của khách, phê duyệt, cách ly và phục hồi. [Kết quả kiểm thử](RC2_TEST_REPORT.md) |
| Staging loopback | PASS. Kiểm chứng chứng chỉ fixture, proxy, origin và cookie HTTPS. [Bằng chứng staging](../ui-ux/evidence/rc2/staging-smoke.json) |
| AI Runtime fixture | PASS. Điều phối tám Agent qua transport fixture và nghiệp vụ PostgreSQL. [Ma trận](RC2_AI_CAPABILITY_MATRIX.md) · [Đánh giá](RC2_AI_EVALUATION_REPORT.md) |
| Groq Live smoke | **BLOCKED**. Chờ xác nhận Free Plan, hạn mức, Data Controls, vùng xử lý, credential cục bộ và phạm vi số lượt. |
| Chất lượng model thật | **BLOCKED**. Chờ smoke thành công và phê duyệt theo từng đợt Agent bằng fixture. |
| VNPAY, GHN Sandbox | **BLOCKED**. Chờ merchant và quyền Sandbox. Facebook Mock và thanh toán SaaS mock giữ cấu hình cũ. |
| Production | **BLOCKED**. Chờ hạ tầng, DNS, bảo mật và chính sách được cấp phép. |
| UAT và pilot thật | **BLOCKED**. Chờ một cửa hàng và người dùng tham gia được duyệt. |

[Điều kiện phát hành](20_RELEASE_READINESS.md) · [Vấn đề còn mở](RC2_REMAINING_ISSUES.md)
