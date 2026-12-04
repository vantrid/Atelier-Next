# Tự động hóa theo sự kiện

Transactional outbox Giai đoạn 2 là nguồn phát. Handler InventoryLow v1 kiểm phiên bản, định danh SKU, payload và shop có bật sự kiện. Một khóa tư vấn PostgreSQL theo tenant điều phối dispatcher. Biên nhận theo tenant/event/handler, enqueue và thông báo kết quả có khóa chống lặp.

Nếu không bật chính sách, ghi IGNORED. Nếu payload không đúng schema, ghi FAILED với mã kỹ thuật. Nếu transaction gặp lỗi tạm thời, lần tick sau vẫn thấy sự kiện chưa xử lý. Retry tác vụ nghiệp vụ thuộc workflow đã tạo. Các event còn lại vẫn ở outbox và có thể được đăng ký ở giai đoạn tiếp theo. [Handler và scheduler](../../apps/api/src/ai-platform/triggers.ts)
