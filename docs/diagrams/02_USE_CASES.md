# Use case theo vai trò

```mermaid
flowchart LR
    G["Khách vãng lai"] --> C(("Xem, lọc catalog"))
    U["Khách đăng nhập"] --> C
    U --> R(("Yêu cầu AI và người hỗ trợ"))
    U --> P(("Xác nhận đơn · GĐ2"))
    S["Staff"] --> H(("Nhận handoff"))
    S --> D(("Chuẩn bị và duyệt sản phẩm theo quyền"))
    O["Chủ shop"] --> D
    O --> B(("Cấu hình brand và staff"))
    A["Admin nền tảng"] --> M(("Tạo shop, trạng thái và quota"))
    A --> T(("Cấp hỗ trợ theo ticket · GĐ5"))
    X["Worker AI"] --> Q(("Chạy tool theo quyền và policy"))
    Q --> D
    Q --> H
```
