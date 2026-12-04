# Giai đoạn 5 · UI/UX

| Vai trò | Màn hình và luồng |
| --- | --- |
| Platform Admin | Website, wizard 11 bước, registry domain, plan, thuê bao, chứng từ, thanh toán mock, giám sát và hỗ trợ |
| Owner | Dịch vụ nền tảng, kỳ, quyền, AI usage, chứng từ CSV, giao dịch mock, kho tệp, yêu cầu đổi gói và ticket |
| Staff | Đơn hàng và phiếu nhập hiện có, chuẩn bị hồ sơ nguồn SKU và kiểm tra theo quyền |
| Khách | Trải nghiệm storefront, trạng thái bảo trì hoặc giới hạn và hỗ trợ đơn đã phát sinh |

Giao diện kế thừa Design System, native dialog, trạng thái tải/lỗi và phản hồi cạnh thao tác. Website có preview theo template, account invite ẩn mã theo mặc định. Playwright chạy trên Edge với hệ thống backend fixture. [Nghiên cứu](PHASE_05_UI_UX_RESEARCH.md) · [Kịch bản](../../tests/e2e/phase5.spec.ts)
