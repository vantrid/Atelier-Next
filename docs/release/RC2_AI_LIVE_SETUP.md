# Cổng xác nhận Groq Live

**Sau RC.3** · Chỉ sử dụng khóa thay thế chưa từng gửi qua chat. Migration 020 gắn phê duyệt thử với dấu vân tay khóa. Khi đổi khóa, cấp lại phê duyệt và kiểm lại đủ bốn probe. Giao diện và backend giới hạn mỗi đợt điều phối runtime ở 3 lượt cho một Agent. Backend kiểm xác nhận Data Controls và vùng khi mở smoke. Mọi lần chạy thật vẫn BLOCKED cho tới khi được phép. Không đưa khóa, dấu vân tay hoặc ảnh Console có dữ liệu riêng vào hồ sơ.

Trạng thái bàn giao **BLOCKED**, với 0 request Groq Live và `ATELIER_AI_EGRESS=disabled`. Phạm vi xin phép là một cửa sổ smoke cục bộ tối đa một giờ, tối đa **10 request tính gộp**. Smoke dùng dữ liệu synthetic cố định. Đợt điều phối tám Agent có phê duyệt riêng sau khi smoke đạt. [Kế hoạch từng Agent](RC2_GROQ_AGENT_TRIAL_PLAN.md) · [Nghiệm thu offline](RC2_ACCEPTANCE_REPORT.md)

## Checklist chủ nền tảng

| Xác nhận | Kiểm tra trước khi mở smoke |
| --- | --- |
| Free Plan | Chọn đúng tổ chức và project trong Groq Console. Mở Billing và xác nhận **Free**, ngân sách API **0 VNĐ/tháng**, chưa nâng cấp Developer. |
| Model | Kiểm tra `openai/gpt-oss-20b` tồn tại và được phép ở cả Organization và Project cho khóa dùng thử. |
| Hạn mức | Ghi RPM, RPD, TPM, TPD thực tế cho model và tổ chức, cùng ITPM/OTPM nếu có. Kiểm tra lượng đã dùng chung trong tổ chức trước cửa sổ thử. |
| Data Controls | Xác nhận cách Groq giữ dữ liệu và trạng thái Zero Data Retention (ZDR) của tổ chức theo chính sách đã duyệt. Metadata usage có chính sách riêng. |
| Vùng xử lý | Xác nhận vùng xử lý phù hợp với chính sách dữ liệu của tổ chức. Groq công bố vùng **lưu giữ** dữ liệu khách hàng là Hoa Kỳ. Nếu vùng inference chưa rõ với tài khoản hoặc hợp đồng, xác nhận với Groq trước khi cấp phép. |
| Dữ liệu và quyền | Xác nhận chỉ dùng `.atelier/pilot-ai-fixtures` chứa dữ liệu synthetic, phạm vi bốn probe trong bảng dưới, thời điểm bắt đầu/hết hạn và tối đa 10 lượt kể cả continuation hoặc thử lại. Ghi mã xác nhận nội bộ, ví dụ `GROQ-SMOKE-01`. |

