# Biên bản kiểm tra sau RC.3 review

Ngày 13/12/2026 trên Windows, Node 24.19.0, PostgreSQL cô lập. Kiểm tra ngoại tuyến từ mã phát triển sau `ad3a3fe`. Egress AI và tra DNS bên ngoài tắt, không nạp khóa Groq thật. Không gọi VNPAY, GHN, Groq hay dịch vụ thu tiền thật. Không chạy kiểm phụ thuộc cần truy vấn npm registry. Không suy rộng kết quả này sang production.

## Bằng chứng đã kiểm

| Phạm vi | Kết quả |
| --- | --- |
| Mã nguồn trước sửa | [Phục hồi](RECOVERY.md) và `node scripts/package-release.mjs --verify` trên ZIP giải nén riêng xác nhận 657 tệp, commit gốc và schema 018 |
| Build | npm.cmd run build:api và npm.cmd run build -w @atelier/web đạt, gồm TypeScript và Next.js webpack |
| Vitest | 227 ca đạt qua hai lượt, 74 ca thuộc 7 tệp và 153 ca thuộc 2 tệp chạy lại. [Tổng hợp từ log](LOCAL_CHECKS.json) |
| A1-04 | Thử đổi khóa, thiếu xác nhận dữ liệu và cấp quá 3 lượt bị chặn. Đủ 8 Agent trong 128 ca local và 20 ca transport, 58 lượt mô phỏng, 0 Live |
| B1-04 | PostgreSQL, IPN ký hợp lệ lặp song song một lần thu, giữ hạn mức, chặn khác snapshot và quyền, mất phản hồi hoàn, từ chối dùng QueryDr cho hoàn, đối soát lặp chỉ một lần ghi |
| B2-04 | Mất phản hồi tạo vận đơn, hai yêu cầu cạnh tranh chỉ gửi một lần, thu hồi tác vụ treo, chặn sai mã, ngày, tiền và chưa chuyển COD, ghi đúng một lần khi đối soát lặp |
| B3-03 | Service Mock giữ trạng thái chờ và ngăn ghi trùng khi sự kiện chưa rõ. Foundation S5-05 và Edge UX5-02 kiểm hai vai trò, phím Enter, cảnh báo chờ và xác nhận cuối |
| C3 | Edge UX2-02 mở form đối soát ở 390 px bằng bàn phím, nhập sai tiền, đọc thông báo qua role alert, đóng Escape và kiểm focus. Không thay thế C3-02 |
| D1-03 | Hai ca cấu hình giả lập kiểm vai trò, host, URL, secret và egress bằng tests/ops/preflight.test.mjs. Một ca riêng ở tests/ops/scan.test.mjs kiểm bí mật giả lập đã stage và không in giá trị |
| D4-03 | S5-07 xác minh full 93 bảng và tenant 81 bảng, kiểm media, RLS, hóa đơn, xóa hội thoại hết hạn trên đích cô lập, khóa sai bị từ chối và giao dịch SENDING chuyển sang chờ đối soát. Thời gian tạo 140 ms, phục hồi full 685 ms, tenant 62 ms, không tính chuẩn bị cụm |
| E2-02 | Tenant mới, 11 bước, 10/10 workflow hoàn tất, 2 phê duyệt, 1 chuyển giao |
| Trình duyệt | Playwright Edge 34/34 đạt trong 4,3 phút. Không bật ghi đè bộ ảnh và log RC.3 |
| HTTPS | Staging loopback lên trong 36 giây. Storefront 200, host không khớp 421, truy cập trực tiếp bị chặn 404, origin sai 403, cookie bảo mật đạt |
| Hiệu suất loopback Mock | `ATELIER_LOAD_PROFILE=1` và `node scripts/load-test.mjs` đo 3.735 request ở 10, 25 và 50 kết nối đồng thời, 0% lỗi, P95 lần lượt 106, 205 và 308 ms. Hoàn tất 18/18 báo cáo, 30/30 luồng SSE ngắn có heartbeat, không chạm ngưỡng dừng RAM 700 MiB. Chưa đo tải kéo dài hoặc production |
| Hồ sơ | Kiểm UTF-8 BOM, 12 trường và 53 ID đạt. Cổng 1.0.0 trả mã 1 theo dự kiến với 16 BLOCKED và 3 NOT TESTED |

## Diễn biến hồi quy

Lượt đầu có 4 lỗi. Một ca cần làm mới tồn trong fixture, hai ca hội thoại nhiều tình huống cần phê duyệt riêng từng tình huống theo giới hạn mới, một ca kiểm cấp quyền được chạy trong lúc build thay đổi. Lượt tiếp theo đạt 74 ca. Hai bộ còn lại không khởi tạo được vì tạo đơn fixture trên schema 016/017 đọc bảng mới trước khi migrate. Đã bỏ truy vấn không cần thiết trong chính transaction vừa tạo đơn, giữ kiểm tra cho đơn đọc lại. Build API rồi chạy lại trọn hai bộ, đủ 153 ca đạt. Không tính các ca bị bỏ qua thành PASS.

Lệnh kiểm lõi dùng Vitest với `--hookTimeout=150000 --reporter=verbose` để dành thời gian khởi động cụm trên Windows. Log riêng trong `.atelier/recovery-20261213-103053/` gồm core.log, regression.log, affected.log, web.log, edge.log và staging.log. Các tệp agent-local-final.json và agent-transport-final.json chỉ là bằng chứng mô phỏng. Không đưa log thô hoặc dữ liệu tài khoản vào Git.
