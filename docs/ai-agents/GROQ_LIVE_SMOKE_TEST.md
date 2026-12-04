# Kịch bản Groq Live với fixture

Trạng thái bàn giao là chờ xác nhận tổ chức Free Plan, credential, giới hạn Console và quyền gửi fixture. Bộ hồi quy chạy với egress tắt. Usage Live và chi phí xác minh chưa có dữ liệu.

| Bước | Lượt tối đa khi duyệt thử |
| --- | ---: |
| Văn bản tiếng Việt ngắn | 1 |
| Một local tool và lượt gửi lại tool result | 2 |
| JSON Schema strict | 1 |
| Streaming | 1 |

Dùng luồng trên sau khi chủ nền tảng xác nhận. Lưu request ID, tính năng, kết quả, trạng thái, usage và lỗi đã che dữ liệu. Ngưỡng là tối đa mười lượt cho cả đợt đầu, có tính tiếp nối. Tạm dừng nếu đạt trần, credential sai hoặc xuất hiện dấu hiệu tài khoản không còn ở Free Plan. [Cấu hình](16_LIVE_PROVIDER_SETUP.md) · [Mã fixture](../../apps/api/src/ai-platform/groq-smoke.ts)
