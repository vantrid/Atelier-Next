# Luồng nghiệp vụ mua, giao và trả

```mermaid
flowchart TD
    A["Catalog theo shop"] --> B["Chuẩn bị giỏ"]
    B --> C{"Khách xác nhận tổng tiền?"}
    C -->|Có| D["Giữ tồn và tạo đơn duy nhất"]
    C -->|Chưa| B
    D --> E{"Phương thức"}
    E -->|COD| F["Chờ thu hộ"]
    E -->|Online| G["Thanh toán tại merchant"]
    G --> H{"Webhook hợp lệ?"}
    H -->|Có| I["Ghi đã thanh toán"]
    H -->|Không| J["Chờ hoặc hết hạn và giải phóng tồn"]
    F --> K["Giao và đối soát"]
    I --> K
    K --> L{"Yêu cầu đổi trả?"}
    L -->|Có| M["Duyệt điều kiện, nhận hàng, hoàn phần hợp lệ"]
    L -->|Không| N["Đóng đơn"]
    M --> N
```
