# Giai đoạn 5 · Kiểm thử

Baseline trước chỉnh sửa build đạt 56/56 Vitest và 24/24 Playwright Edge. Bộ kiểm dùng PostgreSQL 18.7 portable, tài khoản và DB cô lập, bản build production trên Windows và Groq egress tắt.

Lần chốt `npm.cmd test` thành công với **66/66 Vitest**, **27/27 Playwright Edge** và build production. So với baseline, thêm 7 ca API/nghiệp vụ, 3 ca hạ tầng và 3 luồng trình duyệt. Bài kiểm browser đối chiếu công nợ cập nhật sau khi lập chứng từ, trạng thái thất bại, lần thanh toán lại và tổng mock sau đối soát. [Log đã lược dữ liệu runtime](ui-ux/evidence/phase-05/test-summary.txt)

| Nhóm yêu cầu mục 39 | Dữ liệu, điều kiện và ca kiểm |
| --- | --- |
| 1–6 · Provisioning | S5-01 và UX5-01 tạo homeware, brand, owner từ tài khoản mẫu, khóa trùng và transaction thất bại |
| 7–10 · DNS, host và TLS | S5-02 dùng TXT fixture khớp, thiếu, hết hạn và thay quyền. S5-06 kiểm HTTPS với cert staging, SNI, alias, header tự khai và giới hạn request |
| 11–18 · Gói, kỳ và entitlement | S5-03–04 dùng 2 phiên bản gói, tháng 28/29/30/31, thay gói kỳ sau, quota, staff và trạng thái hết hạn |
| 19–24 · Groq và tính phí | A4-01 và G4 kiểm quota và 0 đồng. S5-05 dùng usage mock, chưa xác định và đã báo chưa đối soát; lập một chứng từ cho kỳ và chống trùng |
| 25–28 · Đối soát và tenant | S5-05 và UX5-02 dùng thanh toán mock, sai số tiền, replay, điều chỉnh, RLS và ledger riêng. S5-04 đọc đơn cũ ở trạng thái hạn chế |
| 29–34 · Media, khôi phục, retention và grant | S5-10 về tệp riêng/quota, S5-07 thực hiện restore, A4-07 retention và A3-11 support grant. S5-09 kiểm SKU nguồn |
| 35–38 · UI/UX, hồi quy, secret và production | UX5-01–03, bộ hồi quy cũ, quét chữ ký, S5-08 chặn cấu hình không an toàn |

[Kiểm thử backend](../tests/core/foundation.test.mjs) · [Kiểm hạ tầng](../tests/core/phase5-infra.test.mjs) · [Playwright](../tests/e2e/phase5.spec.ts)

Smoke đầy đủ qua Node HTTPS truy cập storefront 200, từ chối SNI/Host sai 421, chặn đi thẳng vào web 404 và Origin HTTP sai 403. Cookie có tiền tố `__Host-`, Secure, HttpOnly và SameSite Strict. Restore drill kiểm checksum, chứng từ, byte ảnh, RLS, giữ tenant khác và xóa chat hết hạn trước khi commit. [TLS ứng dụng](ui-ux/evidence/phase-05/staging-smoke.json) · [Restore drill](ui-ux/evidence/phase-05/restore-drill.json)

Kiểm nâng cấp riêng trên dữ liệu schema 012 giữ 2 shop, 2 hostname, 8 sản phẩm, 2 chủ shop và một cấu hình quota ngày. Migration 013–016 tạo plan fixture. Các shop có trước tiếp tục truy cập theo cấu hình hiện có và provider Groq duy trì egress tắt. Lượt chạy migrator tiếp theo áp dụng 0 migration. Hash của 12 migration trước khớp checkpoint. [Kiểm nâng cấp](ui-ux/evidence/phase-05/migration-upgrade.json)

`npm audit` ghi nhận 0 lỗ hổng đã biết trong lần chạy. Quét chữ ký credential phủ 363 tệp nguồn, 397 blob trong các ref Git của repo mới và 41 log pha kiểm, với 0 kết quả khớp. RLS, vai trò, tenant chéo, Origin, SNI/Host, checksum và cổng production được kiểm theo ca riêng. [Quét chữ ký](ui-ux/evidence/phase-05/credential-scan.json)

## Các lần kiểm chưa đạt

Lần đầu 59/61 vì fixture nhân viên đã có thêm tài khoản từ ca hồi quy và truy vấn chứng minh thanh toán hàng dùng cột ID sai. Ca infra đầu thất bại vì kiểu name[] của PostgreSQL trả về chuỗi trong node-postgres. Đã cast text[] khi đọc catalog. Lần chạy toàn bộ đầu 65/66, restore chặn checksum khi migration 016 được bổ sung giữa lúc hai cụm khởi tạo. Các lỗi được kiểm lại từ schema cố định.

Lượt Edge chỉ chạy ca mới đầu tiên đạt 1/3. Hai ca hết thời gian do truy vấn option bằng nhãn thay vì combobox có tên và do thử nhân viên trên phiên owner. Sau khi sửa kịch bản, lượt Edge đầy đủ đạt 27/27. Có một lượt build web dùng contract cũ vì kiểu dữ liệu được thêm sau bước build contracts; lượt build đồng bộ các workspace đã qua. Visual QA phát hiện số tổng hợp chứng từ không làm mới sau đối soát. Luồng mới kiểm lại tổng phải trả khi chốt và tổng mock khi đối soát hoàn tất.
