# Runbook sự cố

Quản trị nền tảng ghi thời điểm, phiên bản, correlation ID, phạm vi shop, mức ảnh hưởng và nguồn phát hiện. Giữ log tối thiểu cần thiết ở nơi có phân quyền. Ghi ai ra quyết định và thời điểm. Thời hạn thông báo và người liên hệ chính thức cần chốt trước pilot.

| Sự cố | Cô lập và phục hồi |
| --- | --- |
| Website/API/TLS | Kiểm health, DNS, chuỗi cert, SNI/Host và route từ ingress tin cậy. Tạm dừng website bị ảnh hưởng. Phục hồi cấu hình đã xác minh và smoke qua hostname trước khi mở lại. |
| PostgreSQL hoặc media | Bảo toàn nguồn, ngừng ghi nếu nghi mất dữ liệu, chọn snapshot/PITR, diễn tập ở đích cô lập. Đối chiếu tenant, đơn, dữ liệu hết hạn và tệp. |
| Queue tăng hoặc worker dừng | Xem lease, thời gian chờ, tác dụng ngoài và lỗi theo correlation ID. Tạm ngưng schedule ưu tiên thấp. Khởi động lại worker đúng phiên bản, kiểm idempotency trước retry. |
| Groq, quota hoặc nghi lộ credential | Tắt cổng Groq hoặc egress, chuyển việc cho nhân viên. Thu hồi credential qua Console có thẩm quyền và cấu hình key mới ở máy chủ. Kiểm ledger, lỗi và dấu hiệu dữ liệu gửi ra ngoài. |
| Truy cập chéo tenant | Dừng thao tác bị ảnh hưởng, thu hồi phiên và quyền hỗ trợ liên quan, giữ chứng cứ bảo vệ, xem actor/host/tenant/policy. Thông báo và đánh giá nghĩa vụ dữ liệu với người có thẩm quyền. |
| Billing và thanh toán | Ngừng chốt kỳ hoặc đối soát cụ thể. Đối chiếu merchant, amount và event ID. Khắc phục bằng chứng từ điều chỉnh và phê duyệt theo chính sách, rồi kiểm replay. |

Khi ổn định, ghi timeline, nguyên nhân, thời gian phát hiện/phục hồi, tác động, biện pháp đã làm và ca kiểm ngăn tái diễn. Chủ nền tảng duyệt mở lại. [Phục hồi](16_BACKUP_DISASTER_RECOVERY.md) · [Giám sát SaaS](../saas/19_PLATFORM_MONITORING.md)
