# Giai đoạn 5 · Báo cáo triển khai

Checkpoint 9cd300b lưu cây làm việc trước khi phát triển. Giữ monorepo Next.js/NestJS/TypeScript, PostgreSQL RLS, worker và queue. Nhà vận hành có thêm Website, Domain Registry, Gói dịch vụ, Thuê bao, Chứng từ và Hỗ trợ. Chủ shop có Dịch vụ nền tảng. Mỗi site tiếp tục dùng tenant host và brand riêng.

| Migration | Nội dung |
| --- | --- |
| 013 | Registry nhiều hostname, website profile, mã kích hoạt hash, plan, subscription và kỳ |
| 014 | Bảng giá, chứng từ nội bộ, thanh toán SaaS mock, điều chỉnh và plan fixture |
| 015 | Ticket, trao đổi có ảnh riêng, hồ sơ SKU nhà cung cấp, quyền quản lý vòng đời media |
| 016 | Hạn quyền kiểm soát DNS và quan sát backup |

Admin provisioning từ wizard tới link kích hoạt đi qua một transaction, có idempotency và rollback. Ba template cung cấp danh mục và thuộc tính khác nhau. Business Center giữ quyền đơn cũ khi thuê bao hết hạn. Giá và usage có snapshot và nguồn riêng. Smoke ledger vẫn tách khỏi billing.

Staging dùng Node HTTPS, cert fixture và loopback, app API nhận header tin cậy từ BFF. Caddy là cấu hình production đề xuất. Backup mã hóa, khôi phục cô lập và tenant import cùng registry tương thích. AI Product có nguồn NCC cho SKU mới, bước review hash rồi tạo hồ sơ nháp. [Hồ sơ SaaS](saas/00_SAAS_OVERVIEW.md) · [API](12_API_SPECIFICATION.md) · [Kiểm thử](PHASE_05_TEST_REPORT.md)

Ứng dụng mang version 0.5.0. Các bản migration trước được đối chiếu cùng checkpoint trước khi bàn giao. Đợt nâng cấp riêng từ 012 kiểm snapshot hai shop và cấu hình AI. [Minh chứng nâng cấp](ui-ux/evidence/phase-05/migration-upgrade.json)
