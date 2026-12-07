# Năng lực tám Agent trong RC.2

Model chọn công cụ, chọn căn cứ và hướng trả lời trong phạm vi đã cấp. Mọi số liệu và quyền hành động đi qua backend. Mỗi nhóm có bài kiểm transport fixture. Chất lượng suy luận thật vẫn chờ được đánh giá.

| Agent | Phần model có thể thực hiện trong chế độ dữ liệu mẫu | Nguồn và thao tác của backend |
| --- | --- | --- |
| Sales | Chọn tìm theo từ khóa, ngân sách, size hoặc biến thể. Chọn so sánh, kiểm SKU trước đó, hỏi lại hoặc mở đường tới checkout. | Catalog công khai, SKU đã chọn trong hội thoại, giá và tồn kiểm lại khi gửi. Chỉ người dùng mới cập nhật giỏ hoặc xác nhận mua. |
| Customer Service | Chọn tra chính sách hoặc đơn gắn với chat, hỏi lại hoặc chuyển người. | Policy công khai đúng revision và đơn chính chủ. Backend dựng trạng thái, đường dẫn và chuyển giao. |
| Product | Soạn tên và mô tả, chọn danh mục và thuộc tính có trong hồ sơ mẫu. | Đọc bản nháp, đối chiếu phiếu nhận, khóa phiên bản nguồn. Mô tả đã duyệt có thể được áp dụng lúc đăng. Tên, danh mục và thuộc tính đề xuất lưu ở hồ sơ để người duyệt kiểm tra. |
| Marketing | Chọn thông tin sản phẩm, đọc báo cáo và soạn nội dung giọng thương hiệu mẫu. | Chứng từ, sản phẩm và lịch do backend giữ. Người có quyền duyệt trước khi adapter Facebook Mock ghi chứng từ. |
| Operations | Chọn ưu tiên đơn chậm, tồn thấp hoặc giao nhận trong phạm vi quyền. | Số lượng theo đơn, tồn và chứng từ. Tác vụ có thể đến từ lịch hoặc sự kiện như trước. |
| Supplier Assistant | Chọn giải thích đề xuất nhập từ nguồn cung, tồn và tốc độ bán. | Backend tính lượng cần nhập, hàng đang về, giá nhập và lead time. Phạm vi tự động dừng ở đề xuất nội bộ. |
| Analytics | Chọn nhận xét kỳ, đề nghị rà chi phí hoặc kiểm giả thuyết doanh thu giảm. | Phép tính tài chính dùng chứng từ và kỳ do backend xác định. Lợi nhuận thiếu dữ liệu để trống. |
| Owner Assistant | Chọn và kết hợp vận hành, tài chính hoặc công việc cần ưu tiên. | Quyền Owner và chính sách Agent phụ thuộc được kiểm tra lại. Kết quả kèm nguồn và mã truy vết. |

Hội thoại, phân tích và đề xuất định lượng dùng câu trả lời theo lựa chọn của model và dữ liệu backend. Hai nhóm soạn bản nháp có trường văn bản do model tạo, giới hạn nội dung và có người phê duyệt. [Công cụ và schema](../../apps/api/src/ai-platform/runtime-evidence.ts) · [Kiểm căn cứ đầu ra](../../apps/api/src/ai-platform/groq-runtime.ts) · [Đánh giá](RC2_AI_EVALUATION_REPORT.md)
