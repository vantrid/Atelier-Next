# Quy trình nghiệp vụ

| Quy trình | Luồng xử lý | Ngoại lệ và đối soát |
| --- | --- | --- |
| WEB-01 / ADM-01 · Mở shop | Admin tạo shop và owner, chọn ngành, tạo brand và domain. GĐ5 kiểm chứng DNS/TLS trước khi kích hoạt. | Tên miền trùng hoặc DNS sai trả lỗi. Dừng shop chặn cả phiên đã cấp và worker. |
| CAT-01 / AI-05 · Sản phẩm | Chủ shop tạo danh mục và nháp. AI tạo hoặc chuẩn bị đề xuất. Người duyệt xem phiên bản và chọn đăng hoặc từ chối. | Bản nháp đã sửa làm đề xuất cũ hết hiệu lực. Lưu kết quả và người xử lý. |
| COM-01 / PAY-01 · Đặt hàng | Khách xác nhận sản phẩm, địa chỉ, tổng tiền và phương thức. Backend khoá snapshot giá, giữ tồn và sinh đơn duy nhất. | COD ở trạng thái cần thu. Online chỉ ghi đã thanh toán sau webhook xác thực và kiểm tra tiền/tệ/merchant. Timeout giải phóng giữ tồn. |
| SHP-01 / INV-01 · Giao và trả | Tạo vận đơn sau điều kiện chuẩn bị, nhận trạng thái, xác nhận giao, nhận yêu cầu trả, kiểm hàng, hoàn và cập nhật sổ kho. | Trạng thái hãng chuyển đến lộn thứ tự được đối chiếu. Trả một phần cập nhật đúng số lượng và số tiền còn hoàn. |
| SUP-01 / FIN-01 · Nhập hàng | Kiểm duyệt đơn nhập nếu vượt hạn mức, nhận từng phần, ghi chênh lệch, ghi giá vốn và chi phí. | Khóa nhận hàng theo mã chứng từ. Hủy hoặc điều chỉnh bằng bút toán đảo. |
| AI-01 / HOF-01 · Chuyển giao | Kiểm tra scope và quyền, chọn tool, đối chiếu quota, chạy và kiểm chứng. Khi không có câu trả lời hoặc model lỗi, ghi task và hộp việc cho người thật. | Chuyển cho một người tiếp nhận bằng update có điều kiện, lưu lý do, quyết định đóng hoặc trả về AI. |
| AI-04 / CRM-01 · Marketing | Phân khúc theo consent, sinh nội dung và lịch, duyệt version, kiểm tra consent ngay lúc gửi, ghi kết quả theo channel. | Dừng nhận tin có hiệu lực cho các task đang chờ. Lệnh outbound có idempotency và xử lý trạng thái gửi chưa rõ. |
| BIL-01 / USG-01 · Hoá đơn SaaS | Khoá kỳ, chốt gói và lượng dùng đã xác minh, áp dụng bảng giá có phiên bản, xuất hoá đơn, thu phí và đối soát. | Usage đến trễ vào kỳ điều chỉnh. Tranh chấp có chứng từ và bút toán hiệu chỉnh. |
| HEL-01 · Hỗ trợ | Shop mở ticket. Hỗ trợ xem thông tin kỹ thuật, yêu cầu scope dữ liệu tối thiểu nếu cần và có chấp thuận. | Access grant có thời hạn, người cấp và mục đích. Thu hồi sau khi đóng. Audit hiển thị cho shop. |

Xem [Use Case](diagrams/02_USE_CASES.md), [luồng nghiệp vụ](diagrams/03_BUSINESS_FLOW.md) và [trạng thái](diagrams/06_STATES.md).

## Hợp đồng giao dịch Giai đoạn 2

1. Checkout trả báo giá có thời hạn, tiền tệ, giá từng biến thể, phí vận chuyển và tổng tiền. Khách xác nhận bằng session đúng shop và idempotency key. Chính sách mã giảm giá chờ yêu cầu chi tiết.
2. Giao dịch tạo đơn chốt bản sao mặt hàng và giữ tồn trên từng biến thể. Hai checkout cùng mặt hàng dùng khóa bản ghi theo thứ tự cố định. Hết tồn hoặc báo giá hết hạn trả xung đột và báo giá lại.
3. COD ghi khoản phải thu của shop và tiếp nhận chứng từ đối soát. Online cục bộ tạo tham chiếu riêng theo merchant mock. Inbox đã xác thực giúp áp dụng lại kết quả an toàn nếu callback được gửi lại.
4. Nhân viên duyệt theo điều kiện tại thời điểm đặt đơn, nhận hàng và ghi số lượng đạt. Người có quyền hoàn tiền ghi tham chiếu chứng từ trong giới hạn số tiền đã thu. Sổ kho, hoàn tiền và vận đơn giữ tham chiếu nghiệp vụ. [Luồng được triển khai](diagrams/07_COMMERCE_PHASE_02.md)
