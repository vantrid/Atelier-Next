# Hiệu suất loopback

Kịch bản tải chạy HTTP trên 127.0.0.1, dùng dữ liệu synthetic và Mock. Cấu hình máy, mức đồng thời, thời gian mẫu, thông lượng, P50/P95/P99, lỗi, CPU toàn máy, RAM đỉnh, kết nối PostgreSQL và thời gian truy vấn probe nằm trong biên bản. Bài tải đo cả số job nhận, hoàn thành, backlog đỉnh/cuối, thông lượng worker, độ trễ job và token theo usage_kind. Null có nghĩa là sổ không có số liệu cho nhóm đó. [Kết quả tải](evidence/load.json) · [Chương trình đo](../../scripts/load-test.mjs)

Bài đo dùng Windows, 8 logical CPU và 8.029 MiB RAM.

| Đồng thời | Lượt | Req/s | P50/P95/P99 (ms) | Lỗi | CPU | RAM đỉnh (MiB) | DB connections đỉnh | Backlog đỉnh / cuối |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | --- |
| 10 | 609 | 70,7 | 48 / 110 / 140 | 0% | 22,7% | 7.176 | 14 | 6 / 0 |
| 25 | 778 | 126,3 | 93 / 221 / 311 | 0% | 46,1% | 7.287 | 14 | 6 / 0 |

Ở mức 10 và 25, DB probe P95 lần lượt 6 và 5 ms; runtime Mock P95 lần lượt 4.188 và 4.094 ms; worker hoàn tất 6/6 job mỗi mức. Mức 25 kết thúc sớm do điều kiện bảo vệ RAM. Mức 50 không được đo. Snapshot SSE đầu tiên của ba shop lần lượt 29, 9 và 9 ms. Sổ Mock ghi nhận 12 lần nhưng trường token bằng null.

Bài tải đo thời gian nhận snapshot SSE đầu tiên lần lượt ở ba tenant. Playwright kiểm luồng SSE mở qua chat và phục hồi kết nối. Đo tải nhiều kết nối SSE kéo dài, profile riêng từng tiến trình và latency/token từ inference thật chưa được đo. Các số loopback dùng để chọn phép thử tiếp theo, năng lực production cần đo trên vùng máy chủ, ingress, DB và topology đích. [Giới hạn năng lực](../release/11_CAPACITY_PLANNING.md)
