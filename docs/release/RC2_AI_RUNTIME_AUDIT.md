# Kiểm định đường thực thi AI của RC.1

Working tree trước khi sửa khớp tree `5d965028b1043e7d403eed420d2cd530f8b91845` của release `4d631d8`. Checkpoint riêng `fc647ff` giữ cùng nội dung. SHA-256, 562 tệp và schema 017 được xác minh từ ZIP. Build, 72 Vitest, 30 Playwright Edge và staging TLS đã chạy lại trong thư mục giải nén. [Biên bản RC.1](01_SOURCE_CODE_VERIFICATION.md)

| Lớp | Hành vi quan sát trong RC.1 |
| --- | --- |
| Logic backend | `shoppingIntent` nhận dạng một số cụm tiếng Việt, `gatherChat` đọc tri thức, chọn catalog, so giỏ hoặc tra đơn. `gatherBusiness` chọn báo cáo, vận hành và việc chờ. Giá, tồn SKU, doanh thu, hồ sơ đơn và quyền đến từ nghiệp vụ PostgreSQL. |
| Mock | Route mặc định trong Registry trỏ tới MockProvider. Worker nhận quyết định `SUMMARY_READY` đã cấu hình sau khi gom căn cứ. Câu trả lời và số liệu do backend dựng. |
| Transport fixture | P6-02 giả lập HTTP của Groq cho tám Agent. Hai lượt mỗi Agent chứng minh schema, quota, công cụ và commit nghiệp vụ. Provider trên Internet có 0 cuộc gọi. |
| Quyết định mà model có thể tạo | Cổng opt-in gửi công cụ duy nhất `read_workflow_evidence`. Backend đã quyết định nhiệm vụ và gom dữ liệu trước lượt đầu. Lượt thứ hai chỉ gửi số, boolean và loại căn cứ, nhận `SUMMARY_READY` hoặc `REVIEW_NEEDED`. |
| Hành động nghiệp vụ | Tool Registry kiểm allowlist, schema và RBAC trong tenant. Conversation Engine kiểm chủ sở hữu và revision. Phê duyệt lưu snapshot và digest. Worker kiểm lại trước khi đăng sản phẩm hoặc ghi chứng từ Facebook mock. |

Giới hạn trọng tâm là model chưa chọn được giữa các công cụ nghiệp vụ và chưa soạn được nội dung theo ngữ cảnh. Người vận hành cũng chưa có bằng chứng phân biệt lượt HTTP fixture với phản hồi Groq thật trên cùng màn hình. Luồng kiểm căn cứ cũ tiếp tục tồn tại để so sánh. [Workflow RC.1](04_AI_EXECUTION_AUDIT.md) · [Orchestrator](../../apps/api/src/ai-platform/orchestrator.ts) · [Gateway](../../apps/api/src/ai-platform/gateway.ts) · [Registry](../../apps/api/src/ai-platform/registry.ts) · [Ledger](../../apps/api/src/ai-platform/ledger.ts)
