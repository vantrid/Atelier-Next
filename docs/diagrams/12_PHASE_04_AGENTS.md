# Luồng tám Agent Giai đoạn 4

```mermaid
flowchart TD
    Customer[Khách đã đăng nhập] --> Scope[Kiểm tenant, phiên và quyền]
    Scope --> Sales[AI Sales]
    Scope --> Service[AI Customer Service]
    Sales --> Catalog[Catalog, biến thể, giá và tồn hiện thời]
    Catalog --> Basket[Khách xác nhận thay đổi giỏ]
    Basket --> Checkout[Khách thực hiện checkout]
    Service --> Evidence[Tri thức công khai và đơn chính chủ]
    Evidence --> Handoff[Hộp thư nhân viên khi cần]
    Receipt[Phiếu nhận đạt] --> Product[AI Product]
    Product --> Draft[Bản chuẩn bị theo SKU nháp]
    Draft --> Approval[Approval Center theo digest]
    Approval --> Storefront[Worker đăng storefront]
    Calendar[Lịch hoặc tạo chiến dịch] --> Marketing[AI Marketing]
    Marketing --> Plan[Nội dung từ catalog và chứng từ]
    Plan --> ApprovalMarketing[Phê duyệt Page, nội dung và thời điểm]
    ApprovalMarketing --> Queue[Worker chờ đến lịch]
    Queue --> Facebook[Chứng từ Facebook mock]
    Event[Outbox và lịch] --> Operations[AI Operations]
    Operations --> Job[Cảnh báo và công việc nội bộ]
    Operations --> Supplier[AI Supplier Assistant]
    Supplier --> Proposal[Đề xuất nhập theo lượng bán, hàng đang về và thời gian nhận]
    Finance[Sổ đơn, hoàn tiền và chi phí] --> Analytics[AI Analytics]
    Analytics --> Report[So sánh kỳ và dữ kiện]
    Owner[Câu hỏi chủ shop] --> Assistant[AI Owner Assistant]
    Assistant --> Report
    Assistant --> Job
    Assistant --> Usage[Hạn mức và tiến độ AI của shop]
```

```mermaid
sequenceDiagram
    participant Owner as Quản trị nền tảng
    participant BFF as API đã xác thực
    participant PG as Giới hạn PostgreSQL
    participant Adapter as Groq Chat Completions
    Owner->>BFF: Chọn smoke fixture và xác nhận
    BFF->>PG: Kiểm trần tổ chức, thời hạn, giữ request/TPM/TPD
    alt Có suất và đã duyệt egress
      BFF->>Adapter: Gửi nội dung fixture qua HTTPS
      Adapter-->>BFF: Phản hồi và header giới hạn
      BFF->>PG: Quyết toán token và cập nhật giới hạn
      BFF-->>Owner: Trạng thái kỹ thuật đã che dữ liệu
    else Tắt, hết hạn hoặc chạm giới hạn
      BFF-->>Owner: Lý do phiên thử chưa thể thực hiện
    end
```

[Workflow](../ai-agents/10_AGENT_WORKFLOWS.md) · [Giới hạn Groq](../ai-agents/GROQ_GLOBAL_RATE_LIMIT.md)
