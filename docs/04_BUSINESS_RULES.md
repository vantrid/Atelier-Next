# Quy tắc nghiệp vụ

Giai đoạn 3 giữ giá, tồn, đơn và báo cáo từ nghiệp vụ hiện thời. Khách xác nhận thao tác sửa giỏ và tự đặt hàng qua checkout. Worker kiểm tenant, actor và giới hạn trước bước. Phiên bản đổi khiến yêu cầu phê duyệt cũ không thực hiện được. Lịch và sự kiện có khóa chống lặp riêng. Hội thoại đang do nhân viên xử lý chỉ nhận phản hồi từ người phụ trách. [Policy AI](ai/12_AI_POLICY_ENGINE.md)

| Tham chiếu | Quy tắc server |
| --- | --- |
| IAM-01 / TEN-01 | Login đúng hostname và realm. Phiên host-only chứa mã ngẫu nhiên, DB chỉ lưu digest. Tài khoản tenant được xác thực và đọc quyền mỗi yêu cầu. |
| IAM-02 / STF-01 | Chủ shop cấp các quyền staff trong tập cho phép. Quyền chủ shop, platform, secrets và quyền cấp quyền nằm ngoài tập này. |
| WEB-01 | Một host duy nhất trỏ một tenant. Host đang chờ xác minh hoặc shop ngừng hoạt động không phục vụ storefront. Domain phát triển chỉ thuộc .localhost. |
| CAT-01 | Một SKU duy nhất trong một shop. Sản phẩm công khai phải ở trạng thái đã đăng. Mỗi lần đổi nội dung tăng version. Giá và tồn lấy từ bảng catalog trong GĐ1. |
| COM-01 / INV-01 | GĐ2 giá và tồn được kiểm tại checkout. Số tiền nguyên theo đơn vị tiền nhỏ nhất. Đặt tồn cập nhật trong giao dịch. Giỏ là đề xuất cho đến khi khách xác nhận. |
| PAY-01 / SHP-01 | Webhook ký đúng provider, merchant, event ID, đơn, currency và amount. COD đối soát với khoản thực thu. Số lượng và tổng hoàn không vượt phần đủ điều kiện. |
| CRM-01 / AI-04 | Consent theo mục đích và kênh. Opt-out được kiểm lại ngay trước phát hành và có hiệu lực trên cả chiến dịch đang đợi. |
| AI-01 / USG-01 | Payload schema strict, tool được allowlist và được cấp cho actor. Tenant từ server. Worker kiểm lại quyền và service status. Usage ngày và tháng theo chính sách, idempotent theo run. |
| APR-01 | Duyệt khớp snapshot SHA-256 và version, kiểm quyền và hết hạn tại commit. Sau khi sửa sản phẩm phải xin duyệt bản mới. Log người yêu cầu, người duyệt, lý do và trạng thái cuối. |
| HOF-01 | AI không có quyền tiếp nhận hộp việc thay người thật. Nếu không có kết quả, quota hết hoặc worker thất bại, tạo việc cùng ngữ cảnh tối thiểu. |
| BIL-01 | Dòng thu tiền hàng tách dòng thu SaaS. Ghi các khoản tiền theo sổ riêng, price version và currency. Đối soát trước khi tính tiền usage. |
| SEC-01 / HEL-01 | Nhân viên nền tảng có dữ liệu registry. Truy cập support vào nghiệp vụ chỉ theo grant có scope, TTL, ticket và log khi tính năng được triển khai. |

## Quy tắc thương mại Giai đoạn 2

1. Catalog công khai cần sản phẩm PUBLISHED và ít nhất một variant active. Tồn khả dụng là on hand trừ reserved. Owner có thể ngừng bán. Mở lại qua nháp và phê duyệt lại.
2. Giỏ giữ phiên bản cùng SKU và giá đã thấy. Báo giá dùng giá hiện hành, phí cấu hình theo shop và địa chỉ thuộc tài khoản. Khách xác nhận quote và idempotency key. Backend đọc lại variant dưới khóa và từ chối khi giá hoặc giỏ đổi.
3. Đặt hàng giữ tồn. Hủy trước bàn giao hoặc hết hạn giải phóng giữ tồn. Bàn giao trừ thực tế và phần giữ. Giao thất bại ghi trạng thái, sau đó có thao tác kiểm nhận riêng.
4. Phiếu nhập phân biệt hàng đạt và hàng lỗi. Chỉ hàng đạt tác động tồn. Phụ phí phân bổ theo số lượng hàng đạt. Bình quân gia quyền sau nhận bằng tổng giá vốn trước nhận và chi phí thực nhập chia tồn mới. Tồn đầu kỳ thiếu giá vốn tiếp tục được đánh dấu thiếu.
5. Online chỉ cập nhật từ trình xử lý IPN đã xác minh. COD ghi thu khi giao thành công. Mã chứng từ đối soát và mức thu phải khớp. Checkout, nhận hàng và IPN đều có khóa chống lặp.
6. Đổi trả dùng chính sách chụp tại đơn và kiểm số mua còn có thể trả. Nhập lại tối đa phần đạt kiểm nhận. Hoàn cần quyền REFUNDS, đối chiếu số đã thu còn lại và mã chứng từ. Shop có thể chọn hoàn phí giao khi đủ hàng của toàn đơn đã được tiếp nhận.
7. Giá trị đơn, doanh thu đã giao, thu tiền, đối soát, hoàn, giá vốn và chi phí là các số khác nhau. Báo cáo kỳ theo giờ Việt Nam. Lợi nhuận yêu cầu đủ giá vốn và xác nhận chi phí kỳ.