[Billing](https://console.groq.com/docs/billing-faqs) · [Rate Limits](https://console.groq.com/docs/rate-limits) · [Model](https://console.groq.com/docs/model/openai/gpt-oss-20b) · [Quyền model](https://console.groq.com/docs/model-permissions) · [Data Controls và vị trí dữ liệu](https://console.groq.com/docs/your-data)

### Đối chiếu với mã nguồn

- Backend chỉ gửi đến `https://api.groq.com/openai/v1/chat/completions`, với model cố định `openai/gpt-oss-20b` và `service_tier=on_demand`. Budget trong ứng dụng là 0 VNĐ và fallback trả phí bị chặn. Việc xác minh gói tài khoản và chi phí thực tế thuộc Groq Console. Retention hội thoại 30 ngày tại ATELIER có phạm vi riêng với Data Controls của Groq. [Adapter](../../apps/api/src/ai-platform/groq.ts) · [Chính sách provider](../../apps/api/src/ai-platform/registry.ts) · [Retention](../../db/migrations/012_conversation_retention.sql)
- Control Center xác thực quản trị viên và tạo approval có hiệu lực một giờ. Giới hạn hoạt động là mức nhỏ hơn giữa hạn mức khai báo, trần nội bộ 20 RPM, 800 RPD, 6.000 TPM, 160.000 TPD và header được provider trả về khi có. Reservation dùng sổ DB. Hạn mức của ATELIER áp dụng cho các request qua cụm này. [Cổng và định mức](../../apps/api/src/ai-platform/groq-rate.ts)
- Bốn điểm smoke được ghi theo fingerprint của khóa phía máy chủ sau khi có phản hồi thật. UI smoke dùng xác nhận của quản trị viên về Data Controls và vùng. Backend yêu cầu các cờ này rõ ràng cùng phê duyệt riêng ở chế độ điều phối runtime. Kiểm từng giá trị trong Console trước khi đánh dấu xác nhận. [UI cổng Groq](../../apps/web/src/components/ai-platform/groq-ui.tsx) · [Route smoke](../../apps/api/src/ai-platform/controller.ts)

## Chuẩn bị PowerShell khi egress tắt

Chạy trong terminal riêng ở thư mục dự án hoặc bản nguồn đã giải nén. Cài và build trước khi nạp credential.

```powershell
Set-Location -LiteralPath 'D:\Atelier-Next'
$env:ATELIER_AI_EGRESS = 'disabled'
$env:ATELIER_DOMAIN_DNS = 'disabled'
Remove-Item Env:GROQ_API_KEY -ErrorAction SilentlyContinue
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'npm ci thất bại' }
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build thất bại' }
```

## Khởi động smoke sau khi được cấp phép

Dừng phiên dev, pilot hoặc staging đang chạy cùng workspace. Dùng khối sau **chỉ sau khi đã duyệt checklist**. Chạy trực tiếp launcher pilot đã build để credential chỉ đi vào tiến trình chạy. Nhập khóa qua hộp nhập ẩn trong terminal. Lưu mã xác nhận nội bộ riêng với khóa.

```powershell
Set-Location -LiteralPath 'D:\Atelier-Next'
$env:ATELIER_DOMAIN_DNS = 'disabled'
$env:ATELIER_PLATFORM_HOST = 'atelier.localhost'
$env:ATELIER_WEB_PORT = '3600'
$env:ATELIER_API_PORT = '4360'
$env:ATELIER_DB_PORT = '55460'
Remove-Item Env:ATELIER_GROQ_WORKFLOW_SHOP -ErrorAction SilentlyContinue
$atelierGroqSecure = Read-Host 'Nhập Groq API key cục bộ' -AsSecureString
$atelierGroqPointer = [IntPtr]::Zero
try {
    $atelierGroqPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($atelierGroqSecure)
    $env:GROQ_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($atelierGroqPointer)
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($atelierGroqPointer)
    $atelierGroqPointer = [IntPtr]::Zero
    $env:ATELIER_AI_EGRESS = 'groq-fixtures'
    node scripts/local.mjs pilot
} finally {
    if ($atelierGroqPointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($atelierGroqPointer)
    }
    $atelierGroqSecure.Dispose()
    $env:ATELIER_AI_EGRESS = 'disabled'
    Remove-Item Env:GROQ_API_KEY -ErrorAction SilentlyContinue
}
```

Trong Edge, mở `http://atelier.localhost:3600/admin` và dùng tài khoản quản trị của `.atelier/pilot-ai-fixtures/demo-accounts.json` tại máy. Vào **Trung tâm AI → Groq Free Plan → Xác nhận điều kiện thử nghiệm**. Nhập mã xác nhận, các giới hạn đã kiểm và số lượt được duyệt. Điền ITPM/OTPM khi Console có số riêng. Dùng giá trị thấp hơn khi giới hạn đã xác minh lớn hơn trần biểu mẫu. Lưu xác nhận rồi đối chiếu **Credential** và **Egress** trước khi chọn probe. Xác nhận hoặc mở trang trạng thái chưa gửi request Groq.

## Phiên smoke tối đa 10 lượt

| Thứ tự | Probe | Lượt dự kiến | Bằng chứng đạt |
| --- | --- | ---: | --- |
| 1 | Văn bản | 1 | Mẫu văn bản đọc được là tiếng Việt. Model gửi đi và model provider phản hồi là `openai/gpt-oss-20b`. Nếu provider thiếu model trong phản hồi, dùng Usage của tổ chức để đối chiếu và ghi rõ nguồn kiểm. |
| 2 | Công cụ tuần tự | 2 | Tool `fixture_catalog` đọc SKU thời trang synthetic, một lượt gửi kết quả tool và hoàn tất. Response `usedTool=true`, `calls=2`. |
| 3 | JSON theo schema | 1 | Probe trả thành công sau khi backend xác thực schema chặt và giá trị `ready=true`. |
| 4 | Streaming | 1 | Probe trả thành công sau khi adapter đọc đủ SSE và dấu kết thúc. Đo thời gian hoàn tất, kiểm usage nếu Groq cung cấp. |

Kế hoạch bình thường dùng 5 lượt. Tối đa 5 lượt dự phòng cho thử lại **trong cùng approval**. Giữ nguyên trần cộng dồn 10, tính cả lượt thực tế phát đi khi có hủy, lỗi hoặc chưa xác định usage. Gửi từng probe và đối chiếu bộ đếm trước khi bấm tiếp. Với 429, ghi giờ bị chặn và số lượt còn lại, đợi cửa sổ hạn mức rồi mới cân nhắc thử lại trong quyền hiện có. Với lỗi quyền, model khác, gói hoặc chi phí chưa rõ, dừng phiên. [Smoke backend](../../apps/api/src/ai-platform/groq-smoke.ts) · [Bộ đếm và ghi sổ](../../apps/api/src/ai-platform/groq-rate.ts)

Lưu mã phiên, kiểu probe, số lượt, usage nếu provider báo cáo, độ trễ lượt cuối và tổng thời gian, model, lỗi và thông tin giới hạn. UI phân biệt **Groq thật · dữ liệu mẫu** với transport fixture. Tab **Network** của Edge cho response `/groq/probe` có số lượt, `usedTool` và các trường `rate` nhận từ provider nếu có. Kiểm 429 và chặn request vượt trần bằng bằng chứng fixture đã chạy. Trong Live, quan sát bộ đếm và header theo mức tải bình thường, cùng budget 0 VNĐ và đối soát Billing của đúng tổ chức. Ghi usage không được báo là **chưa xác định**. [Bằng chứng offline](../ui-ux/evidence/rc2-startup/verification.json)

Để kết thúc, dùng **Tắt Groq** trong hộp xác nhận rồi dừng terminal bằng `Ctrl+C`. Kiểm tra lại môi trường trong cùng PowerShell và chạy nếu cần:

```powershell
$env:ATELIER_AI_EGRESS = 'disabled'
Remove-Item Env:GROQ_API_KEY -ErrorAction SilentlyContinue
Remove-Item Env:ATELIER_GROQ_WORKFLOW_SHOP -ErrorAction SilentlyContinue
Test-Path Env:GROQ_API_KEY
```

Giá trị kỳ vọng là `False`. Hồ sơ smoke chỉ ghi mã phê duyệt và kết quả kỹ thuật. Credential được nhập và hủy trong terminal cục bộ.
