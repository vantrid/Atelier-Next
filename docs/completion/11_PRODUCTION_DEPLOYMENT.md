# Phương án production

Sau khi build API, chạy `node scripts/preflight-production.mjs <thư-mục-riêng>` trên máy được cấp quyền. Công cụ chỉ đọc sáu file api.env, worker.env, web.env, caddy.env, migrate.env và backup.env. Kết quả chỉ ghi tên nhóm lỗi. Không đưa thư mục đó vào Git. API và worker cần cấu hình runtime đồng nhất. Web chỉ nhận mode production, NODE_ENV production, egress disabled, mocks 0, hai secret proxy, host đã xác nhận và URL API loopback. Caddy nhận danh sách host và ingress secret. Migration và backup dùng kết nối ATELIER_MIGRATION_URL khác role runtime, chỉ backup nhận khóa mã hóa. Chạy `node --test tests/ops/preflight.test.mjs` với cấu hình giả lập. Kiểm này không kết nối máy chủ, kiểm DNS hay xác nhận quyền PostgreSQL thực tế.

Caddy làm ingress HTTPS, giữ host đã duyệt, loại forwarded headers từ client và gắn ingress secret server-side. Next.js, NestJS và worker chạy bằng tài khoản dịch vụ. PostgreSQL và queue cổng riêng. Media hiện lưu theo tenant trong PostgreSQL, backup đồng nhất; object storage dưới đây là phương án lưu backup offsite. Secrets đặt ngoài Git, phân quyền đọc riêng. Log có che secret, theo dõi health, queue, latency, TLS, dung lượng, WAL và lần restore gần nhất. [Caddy mẫu](../../deploy/Caddyfile.production.example) · [Biến production](../../deploy/production.env.example) · [Quy trình triển khai](../release/15_PRODUCTION_DEPLOYMENT.md)

| Mức | Phương án tham khảo | Chi phí minh họa USD/tháng |
| --- | --- | ---: |
| Staging một cửa hàng | Linux VM 2 vCPU, 4 GiB, DB và worker cùng máy, backup mã hóa gửi offsite | 24 máy + 5 backup = 29 |
| Nhiều shop sau đo pilot | VM app/worker 4 vCPU, 8 GiB, PostgreSQL managed Basic 4 GiB và backup ngoài máy | 48 máy + 60,90 PostgreSQL + 5 backup = 113,90 |

Giá tham chiếu 08/12/2026 theo cấu hình DigitalOcean công bố, chưa gồm thuế, domain, lưu lượng vượt gói, người vận hành và dự phòng. Chọn vùng sau khi chốt chính sách dữ liệu và kiểm latency ở Việt Nam. Đo tải trước khi tách worker hoặc mở rộng DB, và kiểm vùng sẵn có với nhà cung cấp. Ngân sách AI không bao gồm hạ tầng. [VM](https://www.digitalocean.com/pricing/droplets) · [PostgreSQL](https://www.digitalocean.com/pricing/managed-databases) · [Object backup](https://www.digitalocean.com/pricing/spaces-object-storage)

CI chạy lockfile, build, migration, hồi quy, quét secret, staging và kết quả restore trước khi nâng phiên bản. Môi trường đích cài Caddy và xác minh cấu hình, bind riêng, mở TLS với tên miền đã duyệt rồi kiểm smoke và rollback. Caddy binary và production ingress thực chưa có phép chạy trên máy này. **BLOCKED** cho hạ tầng, tên miền và rollout. [Workflow CI](../../.github/workflows/staging-validation.yml) · [Tài liệu reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)

### Tiến trình trên máy chủ đã duyệt

Chạy `npm ci` và `npm run build` trong đường dẫn release đã giải nén và xác minh. Tách file môi trường migrate, API, worker, web và Caddy. Chỉ vai trò migrate giữ `ATELIER_MIGRATION_URL`. Chỉ tiến trình backup đọc khóa backup. API và worker dùng role runtime PostgreSQL. Caddy chỉ cần các biến proxy. Sau bước snapshot đã ký duyệt, supervisor chạy các lệnh sau theo đúng thư mục làm việc.

| Tiến trình | Thư mục làm việc | Lệnh |
| --- | --- | --- |
| Migration một lần mỗi release | Gốc source | `node --env-file=/etc/atelier/migrate.env scripts/migrate.mjs` |
| API | Gốc source | `node --env-file=/etc/atelier/api.env apps/api/dist/main.js` |
| Worker | Gốc source | `node --env-file=/etc/atelier/worker.env apps/api/dist/worker.js` |
| Web | `apps/web` | `node --env-file=/etc/atelier/web.env ../../node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000` |

Khởi động API trước rồi kiểm `/health`. Sau đó mở worker, web và kiểm `/healthz`; xác minh ingress từ IP thử được cấp. Đặt giới hạn restart trong supervisor, log riêng theo dịch vụ và chỉ mở cổng 443 khi các bước đã đạt. Với schema không tương thích, rollback bằng bản sao đã xác minh vào cụm DB khác.
