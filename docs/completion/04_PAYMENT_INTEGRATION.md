# VNPAY và thanh toán đơn hàng

Checkout hiện dùng COD hoặc VNPAY Mock. Bộ hợp đồng tạo Pay URL 2.1.0, chuẩn hóa VND nhân 100, xác minh IPN theo merchant, tham chiếu, số tiền và trạng thái provider. ReturnUrl chỉ hiển thị kết quả. Refund phân biệt toàn phần 02 và một phần 03 theo số tiền còn có thể hoàn trong snapshot. Đợt bổ sung có transport HTTP với Fetch được cấp từ phía máy chủ và kiểm HMAC đầu ra QueryDr/Refund bằng fixture. Kết quả chưa xác nhận cần đối soát, transport không tự thử lại. Gắn merchant thực, ingress IPN, sổ idempotency và state machine hoàn tiền phía provider chờ Sandbox và chính sách merchant. [Transport và điều kiện gắn nghiệp vụ](RC3_INDEPENDENT_REVIEW.md#sandbox)

| Việc chuẩn bị Sandbox | Dữ liệu cấu hình dành cho môi trường được cấp phép |
| --- | --- |
| Gắn cửa hàng | Tenant đã xác thực, một mã `vnp_TmnCode` có quyền tương ứng và reference đến secret từ nơi lưu riêng |
| URL | ReturnUrl HTTPS đã duyệt của tenant, IPN HTTPS máy chủ, cố định host Sandbox chính thức |
| Sổ giao dịch | TxnRef liên kết đơn, amount VND đã chốt, transaction number, trạng thái, khóa sự kiện nghiệp vụ, nhật ký đối soát và quyền phê duyệt |
| Phép thử sau cấp phép | Kiểm trả về và IPN hợp lệ, lặp webhook chỉ ghi một lần, khôi phục trường hợp chưa rõ từ QueryDr, hết hạn, hoàn một phần rồi phần còn lại theo chính sách |

**BLOCKED** cho Sandbox thật vì thiếu merchant, secret, ingress IPN được duyệt và quyền chạy. Khi có, nhập credential vào secret store môi trường, ánh xạ đúng tenant trên server và dùng đơn synthetic. Đối chiếu lịch sử order/payment/refund trước và sau. [VNPAY Pay/IPN](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html) · [QueryDr/Refund](https://sandbox.vnpayment.vn/apis/docs/truy-van-hoan-tien/querydr%26refund.html) · [Hợp đồng và kiểm thử](../../tests/core/phase6-contracts.test.mjs)
