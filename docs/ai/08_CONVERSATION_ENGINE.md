# Hội thoại nhiều lượt

Mỗi hội thoại có khách, người phụ trách, đơn tùy chọn theo quyền của khách, state và revision. Mỗi tin có thứ tự, vai trò, request key, thời điểm và nguồn dữ liệu khi phù hợp. Khách xem lại hoặc xóa hội thoại của mình. Nhân viên có HANDOFF chỉ làm việc với hội thoại được chuyển giao theo scope và phân công.

Context worker giới hạn tám tin gần nhất. Chọn SKU theo ngữ cảnh lượt trước và đọc lại giá, tồn. Hội thoại cần quyền mua hàng mới được ghi số lượng vào giỏ bằng yêu cầu khách xác nhận. Dữ liệu hội thoại không nằm trong payload telemetry nền tảng.

SSE theo cửa sổ ngắn và kiểm phiên từng lượt, client khôi phục bằng EventSource hoặc polling. Mô phỏng cập nhật kết quả theo bước. Gateway có parser SSE provider riêng. Hội thoại thử nghiệm mặc định lưu 30 ngày, có cấu hình 7–90 ngày, worker dọn khi hết hạn. Đính kèm ngoài văn bản chưa được bật. [API hội thoại](../../apps/api/src/ai-platform/dialogues.ts)
