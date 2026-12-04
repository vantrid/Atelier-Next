# Kiến trúc triển khai

```mermaid
flowchart LR
    A["Browser trên host shop/admin"] --> E["Edge TLS và xác minh host · GĐ5"]
    E --> W["Next.js · Web và BFF"]
    A -. loopback GĐ1 .-> W
    W -->|"host + edge secret"| N["NestJS · Domain API"]
    N --> V["Scope và RBAC"]
    V --> P[("Postgres · registry và RLS")]
    K["Worker · claim / tool / verify"] --> P
    K --> M["AI Gateway · Mock GĐ1"]
    M -. adapter GĐ3 .-> O["Model provider"]
    V -. GĐ5 .-> S["Kho tệp theo tenant"]
    N -. metric và trace .-> T["Giám sát"]
```
