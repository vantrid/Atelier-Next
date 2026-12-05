# Xử lý sự cố thường gặp

| Hiện tượng | Cách kiểm |
| --- | --- |
| Không vào được hostname | Dùng đúng hostname và cổng của chế độ đang chạy. Kiểm healthz, tên miền và trạng thái web. |
| Lỗi TLS local | Dùng trust anchor của đúng phiên staging. Đối chiếu port và SAN của hostname. |
| Phiên hết hoặc không có quyền | Dùng session đúng host, đăng nhập lại và xem vai trò/entitlement. Không chia sẻ token giữa shop. |
| Không tính được tổng đơn | Chọn địa chỉ, cách giao, thanh toán. Khi quote thay đổi, đọc lại giá và xác nhận báo giá mới. |
| Tác vụ chờ hoặc không có Groq | Kiểm journal, Agent và quota. Nếu hết hạn, xử lý qua handoff. Groq fixture cần đồng thời đúng môi trường và phê duyệt còn hạn. |
| Đơn SaaS hoặc đơn hàng không đối soát | Kiểm nguồn chứng từ, trạng thái mock và mã giao dịch. Không nhập kết quả giả vào dữ liệu thực. |
| Khôi phục bị chặn | Đối chiếu schema, khóa/checksum và đích restore cô lập. Nếu trùng tenant, dùng bản sao khác hoặc quy trình chuyển được phê duyệt. |
| ZIP có schema 012 | Tệp đó có thể là checkpoint cũ. Đối chiếu SHA-256 và dùng gói xác minh phiên bản/schema đúng. |

[Readiness](../release/20_RELEASE_READINESS.md) · [Runbook](../release/17_INCIDENT_RUNBOOK.md)
