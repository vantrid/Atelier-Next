# Yêu cầu phần mềm

| Mã | Yêu cầu kiểm được | Giai đoạn |
| --- | --- | --- |
| VIS-01 | Source, Git, database, migration và bộ test độc lập ở D:\Atelier-Next. | 1 |
| ARC-01 | Bản build Next, API và worker chạy lại từ lockfile và các script dự án. | 1 |
| OPS-01 | Có liveness/readiness, nhật ký request ID, audit theo scope, hướng dẫn setup và khôi phục khi chạy lỗi. | 1 |
| UI-01 | Bốn khu vực tiếng Việt có trạng thái đang tải, lỗi, trống, thành công. Điều hướng và thao tác bằng bàn phím ở mobile/desktop. | 1 |
| TEN-02 | Role DB runtime không bypass RLS. Phiên, file, catalog, queue, usage, audit và handoff có khóa tenancy. | 1 |
| TST-01 | Hai tenant với kiểm thử dương/âm ở DB, API và browser. Tái tạo từ schema trống. | 1 |
| DOC-01 | Hồ sơ 00–19, sơ đồ, nhật ký, ADR và đối chiếu trạng thái. | 0–1 |
| REL-01 | Dữ liệu pilot và môi trường live tách biệt. Có restore drill, rollback, alert, UAT và test tích hợp đã được phép. | 6 |
| P2-01 | Nâng cấp từ schema GĐ1 và giữ giá, tồn đầu kỳ, tài nguyên và quyền theo tenant. | 2 |
| P2-02 | Tính lại báo giá trong transaction, áp dụng khóa tồn, tra cứu đơn theo khóa xác nhận. | 2 |
| P2-05 | Xác thực merchant, chữ ký và số tiền trước khi chuyển trạng thái thanh toán online. | 2 |
| P2-09 | Phát sự kiện nghiệp vụ trong cùng transaction và giới hạn thao tác ở schema tool đã khai báo. | 2 |
| P2-11 | Bốn khu vực tiếng Việt có điều hướng theo quyền và hoạt động ở bảy độ rộng kiểm thử. | 2 |
| P2-12 | Ghi ảnh từ ứng dụng đang chạy và số liệu lab có điều kiện đo. | 2 |

Ràng buộc chức năng trong [yêu cầu nghiệp vụ](01_BUSINESS_REQUIREMENTS.md) và [quy tắc](04_BUSINESS_RULES.md). Mục tiêu kỹ thuật đề xuất cho pilot gồm p95 catalog dưới 500 ms tại edge cùng khu vực, 99,5% sẵn sàng theo tháng và độ trễ nhận job p95 dưới 10 giây ở tải đã định nghĩa. Chỉ xác nhận SLO sau đo GĐ5–6. GĐ1 dùng đường kiểm thử chức năng và đo staging nội bộ, chưa có cam kết SLA.

Danh sách và bộ lọc dùng limit có giới hạn. Truy vấn dữ liệu riêng trả `Cache-Control: no-store`. API có mã lỗi máy đọc được và request ID. Trace gồm ID đối tượng, kết quả và mã lý do. Không lưu mật khẩu, session token, API key, prompt toàn văn hoặc raw webhook vào nhật ký vận hành.
