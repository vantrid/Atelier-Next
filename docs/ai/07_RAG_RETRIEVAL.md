# Truy xuất và nguồn AI

Retrieval tài liệu chuẩn hóa dấu tiếng Việt, lọc từ khóa ngắn và bỏ từ thường gặp. PostgreSQL tìm tsvector tiếng Việt chuẩn hóa bằng cấu hình simple và chỉ trả đoạn được kích hoạt theo audience trong tenant. Kết quả giới hạn, có ID tài liệu, phiên bản, vị trí đoạn và trích đoạn. Worker kiểm lại bản còn công khai trước khi đưa vào phản hồi.

Dữ liệu bán hàng lấy trực tiếp từ catalog và SKU. Tồn có thể bán, giá, trạng thái đơn và thanh toán có API nghiệp vụ riêng. Kết quả tài liệu là dữ liệu tham chiếu và không cấp quyền hoạt động. Khi thiếu dữ kiện, workflow chuyển nhân viên.

Thiết kế nối vector tương lai gồm EmbeddingAdapter tạo vector theo model, dimension và version, cùng VectorIndex lưu key tenant/document/revision/chunk và truy vấn có bộ lọc ACL. Cache phải giữ phạm vi tenant và revision. Chỉ thêm pgvector hoặc rerank khi có kết quả đo chất lượng và chi phí. [ADR](../09_SYSTEM_ARCHITECTURE.md)
