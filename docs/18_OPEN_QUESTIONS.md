# Quyết định cần xác nhận

Các mục có nguồn **Đề bài** hoặc **Đề bài Giai đoạn 2** trong ma trận lấy trực tiếp từ yêu cầu của chủ nền tảng. Các mục **Quyết định Codex** ghi lựa chọn kỹ thuật. Các mặc định dùng để phát triển và kiểm thử cục bộ được nêu riêng dưới đây.

| Mã | Cần chủ nền tảng quyết định | Hạn quyết định | Giá trị dùng để phát triển |
| --- | --- | --- | --- |
| OQ-01 | Xác nhận VNPAY Sandbox, merchant riêng từng shop, người xử lý hoàn tiền và chứng từ đối soát. | Trước kết nối Sandbox | COD và VNPAY mô phỏng cục bộ. Mỗi shop có cấu hình và chữ ký mock riêng. |
| OQ-02 | Xác nhận GHN thử nghiệm, vùng giao, phí vận chuyển và thời hạn đổi trả từng nhóm hàng. | Trước UAT pilot | GHN mock, giao thủ công, phí và policy hoàn/đổi cấu hình theo shop. |
| OQ-03 | Tổ chức Groq Free Plan thực tế, hạn mức Console, credential, vùng dữ liệu, Data Controls và đợt smoke được phép. | Trước smoke Live | Đã chốt GPT-OSS 20B và 0 VNĐ. Mock cục bộ và egress tắt. |
| OQ-04 | Ngưỡng tiền và nhóm hành động phải có hai người duyệt? | Trước cấu hình pilot GĐ4 | GĐ1 người đủ quyền xác nhận bản nháp tại backend. Hành động tài chính đi qua người thật theo thiết kế. |
| OQ-05 | Bảng giá, đơn vị tính, thuế, chu kỳ, dư nợ và chính sách vượt hạn mức? | Trước chốt SaaS GĐ5 | Quota cứng theo tháng UTC, số liệu mô phỏng. |
| OQ-06 | Tên miền nền tảng, nơi đặt dữ liệu, retention, RPO/RTO và chính sách hỗ trợ truy cập có đồng ý? | Trước triển khai GĐ5 | Tên miền loopback cho phát triển. Chưa mở quyền đọc dữ liệu riêng của shop cho quản trị nền tảng. |
| OQ-07 | Phạm vi pilot, đại diện chấp nhận kết quả và ngân sách sandbox/live theo kênh? | Trước GĐ6 | Dữ liệu tổng hợp, không tích hợp live. |
| OQ-08 | Xác nhận bình quân gia quyền di động, xử lý số dư thiếu giá vốn, phân bổ phụ phí và quy trình chốt chi phí kỳ. | Trước dùng báo cáo để ra quyết định kế toán | Bình quân di động trên hàng đạt kiểm nhận. Giá vốn tính bằng micros VND. Lợi nhuận hiện khi đủ chứng từ và owner xác nhận kỳ. |

Các phương án GĐ2 đã được dùng làm mặc định phát triển và có thể cấu hình theo tenant. OQ-01, OQ-02 và OQ-08 chờ xác nhận trước tích hợp bên ngoài hoặc dùng báo cáo cho pilot.

## Quyết định ở Giai đoạn 3

| Mã | Cần xác nhận | Mặc định dùng local |
| --- | --- | --- |
| OQ-03 | Xem nội dung còn chờ ở xác nhận Giai đoạn 4 bên dưới. | Mock và tắt egress. Adapter OpenAI Responses chỉ được giữ để kiểm hợp đồng. |
| OQ-04 | Quyền duyệt theo nghiệp vụ và ngưỡng bắt buộc nhiều người duyệt. | Một người có APPROVE cho đăng sản phẩm và Facebook mock. |
| OQ-09 | Giới hạn truy cập hỗ trợ khi triển khai và quy tắc khôi phục dữ liệu từ backup. | Hội thoại tối đa 30 ngày đã xác nhận. Trace kỹ thuật theo yêu cầu tối đa một giờ. |

## Xác nhận Giai đoạn 4

Chủ nền tảng chốt Groq, `openai/gpt-oss-20b`, Free Plan, ngân sách 0 VNĐ, Facebook mock và thời hạn hội thoại tối đa 30 ngày. OQ-03 còn trạng thái tài khoản và hạn mức trong Groq Console, credential phía máy chủ, khu vực xử lý, Data Controls và phạm vi smoke test fixture. OQ-04 còn ngưỡng tài chính và số người duyệt. OQ-09 còn giới hạn khôi phục và vòng đời backup. OQ-01, OQ-02 và OQ-08 tiếp tục chờ chính sách thanh toán, giao nhận, đổi trả và giá vốn.

## Quyết định Giai đoạn 5 đang chờ

| Mã | Chính sách cần chủ nền tảng chốt | Phương án staging |
| --- | --- | --- |
| OQ-05 | Giá, đơn vị AI, quota gói, phí vượt, thuế, hóa đơn, merchant, proration, gia hạn, hủy và hoàn phí | VND nguyên, kỳ tháng, giá fixture theo phiên bản, điều chỉnh và thanh toán mock |
| OQ-06 | Tên miền chính thức, nhà cung cấp, khu vực lưu dữ liệu, hạ tầng và ngân sách | Node HTTPS loopback, Caddy dự kiến, local media, chưa có hợp đồng hạ tầng |
| OQ-09 | RPO/RTO, lịch snapshot, TTL backup, quyền phục hồi và chính sách pháp lý | Snapshot mã hóa, drill cô lập, dọn chat hết hạn; RPO 24 giờ và RTO 4 giờ là đề xuất |
| OQ-10 | Quyền thương mại hóa Groq Free Plan theo điều khoản, dữ liệu và phạm vi đánh giá fixture | Egress tắt, giá dự kiến và ledger mock tách nguồn |
| OQ-11 | Điều khoản dịch vụ, bên ký nghiệm thu, hỗ trợ và kế hoạch pilot | Tài khoản fixture và ticket theo phân công |

## Trạng thái xác nhận tại RC

Đã triển khai cụm pilot tổng hợp và UAT theo vai trò. OQ-01/02 còn merchant, credential, chính sách giao nhận và đổi trả. OQ-03/10 còn Free Plan, giới hạn tổ chức, Data Controls, vùng xử lý và đợt thử có phê duyệt. OQ-04/08 còn ngưỡng nhiều người duyệt, giá vốn và chi phí. OQ-05/06/09/11 còn giá, thuế, hóa đơn, domain, hạ tầng, RPO/RTO và điều khoản. OQ-07 cần chọn một shop và đại diện kiểm thực tế. [Readiness](release/20_RELEASE_READINESS.md)

RC.2 hoàn thiện cổng điều phối cho dữ liệu mẫu và bộ chạy đánh giá từng ID. Các mục OQ-03/10 vẫn chờ chủ nền tảng xác nhận tài khoản, dữ liệu và số lượt. Việc mở dữ liệu khách thật có quyết định riêng sau đánh giá mẫu. [Thiết lập](release/RC2_AI_LIVE_SETUP.md)
