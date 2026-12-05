# Sao lưu và phục hồi sự cố

Local drill dùng snapshot mã hóa AES-256-GCM, checksum, schema snapshot và ảnh fixture. Công cụ logical staging giới hạn 64 MiB. Full restore yêu cầu đích cô lập chưa có shop. Tenant import yêu cầu registry tương thích và ID/slug vắng ở đích. Worker được dừng hoặc cách ly khi khôi phục. Sau khi kiểm chứng đích, loại các hội thoại hết hạn trước khi nhận truy cập.

| Tình huống | Thực hành phục hồi |
| --- | --- |
| Mất database hoặc media | Tạo DB riêng, đọc checksum và khôi phục fixture. Đối chiếu chứng từ, media, RLS rồi mở smoke test. |
| Migration lỗi hoặc sai phiên bản app | Dừng worker và ghi, giữ log, xác minh checksum. Khôi phục release trước cùng schema tương thích. Nếu migration đã commit và schema không tương thích, phục hồi bản sao áp dụng theo runbook đã duyệt. |
| Worker dừng | Theo dõi queue và lease, chạy lại worker trên cùng database đã xác nhận. Kiểm chứng chứng từ side effect và idempotency. |
| Một tenant | Xuất riêng dùng quyền hạn chế và tổ chức đích. Xác nhận không có trùng ID/slug và xác minh tenant khác trước và sau. |
| Dữ liệu hết hạn | Dọn chat và các bản sao liên quan trên đích trước khi kết nối ingress hoặc worker. Không khôi phục session trong logical staging. |

Phương án production đề xuất dùng base backup và WAL/PITR, giám sát WAL archive, khóa tách nơi lưu, bản sao mã hóa ngoài máy chủ, khôi phục key có phân quyền, bảo toàn snapshot media và kiểm đầu kỳ. Phục hồi từ WAL theo cụm. Tenant export/import cần công cụ và diễn tập riêng. Cửa sổ lưu backup xác nhận cùng chính sách dữ liệu. [PostgreSQL PITR 18](https://www.postgresql.org/docs/18/continuous-archiving.html)

Mục tiêu đề xuất trước pilot là RPO 24 giờ, RTO 4 giờ. Số đo drill fixture tính từ công cụ đã khởi tạo DB đích. Cần đo thời gian chuẩn bị, tải file, xác minh và chuyển traffic trên hạ tầng thật trước khi cam kết. [Backup staging](../saas/16_BACKUP_RESTORE.md) · [Hồi quy và kết quả drill](../FINAL_TEST_REPORT.md)
