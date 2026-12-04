# Trạng thái và chuyển tiếp

```mermaid
stateDiagram-v2
    state "AI job" as Job {
        [*] --> QUEUED
        QUEUED --> RUNNING
        RUNNING --> QUEUED : lỗi tạm thời / lease hết
        RUNNING --> COMPLETED : kết quả xác minh
        RUNNING --> WAITING_APPROVAL : lưu snapshot
        WAITING_APPROVAL --> COMPLETED : đã thực thi
        WAITING_APPROVAL --> CANCELLED : từ chối / cũ / hết hạn
        RUNNING --> HANDED_OFF : quota / thiếu dữ liệu / hết retry
        RUNNING --> CANCELLED : actor mất quyền
    }
    state "Approval" as Approval {
        [*] --> PENDING
        PENDING --> EXECUTED
        PENDING --> REJECTED
        PENDING --> STALE
        PENDING --> EXPIRED
    }
    state "Handoff" as Handoff {
        [*] --> OPEN
        OPEN --> CLAIMED
        CLAIMED --> RESOLVED
        CLAIMED --> RETURNED
    }
```
