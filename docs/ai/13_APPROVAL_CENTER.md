# Phê duyệt workflow

Yêu cầu mới lưu tenant, workflow, loại action, người yêu cầu, người duyệt, nội dung, nguồn, tác động, chi phí mô phỏng, digest và thời hạn. Hộp duyệt hiển thị trạng thái chờ, đã duyệt, yêu cầu chỉnh sửa, thu hồi, từ chối, hết hạn, stale và đã thực thi.

APPROVE chỉ xếp bước thực hiện. Worker khóa run, kiểm quyền actor và reviewer, snapshot/hash, revision sản phẩm, thời hạn và kết quả. Đăng sản phẩm và phát hành mock có cùng ranh giới giao dịch với kết quả workflow. Yêu cầu chỉnh sửa đóng đề xuất hiện tại. Sau cập nhật dữ liệu, tạo đề xuất phiên bản mới. Các tuyến Giai đoạn 1–2 còn phục vụ người dùng cũ.

Ngưỡng tài chính và chính sách duyệt nhiều người đang chờ OQ-04. Giai đoạn này hai action demo dùng một người có quyền APPROVE. [Phê duyệt](../../apps/api/src/ai-platform/approvals.ts)
