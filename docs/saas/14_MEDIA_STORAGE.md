# Media Storage

Adapter local lưu WebP đã giải mã, kiểm kích cỡ, chuẩn hóa và mã hóa lại bằng Sharp trong PostgreSQL. Khóa media ngẫu nhiên và FK theo tenant. Nguồn tải lớn nhất 1,1 MB, ảnh một frame, tối đa 1.600 × 1.600 sau resize. Quota lấy dung lượng byte thực, serialize ghi theo tenant. Asset sản phẩm công khai được xác định theo tham chiếu đã xuất bản. Attachment hỗ trợ dùng URL theo ticket và quyền người phụ trách.

Có danh mục tệp và xóa asset chưa được tham chiếu. FK chặn xóa ảnh đang dùng. Ảnh fixture đọc từ assets có checksum trong backup. Dữ liệu bytea cũ giữ nguyên. Adapter S3-compatible có nghiệm thu riêng khi chọn hạ tầng và yêu cầu dung lượng. [Media](../../apps/api/src/commerce/media.ts) · [Khôi phục](16_BACKUP_RESTORE.md)
