# Trình tự thực hiện công cụ AI

```mermaid
sequenceDiagram
    actor Human as Người dùng
    participant Web as Web BFF
    participant API as Domain API
    participant DB as Postgres
    participant WK as Worker
    Human->>Web: Chọn tool và gửi yêu cầu
    Web->>API: Host, session, input validated at API
    API->>DB: Resolve host, check role, insert idempotent job
    API-->>Human: Trả ID job
    WK->>DB: Set tenant, claim lease, recheck actor
    alt AUTO hợp lệ
        WK->>DB: Ghi usage, kết quả và audit trong transaction
    else Cần duyệt
        WK->>DB: Lưu snapshot + version + hash
        Human->>API: Quyết định và hash đã xem
        API->>DB: Khoá approval + product, recheck và ghi kết quả
    else Thiếu dữ liệu, lỗi hoặc hết quota
        WK->>DB: Tạo hộp việc cho người thật
    end
    Human->>API: Xem trạng thái đúng scope
```
