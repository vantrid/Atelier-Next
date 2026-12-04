# Giai đoạn 3 · Kiểm tra responsive

Playwright Edge đặt viewport lần lượt ở 360, 390, 768, 1024, 1280, 1440 và 1920 px trên năm màn hình có dữ liệu. Điều kiện kiểm đạt khi `document.documentElement.scrollWidth` nhỏ hơn hoặc bằng độ rộng viewport. Tại 390 × 844, UX3-03 kiểm thêm ô nhập và nút gửi nằm trọn trong viewport sau phản hồi. Nhân viên thao tác trả lời ở desktop và bàn giao lại AI ở mobile.

| Màn hình | Số phép đo chiều rộng | Minh chứng |
| --- | ---: | --- |
| Tổng quan AI nền tảng | 7 | [Edge JSON](evidence/phase-03/platform.json) |
| Tổng quan AI chủ shop | 7 | [Edge JSON](evidence/phase-03/owner.json) |
| Hộp thư AI có hội thoại đang mở | 7 | [Edge JSON](evidence/phase-03/staff.json) |
| Chat cửa hàng Nếp Studio có thẻ sản phẩm | 7 | [Edge JSON](evidence/phase-03/chat-nep.json) |
| Chat cửa hàng Mộc Dịu có thẻ sản phẩm | 7 | [Edge JSON](evidence/phase-03/chat-moc.json) |

Sidebar kế thừa điều hướng responsive Giai đoạn 2. Hộp thư về một cột và ẩn danh sách trong khi đọc hội thoại. Menu AI xuống hàng ở màn hình hẹp. Timeline cho phép ngắt chuỗi mã dài. Dialog và transcript có vùng cuộn riêng. Bàn phím ảo và hành vi cuộn trên thiết bị thật vẫn cần kiểm định bổ sung. [Visual QA](PHASE_03_VISUAL_QA_REPORT.md)
