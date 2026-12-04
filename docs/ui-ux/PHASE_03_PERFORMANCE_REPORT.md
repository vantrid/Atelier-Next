# Giai đoạn 3 · Hiệu suất tương tác AI

QA dùng Microsoft Edge trên bản production cục bộ, dữ liệu fixture, PostgreSQL portable và worker mock. Mạng chạy local không throttle. Các tệp JSON ghi thời gian từ thao tác đến khi phần tử kết quả hiện trong trình duyệt.

| Phép đo | Điều kiện | Kết quả | Minh chứng |
| --- | --- | ---: | --- |
| Mở Trung tâm AI đến khi thấy sức khỏe model | 1440 × 920, sau khi đã đăng nhập nền tảng | 458 ms | [Platform](evidence/phase-03/platform-load.json) |
| Gửi tin đến khi thấy thẻ sản phẩm ở Nếp Studio | 390 × 844, worker mock | 2.871 ms | [Storefront](evidence/phase-03/chat-reply.json) |
| Gửi tin đến khi thấy thẻ sản phẩm ở Mộc Dịu | 390 × 844, worker mock | 2.973 ms | [Storefront](evidence/phase-03/chat-reply.json) |

Khoảng thời gian chat gồm API, hàng đợi, worker, công cụ và cập nhật giao diện. Bảng ghi một mẫu cho mỗi thao tác ngày 04/12/2026. INP thực địa, tải cao và độ trễ model thật còn chờ môi trường tương ứng. Bộ hồi quy vẫn chạy bài LCP và CLS storefront Giai đoạn 2. [Kịch bản Edge](../../tests/e2e/phase2.spec.ts) · [Phương pháp Giai đoạn 2](17_PERFORMANCE_REPORT.md)
