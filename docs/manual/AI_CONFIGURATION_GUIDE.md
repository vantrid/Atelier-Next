# Cấu hình AI cho người vận hành

Mặc định egress tắt, model Groq openai/gpt-oss-20b, ngân sách 0 VNĐ và retention hội thoại tối đa 720 giờ. Facebook tiếp tục mô phỏng. Biểu đồ usage phân biệt mock, fixture và số liệu có đối soát.

RC.2 có cổng riêng cho điều phối dữ liệu mẫu. Chạy smoke ở cụm pilot mẫu, kiểm bốn kiểu đã thành công bằng cùng credential rồi xin duyệt theo từng Agent. [Thiết lập và dữ liệu được phép gửi](../release/RC2_AI_LIVE_SETUP.md)

## Smoke Groq sau khi đủ điều kiện

1. Chủ nền tảng đối chiếu Free Plan và model trong Groq Console, ghi Limits tổ chức, vùng xử lý, Data Controls, giới hạn lượt và phạm vi fixture. Không dán credential vào chat.
2. Nạp GROQ_API_KEY vào môi trường máy chủ qua secret store cục bộ. Khởi chạy có chủ đích với ATELIER_AI_EGRESS=groq-fixtures. Không bật egress từ chuỗi regression hoặc staging mặc định.
3. Mở **Trung tâm AI → Groq Free Plan → Xác nhận điều kiện thử nghiệm**. Điền giới hạn theo Console và số lượt được duyệt, tối đa 10, rồi thử các kiểu TEXT, TOOLS, STRUCTURED và STREAM. Số lượt bao gồm tiếp nối và retry.
4. Ghi số đo thật, mã lỗi, nguồn và cửa sổ phê duyệt. Dừng và tắt egress khi hết lượt, sai credential hoặc không còn xác minh Free Plan.

## Workflow trên fixture sau smoke và phê duyệt riêng

Chạy môi trường pilot loopback với ATELIER_AI_EGRESS=groq-workflow-fixtures và ATELIER_GROQ_WORKFLOW_SHOP chọn nep, moc hoặc bep. Form duyệt chọn một Agent và số lượt của đợt. Chỉ duyệt trên cụm dữ liệu tổng hợp. Dùng yêu cầu của người dùng, lịch hoặc sự kiện phù hợp rồi theo dõi trạng thái. Workflow đọc lại căn cứ theo quyền, Groq chỉ nhận dữ liệu tổng hợp đã định kiểu. Dùng nút **Tắt Groq** và khởi động lại với egress tắt khi kết thúc.

[Ảnh Groq](../ui-ux/screenshots/phase-06/admin-groq.png) · [Thực thi AI](../release/04_AI_EXECUTION_AUDIT.md) · [Đánh giá đã chạy](../release/05_GROQ_LIVE_EVALUATION.md)
