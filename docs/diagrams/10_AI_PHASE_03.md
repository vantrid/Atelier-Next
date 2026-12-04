# Điều phối AI · Giai đoạn 3

```mermaid
flowchart LR
  Host["Next.js · tenant theo hostname"] --> API["NestJS · phiên và quyền"]
  API --> DB[("PostgreSQL · RLS")]
  Outbox["Outbox InventoryLow"] --> DB
  Schedule["Lịch tenant"] --> DB
  DB --> Worker["Worker · lease và checkpoint"]
  Worker --> Tools["Tool Registry · quyền và schema"]
  Tools --> KB["Tài liệu đang kích hoạt"]
  Tools --> Commerce["Catalog, SKU, giỏ, finance"]
  Worker --> Reserve["Giữ quota và ngân sách"]
  Reserve --> Gateway["Gateway · Mock / OpenAI"]
  Gateway --> Settle["Settle · reported / mock / unknown"]
  Worker --> Approval["Duyệt theo hash"]
  Approval --> Worker
  Worker --> Inbox["Handoff và thông báo"]
  DB --> Projection["Telemetry không chứa hội thoại"]
  Projection --> Admin["Platform AI Center"]
```

```mermaid
stateDiagram-v2
  [*] --> Queued
  Queued --> Running
  Running --> Queued: Lưu bước tiếp theo
  Running --> Retrying: Lỗi có thể thử lại
  Retrying --> Running: Đến hạn backoff
  Running --> Running: Lấy lease đã hết hạn
  Running --> WaitingApproval: Tạo snapshot duyệt
  WaitingApproval --> Queued: Đã duyệt
  WaitingApproval --> Cancelled: Từ chối, hết hạn, sửa hoặc thu hồi
  Running --> WaitingHuman: Handoff
  WaitingHuman --> Completed: Nhân viên kết thúc hoặc trả AI
  Running --> Completed
  Running --> Failed: Hết giới hạn hoặc lỗi nghiệp vụ
  Running --> Cancelled: Quyền đổi hoặc hủy
```
