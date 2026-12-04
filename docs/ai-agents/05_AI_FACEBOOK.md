# Facebook Page mô phỏng

Cấu hình Page theo từng tenant gồm tên, trạng thái bật và version. Yêu cầu duyệt ràng buộc thời điểm, phiên bản Page, nội dung và dữ liệu sản phẩm. Sau duyệt, hàng đợi đặt thời điểm sớm nhất được xử lý. Thay đổi Page hoặc catalog làm worker kiểm tra lại yêu cầu. [Duyệt và thực thi](../../apps/api/src/ai-platform/approvals.ts)

FacebookPublisher dùng transaction nghiệp vụ để ghi ai_mock_publications. Khóa duy nhất theo run chống ghi lặp. Lịch sử hiển thị thời điểm và nội dung đã ghi. Đây là phát hành nội bộ ở chế độ mock. [Adapter](../../apps/api/src/ai-platform/facebook.ts) · [Kiểm thử](../PHASE_04_TEST_REPORT.md)
