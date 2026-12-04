# Giai đoạn 5 · Hiệu suất

Mẫu Edge đo **2231 ms** từ thao tác vào mục Chứng từ, chọn cửa hàng và hiển thị chi tiết. Chạy tại 1440 × 920 với production build trên loopback, PostgreSQL cô lập và egress tắt. Số đo gồm thao tác trình duyệt và tải dữ liệu. [Số đo](evidence/phase-05/billing-interaction.json)

TLS smoke đo thời gian khởi tạo toàn ngăn xếp staging, gồm PostgreSQL portable. Restore drill đo thao tác backup và restore theo dữ liệu fixture sau khi tạo schema đích. Tải pilot, LCP/INP ngoài hiện trường và đo p95 theo nhiều tenant sẽ cần môi trường đã chốt. [Staging](evidence/phase-05/staging-smoke.json) · [Drill](evidence/phase-05/restore-drill.json)
