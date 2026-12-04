# Triển khai

Local dùng npm run dev, DB portable trong .atelier/dev. Test dùng npm test, DB và Edge cô lập. Staging dùng npm run build rồi npm run staging. Node HTTPS chỉ bind 127.0.0.1, sinh chứng chỉ fixture qua OpenSSL. Dùng file chứng chỉ in ra từ launcher làm trust anchor riêng cho phép thử. Web, API và PostgreSQL staging có cổng riêng.

Production chuẩn bị Node 24, PostgreSQL vận hành riêng và Caddy ở ingress. Chạy migrator riêng trước rollout, giữ API, web và worker loopback, dùng cấu hình secret phía server. Caddy dùng allowlist domain có duyệt và policy TLS. Cổng production chặn host mẫu, secret yếu, tài khoản demo và adapter giao dịch mock. Kiểm staging, đối chiếu artifact, phê duyệt release và xác nhận đường rollback trước khi chuyển tải. [Cấu hình](../../deploy/production.env.example) · [Ingress](../../deploy/Caddyfile.production.example) · [Next.js self-hosting](https://nextjs.org/docs/app/guides/self-hosting)

## Runbook staging

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run staging:smoke
npm.cmd run staging
```

Chạy từng lệnh sau khi lệnh trước kết thúc. Staging riêng mặc định web loopback 3400, API 4344, DB 55444 và TLS 3443. Launcher công bố đường dẫn chứng chỉ để đưa vào trust của công cụ thử nghiệm. Mục Domain Registry phân biệt TXT, trạng thái TLS staging và tên miền chờ kiểm tra. Đặt ATELIER_STAGING_HOSTS trước khi khởi động nếu cần thêm hostname fixture vào SAN. Dữ liệu phát triển ở thư mục khác.

## Runbook release sau phê duyệt

1. Kiểm version ứng dụng, migration, checksum artifact, quyền của runner và bản sao dữ liệu trước thay đổi. Hoàn thành drill trên đích cách ly bằng đúng schema triển khai.
2. Chuẩn bị connection TLS và danh tính PostgreSQL theo hạ tầng. Tách migrator khỏi API/worker. Xác nhận allowlist hostname thực và lease DNS trước khi nạp ingress.
3. Cài từ lockfile trên đích đã duyệt, build, rồi dùng `npm run db:migrate` với ATELIER_MIGRATION_URL do người vận hành cấp. Kiểm schema và FORCE RLS.
4. Chạy API từ `apps/api/dist/main.js`, worker từ `apps/api/dist/worker.js` và Next.js start trên loopback. Dùng secret môi trường từ process manager. Kiểm health, storefront, xác thực, thanh toán và đẩy SSE trong phạm vi cho phép trước khi chuyển tải.
5. Khi cần rollback, dùng artifact cũ sau khi kiểm tương thích schema và tenant đã có nhiều domain. Nếu cần phục hồi dữ liệu, restore sang đích riêng, đối chiếu thay đổi sau snapshot, checkout, billing, RLS và retention rồi mới quyết định chuyển tuyến.
