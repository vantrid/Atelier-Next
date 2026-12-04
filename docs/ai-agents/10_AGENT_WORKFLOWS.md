# Workflow Giai đoạn 4

Đầu vào đi qua API, sự kiện outbox hoặc lịch có múi giờ. Backend xác thực actor và tenant, ghi công việc vào ai_runs và claim bằng lease. Chat được ưu tiên hơn marketing và báo cáo. Bước tool lưu nguồn đã kiểm. Workflow lịch và sự kiện dùng cùng idempotency key và bảng audit.

| Nhóm | Trigger | Kết quả |
| --- | --- | --- |
| Sales và CSKH | Tin nhắn, yêu cầu hỗ trợ | Thẻ SKU, hồ sơ đơn, giỏ hoặc handoff |
| Product | InventoryReceived, đề nghị thủ công | Intake, snapshot, approval, đăng |
| Marketing | Lịch hoặc chọn sản phẩm | Chiến dịch, nội dung, approval, chứng từ mock |
| Operations và Supplier | Thay đổi chứng từ, lịch, yêu cầu chủ động | Cảnh báo hoặc đề xuất nhập |
| Analytics và Owner | Lịch, ngày báo cáo, câu hỏi | Báo cáo nguồn và việc ưu tiên |

[Sequence Diagram](../diagrams/12_PHASE_04_AGENTS.md) · [Execution](../../apps/api/src/ai-platform/orchestrator.ts)
