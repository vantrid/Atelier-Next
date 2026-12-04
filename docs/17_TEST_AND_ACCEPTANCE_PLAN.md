# Kiểm thử và nghiệm thu

TST-01. Mọi test dùng dữ liệu tổng hợp với database riêng trong workspace. CI/local chạy đúng engine Postgres cho bài RLS. Playwright chạy host khác nhau, cookie thật và NestJS/Next.js/worker thật. [Ma trận](19_REQUIREMENTS_TRACEABILITY.csv) ghi tập kiểm thử thực hiện theo feature và kế hoạch các giai đoạn sau.

| Mã | Nghiệm thu | Dương / âm |
| --- | --- | --- |
| AT-01 | Migration, runtime role, catalog và file | Apply lại idempotent. Đúng host đủ dữ liệu. RLS scope rỗng/trộn, khóa ngoại composite, asset shop đối diện và chưa xác minh không mở. |
| AT-02 | Identity và permission | Login đúng realm, logout, customer/staff/owner/admin. Phiên bị copy sang host khác, tenant do client ghi, forwarded host và CSRF chéo origin bị từ chối. |
| AT-03 | Website provisioning | Admin tạo shop, shop có theme riêng, owner cấu hình. Slug trùng và actor sai quyền bị từ chối. Suspend chặn traffic. |
| AT-04 | AI queue và quota | Kết quả lấy từ DB. Replay trả tác vụ cũ. Kiểm thử tool hoặc input sai, thiếu quyền, hết quota, lỗi lease và truy cập chéo tenant. |
| AT-05 | Approval và handoff | Đúng snapshot thực thi, sai hash bị từ chối, sửa nội dung làm stale, quá hạn không chạy, claim có điều kiện và xử lý trùng. |
| AT-06 | Browser đa tenant | Hai storefront có hero/theme/dữ liệu khác, các màn hình quản trị đúng role, thao tác có phản hồi, view mobile không tràn. |
| AT-07 | Audit và không lộ secrets | Metadata audit đúng scope. Không có raw password/token/edge key trong kết quả nghiệp vụ và log. |
| AT-08 | GĐ2–6 | Kịch bản mô tả trong [lộ trình](16_DEVELOPMENT_ROADMAP.md), gồm webhook/COD, oversell, consent, RAG, restore, billing, UAT và kiểm thử live có chấp thuận. |

Lưu kết quả chạy, phiên bản, điều kiện và lỗi còn lại trong nhật ký. Bài kiểm thử mock ghi rõ giới hạn. Mốc Live yêu cầu chứng từ provider sandbox/live theo giai đoạn và báo cáo kiểm thử backup/restore, load và quyền support.

## Nghiệm thu Giai đoạn 2

C2-01 đến C2-07 kiểm migration từ GĐ1, RLS, ảnh, báo giá, tranh tồn, replay, COD, VNPAY mock, giữ tồn hết hạn, nhập từng phần, đổi trả, hoàn một phần và toàn phần, đối soát, giá vốn và lịch sử hỗ trợ trên PostgreSQL thật. UX2-01 đến UX2-07 kiểm vai trò, thao tác trình duyệt, ảnh, viewport, bàn phím, lỗi mạng và mẫu lab hiệu suất. Xem [báo cáo kiểm thử](PHASE_02_TEST_REPORT.md).

## Nghiệm thu Giai đoạn 3

A3-01 đến A3-12 kiểm nâng cấp từ GĐ2, quyền tri thức, hai cửa hàng, outbox, lịch, khôi phục lease, quota, approval đúng bản, handoff, support trace và SSE. A3-G1 đến A3-G5 kiểm adapter bằng transport fixture. UX3-01 đến UX3-07 kiểm workflow, bốn vai trò, form, nguồn báo cáo, lỗi kết nối, hết phiên và mobile. [Kết quả](PHASE_03_TEST_REPORT.md) · [Bộ AI Evaluation](ai/19_AI_EVALUATION.md)



## Nghiệm thu Giai đoạn 4

Kết hợp hồi quy, PostgreSQL thật cô lập, transport fixtures và Edge. Ca Groq Live chỉ chạy theo xác nhận tổ chức, dữ liệu và giới hạn. Kiểm riêng đăng sản phẩm, lịch Marketing mock, quota dùng chung, xóa retention, phân quyền báo cáo và phê duyệt. [Báo cáo Giai đoạn 4](PHASE_04_TEST_REPORT.md)
