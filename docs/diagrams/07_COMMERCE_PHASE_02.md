# Luồng giao dịch Giai đoạn 2

```mermaid
sequenceDiagram
  actor Customer as Khách
  participant Store as Storefront
  participant API as API shop
  participant PG as PostgreSQL
  Customer->>Store: Chọn địa chỉ và phương thức
  Store->>API: Tạo báo giá
  API->>PG: Đọc giỏ, giá, tồn, chính sách tenant
  API-->>Store: Snapshot, tổng và thời hạn
  Customer->>Store: Xác nhận
  Store->>API: Quote ID và idempotency key
  API->>PG: Khoá giỏ, sản phẩm và variant, kiểm lại giá, giữ hàng
  API-->>Store: Đơn, thanh toán và tracking
  Note over API,PG: IPN ký và đối soát độc lập với redirect
```
