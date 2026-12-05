# Sơ đồ hệ thống và phát hành

~~~mermaid
flowchart LR
  Roles[Khách, Staff, Owner, Admin] --> Edge[Ingress TLS]
  Edge --> Web[Next.js và BFF]
  Web --> API[NestJS + Zod + RBAC]
  API --> PG[(PostgreSQL + RLS)]
  PG --> Worker[Worker PostgreSQL Queue]
  Worker --> Tools[Tool registry]
  Tools --> PG
  Worker -. fixture được duyệt .-> Groq[Groq GPT-OSS 20B]
~~~

~~~mermaid
erDiagram
  SHOPS ||--o{ DOMAINS : "hostname"
  SHOPS ||--o{ SHOP_USERS : "vai trò"
  SHOPS ||--o{ PRODUCTS : "catalog"
  PRODUCTS ||--o{ VARIANTS : "SKU"
  SHOP_USERS ||--o{ ORDERS : "người mua"
  ORDERS ||--|{ ORDER_LINES : "dòng đơn"
  ORDERS ||--o{ ORDER_PAYMENTS : "tiền mua hàng"
  SHOPS ||--o{ SAAS_PERIODS : "kỳ dịch vụ"
  SAAS_PERIODS ||--o| SAAS_STATEMENTS : "chứng từ"
  SHOPS ||--o{ AI_RUNS : "tác vụ"
  AI_RUNS ||--o{ AI_USAGE_ENTRIES : "quan sát"
  AI_RUNS ||--o| AI_WORKFLOW_APPROVALS : "kiểm duyệt"
~~~

~~~mermaid
flowchart TD
  Customer([Khách]) --> Buy([Hỏi sản phẩm, đặt hàng, theo dõi])
  Staff([Nhân viên]) --> Process([Nhập hàng, giao hàng, hỗ trợ])
  Owner([Chủ shop]) --> Manage([Xem kinh doanh, duyệt, gửi hỗ trợ])
  Admin([Chủ nền tảng]) --> Site([Tạo website, cấp gói, định tuyến, giám sát])
~~~

~~~mermaid
flowchart TD
  Intake[Thông tin chủ shop] --> Template[Chọn ngành và mẫu]
  Template --> Brand[Cấu hình thương hiệu]
  Brand --> Provision[Tạo tenant và gói]
  Provision --> Valid{Thành công}
  Valid -->|Có| Invite[Link chủ shop dùng một lần]
  Valid -->|Lỗi| Rollback[Rollback và thử lại theo mã]
~~~

~~~mermaid
sequenceDiagram
  actor Buyer as Người mua
  participant API as API
  participant PG as PostgreSQL
  Buyer->>API: Chọn SKU và xin báo giá
  API->>PG: Đọc giá tồn và phí
  API-->>Buyer: Báo giá có thời hạn
  Buyer->>API: Xác nhận quote cùng khóa
  API->>PG: Khóa SKU và tạo đơn
  API-->>Buyer: Chứng từ đơn hoặc thông báo tính lại
~~~

~~~mermaid
stateDiagram-v2
  [*] --> Queued
  Queued --> Running
  Running --> Retrying : Tạm thời
  Retrying --> Queued
  Running --> WaitingApproval : Hành động cần duyệt
  WaitingApproval --> Queued : Đã duyệt và chờ chạy
  Running --> WaitingHuman : Thiếu căn cứ
  WaitingHuman --> Completed : Nhân viên xử lý
  Running --> Completed
  Running --> Cancelled : Thu hồi
  Running --> Failed : Hết retry
~~~

~~~mermaid
flowchart LR
  Event[User, sự kiện hoặc lịch] --> Collect[Orchestrator gom nguồn]
  Collect --> Gate{Quota, quyền và phê duyệt fixture}
  Gate -->|Mock| Domain[Tool và nghiệp vụ local]
  Gate -->|Fixture Groq đã duyệt| Ask[Groq yêu cầu công cụ đọc]
  Ask --> Tool[Kiểm schema, tenant và actor rồi đọc nguồn]
  Tool --> Decide[Lượt JSON tách riêng]
  Decide --> Domain
  Domain --> Approval{Theo chính sách hành động}
  Approval -->|Cho phép| End[Kết quả và audit]
  Approval -->|Cần duyệt| Person[Người được cấp quyền]
  Approval -->|Ngoại lệ| Handoff[Handoff]
~~~
