# Giai đoạn 4 · Báo cáo UI/UX

Playwright Edge chạy trên bản production cục bộ. Storefront dùng thương hiệu Nếp Studio và Mộc Dịu. Quản trị nền tảng dùng màu navy, owner dùng xanh sâu, staff dùng slate theo Design System.

| Vai trò | Luồng đã kiểm |
| --- | --- |
| Nền tảng | Mở Groq Free Plan, xem ngân sách và hạn mức, modal xác nhận, trạng thái probe khóa |
| Chủ shop | Bật quy tắc tự động, xem phiếu nhận, duyệt đăng, cấu hình Page mock, thêm lịch, xem vận hành và so sánh kỳ |
| Nhân viên | Mở thông báo khiếu nại, nhận việc, xem ngữ cảnh, gửi phản hồi và trao lại AI |
| Khách | Chat có thẻ giá/tồn của hai shop, cập nhật giỏ, mở checkout và thấy phản hồi nhân viên |

Các lỗi runtime được theo dõi trên trang chính của kịch bản. Snapshot dùng dữ liệu thử nghiệm vai trò thật. [Bộ test Edge](../../tests/e2e/phase4.spec.ts) · [Visual QA](PHASE_04_VISUAL_QA_REPORT.md) · [Responsive](PHASE_04_RESPONSIVE_REPORT.md) · [Accessibility](PHASE_04_ACCESSIBILITY_REPORT.md)
