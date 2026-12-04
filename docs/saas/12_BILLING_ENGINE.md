# Tính phí dịch vụ

Mỗi kỳ đã bắt đầu có một chứng từ. Khoản phí gồm thuê bao snapshot, AI đủ điều kiện, phụ phí, giảm trừ và thuế fixture nhập theo chứng từ. Các dòng giữ tham chiếu bản giá hoặc giải thích. Toàn bộ số tiền VND tính bằng số nguyên. Lock kỳ và unique tenant/kỳ chống tính trùng. Quản trị truy xuất công nợ, tổng giá trị theo hợp đồng fixture và tiền đã đối soát mock ở các chỉ số riêng.

Billing của nền tảng dùng saas_statements, saas_service_payments và saas_statement_adjustments. Tiền hàng dùng orders và order_payments. [Schema](../../db/migrations/014_saas_billing.sql) · [Nghiệp vụ](../../apps/api/src/saas/billing.ts)
