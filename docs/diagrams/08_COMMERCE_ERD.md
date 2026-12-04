# ERD Thương mại Giai đoạn 2

Các liên kết dữ liệu nghiệp vụ mang `tenant_id`. Quan hệ thanh toán SaaS tiếp tục thuộc control plane ở giai đoạn sau.

```mermaid
erDiagram
    CATEGORIES ||--o{ CATEGORIES : parent
    PRODUCTS ||--o{ VARIANTS : has
    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    TENANT_ASSETS ||--o{ PRODUCT_IMAGES : image
    VARIANTS ||--o{ STOCK_MOVES : document
    SUPPLIERS ||--o{ PURCHASE_ORDERS : orders
    SUPPLIERS ||--o{ SUPPLIER_ITEMS : catalog
    PURCHASE_ORDERS ||--o{ PURCHASE_LINES : contains
    PURCHASE_ORDERS ||--o{ PURCHASE_RECEIPTS : receives
    PURCHASE_RECEIPTS ||--o{ RECEIPT_LINES : inspected
    SHOP_USERS ||--o{ CUSTOMER_ADDRESSES : manages
    SHOP_USERS ||--|| CARTS : owns
    CARTS ||--o{ CART_LINES : contains
    CARTS ||--o{ CHECKOUT_QUOTES : quotes
    CHECKOUT_QUOTES ||--o| ORDERS : confirmation
    ORDERS ||--o{ ORDER_LINES : snapshot
    ORDERS ||--o{ ORDER_HISTORY : tracks
    ORDERS ||--|| ORDER_PAYMENTS : captures
    ORDER_PAYMENTS ||--o{ PAYMENT_INBOX : verifies
    ORDERS ||--o| SHIPMENTS : ships
    ORDERS ||--o{ RETURN_CASES : requests
    RETURN_CASES ||--o{ RETURN_LINES : inspects
    ORDER_PAYMENTS ||--o{ REFUNDS : posts
    SUPPORT_THREADS ||--o{ SUPPORT_MESSAGES : records
```
