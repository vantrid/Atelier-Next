# Chính sách ngân sách 0 VNĐ

Model được duyệt là openai/gpt-oss-20b trên Groq Free Plan. Hợp đồng ATELIER dùng một endpoint on-demand, khóa model và chặn tuyến runtime OpenAI hoặc fallback trả phí. Cấu hình môi trường tự thân chỉ cho biết yêu cầu bật egress. Trạng thái Free Plan phải do chủ nền tảng đối chiếu ở Console và ghi nhận theo thời hạn. [Billing FAQ](https://console.groq.com/docs/billing-faqs)

Khóa máy chủ và xác nhận fixture đều cần thiết cho smoke. Mỗi xác nhận kéo dài một giờ, tối đa mười yêu cầu. ATELIER không đăng ký gói, thêm thẻ hoặc thay tài khoản khi chạm trần. Màn hình ghi 0 VNĐ là **ngân sách**. Chi phí xác minh phụ thuộc dữ liệu đối soát. [Hướng dẫn](16_LIVE_PROVIDER_SETUP.md) · [Rào chắn](../../apps/api/src/ai-platform/groq-rate.ts)
