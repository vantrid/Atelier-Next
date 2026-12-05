# Lộ trình và tiêu chí nghiệm thu

| Giai đoạn | Bàn giao | Điều kiện nghiệm thu |
| --- | --- | --- |
| 0 · Thiết kế | Tài liệu 00–19, sơ đồ, ADR, trạng thái yêu cầu và câu hỏi. | Mỗi nhóm có ID và tiêu chí. Vai trò, tiền, tenant, vận hành AI và rủi ro có thiết kế cùng phân kỳ. |
| 1 · Nền tảng | Repo và PostgreSQL riêng, migration, 4 khu vực UI, 2 shop, tài khoản, quyền, thương hiệu, catalog, queue, audit, AI mock, approval và hộp việc. | Build từ lockfile. Test DB/API/browser cho thành công, lỗi, approval stale, quota, scope và fixture. Chạy được với dependency cục bộ. |
| 2 · Thương mại và quản lý shop | Catalog/variant, inventory ledger/reservation, supplier/receipt, giỏ và checkout, order, COD, merchant sandbox, vận chuyển/đổi trả, hồ sơ và số liệu cơ bản. | Hai shop độc lập mua đơn COD/sandbox. Retry không tạo trùng. Đồng thời không oversell. Webhook sai bị chặn. Trả một phần và đối soát theo chứng từ. |
| 3 · Điều phối AI | Provider sandbox, events/outbox, lịch, knowledge, hội thoại, notification, tool policy, approval async và quota reserve/settle. | Hai bộ tri thức cách ly. Lỗi model, ngân sách và tool không hợp lệ sinh handoff. Retry không lặp hiệu ứng. Approval sai phiên bản bị chặn. |
| 4 · Tác nhân AI | Bán hàng, CSKH, Marketing, sản phẩm, vận hành, analytics. | Bộ eval từ dữ liệu có nguồn, khách xác nhận mua, bài đăng và ngân sách cần duyệt. Consent/opt-out, số liệu tài chính và công cụ ngoài quyền được kiểm thử. |
| 5 · SaaS và triển khai | Custom domain, TLS, edge, object storage, secret manager, provider controls, billing, support và backup. | Kích hoạt domain đã xác minh, thu hồi domain, invoice đối soát từ usage, support grant TTL, restore từng tenant và rollback có diễn tập. |
| 6 · Pilot và phát hành | UAT, regression, load, security review, tích hợp Live và vận hành. | Chấp thuận provider/budget, smoke live có giám sát, reconciliation, backup/rollback, SLA đã đo, không còn lỗi chặn phát hành. |

## Kế hoạch GĐ2

1. Khóa chính sách merchant, hoàn trả, vận chuyển và cách tính giá vốn với chủ nền tảng.
2. Thêm migration variants, inventory reservations, stock movements, suppliers, receipts và audit. Kiểm giao dịch cạnh tranh và phục hồi hết hạn.
3. Thêm carts/checkout, account order views, COD, payment adapter sandbox và inbox webhook có replay guard.
4. Xây staff flows pick/pack, shipment, returns và hoàn một phần. Test tham chiếu tenant, timeline và tiền/tồn.
5. Thêm finance aggregates từ sổ giao dịch, bộ fixture độc lập và chạy UAT hai ngành. Cập nhật tài liệu, ma trận và nhật ký sau mỗi lần chốt trạng thái.

## Kế hoạch Giai đoạn 4

Sau nghiệm thu Giai đoạn 3, xây từng Agent chuyên biệt dựa trên workflow, tool, kiến thức và bộ kiểm chứng hiện có. Ưu tiên Sales và CSKH với câu hỏi thực tế có nguồn, thao tác giỏ theo quyền và chuyển giao. Tiếp theo là Marketing với consent/opt-out, Product từ phiếu nhập, Operations/Supplier và Analytics.

Mỗi Agent cần bộ đánh giá cho dữ kiện, giá, tồn, quyền, hành động chờ duyệt, độ trễ và usage. Chỉ bật provider/Meta sau chấp thuận về dữ liệu, ngân sách, merchant hoặc channel liên quan. Chính sách nhiều người duyệt, điều kiện retry khi tác dụng ngoài chưa rõ và kiểm thử chi phí phải hoàn tất trước UAT của Agent có tác dụng bên ngoài.


## Kế hoạch Giai đoạn 5

1. Chốt điều kiện pilot Groq, dữ liệu và phạm vi đánh giá từ Giai đoạn 4. Xác định chính sách chi phí và đầu vào đối soát trước khi thu phí.
2. Chuẩn bị domain/TLS và object storage theo tenant. Thử cấp/thu hồi domain, log access, chặn cấu hình sai và khôi phục backup.
3. Xây tenant plan, subscription, kỳ usage, hóa đơn và reconciliation. Phân biệt đơn vị mock, token provider, giá tham chiếu và chi phí có chứng từ.
4. Kiểm tra cổng cấp quota, chống ghi phí trùng, rollback và xử lý khi vượt hạn mức. Chỉ dùng merchant/tích hợp đủ điều kiện.
5. Nghiệm thu kiểm thử cô lập, UAT có người ký, rollback, runbook bảo mật và case dữ liệu mất phục hồi. Đánh giá vận hành trước khi phát hành.

[Điều kiện Giai đoạn 4](PHASE_04_ACCEPTANCE_REPORT.md)

## Kế hoạch Giai đoạn 6

1. Xác nhận baseline staging Giai đoạn 5, release manifest và bộ kiểm hồi quy.
2. Chốt tên miền, hạ tầng, giá, hợp đồng, merchant Sandbox, Data Controls và RPO/RTO. Chạy diễn tập phục hồi theo hạ tầng đã chọn.
3. Khi đủ quyền, thử riêng Groq Free Plan bằng dữ liệu fixture tối đa 10 request gồm lượt tiếp nối. Ghi usage thực từ nhà cung cấp và đánh giá theo nhóm trong bộ 128 tình huống.
4. Kiểm tích hợp Sandbox, đối soát phí, luồng đổi trả, cảnh báo vận hành, accessibility đầy đủ hơn và tải theo hồ sơ pilot.
5. Kiểm tra release với người phê duyệt, đường rollback, giới hạn hạ tầng và egress, tài liệu hỗ trợ. Mở Live theo phạm vi đã ký và kiểm lại dữ liệu sau phát hành.

Tiêu chí nghiệm thu là UAT có nguồn, kết quả đối soát tại nhà cung cấp, đường phục hồi, bản ghi cấp quyền và evidence phát hành. [Nghiệm thu Giai đoạn 5](PHASE_05_ACCEPTANCE_REPORT.md)

Ứng viên 0.6.0-rc.1 đã qua kiểm định local và staging loopback. Để mở thị trường, chọn một cửa hàng pilot, duyệt dữ liệu và hạ tầng, thực hiện Sandbox theo kênh cần dùng, kiểm DR trên môi trường đích và ký UAT. Tiến độ từng điều kiện nằm trong [Release Readiness](release/20_RELEASE_READINESS.md).
