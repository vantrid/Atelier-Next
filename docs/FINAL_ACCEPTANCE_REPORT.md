# Nghiệm thu cuối dự án

| Phạm vi | Kết luận | Căn cứ |
| --- | --- | --- |
| A · Mã nguồn | PASS trong phạm vi RC | Khớp nguồn và checksum, schema 001–017, build từ ZIP đã xác minh. |
| B · Local | PASS trong phạm vi đã kiểm | Hồi quy, ba tenant, điều phối, thanh toán mock, retention, quyền và diễn tập một ngày. |
| C · Staging | PASS trên loopback | HTTPS thử nghiệm, proxy, cookie, sao lưu và khôi phục cô lập. |
| D · Groq Live | BLOCKED | Không có request thực. Cần Free Plan, credential, Data Controls, vùng và số lượt được duyệt. |
| E · Sandbox nhà cung cấp | BLOCKED | Hợp đồng VNPAY và GHN đã kiểm cục bộ. Còn thiếu merchant và credential của Sandbox. |
| F · Production | BLOCKED | Chờ tên miền, hạ tầng, bảo mật môi trường đích, dữ liệu, DR, chính sách và thanh toán. |
| G · Pilot thật | BLOCKED | Chưa có cửa hàng và người thực hiện UAT được duyệt. Có kế hoạch và ba cửa hàng fixture để diễn tập. |

RC không gắn phiên bản thương mại. Điều kiện còn mở có chủ thể và bằng chứng trong release gate. [Kết quả test](FINAL_TEST_REPORT.md) · [Release Readiness](release/20_RELEASE_READINESS.md) · [UAT](release/18_UAT_PLAN.md)
