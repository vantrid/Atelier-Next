# Rà soát nghiệp vụ và chính sách cần duyệt

Đối chiếu tầm nhìn sản phẩm với kiểm định HTTP, RLS và trình duyệt. Cụm Bếp An dùng một đơn từ chat đến hoàn COD, phê duyệt sản phẩm, Facebook Mock và chốt phí SaaS. Tạo shop, link kích hoạt một lần, domain, nhân viên, nhập hàng, tồn, kiểm kê, thanh toán, hỗ trợ và lifecycle có hồi quy riêng. Quyết định dưới đây mô tả mặc định hoặc dữ liệu thử và cần được người có thẩm quyền chốt trước khi áp dụng chính thức. [Ma trận nghiệp vụ](../release/22_FINAL_TRACEABILITY.csv) · [Kết quả tự động](15_FINAL_TEST_REPORT.md)

| Chính sách | Hiện trạng kỹ thuật | Cần duyệt |
| --- | --- | --- |
| Giá vốn và chốt chi phí | Bình quân gia quyền sau nhận, phụ phí theo số hàng đạt. Báo lợi nhuận khi đủ giá vốn và kỳ chi phí đã được xác nhận. | Kế toán duyệt phương pháp, nhập tồn đầu kỳ, cách phân bổ và người được đóng/mở lại kỳ. |
| Ngưỡng và quyền tài chính | RBAC `REFUNDS`, `FINANCE`, `APPROVE`, phê duyệt ràng buộc snapshot. | Ngưỡng cần hai người, ủy quyền, thời hạn, nhật ký và xử lý ngoại lệ. |
| Giao nhận, đổi trả và hoàn tiền | Giao thủ công, GHN Mock và policy theo ngành/danh mục lưu lúc checkout. | Chọn địa chỉ lấy/trả, hạn, phí vận chuyển, trường hợp loại trừ, chứng từ và nguồn hoàn. |
| Giá thuê bao, phí AI, quota | Gói thử có version, metering đã lọc theo điều kiện, ngân sách API 0 VNĐ. | Bảng giá, loại phí AI, quota từng gói, báo vượt ngưỡng và khi nào hạ cấp. |
| Gia hạn, ân hạn và hủy | Lifecycle và đối soát thử. | Ngày hiệu lực, làm tròn, grace, ngừng đơn mới, xuất dữ liệu và hoàn phí. |
| Điều khoản SaaS | Mới có luồng thử và hồ sơ pilot. | Vai trò pháp lý, phạm vi trợ lý, SLA, hỗ trợ, trách nhiệm shop và điều kiện chấm dứt. |
| Bảo vệ dữ liệu | Cách ly tenant, cấp quyền hỗ trợ có phạm vi, hội thoại tối đa 720 giờ. | Cơ sở xử lý, chủ thể kiểm soát/xử lý, nơi xử lý, đánh giá chuyển dữ liệu, retention từng loại và xử lý yêu cầu dữ liệu. |
| Thuế và hóa đơn | Chứng từ nội bộ thử, sổ tiền dịch vụ tách tiền bán hàng. | Kế toán và pháp chế xác định chủ thể, thuế suất, thời điểm lập và xử lý điều chỉnh hóa đơn điện tử. |

Đối chiếu văn bản ngày 08/12/2026. Chuyên gia cần xác nhận phân loại hoạt động thương mại điện tử, nghĩa vụ đăng ký/thông báo, bảo vệ người tiêu dùng, phân loại hệ thống AI và nghĩa vụ minh bạch/giám sát cho mô hình triển khai dự kiến. Kiểm tra hồ sơ dữ liệu và hợp đồng với Groq theo tổ chức trước khi chuyển sang dữ liệu thật. [Luật Thương mại điện tử 122/2025/QH15](https://vanban.chinhphu.vn/?docid=216503&pageid=27160) · [Luật AI 134/2025/QH15](https://vanban.chinhphu.vn/?docid=216334&pageid=27160) · [Nghị định 142/2026/NĐ-CP](https://vanban.chinhphu.vn/?docid=218029&pageid=27160)

Kế toán và pháp chế xác định phạm vi dữ liệu, truy cập hỗ trợ, nghĩa vụ hợp đồng với shop và thuế/hóa đơn. Cần xem điều khoản GroqCloud của chính tổ chức và quyền cung cấp tính năng AI trong SaaS. Chứng cứ Free Plan và smoke synthetic chỉ áp dụng cho thử nghiệm. [Luật Dữ liệu cá nhân 91/2025/QH15](https://vanban.chinhphu.vn/?docid=214590&pageid=27160) · [Nghị định 356/2025/NĐ-CP](https://vanban.chinhphu.vn/?docid=216387&pageid=27160) · [Nghị định 70/2025/NĐ-CP](https://vanban.chinhphu.vn/?docid=213179&pageid=27160) · [Groq Services Agreement](https://console.groq.com/docs/legal/services-agreement) · [Groq DPA](https://console.groq.com/docs/legal/customer-data-processing-addendum)
