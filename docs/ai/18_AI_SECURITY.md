# Bảo mật AI

Tenant lấy từ host, hoạt động trong transaction RLS và khóa ngoại ghép. Session host-only, BFF kiểm Origin khi ghi. API hội thoại kiểm buyer hoặc quyền HANDOFF và assignment. SSE kiểm lại session và scope ở từng lượt; mất scope dừng stream và yêu cầu tải lại trạng thái.

Prompt, tài liệu, kết quả tool và truyền tải provider là dữ liệu đầu vào. Allowlist, schema, scope, phiên bản và quyền được kiểm độc lập. Tool không nhận chỉ dẫn về credential, SQL hoặc shell. Render qua React text, giữ link ảnh và sản phẩm ràng buộc theo API của shop. Call OpenAI chỉ đi HTTPS host cố định, chặn chuyển hướng, giới hạn input và response, dự phòng theo chính sách.

Rà soát trước sửa gồm Git history và log trong repo mới, theo mẫu nhận diện credential và chỉ báo cáo số lượng. Không tìm thấy mẫu khớp trong lần quét baseline. Phạm vi quét là chữ ký, không thay pentest hoặc kiểm tra egress trong môi trường phát hành. [RBAC và scope](../14_SECURITY_DESIGN.md)

Platform nhận projection không chứa nội dung chat. Trace chi tiết về bước và lỗi chỉ tài khoản hỗ trợ đã tiếp nhận đọc được khi owner chủ động cấp quyền. Grant tự hết hạn trong một giờ và có thể được thu hồi. [Giám sát và hỗ trợ](17_AI_MONITORING.md)
