# Usage, quota và chi phí

Quota dùng cùng bảng kỳ tháng UTC với Giai đoạn 1–2. Atomic update giữ chỗ trong PostgreSQL và kiểm trần theo shop. Mỗi attempt giữ units và trần chi phí trước khi gọi provider. Mock giữ đơn vị mô phỏng và không ghi token. Dữ liệu provider dùng token vào, ra và chỉ số phụ do chính provider trả. Chỉ số phụ đã nằm trong tổng thích hợp và không cộng lặp.

Chi phí micro USD ước tính từ bảng giá đang hiệu lực khi giữ chỗ. Khi có lỗi hoặc worker mất lease, sổ attempt giải phóng chỗ nếu xác định chưa gửi. Nếu đã gửi nhưng thiếu usage, ghi UNKNOWN và giữ số charge bảo thủ. Chi phí UNKNOWN không hiện như tiền đã đối soát. Settlement dùng kỳ đặt chỗ gốc. Ledger aggregate được lọc theo shop, nhóm, model, provider và ngày.

Giai đoạn 5 dùng các trường usage làm đầu vào cho thuê bao và hóa đơn sau khi có quy trình đối soát. [Ledger](../../apps/api/src/ai-platform/ledger.ts)
