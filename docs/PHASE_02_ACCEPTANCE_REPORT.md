# Giai đoạn 2 · Nghiệm thu cục bộ

Bản build chạy được qua kỹ thuật nghiệm thu cục bộ với **20 ca Vitest** và **12 ca Playwright Edge** đạt. Phạm vi được xác nhận gồm các luồng và cấu hình trong bảng dưới đây. Kiểm thử trực tiếp trên dịch vụ VNPAY/GHN, UAT pilot và kiểm định accessibility đầy đủ vẫn chờ điều kiện triển khai.

## Đối chiếu yêu cầu

| Tiêu chí | Đối chiếu | Bằng chứng |
| --- | --- | --- |
| 1–2 · Hai website, tìm, chọn và đặt | Nếp Studio và Mộc Dịu dùng hostname, theme và danh mục riêng. Khách có thể chọn SKU, thêm giỏ và xác nhận báo giá. | UX2-01, UX2-02, UX2-03 |
| 3–4 · COD và online | COD có quy trình giao, thu và đối soát bằng chứng từ. Thanh toán online được kiểm cục bộ với VNPAY mock có IPN đã ký. | C2-04, C2-05, UX2-02, UX2-03 |
| 5–6 · Nhân viên và tồn | Nhập theo vai trò và nhận một phần. Tồn giữ bằng khóa từng SKU và giải phóng khi hủy/quá hạn. Tranh chấp SKU cuối chỉ nhận một đơn. | C2-03, C2-04, UX2-04 |
| 7–8 · Đổi trả, hoàn và báo cáo | Hàng trả đạt mới cộng tồn. Hoàn mô phỏng theo quyền và số thu. Báo cáo từ chứng từ, lợi nhuận thiếu dữ liệu được ẩn và giải thích. | C2-04, C2-06, C2-07, ảnh Owner |
| 9–10 · Cách ly và chuẩn bị AI | PostgreSQL RLS, khóa ghép, xác thực host, phiên và lọc buyer. Hợp đồng AI có schema, quyền và giới hạn. Domain events theo tenant ghi cùng transaction. | C2-01–C2-07, ma trận |
| 11–13 · UI, vai trò và responsive | Màu theo vai trò, các thành phần tái sử dụng, luồng chính có thao tác trên Edge và kiểm chiều rộng đại diện ở cả bốn khu vực. | UX2-01–UX2-05, Visual QA |
| 14–16 · Hành động và lỗi | Các nút đã chạy trong kịch bản có backend hoặc điều hướng hợp lệ. Loading, trống, mất kết nối, thử lại và hết phiên được kiểm qua Edge. API trả lỗi miền khi có giao dịch không hợp lệ. | UX2-01–UX2-05, UX2-07, kiểm thử âm API |
| 17–20 · Hồi quy, minh chứng và hồ sơ | Có baseline, bộ hồi quy và ca tăng thêm. Hồ sơ gồm báo cáo, Design System, ma trận, ảnh từ Edge và giới hạn. | Hồ sơ và bằng chứng bên dưới |

Bộ nghiệm thu sử dụng dữ liệu fixture và PostgreSQL cô lập. Mốc kết nối Sandbox chính thức, pilot và triển khai thực tế cần phê duyệt cùng chứng từ của nhà cung cấp. Phạm vi kiểm UI đã chạy là các hành trình đại diện trong Playwright. Tự động hóa AI tiếp tục theo lộ trình đã chốt.

- [Báo cáo triển khai](PHASE_02_IMPLEMENTATION_REPORT.md)
- [Kết quả kiểm thử](PHASE_02_TEST_REPORT.md)
- [Ảnh và rà soát trực quan](ui-ux/16_VISUAL_QA_REPORT.md)
- [Design System](ui-ux/02_DESIGN_SYSTEM.md)
- [Các giới hạn và mục chờ xác nhận](PHASE_02_REMAINING_ISSUES.md)
