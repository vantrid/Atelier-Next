# Giai đoạn 4 · Báo cáo triển khai

## Kiến trúc và bảo toàn dữ liệu

Giữ Next.js, NestJS, TypeScript, PostgreSQL/RLS, worker và PostgreSQL Queue. Checkpoint `a6f7b0a` và archive nguồn dùng index Git riêng. Thư mục backup là `.atelier/phase4-backup-20261204-165506`. Migration 001–009 giữ nội dung trước triển khai. [Ma trận baseline](ai-agents/PHASE_04_BASELINE_MATRIX.md) · [ADR](09_SYSTEM_ARCHITECTURE.md)

| Migration | Nội dung |
| --- | --- |
| 010 | Provider Groq, model cố định, control tổ chức, lượt giữ token, giới hạn shop và Agent theo ngày |
| 011 | Các loại workflow/schedule mới, intake, chiến dịch, Page mock, consent và sự kiện ShipmentFailed |
| 012 | Trần retention 30 ngày và xóa thông báo hội thoại liên quan |

Kiểm nâng cấp riêng từ schema 009 với dữ liệu fixture xác nhận bảo toàn bản ghi sản phẩm và tin nhắn, thu hẹp các thời hạn hội thoại vượt 30 ngày và giữ RLS sau migration. [Kết quả](PHASE_04_TEST_REPORT.md)

## Tám nhóm nghiệp vụ

Sales và CSKH xử lý hỏi theo ngân sách, SKU, tồn, giỏ, hướng checkout, hồ sơ đơn và chuyển giao. Product dùng chứng từ nhận để tạo đề xuất duyệt đăng. Marketing tạo lịch nội dung và chứng từ Facebook mock theo version. Operations đọc sự kiện và số liệu tồn/đơn/giao nhận. Supplier đưa giả định từ lượng bán, nguồn cung và hàng đang về. Analytics đối chiếu kỳ với commerce.finance. Owner tổng hợp công việc và dữ kiện theo câu hỏi. [Hồ sơ Agent](ai-agents/00_AGENT_SYSTEM_OVERVIEW.md)

## Provider và giao diện

Groq Chat Completions và Gateway dùng chung interface. Hạn mức tổ chức cập nhật từ giá trị Console và header đã nhận. Agent ở shop chạy với dữ liệu nghiệp vụ cục bộ và các bước mô phỏng đã có. UI Platform đọc trạng thái Free Plan và ngân sách 0 VNĐ. Owner có các màn hình Product, Marketing, Operations và trợ lý. Staff xử lý handoff, công việc và phê duyệt trong quyền. Storefront giữ thương hiệu từng tenant. [API](12_API_SPECIFICATION.md) · [Ảnh](ui-ux/PHASE_04_VISUAL_QA_REPORT.md)
