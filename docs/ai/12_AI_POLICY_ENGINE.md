# Chính sách thực thi

| Mức | Quy tắc |
| --- | --- |
| AUTO | Công cụ đọc, đề xuất, tra cứu chứng từ, thông báo nội bộ. Ghi giỏ cần thao tác rõ ràng của khách và kiểm tra tồn. |
| APPROVAL_REQUIRED | Đăng sản phẩm và ghi kết quả Facebook mock. Worker kiểm bản được duyệt và quyền tại thời điểm thực hiện. |
| HUMAN_HANDOFF | Khách cần nhân viên, hết quota, thiếu nguồn, AI tạm dừng hoặc lỗi xử lý. |
| DENY | Quyền không hợp lệ, tool chưa đăng ký, truy cập chéo, đọc secret, tự xác nhận giao dịch, chạy SQL/shell tùy ý. |

Backend nhận scope từ host đã xác thực và xem lại account đang hoạt động. Quyền duyệt không thay quyền thực hiện của người khởi tạo. Control plane tắt provider và shop. Khóa Agent dừng tác vụ ở các bước tiếp. Chính sách tài chính nhiều người duyệt, ngoại lệ và thời hạn dữ liệu cần chủ nền tảng xác nhận. [Registry](../../apps/api/src/ai-platform/tools.ts)
