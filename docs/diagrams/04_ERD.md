# ERD Giai đoạn 1

Mọi đường giữa bảng nghiệp vụ dùng khóa chứa tenant ID.

```mermaid
erDiagram
  SHOPS ||--o{ DOMAINS : owns
  SHOPS ||--|| BRANDS : configures
  SHOPS ||--o{ TENANT_ASSETS : scopes
  SHOPS ||--o{ SHOP_USERS : scopes
  SHOPS ||--o{ CATEGORIES : scopes
  SHOP_USERS ||--o{ SHOP_SESSIONS : opens
  CATEGORIES ||--o{ PRODUCTS : groups
  TENANT_ASSETS o|--o{ PRODUCTS : displays
  SHOP_USERS ||--o{ AI_JOBS : requests
  AI_JOBS ||--o| APPROVALS : proposes
  AI_JOBS ||--o| HANDOFFS : escalates
  AI_JOBS ||--o| AI_USAGE : measures
  SHOPS ||--o{ QUOTA_PERIODS : meters
  SHOPS ||--o{ TENANT_AUDIT : records
  PLATFORM_USERS ||--o{ PLATFORM_SESSIONS : opens
  PLATFORM_USERS ||--o{ PLATFORM_AUDIT : records
```
