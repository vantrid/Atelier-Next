# Tình trạng tích hợp

Đối chiếu tài liệu nhà cung cấp ngày 05/12/2026. Các ca P6-04 và P6-05 chạy hợp đồng với dữ liệu tổng hợp, không phát gói tin ra provider.

| Kênh | Đã có | Điều kiện Sandbox hoặc Live |
| --- | --- | --- |
| VNPAY | COD và VNPAY mock đi qua checkout. Hợp đồng chuẩn bị URL Sandbox, tiền VND × 100, kiểm chữ ký IPN, merchant, tham chiếu, số tiền và yêu cầu QueryDr. Return URL chỉ hiển thị kết quả. | Merchant từng shop, secret lưu máy chủ, return/IPN HTTPS được duyệt. Bộ vận chuyển phải gắn sổ giao dịch, mã phản hồi IPN, truy vấn đối soát và nghiệp vụ refund có approval. Xác nhận thời điểm hết hạn/hủy và xử lý giao dịch chưa rõ kết quả. |
| GHN | Giao thủ công và GHN mock. Hợp đồng thử tính phí địa chỉ hai cấp hoặc cũ, truy vấn đơn và đối soát trạng thái/COD theo ShopId, mã nội bộ, mã vận đơn và số tiền. | Credential staging, kích thước kiện, mã phường/xã, quy định giao/đổi/trả. Dùng client_order_code ổn định cho tạo đơn. Kiểm vận đơn, hủy, giao thất bại và trả hàng. Callback chỉ kích hoạt tra soát khi chưa có nguồn xác thực đã được duyệt. |
| Facebook | Chiến dịch, bản nháp, lịch, phê duyệt, consent/opt-out và chứng từ FACEBOOK_MOCK. Mỗi run có khóa duy nhất. | Nếu thay chính sách sau này, xác nhận app Meta, quyền Page, vòng đời credential, idempotency, xử lý lỗi và phạm vi publish. Không có Messenger hoặc nhu cầu Access Token ở RC. |
| Thanh toán SaaS | Chốt kỳ, gói phiên bản, công nợ, ghi nhận và điều chỉnh mô phỏng. Bốn nguồn mock, fixture, chưa rõ và chưa đối soát không được tính phí. | Chờ bảng giá, thuế, hóa đơn, merchant độc lập, điều khoản dịch vụ và phê duyệt giao dịch. |

[VNPAY PAY/IPN](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html) · [VNPAY QueryDr và Refund](https://sandbox.vnpayment.vn/apis/docs/truy-van-hoan-tien/querydr%26refund.html) · [GHN Tạo đơn](https://developer.ghn.vn/vi/docs/order/create) · [GHN Tính phí](https://developer.ghn.vn/vi/docs/order/calculate-fee) · [GHN Tra cứu](https://developer.ghn.vn/vi/docs/order/info) · [GHN Hủy](https://developer.ghn.vn/vi/docs/order/cancel)

[Hợp đồng cục bộ](../../apps/api/src/commerce/sandbox-contracts.ts) · [Test hợp đồng](../../tests/core/phase6-contracts.test.mjs) · [Kịch bản thanh toán](../saas/13_INVOICE_AND_PAYMENT.md)
