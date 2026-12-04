# Giai đoạn 5 · Visual QA

Các ảnh chụp qua Playwright Edge từ bản build cục bộ với tài khoản và dữ liệu fixture.

| Luồng | Ảnh |
| --- | --- |
| Cung cấp website | [Wizard desktop](screenshots/phase-05/01-website-wizard.png) · [Wizard mobile](screenshots/phase-05/02-website-wizard-mobile.png) · [Bàn giao](screenshots/phase-05/03-website-handover.png) |
| Storefront | [Đồ gia dụng desktop](screenshots/phase-05/04-homeware-storefront.png) · [Đồ gia dụng mobile](screenshots/phase-05/05-homeware-storefront-mobile.png) |
| Domain | [Domain Registry](screenshots/phase-05/06-domain-registry.png) |
| Billing | [Chứng từ nền tảng](screenshots/phase-05/07-platform-billing.png) · [Owner](screenshots/phase-05/08-owner-billing.png) · [Owner mobile](screenshots/phase-05/09-service-center-mobile.png) · [Đối soát](screenshots/phase-05/10-reconciled-statement.png) |
| Hỗ trợ và nhân viên | [Ticket hỗ trợ](screenshots/phase-05/11-support-center.png) · [Staff Portal](screenshots/phase-05/12-staff-workspace.png) |

Đã rà bố cục, preview trước khi cấp site, vùng bảng, nhãn trạng thái và drawer. Sau đối soát, thẻ tổng hợp được làm mới cùng dữ liệu chi tiết và được đối chiếu trong lần chụp lại. Ảnh bàn giao chụp khi liên kết kích hoạt đang ẩn. DNS và payment hiển thị trạng thái từ database. [Kịch bản](../../tests/e2e/phase5.spec.ts)
