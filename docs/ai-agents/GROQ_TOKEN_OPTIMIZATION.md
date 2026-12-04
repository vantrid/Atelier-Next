# Tối ưu token

Adapter mặc định reasoning low, từ 256 output cho smoke và trần cứng 1.024. Dự trữ bảo thủ theo kích thước UTF-8 của prompt, schema và giới hạn output cộng overhead. Chế độ tool trả tối đa một function call mỗi lượt và tối đa bốn lần thực thi trong vòng chung. Smoke tool đơn dùng tối đa một lần tiếp nối.

Số token reasoning chỉ dùng như chi tiết khi có metadata. Token tính phí dự kiến dựa trên input và output mà provider trả. Workflow dữ liệu đơn giản dùng hàm nghiệp vụ trong PostgreSQL và Node.js. Retrieval ưu tiên từ khóa và catalog. [Nghiên cứu](GROQ_INTEGRATION_RESEARCH.md) · [Adapter](../../apps/api/src/ai-platform/groq.ts)
