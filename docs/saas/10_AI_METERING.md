# Đo sử dụng AI

Workflow ledger giữ run, Agent, model, provider, request ID, token input/output/other, trạng thái, version giá và thời điểm. Bảng tổng hợp giữ bucket ngày UTC sau khi xóa hội thoại. Mock Giai đoạn 1, Mock ở workflow mới, usage provider chưa đối soát và usage không xác định tách nguồn hiển thị.

Ledger smoke của nền tảng và dữ liệu test transport nằm ngoài usage tính phí tenant. Hiện các lượt tenant có đủ chứng từ provider và chính sách giá là 0. Hóa đơn kỳ dùng số 0 cho khoản AI đủ điều kiện. Lượt xin cấp phép Groq, token provider thực và chi phí thực tế cần đợt xác minh riêng. [Metering](../../apps/api/src/saas/billing.ts) · [Ledger](../../apps/api/src/ai-platform/ledger.ts) · [Cổng Groq](../ai-agents/GROQ_GLOBAL_RATE_LIMIT.md)
