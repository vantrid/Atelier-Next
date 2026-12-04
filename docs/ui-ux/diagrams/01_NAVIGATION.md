# Điều hướng

```mermaid
flowchart LR
  S[Storefront] --> P[Danh mục và chi tiết]
  P --> C[Giỏ và báo giá]
  C --> O[Đơn và hậu mãi]
  O --> H[Hỗ trợ]
  T[Staff Portal] --> J[Việc chờ]
  J --> F[Đơn, giao nhận, đổi trả]
  J --> I[Kho, nhập hàng, nhà cung cấp]
  J --> H
  B[Chủ shop] --> J
  B --> R[Tài chính, nhân viên, theme, AI]
  A[Platform] --> W[Website và wizard]
  A --> M[Quota, vận hành và audit]
```
