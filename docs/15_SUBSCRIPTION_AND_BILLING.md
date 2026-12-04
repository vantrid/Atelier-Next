# Thuê bao, hạn mức AI và tính phí

BIZ-01, PAY-01, USG-01, BIL-01. Dòng tiền mua hàng được ghi trên order payment ledger theo shop merchant. Dòng tiền SaaS được ghi trên subscription ledger theo tài khoản thanh toán với nền tảng. Mỗi ledger có phương thức, currency, external reference và đối soát độc lập. Không bù trừ tiền hàng với phí SaaS qua nghiệp vụ tự động.

## Usage và quota

GĐ1 có giới hạn theo tháng UTC trên registry, counter theo tenant và usage event duy nhất theo run. Adapter mock ước lượng đơn vị theo input. Đơn vị giới hạn là đơn vị thử nghiệm. Kỳ hiện tại trả số đã dùng và hạn mức, khi hết chuyển hộp việc. Hạ quota thấp hơn lượng đã dùng khiến tác vụ tính phí tiếp theo bị chặn. GĐ1 không có hoá đơn hoặc giao dịch thu tiền.

GĐ3 kế hoạch reserve theo token budget trước lúc gọi và settle theo usage nhà cung cấp sau lúc gọi. Chốt token input, output, cache, tool call, model/provider, đơn vị và tiền tệ. Key nội bộ `(tenantId,runId,attempt,meter)`, key đối soát theo request ID provider và event ID nếu có. Duy trì event sửa có tham chiếu bản gốc. Tách giá vốn provider và bảng giá bán áp dụng theo thời điểm. Chi phí dùng số nguyên micros theo currency, quy tắc làm tròn chỉ ở tổng dòng hoá đơn.

## Chu kỳ billing GĐ5

Phiên bản gói giữ định mức và phí tháng VND. Thuê bao có kỳ, ngày neo, thời điểm UTC, trạng thái vận hành và kế hoạch đổi gói. Chứng từ nội bộ dùng snapshot điều khoản, usage đủ điều kiện, khoản điều chỉnh và mã nguồn. Admin đối soát thanh toán mock theo khóa sự kiện và số tiền. Chủ shop tải chứng từ CSV.

Usage mock, fixture, smoke và chưa đối soát được ghi nhận riêng khỏi khoản phí. Hard limit của tenant và Groq vẫn áp dụng. Hóa đơn điện tử, thanh toán Live, webhook ngân hàng và chính sách vượt hạn mức cần xác nhận. [Tính phí](saas/12_BILLING_ENGINE.md) · [Các quyết định](18_OPEN_QUESTIONS.md)
