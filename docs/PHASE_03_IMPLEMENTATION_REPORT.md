# Giai đoạn 3 · Báo cáo triển khai

## Kiến trúc và dữ liệu

Tiếp tục dùng Next.js, NestJS, TypeScript, PostgreSQL/RLS, PostgreSQL Queue và worker Giai đoạn 2. Gateway dùng HTTP fetch và Zod. Retrieval dùng tìm kiếm từ khóa và dữ liệu nghiệp vụ hiện thời. Hội thoại SSE theo cửa sổ ngắn. [ADR](09_SYSTEM_ARCHITECTURE.md)

| Migration | Thay đổi |
| --- | --- |
| 006 | Provider, model, tuyến nhiệm vụ, sức khỏe, cấu hình shop/Agent, giữ quota |
| 007 | Tài liệu, bản, chỉ mục và hội thoại, lưu tham chiếu giỏ |
| 008 | Workflow, bước, biên nhận event, lịch, approval, mock publication, thông báo và usage |
| 009 | Hỗ trợ kỹ thuật và quyền đọc trace theo yêu cầu |

Mốc bảo toàn trạng thái trước sửa là `60b1da2`, ref `refs/atelier-backups/phase3-20261204-115031`. Bản nén và manifest nằm trong `.atelier/phase3-backup-20261204-115031`. Test nâng cấp snapshot sản phẩm từ migration 005 trong PostgreSQL cô lập.

## Các luồng

- Chat Nếp Studio và Mộc Dịu dùng nguồn tri thức, chọn SKU theo ngữ cảnh, kiểm giá và tồn. Khách thao tác giỏ và tự xác nhận đơn ở checkout.
- InventoryLow tạo đề xuất nhập. Lịch tạo báo cáo tài chính từ chứng từ. Sổ có biên nhận event và mốc lịch đã dùng.
- Worker xử lý đăng bản nháp và phát hành Facebook mock sau duyệt. Kiểm hash, version và reviewer ngay trước khi thực thi.
- Handoff dùng inbox, thông báo, claim, phân công lại, trả lời, đóng hoặc trả AI. Hỗ trợ kỹ thuật nền tảng dùng trace giới hạn trong một giờ theo chấp thuận của chủ shop.
- Bốn khu vực có màn hình hoạt động thực tế. UI giữ branding và Design System. Registry nghiên cứu nhiều hãng với adapter OpenAI Responses có transport kiểm thử cô lập và opt-in nhiều lớp.

API shop đặt dưới `/api/ai-center` qua BFF và dùng host đã phân giải để chọn tenant. API `/api/platform/ai-center` phục vụ registry, quota, giám sát và yêu cầu hỗ trợ. Khách thay đổi giỏ bằng hành động rõ ràng trên thẻ. Worker có quyền phát hành sản phẩm chỉ sau approval còn hiệu lực. Facebook kết thúc ở chứng từ mô phỏng.

[Ma trận API](12_API_SPECIFICATION.md) · [Hồ sơ AI](ai/00_AI_SYSTEM_OVERVIEW.md) · [Công cụ](ai/05_AI_TOOLS.md) · [Ảnh và QA](ui-ux/PHASE_03_VISUAL_QA_REPORT.md)
