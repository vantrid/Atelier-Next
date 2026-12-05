# Kiểm tra dữ liệu cá nhân

Tài khoản lưu mật khẩu dạng scrypt và phiên dạng hash. Địa chỉ, điện thoại, đơn và lịch sử mua nằm trong dữ liệu giao dịch theo shop. Các ảnh ticket dùng mục đích lưu trữ riêng và chỉ đọc theo quyền xử lý. Chủ nền tảng xem telemetry tổng hợp và trace đã cấp, có nhật ký thu hồi. Tệp ban đầu, báo cáo và screenshot dùng bộ dữ liệu phát triển tổng hợp.

Hội thoại hết hạn tối đa **720 giờ từ thời điểm tạo**. Truy vấn hiển thị lọc theo hạn và worker dọn hội thoại, tin nhắn, summary, tài nguyên chat và checkpoint/timeline liên quan qua khóa ngoại, cùng notification theo trigger. Tri thức sản phẩm được lưu độc lập. Hội thoại không có kho attachment riêng, cache dài hạn hay vector index riêng. Chứng từ, đơn hàng và audit tối thiểu có vòng đời riêng. Khi restore, hệ thống dọn hội thoại hết hạn trước commit. [Retention](../../db/migrations/012_conversation_retention.sql) · [Dọn và phục hồi](16_BACKUP_DISASTER_RECOVERY.md)

Groq Data Controls mô tả metadata sử dụng được giữ, ZDR có thể tắt lưu đầu vào/đầu ra phục vụ độ tin cậy hoặc chống lạm dụng, và dữ liệu khách hàng được lưu nếu có ở GCP tại Hoa Kỳ. Địa điểm xử lý inference và thiết lập tổ chức cần kiểm riêng. RC chỉ chuẩn bị đường fixture với projection số/boolean. [Groq Data Controls](https://console.groq.com/docs/your-data)

## Đối chiếu văn bản Việt Nam ngày 05/12/2026

| Chủ đề | Văn bản chính thức | Điểm cần xác nhận trong mô hình ATELIER |
| --- | --- | --- |
| Bảo vệ dữ liệu | Luật 91/2025/QH15, Nghị định 356/2025/NĐ-CP, có hiệu lực 01/01/2026. [Luật](https://vanban.chinhphu.vn/?classid=1&docid=214590&pageid=27160&typegroupid=) · [Nghị định](https://vanban.chinhphu.vn/?docid=216387&pageid=27160) | Vai trò xử lý giữa shop, ATELIER, hosting và Groq. Thông báo/quyền dữ liệu, đánh giá tác động, chuyển dữ liệu xuyên biên giới, thời hạn và người phụ trách sự cố. |
| Thương mại điện tử | Luật 122/2025/QH15 và Nghị định 248/2026/NĐ-CP, có hiệu lực 01/07/2026. [Luật](https://vanban.chinhphu.vn/?docid=216503&pageid=27160) · [Nghị định](https://vanban.chinhphu.vn/?docid=218747&pageid=27160) | Phân loại website bán hàng của từng shop và vai trò vận hành SaaS. Chốt hồ sơ/định danh và công khai người bán, nhãn, giao nhận, đổi trả. |
| Người tiêu dùng | Luật 19/2023/QH15. [Luật](https://vanban.chinhphu.vn/?classid=1&docid=208363&orggroupid=1&pageid=27160) | Xác nhận thông tin trước khi đặt hàng, bằng chứng giao dịch, quy trình khiếu nại và hoàn phí. |
| Thuế và hóa đơn | Luật Thuế GTGT 48/2024/QH15, Nghị định 70/2025/NĐ-CP sửa Nghị định 123/2020. [Thuế GTGT](https://vanban.chinhphu.vn/?docid=212476&pageid=27160) · [Hóa đơn](https://vanban.chinhphu.vn/?classid=1&docid=213179&pageid=27160&typegroupid=4) | Chủ thể xuất hóa đơn bán lẻ và hóa đơn dịch vụ SaaS, đối tượng thuế, xử lý giảm trừ và thời hạn. CSV hiện là chứng từ nội bộ. |

Chủ nền tảng, shop và bên tư vấn pháp lý/kế toán xác nhận phạm vi áp dụng, điều khoản dịch vụ và hồ sơ trước khi nhận dữ liệu thật.
