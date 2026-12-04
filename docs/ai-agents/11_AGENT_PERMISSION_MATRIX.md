# Ma trận quyền theo Agent

| Nghiệp vụ | Quyền và phạm vi |
| --- | --- |
| Tư vấn, giỏ, đơn và opt-out | Khách chính chủ trong tenant, thao tác giỏ có yêu cầu trực tiếp |
| Vận hành và kho | AI_VIEW để xem, AI_RUN để khởi tạo, ORDERS và INVENTORY để đọc; SHIPPING và RETURNS khóa riêng |
| Đề xuất nhập | PURCHASE và INVENTORY trong shop |
| Báo cáo | FINANCE để đọc; AI_RUN để tạo tác vụ |
| Trợ lý chủ shop | OWNER và cấu hình Agent nguồn đang bật |
| Sản phẩm và Marketing | CATALOG_EDIT hoặc OWNER để chuẩn bị đúng nghiệp vụ, APPROVE để quyết định; báo cáo tài chính vẫn theo FINANCE |
| Provider và quota | PLATFORM_ADMIN trên host nền tảng; credential dưới process environment |
| Handoff | HANDOFF và assignment hoặc OWNER trong shop |

Backend kiểm quyền ở lúc vào API và trước từng bước thực thi. [Ma trận tổng](../05_PERMISSION_MATRIX.md) · [Kiểm tra runtime](../../apps/api/src/ai-platform/runs.ts)
