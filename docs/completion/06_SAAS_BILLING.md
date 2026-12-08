# Thuê bao, metering và công nợ SaaS

Kỳ theo tháng, giá và quota gắn vào phiên bản gói. Chứng từ chốt bằng khóa theo kỳ và hash nội dung để tránh lập trùng. Sổ thanh toán dịch vụ, điều chỉnh công nợ và hoàn phí dùng adapter Service Mock. Tiền đơn hàng, COD và đối soát shop ở sổ khác. Chính sách tính thử chỉ lấy usage đủ điều kiện, phần Mock, Fixture, Smoke và chưa đối soát nằm ngoài phí.

Diễn tập Bếp An dùng cùng đơn COD đã giao và hoàn một phần để kiểm chứng việc lập lại chứng từ cùng kỳ cho ra cùng ID, phí AI của kỳ bằng 0 và chi tiết đơn hàng giữ nguyên khi chốt dịch vụ. Hồi quy khác kiểm phiên bản gói, giới hạn, grace, hủy, công nợ, payment mock và idempotency. Giá chính thức, quota theo gói, thuế, thu tiền thật và quy trình hoàn phí chờ chủ nền tảng và kế toán. [Billing](../../apps/api/src/saas/billing.ts) · [Dịch vụ](../../apps/api/src/saas/service.ts) · [Diễn tập](evidence/day-drill.json)
