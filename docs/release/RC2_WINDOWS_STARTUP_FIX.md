# Khắc phục và kiểm định khởi động Windows cho RC.2

Phạm vi kiểm là ATELIER 0.6.0-rc.2 tại `D:\Atelier-Next`, Node.js 24.19.0 x64, PowerShell và Microsoft Edge trên Windows. Terminal chạy với token người dùng thông thường. PostgreSQL, API và web đều dùng loopback. AI chạy cục bộ với egress tắt.

## Nguyên nhân và phép đo

`protectLocalStorage()` cũ luôn yêu cầu `icacls` đặt lại DACL có kế thừa ở gốc `.atelier`. Node dùng cùng thời hạn 11.000 ms cho `whoami` và `icacls`. Lần tái hiện từ đúng hàm cũ bị Node dừng sau 11.093 ms với `SIGTERM`, không có stdout hoặc stderr. ACL tại thời điểm đo đã đúng chính sách. Các lượt đo chạy tuần tự.

| Thao tác | Thời gian | Kết quả |
| --- | ---: | --- |
| Hàm cũ từ Node | 11.093 ms | Timeout |
| Node gọi `whoami` | 23 ms | Exit 0 |
| Node ghi ACL trên cây mẫu nhỏ, có `/q` | 22 ms | Exit 0 |
| Node đọc ACL gốc `.atelier` | 22 ms | Exit 0 |
| Node ghi ACL gốc, có `/q`, ẩn cửa sổ | 14.184 ms | Exit 0 với giới hạn đo 60 giây |
| Node ghi ACL gốc, bỏ `/q`, ẩn cửa sổ | 14.589 ms | Exit 0 |
| Node ghi ACL gốc, có `/q`, cửa sổ mặc định | 14.409 ms | Exit 0 |
| PowerShell ghi ACL gốc, có và không `/q` | 17.619 và 14.652 ms | Exit 0 |
| PowerShell ghi ACL cây mẫu nhỏ | 49 ms | Exit 0 |
| Hàm mới, ACL gốc đã đạt, ba lượt | 1.259, 1.077 và 1.091 ms | `UNCHANGED` |
| Hàm mới, ACL cây mẫu cần sửa | 1.019 ms | `REPAIRED` và đọc lại đạt |
| Hàm mới, kiểm lại cây đã sửa | 995 ms | `UNCHANGED` |

