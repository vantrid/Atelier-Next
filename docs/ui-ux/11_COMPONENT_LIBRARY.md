# Component Library

| Nhóm | Mã dùng chung và ví dụ |
| --- | --- |
| Button, icon button, link và focus | Biến CSS và lớp ở `globals.css`, bổ sung trong `commerce.css`. Dùng trên tìm kiếm, checkout và thao tác portal. |
| Input, textarea, select, checkbox, radio | HTML gốc trong `checkout-ui`, `catalog-admin`, `management`. Switch cài đặt dùng checkbox có nhãn. |
| Search, filter, pager, table | Form URL trên `app/products`, bảng đơn và cột nghiệp vụ trong `order-ui`, `inventory-ui`. |
| Badge, avatar, dropdown, breadcrumb | `commerce/ui`, `workspace` và `commerce/frame`. Text trạng thái giữ ý nghĩa khi đổi màu. |
| Dialog, drawer, xác nhận, disclosure | Native dialog trong `commerce/ui`, details trong album, cấu hình và phê duyệt. |
| Navigation, stepper, timeline | `Workspace`, `Steps`, `Timeline` phục vụ tài khoản, wizard và đơn hàng. |
| Photo, Gallery, File Upload | `commerce/ui`, `product`, `catalog-admin`. Validator phía server mã hóa lại WebP. |
| Metric, biểu đồ và dữ liệu trống | `Metric`, `FinancePanel`, `Data` và `Skeleton`. Biểu đồ có số bằng văn bản cạnh thanh. |
| Feedback và thông báo | `Feedback` cạnh form, status/alert theo ngữ nghĩa và retry. |
| AI activity, chat, handoff, approval | `ai-ui`, `shop-workspace`, `support-ui`. Chế độ mock có nhãn. |

Thông báo cục bộ cạnh thao tác dùng vùng sống thay vì một lớp toast trùng lặp. Trợ giúp cho icon nằm trong nhãn truy cập và tiêu đề điều khiển. Component giao diện chưa có luồng sử dụng được ghi trong báo cáo tồn đọng.
