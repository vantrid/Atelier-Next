# Hồi quy RC.3

Đợt kiểm dùng Node.js 24 trên Windows, Edge, PostgreSQL cô lập và AI egress tắt. Chạy lần lượt Vitest, build Next, Edge, HTTPS smoke, tải Mock, tổng hợp bộ đánh giá, kiểm tài liệu và quét credential/dependency. Mã nguồn vẫn dùng migration 001–018. [Biên bản chạy](evidence/verification.json) · [AI theo từng ID](evidence/evaluation.json)

Kết quả 222/222 Vitest, 33/33 Edge, 128/128 tình huống AI local và 20/20 transport fixture. Ca bổ sung kiểm hợp đồng hoàn tiền Sandbox và focus/viewport qua Edge. Giữ đủ các ca và checksum của schema baseline. Staging HTTPS pass trên loopback. [Staging](evidence/staging.json) · [Phân bố UI](evidence/ui.json)

Lần chạy mục tiêu đầu tiên của ca đổi trả chưa đạt vì bài mới lấy `variantId` từ snapshot trong khi trường định danh dòng là `id`. Ca dùng lại ID SKU của chính đơn. Lần kiểm cổng ban đầu cũng gặp phân giải `.localhost` từ lớp HTTP của runner Windows. Check sau đăng nhập dùng fetch cùng origin trong Edge và chỉ ghi trạng thái an toàn. [Ca diễn tập](../../tests/core/phase6.test.mjs) · [Kiểm cổng](evidence/groq-gate.json)

Các bằng chứng người dùng, model thật, Sandbox và production theo dõi trong cổng riêng. [Nghiệm thu](18_FINAL_ACCEPTANCE_REPORT.md)

## Kiểm định bổ sung ngày 10/12/2026

Hồi quy gồm **225/225 Vitest, 34/34 Playwright Edge**. HTTPS staging loopback trả storefront 200, sai Host/SNI 421, bypass 404, origin sai 403 và cookie Secure. Ba ca Vitest bổ sung là transport VNPAY, transport GHN và diễn tập tenant mới. Edge thêm C3-03. Lần đầu C3-03 lấy cây accessibility khi main đang chuyển trạng thái tải. Ca đã đợi nhãn xuất hiện trong cây và chạy lại thành công. Các lần thử E2-02 lần lượt sửa mã template, prefix route, gói Professional theo quyền Marketing và đọc phiên bản Agent hiện có. [Bằng chứng tenant mới](evidence/fresh-tenant-drill.json) · [Accessibility](evidence/accessibility-follow-up.json) · [Phạm vi bổ sung](RC3_INDEPENDENT_REVIEW.md)
