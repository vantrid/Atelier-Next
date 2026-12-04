# Storefront

Trang chủ giữ typography và ảnh theo nhận diện từ Giai đoạn 1, rút chiều cao banner và đặt bộ lọc cùng vùng danh mục. Danh mục chính ở `/products` có breadcrumb, query URL, sort, chuyển trang và drawer mobile. Hình ảnh lưu theo tenant, chỉ tải thumbnail trong danh sách. Chi tiết có gallery, phóng to, radio biến thể, giá và tồn chính xác từ database.

Giỏ báo thay đổi giá và số lượng. Checkout gom lựa chọn trong một bước rồi trình bày báo giá trong bước xác nhận. Các phương thức đều cần khách chọn. Kết quả có mã đơn, thanh toán, giao nhận, timeline, đổi trả và link hỗ trợ. Báo giá và order snapshot do server tạo.

Các thẻ bán chạy trên trang chủ xuất hiện sau khi có đơn đã giao. Bộ sưu tập và nhóm nổi bật cấu hình qua danh mục. Trạng thái mặc định của ảnh là fixture hoặc placeholder. VNPAY và GHN ghi rõ mô phỏng. [Luồng người dùng](03_USER_FLOWS.md)
