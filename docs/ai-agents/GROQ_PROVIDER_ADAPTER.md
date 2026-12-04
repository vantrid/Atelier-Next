# Adapter Groq

GroqAdapter implements ProviderAdapter, dùng endpoint HTTPS cố định, ngăn redirect, giới hạn response và thời gian. Chế độ text, tool tuần tự, schema strict và SSE dùng cấu hình riêng. OpenAI Responses vẫn có test hợp đồng. Runtime chọn mock cho công việc của shop khi egress chưa được phép. [Adapter](../../apps/api/src/ai-platform/groq.ts)

Parser giữ phần content, tool call hợp lệ và usage do provider báo. Không lưu trường reasoning. Với SSE, giải mã qua biên chunk và kiểm dấu kết thúc trước khi dùng kết quả tool. Từng tiếp nối cần giữ suất mới. [Fixture](../../tests/fixtures/groq-transport.json) · [Kiểm thử](../../tests/core/groq.test.mjs)
