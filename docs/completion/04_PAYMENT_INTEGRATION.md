# VNPAY và thanh toán đơn hàng

**Bổ sung B1-04 sau RC.3** · [Sổ giao dịch](../../apps/api/src/commerce/settlement.ts) chạy nội bộ với fixture và PostgreSQL. Xác minh IPN hoặc QueryDr cho giao dịch gốc. Yêu cầu hoàn đã duyệt giữ hạn mức cho đến khi xác minh. Khi mất phản hồi cần dòng chứng từ riêng theo mã yêu cầu, tài khoản, đơn và số tiền. Chưa nối route hoặc cấp merchant. [Ca kiểm B1-04](../../tests/core/phase6.test.mjs)

Checkout hiện dùng COD hoặc VNPAY Mock. Bộ hợp đồng tạo Pay URL 2.1.0, chuẩn hóa VND nhân 100, xác minh IPN theo merchant, tham chiếu, số tiền và trạng thái provider. ReturnUrl chỉ hiển thị kết quả. Refund phân biệt toàn phần 02 và một phần 03 theo số tiền còn có thể hoàn trong snapshot. Đợt bổ sung có transport HTTP với Fetch được cấp từ phía máy chủ và kiểm HMAC đầu ra QueryDr/Refund bằng fixture. Kết quả chưa xác nhận cần đối soát, transport không tự thử lại. Gắn merchant thực, ingress IPN, sổ idempotency và state machine hoàn tiền phía provider chờ Sandbox và chính sách merchant. [Transport và điều kiện gắn nghiệp vụ](RC3_INDEPENDENT_REVIEW.md#sandbox)

| Việc chuẩn bị Sandbox | Dữ liệu cấu hình dành cho môi trường được cấp phép |
| --- | --- |
| Gắn cửa hàng | Tenant đã xác thực, một mã `vnp_TmnCode` có quyền tương ứng và reference đến secret từ nơi lưu riêng |
| URL | ReturnUrl HTTPS đã duyệt của tenant, IPN HTTPS máy chủ, cố định host Sandbox chính thức |
| Sổ giao dịch | TxnRef liên kết đơn, amount VND đã chốt, transaction number, trạng thái, khóa sự kiện nghiệp vụ, nhật ký đối soát và quyền phê duyệt |
| Phép thử sau cấp phép | Kiểm trả về và IPN hợp lệ, lặp webhook chỉ ghi một lần, khôi phục trường hợp chưa rõ từ QueryDr, hết hạn, hoàn một phần rồi phần còn lại theo chính sách |

**BLOCKED** cho Sandbox thật vì thiếu merchant, secret, ingress IPN được duyệt và quyền chạy. Khi có, nhập credential vào secret store môi trường, ánh xạ đúng tenant trên server và dùng đơn synthetic. Đối chiếu lịch sử order/payment/refund trước và sau. [VNPAY Pay/IPN](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html) · [QueryDr/Refund](https://sandbox.vnpayment.vn/apis/docs/truy-van-hoan-tien/querydr%26refund.html) · [Hợp đồng và kiểm thử](../../tests/core/phase6-contracts.test.mjs)
