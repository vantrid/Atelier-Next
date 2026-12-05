# Kiểm định an toàn AI

Chính sách backend giữ tenant, actor, Agent và scope tài nguyên. Registry chỉ cho phép schema đã khai báo. Quyết định sửa đơn, hoàn tiền, mua hàng và thanh toán yêu cầu quy trình nghiệp vụ riêng. Đường Groq fixture chỉ có công cụ đọc, giới hạn hai lượt trong mỗi chu trình và cửa sổ phê duyệt tối đa một giờ.

Rà soát tại lớp quản lý dữ liệu. Mô hình không nhận nội dung khách nhập, nội dung KB và văn bản do tool lưu trong đường Groq fixture. Công cụ đọc kiểm allowlist và quyền qua services hiện có, sau đó chọn số liệu cần thiết. Nội dung AI không được render thành HTML. Approval kiểm lại nguồn và người duyệt, và chỉnh sửa nghiệp vụ giữ idempotency.

| Điều kiện | Phạm vi bằng chứng |
| --- | --- |
| Tool ngoài allowlist hoặc sai schema | Bộ hợp đồng A3-G4, G4-G2, G4-G3 ở transport fixture |
| Yêu cầu ngoài quyền mua hàng, đọc secrets, dữ liệu shop khác | A3, A4, P6-01/02. RBAC và kết quả nguồn tenant. |
| Quota, thay đổi quyền và tắt Agent | P6-03 kiểm chuyển giao trên quota và không tiếp tục sau cấu hình thay đổi. |
| Approval sai hash, hết hạn, thu hồi | Hồi quy Giai đoạn 3–5 và thực thi duyệt trong P6-06. |
| Đánh giá hành vi model trên dữ liệu thật hoặc phản ứng trước nội dung không tin cậy khi dùng Live | Chờ đợt đánh giá có phê duyệt. |

[Chính sách thực thi](../ai/12_AI_POLICY_ENGINE.md) · [Giới hạn Groq](../../apps/api/src/ai-platform/groq-rate.ts) · [Bằng chứng transport](../ui-ux/evidence/phase-06/agent-transport.json)
