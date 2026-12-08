# Kiểm định bảo mật theo môi trường

Hồi quy local dùng PostgreSQL cô lập và bốn vai trò trên ba tenant Nếp Studio, Mộc Dịu, Bếp An. Quyền quản trị nền tảng, quyền truy cập tài liệu hỗ trợ, tài khoản shop và ảnh riêng được kiểm theo phạm vi. Backend dùng query có tham số và RLS. Các kiểm tra sẵn có bao gồm phiên, origin, dữ liệu media, quyền truy cập theo tài nguyên, webhook mock, idempotency, quyền hoàn và approval, domain ngoài policy, hạn mức, prompt/tool và quyền hỗ trợ có giới hạn. [Ca ba tenant](../../tests/core/phase6.test.mjs) · [Hồi quy quyền](../../tests/core/foundation.test.mjs) · [Phạm vi audit trước](../release/07_SECURITY_AUDIT.md)

Kiểm build production từ chối khóa mẫu, hồ sơ demo và adapter chưa được duyệt. Kiểm HTTPS loopback và snapshot restore chạy riêng. Báo cáo quét credential chỉ có số lượng và kết quả, dữ liệu kiểm không dùng key thật. [Biên bản đợt này](evidence/verification.json) · [Biên bản staging](evidence/staging.json)

**NOT TESTED** cho xác minh môi trường production đích và các đánh giá thủ công chuyên sâu chưa có phép đo, như coverage từng luồng XSS/SSRF trong hạ tầng thật và lớp CDN/WAF. Sử dụng các bài kiểm phòng vệ trên môi trường thuộc quyền kiểm soát. [Điều kiện còn mở](17_REMAINING_ISSUES.md)
