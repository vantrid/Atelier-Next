# Kiểm định quy tắc nghiệp vụ

- Giá và tồn đến từ SKU đang bán. Báo giá hết hạn hoặc đổi giá phải tính lại. Chỉ người mua xác nhận checkout. Đặt đồng thời SKU cuối được kiểm trong test C2-03. [Checkout](../../apps/api/src/commerce/checkout.ts)
- Tồn chỉ tăng từ phiếu nhận đã kiểm hoặc hoàn tồn hợp lệ. Lợi nhuận có điều kiện đủ dữ liệu giá vốn và chi phí. COGS đề xuất gần kỳ vẫn phải được kế toán xác nhận. [Kho](../../apps/api/src/commerce/inventory.ts) · [Tài chính](../../apps/api/src/commerce/finance.ts)
- Duyệt gắn với hash, dữ liệu nguồn và quyền người duyệt ở lúc thực thi. Retry sử dụng bản ghi bền vững theo run hoặc mã đối soát. [Approval](../../apps/api/src/ai-platform/approvals.ts)
- Quyền theo thuê bao bổ sung cho RBAC. Luồng cập nhật giỏ từ hội thoại cũng kiểm entitlement của Agent khi người dùng thực hiện lại. Shop đã bị hạn chế có thể xử lý nghĩa vụ đơn cũ. [Entitlement](../../apps/api/src/saas/service.ts) · [Giỏ từ chat](../../apps/api/src/ai-platform/dialogues.ts)
- Các phiếu chuẩn bị, giao dịch bán và billing có sổ riêng theo tenant. Tiền tính bằng VND nguyên hoặc micros cho phép tính giá. Thuê bao giữ snapshot giá và chỉ usage hợp lệ mới được tính. [Billing](../../apps/api/src/saas/billing.ts)

[Quy tắc toàn dự án](../FINAL_BUSINESS_RULES.md) · [Ngoại lệ cần chốt](../18_OPEN_QUESTIONS.md)
