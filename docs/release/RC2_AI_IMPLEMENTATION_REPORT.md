# Triển khai AI Runtime RC.2

Worker và state machine hiện có nhận yêu cầu từ hội thoại, chủ shop, lịch và sự kiện. Với một tenant và một Agent đã duyệt, worker ràng buộc câu hỏi mẫu, giới hạn lịch sử và chuyển cho Groq chọn trong các công cụ đọc được phép. Mỗi kết quả do Tool Registry truy xuất và chiếu thành trường cho phép. Lượt soạn JSON Schema tách khỏi lượt tool calling. Backend kiểm mã căn cứ, hành động, trạng thái, quyền và dữ liệu trước khi trả lời, chuyển người hoặc tạo đề xuất chờ duyệt. [Model GPT-OSS 20B](https://console.groq.com/docs/model/openai/gpt-oss-20b) · [Local tool calling](https://console.groq.com/docs/tool-use/local-tool-calling) · [JSON Schema](https://console.groq.com/docs/structured-outputs)

```mermaid
flowchart LR
  A[Yêu cầu hoặc trigger] --> B[Worker kiểm quyền và quota]
  B --> C[Groq chọn công cụ đọc]
  C --> D[Registry đọc dữ liệu trong tenant]
  D --> E[Groq chọn căn cứ hoặc soạn bản nháp]
  E --> F[Backend kiểm kết quả và phiên bản]
  F --> G[Trả lời hoặc ghi đề xuất nội bộ]
  F --> H[Người có quyền duyệt]
  F --> I[Chuyển giao]
  H --> J[Thực thi nghiệp vụ đã duyệt]
```

- Cổng dữ liệu mẫu sử dụng `pilot-ai-fixtures`, một tenant và một Agent cho mỗi phê duyệt. Chat và Owner chỉ gửi câu mẫu khớp chính xác, tối đa hai câu khách trước đã có trong danh sách. Mã đơn, UUID, người mua, địa chỉ, số điện thoại, tin nhắn tự do và chuỗi suy luận ở lại hệ thống. Sản phẩm và đoạn chính sách bằng văn bản được đối chiếu với nội dung fixture dùng chung với seeder.
- Mỗi lượt Groq giữ giới hạn tổ chức và quota tenant/Agent. Runtime có tối đa hai lượt công cụ được chọn theo thứ tự, sau đó một lượt soạn JSON riêng. Workflow kiểm lease, revision, Agent, credential và thời hạn phê duyệt trước dispatch, lúc nhận tool và khi commit. Trần cấu hình 20 RPM, 800 RPD, 6.000 TPM, 160.000 TPD tiếp tục lấy mức thấp hơn từ giới hạn đã xác nhận. [Giới hạn Groq](https://console.groq.com/docs/rate-limits)
- Worker đọc lại giá, tồn, giỏ, đơn và nguồn policy khi đưa ra kết quả phục vụ khách. Mã căn cứ sai, lệnh ngoài quyền, dữ liệu thiếu hoặc lỗi provider có trạng thái rõ ràng. Hành động người mua dùng idempotency và thao tác trực tiếp. Cửa sổ lưu hội thoại tối đa 720 giờ bao gồm dữ liệu workflow gắn với chat.
- Migration 018 thêm loại phê duyệt fixture, bằng chứng smoke theo fingerprint credential và nguồn quan sát transport hoặc Live fixture. Usage thử nghiệm tiếp tục nằm ngoài tính phí. Backup logic bỏ fingerprint và chứng cứ smoke. Restore tắt provider và xóa phê duyệt cũ.

API công khai giữ các tuyến conversation, workflow và approval đã có. API quản trị Groq trả trạng thái cổng và số phản hồi quan sát theo nguồn trong 24 giờ. UI hiện nguồn ở chat, staff inbox, chủ shop, bản duyệt, sản phẩm, Marketing và Control Center. [Mã điều phối](../../apps/api/src/ai-platform/groq-runtime.ts) · [Migration](../../db/migrations/018_ai_runtime_readiness.sql)
