# Kiểm định bổ sung sau RC.3

## Mã nguồn và checklist

Mốc đối chiếu là `3f84efafce60131ad54450249d8dca7473e89d45`. ZIP RC.3 cũ mang SHA-256 `d689c435f3b3d3a09f54f8bcfb0ca22c11ee8f62ce27b175f64563ae5465971d`. Các kết quả trên ZIP này là baseline của đợt kiểm.

Dấu hỏi trong checklist cũ là byte `0x3F` trong nội dung đã sinh, dù tệp có BOM. Đã tái lập cơ chế mất ký tự trên PowerShell 5.1 của máy này. Pipe sang tiến trình native dùng `$OutputEncoding=us-ascii` và biến chữ “Kiểm” từ UTF-8 `4B 69 E1 BB 83 6D` thành `4B 69 3F 6D` trước khi ghi. Đợt sửa dựng lại các trường văn bản theo từng ID từ báo cáo nghiệp vụ và nghiệm thu, giữ cột ID, giai đoạn, ưu tiên, trạng thái và liên kết lúc phục hồi. File xuất trực tiếp UTF-8 BOM. Đã đối chiếu trình đọc CSV và Excel COM bằng code page 65001 với toàn bộ 576 ô của bản cập nhật 47 công việc. Bộ kiểm tài liệu giờ xác thực BOM, UTF-8 nghiêm ngặt, tiêu đề tiếng Việt và mẫu ký tự thay thế.

## Cổng AI production

`assertProductionEnvironment` vẫn yêu cầu egress `disabled`, mocks `0` và chặn cờ Groq Live. API và Worker tiếp tục dùng các kiểm tra khởi động hiện có. Thử bổ sung với egress thiếu, rỗng, fixture, runtime và chuỗi tùy ý, mocks thiếu hoặc bật, cờ Groq cũ bật. Credential hiện diện cũng không cấp quyền egress.

Đề xuất cho lần phát hành được phê duyệt. Bắt đầu bằng nghiệm thu Groq Live, tám Agent, chính sách dữ liệu, vùng xử lý, provider, model, quota và ngân sách. Bản phát hành đó cần một cấp quyền riêng có thời hạn, gắn với tenant, Agent, mục đích, lớp dữ liệu, tổ chức/project, dấu vân tay credential và phiên bản chính sách. Chỉ giữ danh tính miễn phí đã được xác nhận. Thiết kế cho dữ liệu tối thiểu, có loại trừ PII theo chính sách được ký. Từ chối khi thiếu, lệch, hết hạn hoặc có thay đổi bất kỳ đầu vào cấp quyền nào.

API và Worker phải kiểm lại grant trong transaction tại từng lần reserve và ngay trước mỗi dispatch, kể cả retry và continuation. Kill switch toàn hệ thống và tenant có hiệu lực với những dispatch mới. Kết quả in-flight phải tách khỏi phát hành nội dung và yêu cầu hủy sớm khi có thể. Audit ghi ai phê duyệt, tenant, phiên bản chính sách, request ID, quota giữ và quyết toán, kết quả thu hồi. Giữ quyền nghiệp vụ, đối chiếu dữ liệu, approval snapshot và human handoff ở backend. Dự kiến chỉ mở cho một tenant pilot sau khi qua test race thu hồi/cấp quyền, ngân sách, vi phạm dữ liệu, timeout, replay, phân tách AI usage và rollback. Đợt này giữ nguyên cổng production đóng. [Cổng hiện hành](../../apps/api/src/saas/runtime.ts) · [Nghiệm thu Groq](01_GROQ_LIVE_REPORT.md)

## Sandbox

Transport nhận dependency Fetch do máy chủ cấp, mặc định từ chối từng thao tác và chưa được gắn vào route checkout, IPN hay worker nghiệp vụ. Fixture kiểm chuẩn bị Pay/IPN, QueryDr/Refund có kiểm phản hồi HMAC và đối chiếu merchant, tham chiếu, loại, số tiền. GHN kiểm phí, tạo mã, truy vấn lại và đối chiếu ShopId, mã nội bộ, tình trạng trả hàng, thu và chuyển COD. Webhook GHN chỉ được dùng như tín hiệu để truy vấn mã đã lưu tại shop. Thử nghiệm không gửi request tới VNPAY/GHN. [VNPay QueryDr và Refund](https://sandbox.vnpayment.vn/apis/docs/truy-van-hoan-tien/querydr%26refund.html) · [GHN Tracking](https://developer.ghn.vn/vi/docs/order/info) · [GHN Webhook](https://developer.ghn.vn/vi/docs/webhook/callback-order-status)

Trước khi gắn route cần duyệt merchant/ShopId theo tenant, ingress và phạm vi Sandbox. Dùng khóa idempotency lưu DB gắn tenant, payment/order và thao tác. Refund cần quyền REFUNDS, duyệt snapshot và giữ hạn mức còn hoàn trong transaction trước khi gửi. Flow dự kiến: `APPROVED → SENDING → PENDING_RECONCILIATION | CONFIRMED`. Timeout, phản hồi lỗi hoặc không khớp chuyển sang đối soát có kiểm soát, không tự gửi lại refund hoặc tạo vận đơn. Cập nhật chứng từ chỉ một lần sau xác minh. QueryDr kiểm giao dịch gốc, quy trình tra cứu refund chưa rõ cần thống nhất với VNPAY Sandbox trước khi bật. COD chuyển tiền cần so với sao kê/kỳ thực nhận kể cả khi trạng thái theo dõi báo đã chuyển. [Tích hợp tiền shop](04_PAYMENT_INTEGRATION.md) · [Giao nhận](05_SHIPPING_INTEGRATION.md)

## Groq Live

Dùng khóa thay thế đã tạo sau khi thu hồi khóa cũ. Tại PowerShell riêng, dùng đoạn nhập ẩn `Read-Host -AsSecureString` và launcher trong hướng dẫn. Chỉ chạy block Live sau khi đã xác nhận project Free Plan, model, giới hạn tổ chức, Data Controls, vùng, synthetic và phạm vi. Dự kiến 5 lượt, tối đa 10 gồm retry và continuation, trong đúng cửa sổ được cấp. Bốn đợt Agent cần phê duyệt riêng sau smoke. [PowerShell và điều kiện cấp quyền](../release/RC2_AI_LIVE_SETUP.md) · [Hạn mức tổ chức](https://console.groq.com/docs/rate-limits)
