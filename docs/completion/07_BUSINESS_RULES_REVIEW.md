# Rà soát nghiệp vụ và chính sách cần duyệt

Đối chiếu tầm nhìn sản phẩm với kiểm định HTTP, RLS và trình duyệt. Cụm Bếp An dùng một đơn từ chat đến hoàn COD, phê duyệt sản phẩm, Facebook Mock và chốt phí SaaS. Tạo shop, link kích hoạt một lần, domain, nhân viên, nhập hàng, tồn, kiểm kê, thanh toán, hỗ trợ và lifecycle có hồi quy riêng. Quyết định dưới đây mô tả mặc định hoặc dữ liệu thử và cần được người có thẩm quyền chốt trước khi áp dụng chính thức. [Ma trận nghiệp vụ](../release/22_FINAL_TRACEABILITY.csv) · [Kết quả tự động](15_FINAL_TEST_REPORT.md)

| Quyết định | Giá trị và phân loại hiện tại | Chủ nền tảng cần chốt |
| --- | --- | --- |
| Giá vốn | Quy tắc phần mềm đã kiểm local dùng bình quân gia quyền sau khi nhận. | Kế toán duyệt phương pháp và cách nhập tồn đầu kỳ. |
| Chi phí | Phần mềm đang phân bổ phụ phí theo hàng đạt. Lợi nhuận phụ thuộc kỳ chi phí đã được xác nhận. | Phân bổ hao hụt, phụ phí và ai được đóng hoặc mở lại kỳ. |
| Quyền tài chính | Phần mềm có `REFUNDS`, `FINANCE`, `APPROVE` và snapshot phê duyệt. | Ngưỡng cần hai người, ủy quyền, thời hạn và ngoại lệ. |
| Vận chuyển | Giao thủ công đã kiểm local. GHN dùng Mock và transport fixture. | Đơn vị giao, địa chỉ lấy/trả, phí, SLA và quy trình đối soát. |
| Đổi trả | Chính sách theo ngành/danh mục được lưu lúc checkout. | Hạn, lý do loại trừ, cách nhập lại hàng và ai chịu phí. |
| Hoàn tiền | COD đã thử hoàn một phần. VNPAY hiện kiểm hợp đồng và transport fixture. | Nguồn hoàn, ngưỡng duyệt, chứng từ, thời hạn và xử lý ngoại lệ. |
| Giá thuê bao | Giá trong các gói thử là fixture có phiên bản. | Bảng giá chính thức, chu kỳ, thuế và hiệu lực khi đổi gói. |
| Phí AI | Metering tách fixture. Ngân sách API **đã xác nhận 0 VNĐ**, Groq Free Plan và không paid fallback. | Chọn mô hình phí dịch vụ AI, cách công bố và xử lý vượt quota. |
| Quota | Có định mức phần mềm và gói fixture. | Xác nhận hạn mức tổ chức Groq, quota từng gói và tenant. |
| Gia hạn | Đã có lifecycle và đối soát thử. | Chu kỳ, ngày hiệu lực, làm tròn và điều kiện gia hạn. |
| Ân hạn | Gói fixture có thời gian ân hạn. | Số ngày, ngừng đơn mới, thông báo, thời hạn xuất dữ liệu. |
| Điều khoản dịch vụ | Đề xuất theo hồ sơ pilot. | Vai trò pháp lý, SLA, hỗ trợ, trách nhiệm shop, hoàn phí và chấm dứt. |
| Chính sách dữ liệu | Cách ly tenant, cấp quyền hỗ trợ có phạm vi. Retention hội thoại **đã xác nhận 720 giờ**. | Cơ sở xử lý, lớp dữ liệu sang AI, Data Controls, vùng, quyền người dùng và retention từng loại. |
| Thuế và hóa đơn | Chứng từ fixture và sổ SaaS tách tiền bán hàng. | Chủ thể, thuế suất, thời điểm lập và điều chỉnh hóa đơn điện tử. |
| Ngân sách hạ tầng | Dự toán tham chiếu, chưa duyệt mua. | Trần chi, nhà cung cấp, phân vùng, sao lưu/giám sát và chi phí vận hành. |
| Tên miền | Host local và ingress mẫu đã kiểm loopback. | Tên miền nền tảng, shop pilot, bên quản lý DNS và chứng chỉ. |
| RPO/RTO | Có đề xuất, bằng chứng restore fixture cục bộ. | Mục tiêu RPO/RTO, PITR/offsite, chủ sở hữu khóa và lịch diễn tập. |
| Phạm vi pilot | Đề xuất một shop, dữ liệu thử trước, Facebook **đã xác nhận Mock**. | Chọn shop, người UAT, thời gian, tiêu chí dừng, hỗ trợ và rollback. |

Đối chiếu văn bản ngày 08/12/2026. Chuyên gia cần xác nhận phân loại hoạt động thương mại điện tử, nghĩa vụ đăng ký/thông báo, bảo vệ người tiêu dùng, phân loại hệ thống AI và nghĩa vụ minh bạch/giám sát cho mô hình triển khai dự kiến. Kiểm tra hồ sơ dữ liệu và hợp đồng với Groq theo tổ chức trước khi chuyển sang dữ liệu thật. [Luật Thương mại điện tử 122/2025/QH15](https://vanban.chinhphu.vn/?docid=216503&pageid=27160) · [Luật AI 134/2025/QH15](https://vanban.chinhphu.vn/?docid=216334&pageid=27160) · [Nghị định 142/2026/NĐ-CP](https://vanban.chinhphu.vn/?docid=218029&pageid=27160)

Kế toán và pháp chế xác định phạm vi dữ liệu, truy cập hỗ trợ, nghĩa vụ hợp đồng với shop và thuế/hóa đơn. Cần xem điều khoản GroqCloud của chính tổ chức và quyền cung cấp tính năng AI trong SaaS. Chứng cứ Free Plan và smoke synthetic chỉ áp dụng cho thử nghiệm. [Luật Dữ liệu cá nhân 91/2025/QH15](https://vanban.chinhphu.vn/?docid=214590&pageid=27160) · [Nghị định 356/2025/NĐ-CP](https://vanban.chinhphu.vn/?docid=216387&pageid=27160) · [Nghị định 70/2025/NĐ-CP](https://vanban.chinhphu.vn/?docid=213179&pageid=27160) · [Groq Services Agreement](https://console.groq.com/docs/legal/services-agreement) · [Groq DPA](https://console.groq.com/docs/legal/customer-data-processing-addendum)
