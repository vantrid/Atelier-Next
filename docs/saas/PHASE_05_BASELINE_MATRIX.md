# Ma trận baseline Giai đoạn 5

Checkpoint 9cd300b lưu 366 tệp thuộc phạm vi Git bằng index riêng. Bản nén và checksum nằm ở `.atelier/phase5-backup-20261204-215952/`. Trạng thái index thực và cây làm việc đã được đối chiếu trước và sau checkpoint.

| Miền | Có ở GĐ4 | Mở rộng | Thành phần mới |
| --- | --- | --- | --- |
| Website | Tạo shop local, brand, tài khoản chủ shop | Dùng cùng một transaction khởi tạo commerce, brand, owner và quyền | Provisioning idempotent, link kích hoạt dùng một lần, bàn giao theo tenant |
| Mẫu | Trang chủ cover và split, theme cấu hình | Ba template có ngành, loại thẻ, thuộc tính và danh mục mặc định | Hợp đồng template và xem trước trong wizard |
| Tên miền | Một host local hoặc đã xác minh | Giữ host đã có, hỗ trợ alias và host chính | Challenge TXT, hạn sử dụng, kiểm lại, thu hồi, ingress TLS staging |
| Dịch vụ | Tạm dừng website và điều chỉnh AI thủ công | Giữ quy trình đơn cũ trên tenant bị hạn chế | Gói, phiên bản giá, thuê bao, kỳ và quyền sử dụng |
| Usage | Ledger workflow, quota ngày/tháng, ledger smoke riêng | Đọc nguồn usage và áp trần gói cùng trần hiện có | Tính phí nền tảng, chứng từ nội bộ, đối soát mock |
| Media | WebP tối ưu trong PostgreSQL, ảnh fixture theo tenant | Đo byte, quota ghi và kiểm quyền đọc tệp nháp | Hợp đồng lưu trữ, xuất và đối chiếu media khi phục hồi |
| Vận hành | Queue, worker, thống kê và support grant một giờ | Quan sát các lớp mới để phân biệt chưa kiểm và gặp lỗi | Kiểm thử khôi phục tách biệt và hồ sơ triển khai ba môi trường |
| Agent | 8 nhóm, 21 công cụ, 128 tình huống đã thiết kế | Áp quyền sử dụng gói ở các điểm ghi và từng bước workflow | Tiếp nhận thông tin NCC cho SKU/biến thể mới mà chưa xác nhận nhận hàng |

[Nghiệm thu Giai đoạn 4](../PHASE_04_ACCEPTANCE_REPORT.md) · [Giới hạn Giai đoạn 4](../PHASE_04_REMAINING_ISSUES.md) · [Quyết định đang chờ](../18_OPEN_QUESTIONS.md)
