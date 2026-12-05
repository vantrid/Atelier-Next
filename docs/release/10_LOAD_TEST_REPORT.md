# Báo cáo kiểm tải

Node 24.19.0, Windows build 22621, CPU Intel i5-10300H 4 nhân/8 luồng, RAM 8.029 MiB và PostgreSQL 18.7 portable. Next.js chạy production build, API và worker dùng chung máy loopback. Fixture ban đầu có 3 shop, 7 sản phẩm công khai, 13 SKU hoạt động, 3 khách và 3 đơn. Chạy warmup từng route, 8,5 giây mỗi bậc và think time 85 ms. Mock generation thêm 35 ms. Groq Live có 0 lượt.

| Đồng thời | Request | Request/giây | P50 / P95 / P99 (ms) | Lỗi | CPU máy | RAM máy đỉnh (MiB) | Kết nối DB đỉnh | P95 probe DB (ms) | Queue đỉnh → cuối | Báo cáo worker |
| ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| 10 | 607 | 70,2 | 52 / 96 / 137 | 0% | 11,1% | 6.211 | 14 | 5 | 6 → 0 | 6/6 |
| 25 | 1.442 | 167,5 | 56 / 119 / 140 | 0% | 15,5% | 6.349 | 14 | 12 | 6 → 0 | 6/6 |
| 50 | 2.045 | 235,9 | 109 / 239 / 293 | 0% | 24,4% | 6.566 | 14 | 9 | 6 → 0 | 6/6 |

Hỗn hợp tải gồm trang chủ, catalog, search, chi tiết, media, cart, checkout, đơn hàng, Staff, Owner, Platform, billing và queue. Có một lượt checkout COD ghi DB trên mỗi bậc. Sáu báo cáo/bậc vào cùng worker, khoảng 0,7 báo cáo/giây theo cửa sổ đã chọn. Độ trễ probe DB gồm mạng loopback và hai phép đếm quan sát. CPU và RAM là toàn máy. Chi tiết từng tuyến có trong JSON. Ở bậc 50, P95 chi tiết sản phẩm 310 ms và search 249 ms, thời gian xác nhận đơn từ một mẫu là 93 ms.

Đợt khởi chạy đầu của script dừng vì dấu thoát không hợp lệ trong literal SQL. Đã sửa, kiểm tra cú pháp và chạy lại trọn phép thử. Mức 100 chưa đo trên máy 8 GiB. Kết quả đặc trưng cho mẫu dữ liệu nhỏ và một thời gian ngắn. Chưa đủ cơ sở để thay index, kích thước pool hay cam kết năng lực production.

[Minh chứng từng tuyến](../ui-ux/evidence/phase-06/load.json) · [Script kiểm tải](../../scripts/load-test.mjs) · [Dung lượng](11_CAPACITY_PLANNING.md)
