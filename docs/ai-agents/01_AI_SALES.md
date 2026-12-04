# AI Sales

Khách đăng nhập mở hội thoại ở storefront hoặc tài khoản. Bộ phân loại đọc câu tiếng Việt, ngân sách VND, size, yêu cầu so sánh và lượt hỏi tiếp. Catalog tool lọc biến thể công khai theo tenant và có thể lọc tồn bán. Worker kiểm lại giá và tồn ở bước trả lời. Giá, SKU và thuộc tính trong thẻ lấy từ kết quả nghiệp vụ. [Ý định mua](../../apps/api/src/ai-platform/shopping-intent.ts) · [Catalog tools](../../apps/api/src/ai-platform/tools.ts)

Nút cập nhật giỏ dùng request key, quyền khách chính chủ và kiểm tồn. Khi khách yêu cầu báo giá, trợ lý hướng đến checkout thật để chọn địa chỉ, phí giao và xác nhận. So sánh hiện tại dựa trên thẻ và thông tin có nguồn. Các đề xuất theo câu tự do dùng bộ phân loại cục bộ và cần đánh giá riêng khi dùng model thật. [API](../12_API_SPECIFICATION.md) · [A4-02 và UX4-02](../PHASE_04_TEST_REPORT.md)
