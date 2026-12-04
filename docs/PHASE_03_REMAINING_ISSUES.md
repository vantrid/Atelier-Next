# Giới hạn và quyết định chờ xác nhận

- OQ-03 cần provider, model, khu vực dữ liệu, retention, ngân sách và quyền fallback. Backend mặc định tắt AI egress. OpenAI được kiểm bằng transport fixture. Bài Live và đối soát chi phí còn chờ nghiệm thu.
- OQ-04 cần nhóm hành động và ngưỡng nhiều người duyệt. Hai luồng demo dùng một người có quyền APPROVE. Các workflow tài chính hoặc gọi dịch vụ ngoài chưa được mở.
- Tìm kiếm dùng full text và catalog hiện thời. Vector, rerank, attachment ngoài văn bản và các adapter Gemini/Groq/Anthropic/compatible còn ở thiết kế. SLA, tải cao, khả năng truy hồi danh mục lớn và chất lượng model cần dữ liệu đo riêng.
- Các workflow GĐ3 dùng mẫu có giới hạn. Trình dựng workflow tùy biến, Agent chuyên biệt, Facebook Live, marketing theo consent và hóa đơn thuộc lộ trình sau.
- Dispatcher đang kích hoạt workflow từ InventoryLow, lịch hỗ trợ báo cáo tài chính ngày/tuần. Các sự kiện nghiệp vụ đã ghi vào outbox Giai đoạn 2 có thể mở handler riêng sau khi chốt chính sách của từng Agent. Luồng dùng tool do backend chọn. Chất lượng chọn tool bằng model thật cần đợt đánh giá riêng.
- Mô phỏng và QA chạy Edge cục bộ. Screen reader, bàn phím ảo của thiết bị thật, WCAG đầy đủ và INP thực địa cần kiểm thêm.
- OQ-01, OQ-02 và OQ-08 về VNPAY, GHN, merchant, đổi trả và giá vốn giữ mốc xác nhận của Giai đoạn 2.

[Các câu hỏi](18_OPEN_QUESTIONS.md) · [Lộ trình](16_DEVELOPMENT_ROADMAP.md)
