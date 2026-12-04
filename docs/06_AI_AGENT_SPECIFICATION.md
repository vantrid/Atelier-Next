# Đặc tả AI

| Tác nhân | Trigger và dữ liệu | Kết quả được phép | Khi chuyển người thật |
| --- | --- | --- | --- |
| AI-02 Sales | Tìm từ khóa, nhu cầu, budget. Lấy catalog đã đăng, giá, tồn và chính sách shop. | Gợi ý và so sánh có nguồn. GĐ4 chuẩn bị giỏ có xác nhận. | Không khớp, chưa chắc nhu cầu, khiếu nại hoặc hạn mức. |
| AI-03 Customer Service | Hội thoại, định danh khách và dữ liệu của chính khách. | Trả lời chính sách có trích dẫn, trạng thái đơn khi đã xác thực. | Không hiểu, thiếu căn cứ, lỗi, quá quyền hoặc quá giới hạn. |
| AI-04 Marketing | Mục tiêu do owner đặt, số liệu bán, tồn, consent, lịch và kênh. | Bản nháp chiến dịch, hình ảnh và lịch. | Phát hành, chi tiền, consent chưa rõ, tranh chấp thương hiệu. |
| AI-05 Product | Phiếu nhập, bảng thuộc tính và tài liệu nhà cung cấp đã kiểm tra. | Tạo nháp, bổ sung thuộc tính có nguồn, đề xuất đăng. | Thuộc tính mâu thuẫn, claim không có căn cứ hoặc duyệt đăng. |
| AI-06 Operations | Đơn, tồn, vendor và sự kiện vận chuyển. | Audit nội bộ, cảnh báo, sắp xếp tác vụ định kỳ. | Điều chỉnh tồn, hoàn tiền, mua hàng hoặc override trạng thái. |
| AI-07 Analytics | Mô hình số liệu theo quyền, báo cáo có kỳ và timezone. | Phân tích và đề xuất với số liệu có nguồn, kỳ so sánh và công thức. | Dữ liệu không đủ hoặc số liệu đối soát không khớp. |

AI-01. Entry point user, business event hoặc scheduler chuẩn hóa thành `tenant + actor + intent + idempotency key + trace`. Loại bỏ mọi tenant hoặc quyền do mô hình khai báo. Catalog và tri thức chỉ được lấy qua API typed. Mô hình nhận dữ liệu công cụ đã cắt trường và trong budget. Backend xác định risk và giữ khả năng từ chối. Sau bước execute có kiểm chứng và audit. Quota hết, lỗi và thiếu dữ liệu chuyển HOF.

GĐ1 dùng mock search deterministic trên dữ liệu Postgres và tool registry đã kiểm quyền. Output chỉ từ bản ghi thật của shop mẫu. Handoff ghi yêu cầu ngắn và mã lý do, chưa có transcript đa lượt hoặc notification. GĐ3 bổ sung provider adapter, orchestration từ sự kiện/lịch, hội thoại, kiến thức, tool budget và bộ đánh giá prompt injection.

## Hợp đồng Giai đoạn 3 và 4

- **Scheduler** lưu timezone IANA, recurrence, next fire và paused flag theo shop. Mỗi thời điểm đến hạn có khóa duy nhất theo schedule và lần chạy. Quy định catch-up theo loại việc và giới hạn số lần chạy bù. Business event đi qua outbox cùng giao dịch gốc và inbox chống nhận lại.
- **KB** lưu source, tác giả, phiên bản, quyền, thời điểm xuất bản và thời hạn hiệu lực. Chunks và embeddings thừa hưởng scope. Retrieval giới hạn số đoạn, audience và model phiên bản. Khi nguồn mâu thuẫn hoặc không đủ tin cậy, UI dẫn người dùng đến nhân viên thử xác minh.
- **Handoff** tạo ticket từ cuộc hội thoại, đính kèm tin nhắn cho phép, các sản phẩm hoặc đơn liên quan và lý do. Người được phân công nhận thông báo nội bộ có retry. Khi staff đang nhận, các tác vụ AI chờ dừng theo state. Nhân viên chọn chuyển lại AI hoặc đóng và lưu bản tóm tắt.
- **Khách vãng lai** có thể dùng công cụ catalog công khai dưới giới hạn riêng và phiên ẩn danh thời hạn ngắn. Truy vấn đơn, dữ liệu khách, giỏ gắn tài khoản và thao tác có phí cần đúng quyền theo chính sách.
- **Gateway provider** ghi provider, model và version, deadline, usage thực, error class và run ID. Circuit breaker và budget không thay thế kiểm tra quyền. Retry cho request có trạng thái chưa rõ phải đối chiếu provider hoặc chuyển người xử lý.
