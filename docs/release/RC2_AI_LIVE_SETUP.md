# Thiết lập Groq Live với dữ liệu mẫu

Trạng thái bàn giao là **BLOCKED**. Chủ nền tảng xác nhận tài khoản Free Plan, hạn mức tổ chức và model `openai/gpt-oss-20b`, Data Controls, khu vực xử lý dữ liệu, phạm vi synthetic, số lượt và thời hạn thử. Xác nhận vị trí xử lý cho chính tổ chức trước khi cấp quyền. Data Controls và retention của ATELIER có phạm vi riêng. [Groq Your Data](https://console.groq.com/docs/your-data) · [Free Plan và giới hạn](https://console.groq.com/docs/rate-limits)

Nạp credential của đúng tổ chức vào terminal cục bộ khi đã nhận phê duyệt. Đặt giá trị qua đầu vào an toàn trên máy chủ. Khi dừng phiên, xóa biến môi trường khỏi terminal.

```powershell
$atelierGroqSecure = Read-Host 'Nhập Groq API key cục bộ' -AsSecureString
$atelierGroqPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($atelierGroqSecure)
try { $env:GROQ_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($atelierGroqPointer) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($atelierGroqPointer) }
```

1. Đặt `$env:ATELIER_AI_EGRESS='groq-fixtures'` rồi chạy `npm.cmd run pilot`. Cụm được tạo dưới `.atelier/pilot-ai-fixtures`. Chỉ dùng fixture của cụm và giữ dữ liệu khách hàng thật bên ngoài.
2. Ở **Trung tâm AI → Groq Free Plan**, nhập giới hạn thực từ Console và mã xác nhận nội bộ. Đợt đầu cấp tối đa 10 request trong một giờ, tính cả lượt tiếp nối và retry. Lần lượt kiểm Văn bản, Công cụ tuần tự, JSON theo schema và Streaming. Mỗi bằng chứng phải là phản hồi thật của credential hiện tại.
3. Sau smoke và phê duyệt riêng, dừng pilot, đặt `$env:ATELIER_AI_EGRESS='groq-runtime-fixtures'` và `$env:ATELIER_GROQ_WORKFLOW_SHOP='bep'` hoặc `nep` hoặc `moc`, rồi chạy lại `npm.cmd run pilot`. Chọn đúng Agent, đánh dấu xác nhận vùng xử lý và đợt điều phối. Worker kiểm cả bốn kiểu smoke, tenant, Agent và số lượt ở mỗi dispatch.
4. Thử theo bốn đợt. Sales và CSKH. Product và Marketing. Operations và Supplier. Analytics và Owner. Cấp lượt riêng cho từng Agent đã chọn. Ghi mã tình huống, số liệu provider, câu trả lời sai hoặc thiếu, quyền và kết quả nghiệp vụ. Tiếp tục dùng Facebook Mock.
5. Tắt Groq ở Control Center và dừng tiến trình khi hết đợt. Đặt `ATELIER_AI_EGRESS=disabled`. Dùng `Remove-Item Env:GROQ_API_KEY` trong terminal đã nạp credential.

### Câu mẫu để thử hội thoại

| Shop | Câu mở đầu đã duyệt | Lượt kế tiếp |
| --- | --- | --- |
| Nếp Studio | Tôi muốn áo linen màu kem, tối đa 700.000 đồng. | Mẫu vừa xem còn hàng không? |
| Mộc Dịu | Tôi muốn tìm gel làm sạch, dưới 300.000 đồng. | Mẫu vừa xem còn hàng không? |
| Bếp An | Tôi muốn tìm ấm điện dưới 600.000 đồng. | So sánh các dung tích của ấm điện giúp tôi. |

CSKH có câu `Cửa hàng có chính sách đổi trả như thế nào?` và `Đơn hàng của tôi đã giao tới đâu?` từ chi tiết đơn mẫu. Các câu Owner theo shop và câu gợi ý giỏ nằm trong danh sách kiểm duyệt dùng chung. Nhập đúng chuỗi để giữ ranh giới egress. Thời điểm, token và kết quả phê duyệt lấy từ bài chạy, không suy ra từ bảng giới hạn công bố. [Danh sách mẫu](../../apps/api/src/ai-platform/fixture-data.ts) · [Hướng dẫn vận hành](../manual/AI_CONFIGURATION_GUIDE.md)
