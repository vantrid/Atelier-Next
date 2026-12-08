# Rà soát AI Runtime

Runtime hiện chọn tối đa hai công cụ đọc tuần tự, sau đó soạn JSON theo schema. Câu chat synthetic khớp danh sách đã duyệt và dùng ngữ cảnh gần nhất đã lọc. Giá, tồn, tài chính và quyền lấy từ backend. Bản nháp có bằng chứng và duyệt theo version. Giao dịch mua cần thao tác trực tiếp từ khách.

Hồi quy giữ trường hợp thu hồi Agent giữa hai bước, quota, tenant, đối số tool, giá đọc lại, ô nhiễm prompt và bàn giao người. Hồ sơ Live cần phân biệt hiểu tiếng Việt, ý định, context nhiều lượt, chọn công cụ, chọn căn cứ và chất lượng câu trả lời. Việc mở câu hỏi tự do và tăng số bước chờ số đo model thật và phạm vi dữ liệu được duyệt. Khi xem xét tăng bước, đo token và thời gian theo từng bước, số lượt/Agent, độ trễ P95, tỷ lệ bàn giao và tài liệu phân quyền. [Mã Runtime](../../apps/api/src/ai-platform/groq-runtime.ts) · [Kiểm thử Runtime](../../tests/core/rc2-runtime.test.mjs) · [Cổng Live](01_GROQ_LIVE_REPORT.md)
