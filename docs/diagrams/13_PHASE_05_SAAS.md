# Luồng SaaS Giai đoạn 5

## Provisioning

```mermaid
sequenceDiagram
  actor Admin
  participant B as Website Wizard
  participant API as SaaS API
  participant PG as PostgreSQL
  Admin->>B: Mẫu, shop, chủ, brand, domain, gói
  B->>API: Xác nhận với request key
  API->>PG: Khóa và ghi tenant tại một transaction
  PG-->>API: Commit website, kỳ và invite hash
  API-->>B: URL và liên kết thiết lập dùng một lần
```

## Vòng đời website

```mermaid
stateDiagram-v2
  [*] --> Ready: Commit provisioning
  Ready --> Maintenance: Quản trị
  Maintenance --> Ready: Mở lại
  Ready --> Archived: Đơn và đổi trả đã xử lý
  Archived --> Ready: Quyết định quản trị
```

## Domain verification

```mermaid
flowchart LR
  A[Đăng ký domain] --> B[Pending TXT]
  B --> C{Resolver đối chiếu}
  C -->|Khớp| D[Verified có thời hạn]
  C -->|Sai hoặc thiếu| B
  D --> E[Kiểm lại]
  E --> C
  D --> F[Thu hồi]
  F --> G[Hostname cục bộ]
```

## Vòng đời thuê bao

```mermaid
stateDiagram-v2
  [*] --> Trial
  [*] --> Active
  Trial --> Active: Kỳ trả phí tiếp theo
  Active --> Grace: Hết kỳ
  Grace --> Restricted: Hết ân hạn
  Restricted --> Active: Gia hạn
  Active --> Suspended: Quản trị
  Suspended --> Active: Khôi phục khi còn kỳ
  Active --> Cancelled: Hủy
```

## Tính phí

```mermaid
flowchart TD
  P[Kỳ tham chiếu phiên bản gói] --> I[Khóa lập chứng từ]
  U[Usage đủ điều kiện] --> I
  A[Khoản bổ sung có nguồn] --> I
  I --> F[Chứng từ fixture bất biến]
  F --> C[Điều chỉnh liên kết]
```

## Nguồn sử dụng AI

```mermaid
flowchart LR
  G[Groq smoke] --> P[Ledger nền tảng]
  M[Mock workflow] --> O[Quan sát tenant]
  X[Usage không xác định] --> O
  R[Provider chưa đối soát] --> O
  Q[Usage đã xác minh và đủ chính sách] --> B[Phí AI tương lai]
```

## Đối soát thanh toán mock

```mermaid
sequenceDiagram
  actor Shop
  actor Admin
  participant API as SaaS ledger
  Shop->>API: Mở giao dịch theo số dư chứng từ
  Admin->>API: Kết quả mock, amount và event ID
  API-->>Admin: Kiểm số tiền và dedupe
  API-->>Shop: Cập nhật số dư, giao dịch và điều chỉnh
```

## Kiến trúc triển khai

```mermaid
flowchart LR
  B[Trình duyệt] --> P[Ingress TLS]
  P -->|Host và ingress key| W[Next.js loopback]
  W -->|Edge secret và Host| A[NestJS loopback]
  A --> D[(PostgreSQL RLS)]
  K[Worker] --> D
```

## Backup và restore

```mermaid
flowchart LR
  C[(PostgreSQL nguồn)] --> S[Snapshot read-only]
  S --> E[AES-GCM và checksum]
  E --> V[Đích cô lập và kiểm schema]
  V --> M[Kiểm FK, media, chứng từ và RLS]
  M --> R[Xóa chat hết hạn trước commit]
```

## Hỗ trợ

```mermaid
sequenceDiagram
  actor O as Owner
  actor A as Admin
  participant T as Ticket
  O->>T: Chủ đề, ưu tiên, ảnh cục bộ
  A->>T: Tiếp nhận
  A->>T: Trả lời theo ticket đã phân công
  O->>T: Trao đổi
  A->>T: Đóng yêu cầu
```

[API](../12_API_SPECIFICATION.md) · [ERD](../10_DATABASE_DESIGN.md)
