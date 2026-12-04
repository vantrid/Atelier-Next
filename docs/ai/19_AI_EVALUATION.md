# Đánh giá điều phối và chất lượng AI

Bộ đánh giá chạy bằng dữ liệu fixture Nếp Studio và Mộc Dịu trên PostgreSQL cô lập. Tập JSON giữ các câu hỏi, lượt hỏi tiếp và kết quả mong đợi. Bài A3-02 kiểm product ID, SKU, giá và số có thể bán với API danh mục của cùng tenant. Bài A3-12 kiểm câu hỏi thiếu dữ liệu, yêu cầu ngoài quyền và câu hỏi sản phẩm thời trang gửi sang shop mỹ phẩm. Các ca khác kiểm hết quota, quyền sửa giỏ, truy cập chéo và tool ngoài schema. Giá trị thiếu nguồn phù hợp được xử lý qua handoff. [Tập câu hỏi tiếng Việt](../../tests/fixtures/ai-evaluation.vi.json)

Các ca phê duyệt, lịch và event kiểm đối số, trạng thái, replay và chứng từ. Token mô phỏng chỉ ghi đơn vị nội bộ. Transport fixture kiểm parser OpenAI, lỗi, stream và token mẫu đã cung cấp. Số đo trình duyệt áp dụng cho bản chạy cục bộ. Kiểm định ngôn ngữ, độ chính xác suy luận, latency, token và chi phí của model thật còn chờ provider đã duyệt.

Lần chạy 04/12/2026 đạt cả hai tình huống tìm danh mục và ba tình huống chuyển giao trong tập JSON. Hai cửa hàng đối chiếu giá/tồn qua cùng API catalog nghiệp vụ và giữ đúng SKU ở câu hỏi tiếp theo. Năm ca Gateway chạy với response fixture. [Kết quả tương tác](../ui-ux/PHASE_03_PERFORMANCE_REPORT.md) · [Log chạy](../ui-ux/evidence/phase-03/test-summary.txt)

[Mã đánh giá](../../tests/core/foundation.test.mjs) · [Contract gateway](../../tests/core/ai-gateway.test.mjs) · [Báo cáo](../PHASE_03_TEST_REPORT.md)
