# Nghiệm thu ATELIER 0.6.0-rc.2

Bản bàn giao mới mang tên **RC.2 ACL fix**, dùng version ứng dụng `0.6.0-rc.2` và schema 018. Checkpoint của mã sau sửa ACL là `cfe817728b37d9c45ceb90fd4211e96c9c6f6809`. Thư mục artifact mới có manifest và SHA-256 riêng cùng biên bản kiểm build từ bản giải nén. [Kiểm định Windows](RC2_WINDOWS_STARTUP_FIX.md)

| Phạm vi | Điều kiện nghiệm thu và bằng chứng |
| --- | --- |
| Mã nguồn và build | PASS trong phạm vi RC. Đối chiếu lockfile và 18 migration với gói trước. Manifest và biên bản build cô lập từ ZIP đi cùng artifact. |
| Nghiệp vụ local | PASS. Hai lượt dev và hai lượt pilot trên Windows, có đăng nhập Edge và công việc hoàn tất qua queue. 221/221 Vitest và 32/32 Playwright Edge. [Bằng chứng khởi động ACL fix](../ui-ux/evidence/rc2-startup/verification.json) |
| Staging loopback | PASS với chứng chỉ fixture, proxy, Host/SNI, origin và cookie HTTPS. |
| AI Runtime fixture | PASS ở lớp local. 128/128 ca local theo từng ID và 20/20 ca transport fixture. Probe hiển thị mẫu tiếng Việt, nguồn, model phản hồi nếu có, usage và độ trễ. Các trường chẩn đoán probe được kiểm offline. [Ma trận](RC2_AI_CAPABILITY_MATRIX.md) · [Đánh giá](RC2_AI_EVALUATION_REPORT.md) |
| Groq Live smoke | **BLOCKED**. 0 request và egress tắt. Chờ chủ nền tảng xác nhận Free Plan, hạn mức, model, Data Controls, vùng xử lý, synthetic và quyền tối đa 10 lượt. [Checklist và PowerShell](RC2_AI_LIVE_SETUP.md) |
| Chất lượng model thật | **BLOCKED**. Chờ smoke thành công và phê duyệt theo từng Agent. [Kế hoạch tám Agent](RC2_GROQ_AGENT_TRIAL_PLAN.md) |
| VNPAY, GHN Sandbox | **BLOCKED**. Chờ merchant và quyền Sandbox. Facebook Mock và thanh toán SaaS mock giữ cấu hình cũ. |
| Production | **BLOCKED**. Chờ hạ tầng, DNS, bảo mật và chính sách được cấp phép. |
| UAT và pilot thật | **BLOCKED**. Chờ một cửa hàng và người dùng tham gia được duyệt. |

[Biên bản kiểm định trước khi đóng gói](../ui-ux/evidence/rc2-offline/verification.json) · [Điều kiện phát hành](20_RELEASE_READINESS.md) · [Vấn đề còn mở](RC2_REMAINING_ISSUES.md)
