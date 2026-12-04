# Vòng đời tenant và dịch vụ

Website quản lý Ready, Maintenance và Archived. Shop có trạng thái Active hoặc Suspended riêng tương thích các giai đoạn trước. Provisioning chưa commit không tạo website có thể truy cập. Thuê bao có trạng thái lưu Open, Suspended và Cancelled, còn Trial, Active, Grace và Restricted được suy ra theo giờ và kỳ hiệu lực.

Trong grace fixture, catalog và đơn mới vẫn dùng được còn AI dừng theo quyền. Sau khi Restricted hoặc Maintenance, backend chặn báo giá và đơn mới, cho phép truy xuất đơn cũ, ghi nhận giao nhận, trả hàng và đối soát. Lưu trữ website kiểm đơn hoặc đổi trả chưa xong. Dữ liệu giữ theo chính sách riêng. [Kiểm quyền](../../apps/api/src/saas/service.ts) · [Checkout](../../apps/api/src/commerce/checkout.ts)
