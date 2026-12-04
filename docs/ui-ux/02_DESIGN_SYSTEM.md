# Design System

Trong Giai đoạn 3, AI Center giữ token màu, kiểu chữ và các kiểu button, badge, dialog của Giai đoạn 2. CSS bổ sung định dạng timeline, bảng theo nhóm, transcript và khung nguồn. Tin nhắn có nhãn AI, khách, nhân viên hoặc hệ thống bên cạnh màu nền. Điều hướng con dùng nav và aria-current. Chat dùng native dialog, focus trở về nút mở khi đóng và dừng nhận SSE khi đóng. [Màn hình và QA](PHASE_03_UI_UX_REPORT.md)

Giữ CSS và component React hiện có. Mở rộng bằng lớp token và component ngữ nghĩa. Các form dùng phần tử HTML gốc, nhãn hiển thị, mô tả lỗi và vùng trạng thái. Dialog và drawer dùng dialog gốc với Esc, focus và nền inert. Lucide phục vụ icon. Biểu đồ đơn giản dùng CSS và dữ liệu ngày thực, cùng bảng nhập liệu để đối chiếu. Việc mở rộng component tập trung vào trường hợp có màn hình sử dụng.

| Nhóm | Quy ước thiết kế |
| --- | --- |
| Màu | Primary xanh sâu cho Shop Owner, navy cho Platform, slate cho Staff. Storefront dùng accent và secondary của tenant. Text sáng/tối được tính từ luminance của màu cấu hình. |
| Surface | Nền neutral, surface trắng, đường viền nhẹ. Success, warning, error và information luôn kèm văn bản. |
| Typography | Manrope Variable và Newsreader Variable, 16px nội dung, 14px nhãn điều khiển, 12–13px metadata. Chỉ số dùng chữ số tabular. |
| Spacing | Bước 4px với 8, 12, 16, 24, 32, 48px. Radius 8px cho control, 12–16px cho panel. |
| Độ sâu | Overlay dùng top layer của trình duyệt. Shadow chỉ hỗ trợ phân biệt dialog hoặc vùng nổi. Focus 3px. |
| Phản hồi | Loading dùng skeleton và văn bản trạng thái. Disabled giữ layout. Success và lỗi hiển thị cạnh thao tác. Chuyển động khoảng 160ms, tắt khi reduced motion. |
| Breakpoint | Mobile đến 600px, navigation compact đến 900px. Lưới và bảng co theo chiều rộng vùng chứa. |

Xem [component library](11_COMPONENT_LIBRARY.md), [responsive](13_RESPONSIVE_DESIGN.md) và [báo cáo accessibility](14_ACCESSIBILITY_REPORT.md).


## Thành phần dùng trong Giai đoạn 4

Lịch nội dung dùng lưới bảy cột và nút ngày có trạng thái chọn. Office giữ navigation con, native dialog và return focus. Groq Control Center đặt trạng thái và ngân sách cạnh số liệu giới hạn. Khung báo cáo có nhãn kỳ, số điểm thực và mô tả nguồn. Chủ shop vẫn dùng cùng thang màu, text và spacing của tenant.

[UI/UX và ảnh](PHASE_04_UI_UX_REPORT.md)

## Giao diện cung cấp website và billing

Wizard dùng danh sách bước có aria-current, preview theo token thương hiệu và form giữ dữ liệu khi quay lại. Registry và bảng chứng từ dùng vùng cuộn có tên, còn lịch sử và ticket chuyển thành một cột trên mobile. Nút CSV, action mock, xác nhận và dấu hiệu TTL có nhãn chữ. Dialog giữ focus và thao tác Escape như Giai đoạn 2–4. [Nghiên cứu SaaS](PHASE_05_UI_UX_RESEARCH.md)
