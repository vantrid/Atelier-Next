# Kiểm định tám Agent

Giữ bộ 128 tình huống gốc. Báo cáo theo ID có dữ liệu đầu vào mẫu, điều kiện quyền, nguồn, công cụ, kết quả, token và độ trễ khi có. Tám Agent có các tình huống transport riêng. Từng đợt Live chỉ mở sau bốn smoke thật bằng cùng khóa và phê duyệt riêng cho từng Agent, tối đa 3 request mỗi Agent.

| Đợt | Agent | Cần đối chiếu khi Live | Trạng thái Live |
| --- | --- | --- | --- |
| 1 | Sales và Customer Service | Ngân sách, SKU, tồn, chính sách đúng tenant, đơn chính chủ và chuyển giao | BLOCKED |
| 2 | Product và Marketing | Bản nháp có nguồn, tiếng Việt, đúng danh mục, duyệt đúng snapshot, Facebook Mock | BLOCKED |
| 3 | Operations và Supplier | Tồn thấp, đơn chậm, căn cứ lượng nhập, thời gian giao chưa biết khi thiếu hồ sơ | BLOCKED |
| 4 | Analytics và Owner | Doanh thu, phí và kỳ đúng báo cáo, lợi nhuận thiếu chứng từ và ưu tiên xử lý | BLOCKED |

[Kế hoạch và câu hỏi từng Agent](../release/RC2_GROQ_AGENT_TRIAL_PLAN.md) · [Bằng chứng theo trường hợp](evidence/evaluation.json)
