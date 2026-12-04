# Thuê bao, hạn mức AI và tính phí

BIZ-01, PAY-01, USG-01, BIL-01. Dòng tiền mua hàng được ghi trên order payment ledger theo shop merchant. Dòng tiền SaaS được ghi trên subscription ledger theo tài khoản thanh toán với nền tảng. Mỗi ledger có phương thức, currency, external reference và đối soát độc lập. Không bù trừ tiền hàng với phí SaaS qua nghiệp vụ tự động.

## Usage và quota

GĐ1 có giới hạn theo tháng UTC trên registry, counter theo tenant và usage event duy nhất theo run. Adapter mock ước lượng đơn vị theo input. Đơn vị giới hạn là đơn vị thử nghiệm. Kỳ hiện tại trả số đã dùng và hạn mức, khi hết chuyển hộp việc. Hạ quota thấp hơn lượng đã dùng khiến tác vụ tính phí tiếp theo bị chặn. GĐ1 không có hoá đơn hoặc giao dịch thu tiền.

GĐ3 kế hoạch reserve theo token budget trước lúc gọi và settle theo usage nhà cung cấp sau lúc gọi. Chốt token input, output, cache, tool call, model/provider, đơn vị và tiền tệ. Key nội bộ `(tenantId,runId,attempt,meter)`, key đối soát theo request ID provider và event ID nếu có. Duy trì event sửa có tham chiếu bản gốc. Tách giá vốn provider và bảng giá bán áp dụng theo thời điểm. Chi phí dùng số nguyên micros theo currency, quy tắc làm tròn chỉ ở tổng dòng hoá đơn.

## Chu kỳ billing GĐ5

PlanVersion ghi định mức, phí tháng và đơn giá theo meter. Subscription lưu thời gian hiệu lực, timezone billing và các trạng thái trial, active, past due, suspended, canceled. Invoice có phí cố định, phụ phí usage đã settle, credit/adjustment và thuế. Snapshot quantity và giá, unique kỳ và price line key. Webhook SaaS có signature, provider event dedupe và liên kết invoice. Export đối soát lượng dùng từ provider, chi phí, giá bán và khoản thu. Phần usage chưa xác minh hiện ở báo cáo reconciliation trước khi thu.

Chính sách vượt hạn mức gồm hard stop (mặc định GĐ1), thêm gói hoặc overage do admin cấu hình có chấp thuận. Chặn thao tác phí thật khi subscription mất hiệu lực. Dùng quy trình chỉnh giá cho kỳ sau, giới hạn ngân sách theo shop và theo nền tảng. [Các quyết định chờ xác nhận](18_OPEN_QUESTIONS.md).
