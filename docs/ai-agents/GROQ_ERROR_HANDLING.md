# Quản lý lỗi Groq

| Lỗi | Xử lý |
| --- | --- |
| 401 hoặc 403 | Dừng thử, đánh dấu credential, cần kiểm tra quyền và cấp phép lại. |
| 404 | Model chưa khả dụng, giữ scope model đã duyệt. |
| 429 | Ghi thời gian chờ từ Retry-After và thông tin cửa sổ. Chặn lượt tiếp theo trong thời gian chờ. |
| Timeout hoặc 5xx | Dừng lượt hiện tại. Phân biệt usage chưa xác định. Sự cố lặp mở circuit một phút. |
| Tool/JSON sai, stream đứt | Chặn thực thi tool cần schema, ghi lỗi và giữ thông tin truy vết. |

Smoke không có retry tự động. Workflow cục bộ có retry hữu hạn theo bước, kiểm quyền và trạng thái khi nhận lại. Handoff thông báo tình trạng và giữ lịch sử trong phạm vi tenant. [Fixture lỗi](../../tests/core/groq.test.mjs) · [Cập nhật giới hạn](../../apps/api/src/ai-platform/groq-rate.ts)
