# Yêu cầu nghiệp vụ

Mã và phạm vi trong bảng dựa trên đề bài. Cột giai đoạn là phân kỳ triển khai do Codex đề xuất. Từng dòng liên kết từ quy tắc đến API, mã và kiểm thử qua [ma trận truy vết](19_REQUIREMENTS_TRACEABILITY.csv).

| Mã | Nhóm | Kết quả nghiệp vụ | Giai đoạn |
| --- | --- | --- | --- |
| IAM-01 | Xác thực | Phiên đúng shop và loại tài khoản. Đăng nhập, tài khoản khách, thu hồi phiên. | 1–2 |
| IAM-02 | Phân quyền | Khách, nhân viên, chủ shop, quản trị nền tảng và AI theo quyền có phạm vi. | 1–6 |
| TEN-01 | Multi-tenancy | Host đã xác minh trỏ tenant. Cô lập dữ liệu, tệp, cache, phiên và log. | 1–6 |
| WEB-01 | Tạo và cấu hình website | Admin tạo shop, tên miền và trạng thái. Chủ shop đổi thương hiệu và bố cục. | 1, 5 |
| CAT-01 | Sản phẩm và danh mục | Danh mục, thuộc tính theo shop, tìm kiếm, lọc, danh sách, duyệt bản nháp. | 1–2 |
| COM-01 | Thương mại điện tử | Khách xác nhận giỏ, tạo đơn, theo dõi và xem đơn thuộc tài khoản. | 2 |
| PAY-01 | Thanh toán online và COD | Shop có merchant riêng. Xác minh tiền, webhook, COD và hoàn tiền. | 2, 6 |
| SHP-01 | Vận chuyển và đổi trả | Báo phí, giao nhận, theo dõi, trả hàng, kiểm kê và hoàn tiền theo chính sách. | 2, 6 |
| INV-01 | Kho | Quản lý tồn, đặt trước, nhập xuất và kiểm kê qua sổ chuyển động. | 2 |
| SUP-01 | Nhà cung cấp | Hồ sơ, đơn nhập, giá vốn và nhận hàng theo quyền. | 2 |
| STF-01 | Nhân viên | Chủ shop cấp quyền có giới hạn, thu hồi và xem nhật ký. | 1–2 |
| CRM-01 | Khách hàng | Hồ sơ và lịch sử mua của đúng tenant. Quản lý đồng ý và ngừng nhận tin. | 2, 4 |
| FIN-01 | Tài chính và báo cáo | Doanh thu, chi phí, giá vốn, lợi nhuận và đối soát từ giao dịch thực. | 2, 4 |
| AI-01 | AI Orchestrator | Nhận yêu cầu, sự kiện, lịch. Kiểm tra tenant, quyền, quota, risk và kết quả. | 1, 3 |
| AI-02 | AI Sales | Tìm và tư vấn theo catalog. Chuẩn bị giỏ hoặc đơn, khách xác nhận. | 1, 4 |
| AI-03 | AI Customer Service | Hỗ trợ 24/7. Chuyển cho nhân viên khi lỗi, hết quota hoặc thiếu dữ liệu. | 3–4 |
| AI-04 | AI Marketing | Đề xuất nội dung, ảnh, lịch. Phát hành theo duyệt và consent. | 4 |
| AI-05 | AI Product | Đọc nguồn nhập hàng, tạo nháp, nhân viên hoặc chủ shop duyệt đăng. | 1, 4 |
| AI-06 | AI Operations | Phát hiện và xử lý nhiệm vụ thường lệ theo quyền. Cảnh báo hoặc xin duyệt. | 4 |
| AI-07 | AI Analytics | Phân tích doanh số, chi phí, tồn và Marketing dựa trên dữ liệu. | 4 |
| KB-01 | AI Knowledge Base | Tài liệu, phiên bản, độ tin cậy, quyền từng nguồn và truy hồi theo tenant. | 3 |
| APR-01 | Approval Center | Lưu phiên bản, TTL, lý do, người yêu cầu, người duyệt và kết quả. | 1, 3 |
| HOF-01 | Human Handoff | Hàng đợi, tiếp nhận, phân công, thông báo, trả về AI và lưu ngữ cảnh. | 1, 3 |
| SCH-01 | Task Scheduler | Lịch theo shop và timezone, catch-up, retry, idempotency và pause. | 1, 3 |
| USG-01 | AI Usage và Quota | Cấp giới hạn, tính lượng dùng, theo dõi chi phí và chống trùng. | 1, 3, 5 |
| BIL-01 | Subscription và Billing | Gói, thuê bao, hoá đơn, phí cố định, phí AI và đối soát. | 5 |
| INT-01 | Integration Center | Adapter theo môi trường, tenant, credential reference, webhook và sức khoẻ. | 2–6 |
| SEC-01 | Monitoring và Security | Audit, cảnh báo, phòng rò rỉ, nhật ký kỹ thuật và kiểm thử lỗi. | 1–6 |
| HEL-01 | Support Center | Phiếu hỗ trợ và quyền tạm thời có chấp thuận, giới hạn và audit. | 5 |
| ADM-01 | Platform Administration | Quản lý shop, owner, tên miền, quota, provider, giá và vận hành hạ tầng. | 1, 5 |

## Mở rộng Giai đoạn 2

COM-01, PAY-01, SHP-01, INV-01, SUP-01, CRM-01 và FIN-01 có luồng thử nghiệm cục bộ. CAT-01 bổ sung danh mục cha/con, thuộc tính, ảnh, variant và phiên bản. WEB-01 bổ sung wizard và nhận diện theo cấu hình. SEC-01 và TEN-02 áp dụng cho mọi bản ghi thương mại, hình ảnh và inbox. AI-01 bổ sung outbox cùng hợp đồng công cụ GĐ2, giữ phiên mock.

Các mã `C2-01` đến `C2-06` và `UX2-01` đến `UX2-06` liên kết nhóm chức năng với kịch bản nghiệm thu cụ thể trong ma trận.

## Phạm vi SaaS Giai đoạn 5

WEB-01, TEN-01 và ADM-01 mở provisioning ba ngành, lựa chọn template, bàn giao owner và registry tên miền. BIZ-01, SUB-01, USG-01 và BIL-01 có plan version, thuê bao, entitlement, usage theo nguồn, chứng từ và đối soát mock riêng tiền hàng. SEC-01 và HEL-01 có cổng staging TLS, backup/restore, kiểm runtime và ticket theo tenant. Các mục P5-01 đến P5-38 liên kết yêu cầu, mã nguồn và minh chứng. [Ma trận](19_REQUIREMENTS_TRACEABILITY.csv) · [Nghiệm thu](PHASE_05_ACCEPTANCE_REPORT.md)
