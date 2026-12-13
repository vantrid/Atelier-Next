# Hiệu suất loopback

Lần đo sau RC.3 review dùng schema 020 và được lưu riêng trong [bằng chứng ngày 13/12](../handover/LOCAL_CHECKS.json). Tổng 3.735 request, 30/30 luồng SSE ngắn có heartbeat và 0 yêu cầu AI thật. Các số đo bên dưới thuộc phiên trước.

Kịch bản tải chạy HTTP trên 127.0.0.1, dùng dữ liệu synthetic và Mock. Cấu hình máy, mức đồng thời, thời gian mẫu, thông lượng, P50/P95/P99, lỗi, CPU toàn máy, RAM đỉnh, kết nối PostgreSQL và thời gian truy vấn probe nằm trong biên bản. Bài tải đo cả số job nhận, hoàn thành, backlog đỉnh/cuối, thông lượng worker, độ trễ job và token theo usage_kind. Null có nghĩa là sổ không có số liệu cho nhóm đó. [Kết quả tải](evidence/load.json) · [Chương trình đo](../../scripts/load-test.mjs)

Bài đo dùng Windows, 8 logical CPU và 8.029 MiB RAM.

| Đồng thời | Lượt | Req/s | P50/P95/P99 (ms) | Lỗi | CPU | RAM đỉnh (MiB) | DB connections đỉnh | Backlog đỉnh / cuối |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | --- |
| 10 | 609 | 70,7 | 48 / 110 / 140 | 0% | 22,7% | 7.176 | 14 | 6 / 0 |
| 25 | 778 | 126,3 | 93 / 221 / 311 | 0% | 46,1% | 7.287 | 14 | 6 / 0 |

Ở mức 10 và 25, DB probe P95 lần lượt 6 và 5 ms; runtime Mock P95 lần lượt 4.188 và 4.094 ms; worker hoàn tất 6/6 job mỗi mức. Mức 25 kết thúc sớm do điều kiện bảo vệ RAM. Mức 50 không được đo. Snapshot SSE đầu tiên của ba shop lần lượt 29, 9 và 9 ms. Sổ Mock ghi nhận 12 lần nhưng trường token bằng null.

## Kiểm bổ sung theo tiến trình

Cùng máy i5-10300H, 8 logical CPU, 8.029 MiB RAM. Cụm cô lập dùng Mock, egress tắt. V8 ghi RSS, heap đang dùng và heap đã cấp cho từng dịch vụ Node ngoài cửa sổ tính thông lượng. PostgreSQL lấy working set và private bytes của các PID xuất hiện trong `pg_stat_activity`. Tổng working set có thể tính lặp trang chia sẻ và mẫu PID không bao gồm postmaster. Không lấy tổng này làm mức RAM độc quyền. [Bằng chứng đo theo tiến trình](evidence/profile-load.json)

| Thành phần | Trước tải RSS / heap dùng (MiB) | Ngay sau mức 50 RSS / heap dùng (MiB) | Sau 12 giây nghỉ RSS / heap dùng (MiB) |
| --- | --- | --- | --- |
| Next.js | 146,0 / 67,6 | 335,1 / 174,7 | 214,8 / 58,9 |
| NestJS API | 132,6 / 57,9 | 156,1 / 53,5 | 156,3 / 53,8 |
| Worker | 97,9 / 29,8 | 108,1 / 36,0 | 114,1 / 35,8 |
| Công cụ tải | 57,9 / 13,0 | 63,4 / 12,3 | 63,4 / 12,2 |
| PostgreSQL (working set / private bytes) | 212,5 / 64,4 | 422,3 / 137,2 | 132,9 / 37,6 |

| Đồng thời | Thời gian (giây) | Lượt | Req/s | P95 / P99 (ms) | Lỗi |
| --- | ---: | ---: | ---: | --- | ---: |
| 10 | 8,58 | 648 | 75,5 | 94 / 130 | 0% |
| 25 | 2,03 | 291 | 143,3 | 139 / 173 | 0% |
| 50 | 1,52 | 243 | 159,9 | 313 / 363 | 0% |

Ngưỡng 700 MiB vẫn hoạt động. Mức 25 và 50 đều rút ngắn dưới cửa sổ 8,5 giây. Mẫu sau mức 50 còn 684 MiB và sau nghỉ còn 914 MiB. Bản đo đầu kiểm cờ ở cuối nên JSON báo false dù bài tải đã cắt sớm. Chương trình đã sửa để ghi nhận cờ suốt phép đo. Heap Next.js giảm khi nghỉ, PostgreSQL giảm số tiến trình và bộ nhớ. RSS API và Worker có thể giữ vùng đã cấp phát. Chuỗi ngắn này chưa đủ kết luận rò bộ nhớ hoặc công suất ổn định ở mức 50.

SSE đo 6 kết nối đồng thời qua ba tenant trong 5 vòng liên tiếp, 30 cửa sổ theo giới hạn khoảng 3,7 giây của ứng dụng. 30/30 nhận snapshot, đủ 4 heartbeat và đóng đúng `window-end`. Snapshot đầu 14–161 ms. Đây là phép thử lặp khoảng 19 giây. Soak test dài, máy đích và inference thật giữ trạng thái chưa kiểm định. [Giới hạn năng lực](../release/11_CAPACITY_PLANNING.md)

Lần chạy lại với cờ bảo vệ đã sửa có thêm RAM trống lúc bắt đầu, 1.332 MiB. Mức 50 hoàn thành 8,658 giây với 1.996 request, 230,5 request/giây, P95 244 ms, P99 291 ms và 0 lỗi. RAM đỉnh toàn máy 7.156 MiB, còn trống 876 MiB ngay sau tải và ngưỡng 700 MiB không kích hoạt. SSE tiếp tục có 30 cửa sổ hợp lệ. Chênh lệch giữa hai lần đo cho thấy cần đo với baseline bộ nhớ ổn định và chạy dài hơn trên hạ tầng đích trước khi chốt năng lực. [Lần chạy lại](evidence/profile-guard-recheck.json)
