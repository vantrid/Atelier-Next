# Hồi quy RC.3

Đợt kiểm dùng Node.js 24 trên Windows, Edge, PostgreSQL cô lập và AI egress tắt. Chạy lần lượt Vitest, build Next, Edge, HTTPS smoke, tải Mock, tổng hợp bộ đánh giá, kiểm tài liệu và quét credential/dependency. Mã nguồn vẫn dùng migration 001–018. [Biên bản chạy](evidence/verification.json) · [AI theo từng ID](evidence/evaluation.json)

Kết quả 222/222 Vitest, 33/33 Edge, 128/128 tình huống AI local và 20/20 transport fixture. Ca bổ sung kiểm hợp đồng hoàn tiền Sandbox và focus/viewport qua Edge. Giữ đủ các ca và checksum của schema baseline. Staging HTTPS pass trên loopback. [Staging](evidence/staging.json) · [Phân bố UI](evidence/ui.json)

Lần chạy mục tiêu đầu tiên của ca đổi trả chưa đạt vì bài mới lấy `variantId` từ snapshot trong khi trường định danh dòng là `id`. Ca dùng lại ID SKU của chính đơn. Lần kiểm cổng ban đầu cũng gặp phân giải `.localhost` từ lớp HTTP của runner Windows. Check sau đăng nhập dùng fetch cùng origin trong Edge và chỉ ghi trạng thái an toàn. [Ca diễn tập](../../tests/core/phase6.test.mjs) · [Kiểm cổng](evidence/groq-gate.json)

Các bằng chứng người dùng, model thật, Sandbox và production theo dõi trong cổng riêng. [Nghiệm thu](18_FINAL_ACCEPTANCE_REPORT.md)
