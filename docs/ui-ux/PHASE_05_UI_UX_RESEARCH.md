# Nghiên cứu giao diện SaaS Giai đoạn 5

- Tài liệu Shopify mô tả nhập tên miền, chuẩn bị bản ghi, chờ cập nhật DNS và xác minh khi chuyển domain giữa cửa hàng. Giao diện ATELIER hiển thị bản ghi, quyền kiểm soát, lần kiểm và TLS ở các trường riêng để người vận hành biết bước nào còn thiếu. [Shopify domain connection](https://help.shopify.com/en/manual/domains/add-a-domain/connecting-domains)
- Tài liệu Stripe phân biệt subscription, invoice và vòng đời thanh toán. ATELIER đặt phiên bản gói trên thuê bao, kỳ dịch vụ trên chứng từ và giao dịch đối soát trong lịch sử riêng. Điều này giúp chủ shop đọc được khoản phải trả, hạn và khoản mô phỏng đã ghi nhận. [Stripe subscriptions](https://docs.stripe.com/billing/subscriptions/overview) · [Stripe invoicing](https://docs.stripe.com/invoicing/overview)
- Trong wizard, giữ dữ liệu khi người dùng quay về bước trước hoặc API trả lỗi. Bước xác nhận tóm tắt mẫu, tên miền, quyền và hạn mức trước khi gửi cùng một khóa tạo. Kết quả có URL theo vai trò và trạng thái tài khoản cần kích hoạt. Đây là thiết kế của ATELIER dùng component, token và hành vi focus hiện có. [Design System](02_DESIGN_SYSTEM.md)

Phân tích dựa trên tài liệu chính thức công khai. Các màn hình quản trị yêu cầu đăng nhập của sản phẩm tham khảo chưa được kiểm thử trực tiếp.
