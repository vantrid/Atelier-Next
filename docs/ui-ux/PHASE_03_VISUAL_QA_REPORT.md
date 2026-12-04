# Giai đoạn 3 · Visual QA trên Edge

Ảnh được Playwright chụp từ bản production chạy cục bộ. Màn hình quản trị dùng dữ liệu PostgreSQL của phiên test. Mọi URL, tài khoản và trường nghiệp vụ ở các ảnh là fixture. Tên credential và số bí mật không được hiển thị trên các màn hình kỹ thuật.

| Khu vực | Ảnh đã chụp và rà soát |
| --- | --- |
| Quản trị nền tảng · 1440 px | [Tổng quan AI](screenshots/phase-03/01-platform-ai.png), [provider](screenshots/phase-03/02-provider.png), [model](screenshots/phase-03/03-model.png), [Agent và hạn mức](screenshots/phase-03/04-agent-va-han-muc.png), [giám sát workflow](screenshots/phase-03/05-workflow-monitor.png), [trace hỗ trợ](screenshots/phase-03/51-platform-trace.png) |
| Chủ shop · 1440 px | [Tổng quan AI](screenshots/phase-03/10-owner-ai.png), [kho tri thức](screenshots/phase-03/11-kho-tri-thuc.png), [lịch](screenshots/phase-03/12-lich-tu-dong.png), [timeline báo cáo](screenshots/phase-03/13-timeline-bao-cao.png), [usage](screenshots/phase-03/14-usage-shop.png), [duyệt sản phẩm](screenshots/phase-03/40-phe-duyet.png), [Facebook mô phỏng](screenshots/phase-03/41-ket-qua-marketing.png), [yêu cầu hỗ trợ](screenshots/phase-03/50-owner-ho-tro.png) |
| Nhân viên · 1440 và 390 px | [Thông báo](screenshots/phase-03/30-thong-bao-handoff.png), [hộp thư desktop](screenshots/phase-03/31-staff-inbox.png), [hộp thư mobile](screenshots/phase-03/32-staff-inbox-mobile.png) |
| Storefront · 390 px | [Nếp Studio](screenshots/phase-03/20-chat-nep-mobile.png), [Mộc Dịu](screenshots/phase-03/20-chat-moc-mobile.png) |

Ảnh đầu tiên ở 390 px cho thấy ô nhập nằm sát mép dưới và nút gửi khuất dưới vùng nhìn. Bố cục mới cho ô nhập và nút gửi nằm cùng hàng. Nội dung chat dài cuộn trong transcript và tự đưa phần đầu phản hồi mới vào vùng đọc. Bài Edge kiểm tra ô nhập, nút gửi và nút chuyển nhân viên nằm trọn trong viewport sau khi nhận thẻ sản phẩm ở cả hai shop. [Bố cục chat](../../apps/web/src/app/ai-platform.css) · [Ca kiểm UX3-03](../../tests/e2e/phase3.spec.ts)
