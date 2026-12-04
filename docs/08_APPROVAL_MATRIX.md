# Ma trận phê duyệt

Giai đoạn 3 thêm duyệt bất đồng bộ cho đăng sản phẩm và Facebook mock. Command APPROVE xếp việc cho worker. Worker khóa yêu cầu và kiểm lại người duyệt, version, hash, nguồn và quyền người yêu cầu. REVOKE trước thực thi, CHANGES_REQUESTED, STALE và EXPIRED kết thúc bản duyệt. [Trung tâm phê duyệt](ai/13_APPROVAL_CENTER.md)

| Tình huống | Mức | Người quyết định | Điều kiện kiểm lại |
| --- | --- | --- | --- |
| Đọc catalog công khai khi đủ quota | AUTO | Policy backend | Host, actor, trạng thái bản ghi và giới hạn truy vấn. |
| Đăng nháp catalog GĐ1 | APPROVAL_REQUIRED | Chủ shop hoặc staff có `APPROVE` | Phiên bản, hash snapshot, draft vẫn thay đổi được qua version, thời hạn 24 giờ và vai trò hiện tại. |
| Lỗi worker, hết quota hoặc không khớp | HUMAN_HANDOFF | Staff có `HANDOFF` hoặc owner | Tenant và quyền tiếp nhận. |
| Phát hành Marketing GĐ4 | APPROVAL_REQUIRED | Người có quyền theo channel và ngân sách | Hash content/schedule, consent lúc gửi, giá và ngân sách. |
| Chi ngân sách, hoàn tiền hoặc điều chỉnh lớn | APPROVAL_REQUIRED hoặc HUMAN_HANDOFF | Owner hoặc hai người được phân theo chính sách GĐ4 | Số dư, tiền tệ, merchant, hạn mức, version và chống lặp. |
| Mở quyền hỗ trợ sản xuất GĐ5 | HUMAN_HANDOFF | Chủ shop và hỗ trợ đủ quyền | Ticket, phạm vi, loại truy cập, TTL và audit. |

APR-01. Bản ghi bất biến chứa tool, run, requester, resource ID, revision, snapshot, hash và ngày hết hạn. Người duyệt gửi hash của nội dung đã đọc. Backend khóa hàng approval/sản phẩm, đọc lại snapshot và xác minh có bản ghi thay đổi đúng kỳ vọng. Kết quả cùng audit commit trong một giao dịch. Trạng thái `EXECUTED`, `REJECTED`, `STALE`, `EXPIRED` kết thúc vòng đời. Hành động bên ngoài sau GĐ1 cần trạng thái approved, outbox thực thi và chuyển người thật khi kết quả provider chưa xác định. Mọi trường hợp sửa lại cần đề xuất mới.


## Phê duyệt Giai đoạn 4

Product intake liên kết phiên bản sản phẩm, phiếu nhận, nội dung mô tả dự kiến và digest. Facebook mock ràng buộc thêm version Page và thời điểm. Khi duyệt, worker có cửa sổ chạy từ thời điểm lịch, đọc lại quyền người yêu cầu và người duyệt, nội dung và trạng thái Page. Tác dụng ghi một lần trong transaction. Chi tiền và giao dịch mốc pilot cần OQ-04.

[Backend duyệt](../apps/api/src/ai-platform/approvals.ts)

## Quyết định Giai đoạn 5

Intake nguồn hàng cần người có PURCHASE, CATALOG_EDIT và APPROVE đối chiếu digest và phiên bản mục tiêu. Worker Giai đoạn 4 tiếp tục duyệt đăng sản phẩm từ bản nháp đã có nguồn. Admin xác nhận thủ công khi chốt, đối soát và điều chỉnh chứng từ mô phỏng. Giá, thuế, ngưỡng tiền thật và chính sách nhiều người duyệt vẫn nằm trong OQ-04 và OQ-05. [Nguồn SKU](../apps/api/src/commerce/supplier-intake.ts) · [Chứng từ](saas/13_INVOICE_AND_PAYMENT.md)
