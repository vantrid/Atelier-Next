# Giai đoạn 4 · Visual QA

Ảnh là bản chụp từ Playwright Edge trên dữ liệu fixture. Bản tổng quan Groq phản ánh trạng thái egress tắt và ngân sách cấu hình. Danh sách Marketing hiển thị công việc và lịch từ PostgreSQL.

| Nhóm | Ảnh nghiệm thu |
| --- | --- |
| Nền tảng | [Groq Free Plan](screenshots/phase-04/01-platform-groq.png) · [Form xác nhận](screenshots/phase-04/02-groq-approval.png) |
| Storefront | [Chat Nếp dịp mua hàng](screenshots/phase-04/10-chat-nep-mobile.png) · [Chat Mộc](screenshots/phase-04/10-chat-moc-mobile.png) |
| Product và Marketing | [Intake](screenshots/phase-04/20-nhap-hang-va-ban-nhap.png) · [Duyệt sản phẩm](screenshots/phase-04/21-phe-duyet-san-pham.png) · [Lịch desktop](screenshots/phase-04/22-lich-noi-dung.png) · [Lịch mobile](screenshots/phase-04/23-lich-noi-dung-mobile.png) |
| Vận hành và phân tích | [Operations](screenshots/phase-04/30-van-hanh.png) · [Trợ lý chủ shop](screenshots/phase-04/31-tro-ly-chu-shop.png) · [So sánh kỳ](screenshots/phase-04/32-so-sanh-ky.png) |
| Nhân viên | [Hộp thư desktop](screenshots/phase-04/40-hop-thu-nhan-vien.png) · [Hộp thư mobile](screenshots/phase-04/41-hop-thu-mobile.png) |

Rà soát vùng thao tác chat, focus modal, bảng ngày, giao diện trống và tiếp nhận. Dòng trạng thái sức khỏe Groq được ghi rõ là chưa kiểm tra khi chưa có request thực. [Kịch bản](../../tests/e2e/phase4.spec.ts)
