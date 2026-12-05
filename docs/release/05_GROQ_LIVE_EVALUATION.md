# Đánh giá Groq

| Mức kiểm chứng | Quan sát |
| --- | --- |
| Dataset tiếng Việt | 128 tình huống đã thiết kế cho hai ngành. Runner ghi trạng thái theo từng ID. |
| Phân loại xác định | 14 tình huống đã chạy và 14 lần khớp kỳ vọng. 114 tình huống trong bộ chưa được chạy theo từng ID. |
| Hợp đồng workflow | 8 nhóm, 16 lượt Groq transport fixture, quyền và căn cứ qua PostgreSQL cô lập. |
| Groq Live | **BLOCKED**, 0 request thực. Chưa có số token, độ trễ provider hoặc kết luận chất lượng model thật. |

Chủ nền tảng cần xác nhận tổ chức đang dùng Free Plan, số liệu Limits theo model, credential lưu trực tiếp phía máy chủ, Data Controls và vùng xử lý, số lượt và phạm vi dùng dữ liệu tổng hợp. Đợt smoke đầu tối đa 10 lượt gồm continuation và retry, trong một giờ. Dừng khi sai credential, chạm giới hạn hoặc không còn đủ bằng chứng Free Plan. Kiểm TEXT, TOOLS, STRUCTURED và STREAM bằng endpoint probe riêng.

Đánh giá workflow dùng phê duyệt riêng theo nhóm. Đợt một làm SHOPPING và SUPPORT. Đợt hai làm PRODUCT và MARKETING. Đợt ba đi qua OPERATIONS, SUPPLIER, ANALYTICS và OWNER. Ghi từng ID, đối chiếu công cụ, số liệu, mức tuân thủ quyền, chuyển giao và đơn vị usage do Groq báo. Không đưa dữ liệu khách hàng thật vào đợt thử nghiệm.

Groq công bố Free Plan tham khảo cho model GPT-OSS 20B ở thời điểm đọc 05/12/2026 là 30 RPM, 1.000 RPD, 8.000 TPM và 200.000 TPD. ATELIER chốt trần 20/800/6.000/160.000 và lấy mức thấp hơn từ tổ chức hoặc header có thông tin. Structured output dùng lượt riêng với tool hoặc streaming, theo khả năng trong tài liệu chính thức. [Model](https://console.groq.com/docs/model/openai/gpt-oss-20b) · [Rate limits](https://console.groq.com/docs/rate-limits) · [Structured Outputs](https://console.groq.com/docs/structured-outputs)

[Runner](../../scripts/evaluate-agents.mjs) · [Kết quả 128 dòng](../ui-ux/evidence/phase-06/ai-evaluation.json) · [Cấu hình cho người vận hành](../manual/AI_CONFIGURATION_GUIDE.md)
