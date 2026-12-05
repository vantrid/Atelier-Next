# Quy tắc nghiệp vụ toàn dự án

| Nhóm | Quy tắc nghiệm thu |
| --- | --- |
| Website | Domain, registry, brand và trạng thái dịch vụ xác định theo tenant. Host chưa hợp lệ không route. |
| Đơn hàng | Khóa SKU, quote có thời hạn, giá và tồn xác minh lại, người mua duyệt giao dịch. Mã idempotency và recovery tránh mua trùng. |
| Nhập và xuất | Chỉ tăng kho khi nhận đạt. Giữ, xuất và hoàn ghi sổ. Tách tồn vật lý, giữ và còn bán. |
| Thanh toán | COD ghi theo giao nhận. Mock phải được ghi nhãn. Online production cần nguồn xác thực phía server. |
| Đổi trả | Kiểm số lượng, thời hạn, hàng nhận lại, mức hoàn và quyền duyệt. |
| Tài chính | Doanh số, mức đã thu, chi phí, giá vốn và lợi nhuận có điều kiện chứng từ. |
| AI | Căn cứ từ tool trong tenant. Quyền và hạn mức được kiểm tại backend. Duyệt theo hash; ngoại lệ chuyển người. Hội thoại tối đa 720 giờ. |
| SaaS | Phiên bản giá và kỳ được đóng dấu. Thiếu điều kiện usage không tính phí. Dịch vụ bị hạn chế vẫn xử lý nghĩa vụ đơn cũ. |

[Quy tắc gốc](04_BUSINESS_RULES.md) · [Kiểm định quy tắc](release/03_BUSINESS_RULE_AUDIT.md) · [Điều kiện pháp lý và chính sách](release/09_DATA_PRIVACY_REVIEW.md)
