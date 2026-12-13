# Bàn giao ATELIER ngày 13/12/2026

**Chưa phát hành 1.0.0.** [MASTER_CHECKLIST.csv](../completion/MASTER_CHECKLIST.csv) là nguồn tiến độ chính thức. [Phiếu 18 nhóm quyết định](DECISIONS.md) đang chờ chọn. [Khôi phục Git và checksum](RECOVERY.md) ghi lại trạng thái khi tiếp nhận.

## Mốc và kiến trúc

Dự án multi-tenant AI Commerce SaaS. Website, tên miền và thương hiệu thuộc từng cửa hàng. Next.js App Router và BFF trong apps/web giữ cookie theo host. NestJS trong apps/api kiểm phạm vi, phiên và quyền. Worker xử lý hàng đợi PostgreSQL và tự động hóa. TypeScript và Zod dùng chung trong packages/contracts. SQL theo thứ tự, vai trò migrate tách khỏi atelier_app. Kiểm RLS bắt buộc trên các bảng nghiệp vụ. Sổ SaaS tách biệt khỏi doanh thu và thanh toán của shop.

Nhánh main nối vào commit gốc `ad3a3fe`. ZIP RC.3 review, schema 018 ghi 657 tệp, 225 Vitest, 34 Edge, HTTPS loopback, tenant mới hoàn thành 10/10 workflow và 30/30 luồng SSE ngắn. Đây là kết quả lịch sử. Trước khi làm tiếp, dùng `git log -3 --oneline`, `git status -sb`, `git show-ref` và xem [bằng chứng phiên này](VERIFICATION.md). Không có remote khi bàn giao. Không áp migration cho DB đang dùng trong phiên này.

## Quyết định đã xác nhận

- Groq, model `openai/gpt-oss-20b`, Free Plan, 0 VNĐ/tháng, không paid fallback. Mặc định egress tắt. Khóa từng xuất hiện trong chat không được dùng lại.
- Facebook Mock. Hội thoại 30 ngày. Hành động quan trọng phải được phê duyệt. Một shop có website, thương hiệu và tên miền riêng.
- Không cấp quyền cho dịch vụ thật, chi phí, chuyển dữ liệu ra ngoài hay rollout thông qua hồ sơ này.

## Thay đổi sau RC.3

1. Migration [019](../../db/migrations/019_settlement.sql) thêm sổ thao tác theo tenant, khóa yêu cầu, đơn, phiếu trả, tài khoản provider, số tiền, người duyệt và hash nội dung. [Module điều phối](../../apps/api/src/commerce/settlement.ts) chỉ dành cho thử nghiệm nội bộ với transport do backend cung cấp. Các API đang sử dụng vẫn là COD, giao thủ công và Mock. Chưa có route Sandbox công khai.
2. APPROVED giữ hạn mức. SENDING được commit trước khi gửi. Timeout, phản hồi chưa xác minh hoặc quá 2 phút ở SENDING chuyển sang PENDING_RECONCILIATION. Mốc 2 phút là lựa chọn kỹ thuật để phát hiện tác vụ gián đoạn. Không tự retry giao dịch ghi. Đơn thanh toán đang đối soát tiếp tục giữ hàng. Cần người theo dõi các khoản treo.
3. Sau khi xác minh, CONFIRMED và thay đổi chứng từ trong cùng transaction. NOT_EXECUTED yêu cầu bằng chứng chưa thực hiện hoặc hết hạn trước khi gửi. Chỉ dùng IPN đã kiểm hoặc QueryDr cho khoản thu gốc. Hoàn tiền chưa rõ cần chứng từ hoàn riêng. Với GHN, kiểm thông tin từ truy vấn tracking rồi đối chiếu khoản chuyển với từng dòng sao kê. Không dựa vào webhook để tự quyết toán. Thao tác hoàn qua UI có khóa riêng. API cũ không truyền khóa tiếp tục chặn hoàn lặp bằng trạng thái và ràng buộc duy nhất.
4. Service Mock hỗ trợ UNCERTAIN, chặn thanh toán mới và điều chỉnh trong khi đối soát. [Sổ SaaS](../../apps/api/src/saas/billing.ts) giữ nguyên công nợ đến khi có kết luận.
5. Migration [020](../../db/migrations/020_groq_grant.sql) ràng buộc quyền thử với khóa máy chủ. Smoke tối đa 10 lượt, điều phối runtime tối đa 3 lượt cho mỗi lần phê duyệt Agent. Không tự mở egress khi phục hồi. Kiểm cấu hình bằng [preflight offline](../completion/11_PRODUCTION_DEPLOYMENT.md).
6. Đã cập nhật [UAT](../completion/13_UAT_REPORT.md), [pilot](../completion/14_PILOT_REPORT.md), [phục hồi](../completion/12_BACKUP_AND_RECOVERY.md). Giữ nguyên kết quả RC.3 đã đóng gói.

## Việc tiếp theo và các điều kiện BLOCKED

| Phạm vi | Người mở và bằng chứng cần có |
| --- | --- |
| A1-02, A1-03, A2-01 đến A2-04, A3-02 | Chủ nền tảng xác nhận thu hồi khóa cũ và thay khóa tại máy, project miễn phí, quyền model, quota, Data Controls, vùng và cửa sổ synthetic. [Smoke](../release/RC2_AI_LIVE_SETUP.md) trước, [bốn nhóm Agent](../release/RC2_GROQ_AGENT_TRIAL_PLAN.md) được duyệt riêng sau. |
| B1-02 và B2-02 | Shop duyệt merchant và ShopId theo tenant, quyền gửi, ingress HTTPS và tra soát. Sau đó nối server-side theo đúng mapping, kiểm xử lý hủy đơn đã thu tiền, hoàn khi giao thất bại, kết quả muộn và đối chiếu sao kê. Hiện chặn tự ghi hoàn khi hủy đơn có khoản thu qua sổ mới. |
| B3-02 và C2-01 | Chọn [18 nhóm](DECISIONS.md), xác nhận của chủ nền tảng, kế toán và pháp chế. Cần merchant dịch vụ riêng, chính sách thu và hóa đơn. |
| C3-02, D1-02, D2-02, D3-02 và D4-02 | Thiết bị và screen reader thật, ngân sách, máy, domain, TLS, giám sát, kiểm bảo mật và tải đích, PITR, offsite, quy trình dự phòng khóa và RPO/RTO đã đo. |
| E1-02, E3-01 và F5-02 | Chỉ định người thử, shop, hỗ trợ và rollback. Thu phiếu, xử lý lỗi, duyệt pilot rồi mới nghiệm thu 1.0.0. |

Chạy `node scripts/verify-docs.mjs --release` để liệt kê ID còn mở. Mã thoát 1 khi còn mục chưa đạt là kết quả dự kiến của cổng này. Tách bản build mới khỏi ZIP RC.3 cũ. Không dùng biên bản cũ để đóng gói tree mới.
