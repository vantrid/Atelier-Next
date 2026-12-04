# Giai đoạn 3 · Kiểm thử giao diện điều phối AI

Playwright dùng Microsoft Edge trên bản production build chạy cục bộ với PostgreSQL cô lập. Tài khoản, sản phẩm, tài liệu tri thức và thông điệp là dữ liệu kiểm thử. Tên và màu hai cửa hàng tiếp tục lấy từ cấu hình tenant.

| Ca | Thao tác đã kiểm |
| --- | --- |
| UX3-01 | Tạo provider mock, kiểm tra model, đọc trạng thái hạ tầng, danh sách Agent, chính sách và bộ lọc workflow. |
| UX3-02 | Tạo và kích hoạt bản tri thức, lưu lịch, tạo báo cáo, đọc timeline và bảng mức sử dụng có nguồn. |
| UX3-03 | Hỏi sản phẩm và hỏi tiếp ở hai shop, dùng gợi ý, cập nhật giỏ, đọc giá/tồn, lỗi kết nối SSE và phục hồi. |
| UX3-04 | Khách yêu cầu nhân viên, nhân viên mở thông báo, nhận việc, trả lời và trao lại hội thoại cho AI. |
| UX3-05 | Xem snapshot và xác nhận đăng sản phẩm hoặc phát hành Facebook mô phỏng. |
| UX3-06 | Chủ shop cho phép đọc trace, quản trị nhận yêu cầu và xem trace giới hạn, đóng hỗ trợ. |
| UX3-07 | Gọi API ngoài quyền từ tài khoản khách, mở chat bằng bàn phím, tải danh sách, mất mạng, thử lại và phiên hết hiệu lực. |

Ca kiểm tra trên trang chính thu thập `pageerror` trong trình duyệt. Quyền truy cập, tính nhất quán dữ liệu và thu hồi phiên đối với stream được kiểm bổ sung bằng API/PostgreSQL. UX3-03 dùng lỗi kết nối chủ động để kiểm chuyển sang lấy snapshot định kỳ rồi trở lại SSE. Các trạng thái còn lại được ghi theo màn hình trong danh mục. [Kiểm thử Edge](../../tests/e2e/phase3.spec.ts) · [Kiểm thử API](../../tests/core/foundation.test.mjs) · [Danh mục màn hình](05_SCREEN_INVENTORY.md)

[Visual QA](PHASE_03_VISUAL_QA_REPORT.md) · [Responsive](PHASE_03_RESPONSIVE_REPORT.md) · [Accessibility](PHASE_03_ACCESSIBILITY_REPORT.md) · [Hiệu suất](PHASE_03_PERFORMANCE_REPORT.md)
