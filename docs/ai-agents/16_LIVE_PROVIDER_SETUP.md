# Cấu hình smoke Groq Free Plan

1. Chủ nền tảng xem Billing và Limits của tổ chức trong Groq Console. Ghi nhận bằng mã tham chiếu nội bộ và xác nhận phạm vi dữ liệu tổng hợp, Data Controls, vùng xử lý và số lượt.
2. Đặt GROQ_API_KEY cục bộ cho tiến trình API sau khi xác nhận. Có thể nhập an toàn từ PowerShell bên dưới. Dùng credential của đúng tổ chức đã kiểm.
3. Dùng ATELIER_AI_EGRESS=groq-fixtures cho phiên thử có phê duyệt. Mở **Trung tâm AI → Groq Free Plan**, nhập đúng giới hạn Console và lưu xác nhận.
4. Chọn chế độ fixture rồi bấm kiểm tra có chủ đích. Mỗi xác nhận tối đa một giờ và mười lượt, gồm tool continuation. Kiểm usage và sức khỏe trước lần thử kế tiếp. Có nút tắt ở cùng khu vực.

```powershell
$atelierGroqSecure = Read-Host 'Nhập Groq API key cục bộ' -AsSecureString
$atelierGroqPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($atelierGroqSecure)
try { $env:GROQ_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($atelierGroqPointer) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($atelierGroqPointer) }
```

Chế độ khởi chạy mặc định dùng ATELIER_AI_EGRESS=disabled. Giữ key trong môi trường server, tránh lưu vào transcript hoặc tệp được Git theo dõi. Dừng tiến trình và xóa biến môi trường khỏi phiên PowerShell sau thử nghiệm. [Chính sách](GROQ_FREE_TIER_POLICY.md) · [Kịch bản smoke](GROQ_LIVE_SMOKE_TEST.md)
Giai đoạn 6 bổ sung luồng workflow fixture trên một tenant và một Agent trong cụm pilot cô lập. Xem yêu cầu phê duyệt riêng, cách chọn shop và cách tắt ở [hướng dẫn cấu hình AI](../manual/AI_CONFIGURATION_GUIDE.md). Provider Live vẫn chờ điều kiện.

RC.2 bổ sung đường `groq-runtime-fixtures` dùng cùng Gateway, phê duyệt và limiter. Đợt đánh giá chỉ gửi câu hỏi mẫu đã duyệt và phần dữ liệu có nguồn trong cụm mẫu riêng. [Trình tự smoke và cấp lượt](../release/RC2_AI_LIVE_SETUP.md)

