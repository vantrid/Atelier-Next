# Kiến trúc thông tin

- **Storefront**. Trang chủ, danh sách danh mục, chi tiết sản phẩm, giỏ, checkout, tài khoản và đơn của khách. Tìm kiếm và danh mục chia sẻ bộ lọc trong URL để có thể quay lại.
- **Staff**. Tổng quan công việc, đơn, giao nhận, kho, nhà cung cấp, đơn nhập, nhận hàng, đổi trả, duyệt và hỗ trợ. Mỗi mục tuân theo quyền đã cấp.
- **Owner**. Toàn bộ thao tác kinh doanh của shop, thêm tài chính, nhân viên, thương hiệu, chính sách và tích hợp mô phỏng. Trung tâm AI hiển thị dữ liệu đã có.
- **Platform**. Tổng quan, website và nhật ký, cùng chỉ số vận hành tổng hợp. Host, quota và trạng thái dịch vụ được quản lý tại đây. Tài khoản nền tảng không có phiên đọc đơn của shop.

Giao diện sử dụng nội dung trống hoặc trạng thái giai đoạn khi chưa có dữ liệu hay khi tính năng được lên lịch. Các hành động quan trọng hiển thị theo trạng thái bản ghi và backend kiểm lại ở mỗi yêu cầu.
