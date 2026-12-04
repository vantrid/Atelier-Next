# Giới hạn và quyết định còn lại Giai đoạn 2

- Xác nhận merchant, credential VNPAY Sandbox, mapping IPN/QueryDr và quy trình hoàn tiền ngoài nền tảng. Bộ chuyển đổi hiện tại dùng hợp đồng thử nghiệm cục bộ và sổ nội bộ. Đối soát với ngân hàng hoặc cổng merchant chưa được chạy. [OQ-01](18_OPEN_QUESTIONS.md)
- Xác nhận tài khoản GHN test, vùng giao, quy tắc phí và chính sách nhận lại hàng của shop pilot. Mock áp dụng phí cấu hình theo shop và mã vận đơn local. [OQ-02](18_OPEN_QUESTIONS.md)
- Xác nhận chính sách hoàn phí toàn đơn, thời hạn theo loại hàng, bình quân gia quyền và quy trình xác nhận chi phí kỳ. Dữ liệu giá vốn chưa có chứng từ được hiển thị thiếu. [OQ-08](18_OPEN_QUESTIONS.md)
- Giai đoạn này có một kho logic mỗi tenant và ghi nhận thủ công tiền đối soát. Phân vùng kho, logistics nhiều kiện, chiết khấu, phân bổ tồn theo địa điểm và đối soát ngân hàng cần yêu cầu nghiệp vụ riêng khi mở rộng.
- Bảng nhiều cột cuộn trong vùng riêng trên mobile. Danh sách đơn có trình bày dạng thẻ. Kiểm định WCAG toàn diện, trình đọc màn hình và Web Vitals trên mạng thực chưa được thực hiện.
- Hộp thư hỗ trợ và hộp việc AI có luồng làm việc hiện tại. Các giao diện provider Live, marketing tự động, SaaS billing, kết nối production và hỗ trợ truy cập vào dữ liệu riêng của shop giữ nguyên các mốc trong lộ trình. [Lộ trình](16_DEVELOPMENT_ROADMAP.md)
- Bằng chứng trình duyệt hiện bao phủ các luồng đại diện. Kiểm thử hết mọi tổ hợp quyền, tập dữ liệu phân trang lớn, kiểm định màu tùy ý của tenant và rà soát bằng thiết bị thật vẫn cần thực hiện trước pilot.
