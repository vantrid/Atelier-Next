# Đánh giá AI RC.2

Hồ sơ dưới đây mô tả bản đóng gói RC.2 ban đầu. Phép kiểm khởi động Windows sau đó đã bổ sung kết quả offline cho 42 tình huống còn thiếu. [Báo cáo khởi động Windows](RC2_WINDOWS_STARTUP_FIX.md) · [Kết quả mở rộng theo từng tình huống](../ui-ux/evidence/rc2-startup/evaluation.json)

Giữ nguyên 128 tình huống Nếp Studio và Mộc Dịu. Mỗi dòng báo cáo mang dữ liệu vào, tenant, Agent, kỳ vọng, quan sát, công cụ, tiêu chí, nguồn, thời gian, token nếu đo được và trạng thái. Các trường hợp RC.2 bổ sung có tình huống Bếp An cho cả tám Agent.

Trong 128 ca gốc, 86 ca đã chạy và khớp kiểm định local. Có 16 ca nghiệp vụ xác định, 52 ca schema và quyền, 18 ca mock workflow. 14 phép so phân loại đã khớp và nằm trong 86 ca này. 42 ca chưa chạy theo ID. Bộ bổ sung có 20 ca transport fixture đạt, ghi 51 lượt trong các dòng đánh giá riêng. Tổng kiểm runtime và tình huống biên ghi nhận 58 lượt transport, gồm cả probe, thu hồi, 429 và lỗi provider. Groq thật có 0 lượt.

| Lớp | Một ca đạt chứng minh |
| --- | --- |
| Phân loại xác định | `shoppingIntent` trả đúng các trường đã khai báo cho câu hỏi mẫu. |
| Nghiệp vụ | Phép tính, phiên bản, chứng từ hoặc trạng thái khớp nguồn PostgreSQL. |
| Schema và quyền | Tool Registry kiểm đúng đối số, quyền Actor, allowlist, phạm vi bản ghi và hành động cần thao tác người dùng. |
| Mock workflow | Queue, worker, chat, bước xác minh và chuyển giao chạy trên backend thật với MockProvider. |
| Transport fixture | Chat Completions được giả lập qua adapter. Kiểm từng lựa chọn công cụ, kết quả và hành động cho phép. Token đến từ gói fixture, latency là số đo của lần chạy cục bộ. |
| Groq Live | BLOCKED. Chưa có số token, độ trễ, điểm chính xác ngôn ngữ hay chất lượng phản hồi thực tế. |

Chạy từ thư mục nguồn bằng `npm.cmd run evaluate:ai -- --output .atelier/rc2-evaluation.json`. Runner mặc định mở PostgreSQL thử nghiệm và chạy các ca local. `--shop` và `--agent` lọc báo cáo. `--intent-only` chạy riêng phần phân loại. Khi tổng hợp lại từ một lần regression, có thể truyền cặp `--local-record` và `--runtime-record` đã sinh từ phiên đó.

Tiêu chí chấm theo từng ID giữ nguyên cho Live. `INTENT_ONLY` nghĩa là chỉ có kết quả phân loại. `LOCAL_PASS` chứng minh lớp local ghi trong dòng. `NOT TESTED` chỉ tình huống chưa chạy theo. [Dataset gốc](../../tests/fixtures/phase4-agent-evaluation.vi.json) · [Case local](../../tests/evaluation/rc2-local-cases.mjs) · [Runner và transport](../../tests/core/rc2-runtime.test.mjs) · [Kết quả từng ID](../ui-ux/evidence/rc2/evaluation.json) · [Ledger thử nghiệm](../ui-ux/evidence/rc2/runtime-dispatches.json)