Phép đo xác định phần chậm là ghi DACL có kế thừa vào gốc đã có nhiều dữ liệu. Việc lan truyền quyền xuống cây NTFS phù hợp với chênh lệch giữa cây nhỏ và workspace hiện tại. Chưa đo riêng thời gian bên trong kernel, antivirus hoặc bộ lọc hệ thống tệp. Cả Node và PowerShell đều mất hơn 11 giây khi thực hiện cùng thao tác ghi, kể cả khi chạy riêng. `/q` giảm nội dung in. `windowsHide` điều khiển cửa sổ. Hai tùy chọn đều cho thời gian ghi cùng cỡ trong phép đo. [Tài liệu icacls](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/icacls) · [Kế thừa ACE](https://learn.microsoft.com/en-us/windows/win32/secauthz/ace-inheritance) · [Node.js child process](https://nodejs.org/docs/latest-v24.x/api/child_process.html)

[Số đo ACL dạng JSON](../ui-ux/evidence/rc2-startup/acl-timing.json)

## Cơ chế bảo vệ

- Đọc SID chủ sở hữu và DACL dưới mutex Windows theo đường dẫn chuẩn hóa. DACL gốc phải tắt kế thừa, có ACE rõ ràng và truyền xuống tệp, thư mục con. Ba chủ thể tin cậy là tài khoản hiện tại, SYSTEM và Administrators. Khi đã đạt, giữ nguyên descriptor và tiếp tục.
- Khi DACL lệch và chủ sở hữu hợp lệ, thay chính phần DACL bằng danh sách cho phép, giữ chủ sở hữu và thông tin audit. Đọc lại và xác minh trước khi mở cấu hình hay khởi tạo PostgreSQL. Phát hiện chủ sở hữu ngoài chính sách hoặc đường dẫn chuyển hướng sẽ dừng và báo lỗi.
- Mutex cấp hệ điều hành bảo vệ bước đọc, sửa và xác minh giữa các tiến trình. Tiến trình sau tự đọc lại ACL khi nhận khóa, kể cả khi tiến trình giữ khóa trước đó thoát. Bước ACL có thời hạn riêng 65 giây. Mã chia sẻ hoặc khóa tệp tạm thời 32/33 được thử lại một lần. Các lỗi khác dừng kèm bước, mã và thời gian.
- PostgreSQL có cơ chế khóa cụm riêng. Migration và seed dùng advisory lock PostgreSQL. Kiểm tra gốc diễn ra trước các cơ chế đó, nên khóa PostgreSQL chưa có tác dụng trong sự cố đã tái hiện. Các lượt dev và pilot chạy tuần tự vì chúng dùng chung thư mục build Next.js.
- Kiểm trực tiếp `.atelier`, hai thư mục cụm, hai thư mục `pgdata` và bốn tệp cấu hình/tài khoản cho thấy chủ sở hữu đều thuộc tập tin cậy, mỗi DACL chỉ có ba chủ thể cho phép. Kiểm tra này tập trung vào những đường dẫn khởi động đã nêu.

[Launcher](../../scripts/local.mjs) · [Khởi tạo PostgreSQL](../../scripts/local-db.mjs) · [Gọi kiểm ACL](../../scripts/windows-storage.mjs) · [Chính sách DACL](../../scripts/windows-storage-acl.ps1) · [Kiểm thử Windows](../../tests/core/windows-storage.test.mjs)

## Khởi động và khởi động lại

| Phiên | Từ lệnh npm đến HTTP sẵn sàng | Kiểm định |
| --- | ---: | --- |
| Dev lượt 1 | 45,740 giây | API, Next.js, 18 checksum, 2 storefront, 3 trang quản trị theo vai trò, 1 lượt queue hoàn thành |
| Dev lượt 2 | 41,261 giây | Kiểm lại cùng cụm, HTTP và Edge đạt |
| Pilot lượt 1 | 52,314 giây | Áp dụng 018 vào cụm 017 có sẵn, kiểm 18 checksum và cả 3 storefront |
| Pilot lượt 2 | 52,392 giây | Kiểm lại 18 checksum, cả 3 storefront và hàng đợi |

Mỗi phiên vào được Platform Admin, Staff Portal, Shop Owner Dashboard và tài khoản khách trong Edge, nhận HTTP 200 và thoát mã 0 sau yêu cầu dừng. Mỗi phiên gửi một câu hỏi thử qua giao diện, nhận phản hồi nghiệp vụ cục bộ và quan sát một bản ghi CHAT mới ở trạng thái COMPLETED trong PostgreSQL. Cụm dev có Nếp Studio và Mộc Dịu. Cụm pilot thêm Bếp An.

[Biên bản từng lượt khởi động](../ui-ux/evidence/rc2-startup/restarts.json)

Các lượt chuẩn bị phép đo gặp ba lỗi trong công cụ kiểm tra riêng, gồm trích dẫn đường dẫn Windows đi qua `NODE_OPTIONS`, gọi nhầm tuyến API `/healthz` thay cho `/health`, và truy cập/định vị tên cửa hàng chưa đúng. Sau khi dùng đúng hostname, tuyến HTTP và nhãn liên kết thực trong Edge, bốn lượt đo trên đã đạt.

## Kiểm thử hồi quy và bảo mật

| Phép kiểm chạy tuần tự | Kết quả |
| --- | --- |
| Vitest và PostgreSQL | 221/221. Giữ đủ 176 ca baseline và thêm 42 ca đánh giá offline, 3 ca ACL Windows. |
| ACL Windows | DACL cần sửa được khôi phục và tệp mới nhận được quyền kế thừa. Ba tiến trình đồng thời chỉ thực hiện một lần sửa. Đường dẫn trỏ đến tệp bị từ chối. |
| Build | Contracts, NestJS và Next.js hoàn tất. |
| Playwright Edge | 32/32, gồm truy cập theo vai trò, ngăn tái sử dụng phiên giữa các shop, luồng bán hàng và AI. |
| Migration | Đối chiếu 18 checksum ở mỗi lần khởi động. Có bài kiểm từ schema 017 lên 018 và chạy lại idempotent. |
| Staging HTTPS loopback | Sẵn sàng sau 34,290 giây. Storefront 200, Host/SNI lệch 421, truy cập bỏ qua proxy 404, origin sai 403. Cookie `__Host-atelier_session` có Secure, HttpOnly và SameSite=Strict. |
| Credential scan và dependency audit | Trình quét không có phát hiện trong phạm vi đã đọc. `npm audit` trả 0 cảnh báo. |

`npm.cmd test` đã chạy đầy đủ Vitest, build Next.js và Playwright, sau đó chạy `npm.cmd run staging:smoke`, kiểm tài liệu, credential và dependency. Các cổng mặc định dev, pilot và E2E đã được giải phóng. Checksum ZIP RC.2 ban đầu vẫn khớp manifest. [Biên bản hồi quy](../ui-ux/evidence/rc2-startup/verification.json)

## Tệp đã thay đổi

- Khởi động và bảo vệ dữ liệu local. [local-db.mjs](../../scripts/local-db.mjs) · [local.mjs](../../scripts/local.mjs) · [windows-storage.mjs](../../scripts/windows-storage.mjs) · [windows-storage-acl.ps1](../../scripts/windows-storage-acl.ps1)
- Kiểm ACL và bổ sung bộ tình huống offline. [windows-storage.test.mjs](../../tests/core/windows-storage.test.mjs) · [rc2-runtime.test.mjs](../../tests/core/rc2-runtime.test.mjs) · [rc2-local-cases.mjs](../../tests/evaluation/rc2-local-cases.mjs)
- Hướng dẫn sử dụng, kết quả đánh giá và bằng chứng. [README](../../README.md) · [Đánh giá RC.2](RC2_AI_EVALUATION_REPORT.md) · [Thư mục bằng chứng](../ui-ux/evidence/rc2-startup/)

## Phạm vi đánh giá AI và các điều kiện còn mở

42 tình huống từng thiếu lần chạy riêng đã có kiểm định offline ở lớp công cụ, quyền hoặc workflow mock. Tổng 128/128 tình huống gốc có kết quả local, gồm 16 nghiệp vụ xác định, 70 schema và quyền, 42 workflow mock. 14 phép kiểm phân loại trùng với các tình huống trong tổng này. Bộ runtime bổ sung đạt 20/20 transport fixture, ghi nhận 58 lượt gửi fixture trong toàn bộ kiểm runtime và 0 lượt Groq thật.

Các nhóm được bổ sung gồm dữ liệu sản phẩm thiếu hoặc đổi phiên bản, chiến dịch và lịch Facebook Mock, sự kiện vận hành, đề xuất nguồn cung, tài chính và việc chủ shop. Quá trình kiểm định khóa mạng provider trong fixture. Phép kiểm hàng đang về xác minh lượng và sự vắng mặt của ngày giao xác nhận trong dữ liệu công cụ. Chất lượng diễn giải trường hợp này vẫn cần đánh giá model. [Bằng chứng theo từng tình huống](../ui-ux/evidence/rc2-startup/evaluation.json)

Việc ổn định khởi động và đánh giá local chỉ xác nhận phạm vi offline. Groq smoke, chất lượng model, Sandbox và pilot thật vẫn cần điều kiện nghiệm thu riêng. Để chuyển sang smoke synthetic, chủ nền tảng xác nhận Free Plan, hạn mức tổ chức, Data Controls, vùng xử lý, phạm vi thử và cửa sổ được cấp phép. Credential thuộc môi trường cục bộ. [Thiết lập Groq Live](RC2_AI_LIVE_SETUP.md)

## Khởi động tại máy cục bộ

```powershell
Set-Location D:\Atelier-Next
$env:ATELIER_AI_EGRESS = 'disabled'
npm.cmd run dev
```

Kiểm tra `http://127.0.0.1:3000/healthz`, sau đó mở `http://atelier.localhost:3000/admin` hoặc website theo hostname. Dừng phiên bằng `Ctrl+C`. Chạy `npm.cmd run pilot` để mở cụm ba cửa hàng, kiểm tra `http://127.0.0.1:3600/healthz` và `http://atelier.localhost:3600/admin`. Tra tài khoản thử cục bộ trong `.atelier/dev/demo-accounts.json` hoặc `.atelier/pilot/demo-accounts.json` theo chế độ đang chạy. [README](../../README.md)