## Quy tắc Giai đoạn 4

- BR-401. Công cụ catalog chỉ trả SKU đang mở bán. Giá và tồn được đọc lại trước phản hồi. Bộ lọc ngân sách áp theo VND. Checkout cần khách xác nhận giỏ, giá và giao nhận.
- BR-402. Chứng từ nhập chỉ góp số đạt kiểm nhận. SKU nháp có tối đa một hồ sơ chuẩn bị tự động theo sản phẩm. Bổ sung hàng cho SKU đã công khai chỉ cập nhật nghiệp vụ tồn kho.
- BR-403. Chiến dịch mock yêu cầu snapshot sản phẩm, Page, nội dung và thời điểm. Đọc lại version trước phê duyệt và thực thi. Chứng từ chỉ có một bản cho mỗi run.
- BR-404. Consent marketing mặc định chưa đồng ý. Khách thay đổi lựa chọn từ phiên riêng trong shop. Đối tác, gửi tin và ngân sách quảng cáo ngoài scope mock.
- BR-405. Quota ngày UTC của shop và Agent giữ cả phần dự trữ. Quota tháng dùng sổ tổ chức hiện có. Provider Groq có giới hạn riêng cho cả tổ chức và chỉ thử bằng fixture duyệt.
- BR-406. Hội thoại tối đa 720 giờ từ lúc tạo. Lịch sử, công cụ và tóm tắt cùng vòng đời. Chứng từ tài chính giữ theo chính sách nghiệp vụ riêng.

[Hồ sơ tự động hóa](ai-agents/12_AUTOMATION_POLICY.md)

## Quy tắc Giai đoạn 5

- BR-501. Tạo website một lần theo khóa request, nội dung cùng hash và transaction chứa mọi dữ liệu cần bàn giao.
- BR-502. Bản ghi TXT khớp cấp lease quyền kiểm soát. Hết lease, thu hồi hoặc chưa xác minh thì domain ngừng routing.
- BR-503. Giá kỳ cố định theo phiên bản gói. Khi hạn chế dịch vụ, chặn đơn mới và công việc AI ngoài gói. Giữ doanh nghiệp có thể xử lý đơn đã phát sinh.
- BR-504. Mỗi kỳ có tối đa một chứng từ gốc. Usage mock, smoke, fixture, chưa biết và chưa đối soát bị loại khỏi phí AI.
- BR-505. Đối soát mock phải khớp số tiền và event; điều chỉnh có chứng từ riêng. Ledger SaaS độc lập tiền hàng.
- BR-506. Chứng từ NCC và người đủ quyền mới tạo SKU từ intake. Đề xuất từ nguồn chỉ tạo tồn bằng chứng từ nhập hàng được kiểm nhận.
- BR-507. Restore cần đích cô lập, schema khớp và xử lý chat hết hạn trước khi mở quyền truy cập.

[Thuê bao và Entitlement](saas/09_ENTITLEMENT_ENGINE.md) · [Chứng từ](saas/13_INVOICE_AND_PAYMENT.md)

## Quy tắc AI Runtime RC.2

- BR-RC2-01. Lượt điều phối Groq thật phải dùng cụm dữ liệu mẫu, tenant và Agent được duyệt. Credential trùng bằng chứng smoke bốn kiểu. Phê duyệt mới có cửa sổ và trần request riêng.
- BR-RC2-02. Model chọn trong công cụ đọc theo Agent. Backend giữ phiên bản, dữ liệu có thẩm quyền và sự đồng ý của người mua. Kết quả không có mã căn cứ phù hợp thì chuyển người kiểm tra.
- BR-RC2-03. Bản nháp sản phẩm và Marketing cần snapshot và digest trùng. Đăng sản phẩm cập nhật mô tả đã duyệt. Facebook chỉ ghi chứng từ mô phỏng.
- BR-RC2-04. Đọc trước dispatch, kiểm quyền trước ghi và dừng phiên bị hủy. Lượt thử được đếm vào giới hạn thử nghiệm và loại khỏi phí AI của thuê bao.

[Nghiệm thu Runtime](release/RC2_ACCEPTANCE_REPORT.md)
