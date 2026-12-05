# Các Agent và công cụ

| Agent | Công việc được kiểm cục bộ | Tác dụng bắt buộc có người |
| --- | --- | --- |
| SHOPPING | Tư vấn theo ngân sách, đọc SKU và hỗ trợ giỏ | Khách xác nhận đặt và trả tiền |
| SUPPORT | Chính sách, tra cứu đơn, nhận ngoại lệ và handoff | Staff xử lý khi thiếu căn cứ hoặc quota |
| PRODUCT | Đọc phiếu nhận và chuẩn bị bản nháp | Duyệt trước đăng |
| MARKETING | Chiến dịch và nội dung, phân lịch, Facebook Mock | Duyệt nội dung, ban hành và ngân sách theo chính sách |
| OPERATIONS | Tồn thấp, đơn tồn, cảnh báo và lịch | Điều chỉnh thực tế do người đúng quyền |
| SUPPLIER | Đề xuất dựa trên số bán, tồn và hàng đang về | Không gửi đơn hoặc cam kết thay shop |
| ANALYTICS | So sánh kỳ và số liệu có chứng từ | Các quyết định kế toán do owner |
| OWNER | Tổng hợp vận hành, tài chính, quota và việc cần duyệt | Các thay đổi quan trọng đi qua workflow được duyệt |

Registry có **21 công cụ** nghiệp vụ. Groq fixture chỉ chạy công cụ đọc ánh xạ tới registry và giữ quota, lease, audit. Worker và backend giữ quy tắc nghiệp vụ. P6-02 kiểm tám nhóm qua transport. Live và chất lượng model còn chờ.

[Danh mục tool](07_AI_TOOLS_CATALOG.md) · [Registry](../apps/api/src/ai-platform/tools.ts) · [Đường thực thi](release/04_AI_EXECUTION_AUDIT.md) · [Evaluation](release/05_GROQ_LIVE_EVALUATION.md)
