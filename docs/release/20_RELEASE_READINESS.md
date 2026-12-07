# Điều kiện phát hành

Quy ước PASS khi đã có bằng chứng đúng môi trường, FAIL khi đã kiểm và không đạt, BLOCKED khi còn điều kiện tiên quyết, NOT TESTED khi chưa kiểm, NOT APPLICABLE khi nằm ngoài phạm vi đã xác nhận. P0 chặn phát hành, P1 ảnh hưởng nghiêm trọng, P2 tác động vừa và P3 cải tiến.

| ID | Mức | Điều kiện | Trạng thái | Bằng chứng hoặc điều kiện xử lý | Trách nhiệm |
| --- | --- | --- | --- | --- | --- |
| REL-01 | P0 | Mã nguồn, lockfile, schema, artifact | PASS | Xác minh 0.5.0 và RC, build từ bản giải nén. [Nguồn](01_SOURCE_CODE_VERIFICATION.md) | Kỹ thuật |
| REL-02 | P0 | Nghiệp vụ và hồi quy local | PASS | Vitest, Edge, ngày diễn tập, cách ly ba tenant. [Test](../FINAL_TEST_REPORT.md) | Kỹ thuật và QA |
| REL-03 | P1 | TLS staging loopback | PASS | Smoke có cookie HTTPS, proxy và chặn routing không hợp lệ. [Kiểm thử](../FINAL_TEST_REPORT.md) | Kỹ thuật |
| REL-04 | P1 | Backup/restore fixture cô lập | PASS | Full, tenant, giữ chứng từ, media, RLS và dọn chat. [Phục hồi](16_BACKUP_DISASTER_RECOVERY.md) | Kỹ thuật |
| REL-05 | P0 | Tên miền và resolver thật | BLOCKED | Chốt quyền kiểm soát DNS và hạ tầng. | Chủ nền tảng |
| REL-06 | P0 | Caddy, HTTPS, log và TLS trên ingress thật | BLOCKED | Máy chủ, domain, cert thật, giám sát và rollback đã duyệt. | Vận hành |
| REL-07 | P1 | VNPAY Sandbox được xác nhận | BLOCKED | Merchant, secret, quyền IPN và đối soát. | Chủ nền tảng và shop |
| REL-08 | P1 | GHN Sandbox được xác nhận | BLOCKED | ShopId, token, chính sách giao nhận và đối soát COD. | Chủ nền tảng và shop |
| REL-09 | P1 | Groq Live và thẩm định từng Agent | BLOCKED | RC.2 có điều phối dữ liệu mẫu và tách kết quả runtime khỏi Live. Cần Free Plan, Data Controls, vùng xử lý, credential cục bộ, smoke và phê duyệt theo Agent. [Thiết lập](RC2_AI_LIVE_SETUP.md) | Chủ nền tảng và dữ liệu |
| REL-10 | P1 | Recovery production và RPO/RTO | BLOCKED | Hạ tầng PostgreSQL, WAL/media, offsite, phục hồi key, số đo thật. | Vận hành |
| REL-11 | P0 | Kiểm định production trên cấu hình đích | NOT TESTED | Bảo mật, isolation, secret, nghiệp vụ và regression trên môi trường đã chốt. | Kỹ thuật và QA |
| REL-12 | P0 | Chính sách dữ liệu và điều khoản SaaS | BLOCKED | Phân loại bên xử lý, hồ sơ bắt buộc và phê duyệt pháp lý. | Chủ nền tảng và pháp chế |
| REL-13 | P0 | Thu tiền và hóa đơn chính thức | BLOCKED | Giá, thuế, merchant, quy trình đối soát, hoàn phí và hóa đơn điện tử. | Chủ nền tảng và kế toán |
| REL-14 | P1 | UAT có người dùng | BLOCKED | Chọn đại diện từng vai trò và ghi kết quả có nguồn. | Chủ nền tảng và shop |
| REL-15 | P0 | Pilot thực tế | BLOCKED | Chọn một shop, cam kết hỗ trợ, điều kiện dữ liệu, đóng P0/P1 áp dụng, có rollback. | Chủ nền tảng |
| REL-16 | P2 | Thiết bị thật, screen reader, WCAG đầy đủ và tải thực địa | NOT TESTED | Chọn thiết bị, hồ sơ tải và thời gian kiểm pilot. | QA |
| REL-17 | P3 | Meta Live và gửi Messenger | NOT APPLICABLE | Facebook Mock là cấu hình đã xác nhận. | Chủ nền tảng |

[CSV truy vết Giai đoạn 6](22_FINAL_TRACEABILITY.csv) · [Báo cáo nghiệm thu RC.1](../FINAL_ACCEPTANCE_REPORT.md) · [Cổng nghiệm thu RC.2](RC2_ACCEPTANCE_REPORT.md)
