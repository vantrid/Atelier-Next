# Giai đoạn 4 · Hiệu suất

Playwright trên Edge đo được **80 ms** từ khi mở mục Groq Free Plan đến khi thông tin xuất hiện. Mẫu dùng viewport 1440 × 920, bản production, mạng cục bộ không giới hạn băng thông, egress tắt và PostgreSQL thật cô lập. [Số đo](evidence/phase-04/interaction.json)

Bộ hồi quy chạy lại LCP và CLS storefront. Không có phép đo latency Groq Live, INP thực địa và tải cao trong lần kiểm này. Các truy vấn UI lấy dữ liệu qua API phân quyền. Cập nhật hội thoại dùng SSE và fallback polling, giữ buffer có giới hạn theo tương tác. [Kịch bản Edge](../../tests/e2e/phase4.spec.ts)
