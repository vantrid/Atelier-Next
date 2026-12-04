# Giai đoạn 2 · Báo cáo kiểm thử

## Môi trường và cách tái lập

Windows x64 với Node.js 24.19.0, npm 11.17.0, PostgreSQL 18.7 portable và Edge có sẵn. Vitest dùng NestJS và cụm PostgreSQL cô lập. Playwright khởi chạy bản Next.js production, NestJS và worker, sau đó dọn cụm kiểm thử. Các thông tin tài khoản trong test tạo ngẫu nhiên. [Hướng dẫn](../README.md)

Lần chạy ngày 04/12/2026 dùng Vitest 5.1.2, Playwright 1.65.2 và Edge đã cài trên Windows. Build TypeScript và Next.js thành công. Vitest đạt **20/20**, gồm 13 ca GĐ1 và 7 ca GĐ2. Playwright đạt **12/12**, gồm 5 ca GĐ1 và 7 ca GĐ2. Lệnh `npm.cmd test` kết thúc với mã 0. [Trích log thực thi](ui-ux/evidence/test-summary.txt)

```powershell
npm.cmd test
npm.cmd run verify:docs
npm.cmd audit --audit-level=moderate
```

Mốc trước khi sửa đã chạy 13 bài Vitest và 5 bài Edge thành công. Log baseline và bản sao mã nguồn nằm trong `.atelier/phase2-backup-20261203-235446`.

## Cơ sở dữ liệu và nghiệp vụ

| Ca | Bằng chứng kiểm thử |
| --- | --- |
| AT-01–AT-07 | 13 ca hồi quy cho migration, scope, quyền/phiên, provision, quota, AI, duyệt và audit. |
| C2-01 | Seed tại GĐ1, nâng cấp `003`–`005`, dữ liệu đầu kỳ, SKU, RLS, giới hạn tải ảnh, đọc tệp đúng tenant và schema tool. |
| C2-02 | Từ chối giá frontend, biến thể chéo tenant và báo giá cũ sau khi thay đổi giá. |
| C2-03 | Tranh chấp SKU cuối trên hai kết nối, idempotency, tra cứu sau mất phản hồi, quyền đơn theo buyer, hủy và giải phóng giữ tồn. |
| C2-04 | Nhận từng phần, hàng lỗi, replay hạn chế, phụ phí và bình quân gia quyền. Điều kiện chuyển trạng thái COD, đối soát, phân quyền giá vốn, đổi trả một phần và lợi nhuận theo chứng từ. |
| C2-05 | Chữ ký sai, merchant chéo, số tiền sai, callback đồng thời, thanh toán thất bại, hết hạn và thanh toán sau hết hạn. |
| C2-06 | Giao thất bại, kiểm nhận kiện hoàn, nhập tồn đúng số đạt và hội thoại có người phụ trách. |
| C2-07 | Yêu cầu báo giá lại khi chính sách đổi, giữ snapshot sau khi mua, hàng lỗi không nhập lại, hoàn toàn phần theo quyền, chặn ghi hoàn lần hai. |

[Mã các ca PostgreSQL/API](../tests/core/foundation.test.mjs)

## Trình duyệt và thiết bị

| Ca | Bằng chứng kiểm thử |
| --- | --- |
| AT-02–AT-06 | 5 ca hồi quy Edge gồm cửa hàng riêng, provision, duyệt, handoff AI và bảo vệ cookie/origin. |
| UX2-01 | Hai thương hiệu, drawer lọc, ảnh, số đo chiều rộng ở bảy viewport. |
| UX2-02 | Địa chỉ, focus trở về nút mở modal, COD, xử lý đơn, đổi trả, hỗ trợ và lịch sử đơn. |
| UX2-03 | AI mock, VNPAY mock qua checkout và truy cập sai host bị từ chối. |
| UX2-04 | Nhà cung cấp, đơn nhập, nhận một phần, kho, lọc kỳ Owner, xem trước nhận diện và phát hành sau khi lưu. |
| UX2-05 | Responsive Admin, gập điều hướng, wizard tạo shop đồ gia dụng, quota và signal worker. |
| UX2-06 | Lab Chromium PerformanceObserver và Navigation Timing, có lưu mẫu thật. |
| UX2-07 | Loading, mất kết nối tại giỏ bằng lỗi mạng có chủ đích, thử lại với API thật, giỏ trống và hết phiên. |

[Ca GĐ1](../tests/e2e/commerce.spec.ts) · [Ca GĐ2](../tests/e2e/phase2.spec.ts) · [Visual QA](ui-ux/16_VISUAL_QA_REPORT.md) · [Lab hiệu suất](ui-ux/17_PERFORMANCE_REPORT.md)

Edge đo 35 cặp màn hình và độ rộng ở năm màn hình đại diện của bốn khu vực. Mọi giá trị `scrollWidth` đều trong viewport. Mobile có các ca tương tác riêng cho checkout, hộp việc, menu và AI chat. Kiểm tra runtime JavaScript được bật trong các ca UX2. [Responsive](ui-ux/13_RESPONSIVE_DESIGN.md)

## Bảo mật đã kiểm

- Runtime PostgreSQL có `NOSUPERUSER`, `NOBYPASSRLS`, scope dưới transaction và khóa ngoại theo tenant. Bài âm kiểm RLS không có scope, truy cập shop khác, quyền thực hiện và quyền buyer cùng shop.
- BFF kiểm origin cho thao tác ghi. Phiên gắn host và realm. API từ chối biến thể, bản ghi và tool ngoài scope. Báo cáo không trả dòng giá vốn đơn hàng cho tài khoản chỉ có quyền `ORDERS`.
- Upload giới hạn kích thước, loại ảnh và số pixel, thực hiện decode và ghi lại WebP. Kiểm cả payload ảnh lỗi và tenant khác. Webhook mock kiểm chữ ký, merchant, số tiền và event ID trước ghi trạng thái.
- `npm.cmd audit --audit-level=moderate` ghi nhận 0 lỗ hổng tại lần chạy trên registry. Phạm vi bảo mật là kiểm thử tự động và rà soát mã cục bộ. Penetration test production chưa được thực hiện.

## Lỗi phát hiện và sửa

- Tìm ràng buộc cũ theo schema tại migration và kiểm lại từ dữ liệu GĐ1. Sửa mapping cột merchant và tuyến tra cứu đơn để khớp đồ hình API thực thi.
- Giới hạn bảng Platform trong khung cuộn sau khi Edge phát hiện `scrollWidth` 669 ở 360 px. Đưa tổng tiền lên trước xác nhận và giữ mã đơn nguyên vẹn trên mobile.
- Chuyển tra cứu có phiên sang Chromium để tránh `ENOTFOUND` của `.localhost` trong Node trên Windows. Dùng HTTP qua loopback cho ca cố tình thay Origin hoặc cookie. Giá trị token fixture trong log lỗi cũ đã được che trong bản lưu cục bộ và cụm kiểm thử đó đã được dọn.
