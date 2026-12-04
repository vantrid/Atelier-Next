# Giới hạn dùng chung Groq

Migration 010 thêm control row và sổ lượt ở PostgreSQL. Một transaction khóa control, đếm cửa sổ một phút và 24 giờ, giữ request, dự trữ token và giới hạn hai yêu cầu đồng thời. Trần mặc định 20 RPM, 800 RPD, 6.000 TPM và 160.000 TPD. Trần Console nhỏ hơn được dùng trước. Có thể nhập ITPM và OTPM riêng. Header RPD, TPM, remaining, reset và Retry-After cập nhật cổng điều tiết. Tất cả tiến trình ATELIER dùng chung một tổ chức cần chung DB điều phối. [Hạn mức Groq](https://console.groq.com/docs/rate-limits)

Tool continuation lấy suất riêng. Timeout hoặc crash chưa biết usage giữ dự trữ đến hết cửa sổ; request báo usage được quyết toán. Ledger smoke gồm thời gian, correlation ID, trạng thái, token, mã lỗi và giá tham chiếu. Nó độc lập với phiếu phí SaaS. Day quota nội bộ đếm cả workflow, tác vụ cũ và phần dự trữ. [Limiter](../../apps/api/src/ai-platform/groq-rate.ts) · [Quota ngày](../../apps/api/src/ai-platform/usage-limits.ts)
