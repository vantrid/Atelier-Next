# Cung cấp và bàn giao website

Quản trị mở Website, chọn Tạo website SaaS rồi nhập chủ shop, tên, slug, ngành, mẫu, brand, hostname, gói và hạn mức. Wizard giữ dữ liệu khi quay lại hoặc nhận lỗi. Kết quả có URL storefront, owner và staff. Owner nhận liên kết dạng fragment, tự đặt mật khẩu trước thời hạn 24 giờ. Hệ thống lưu hash, khóa đồng thời khi dùng và thu hồi mã cũ khi cấp lại.

POST /api/platform/saas/websites dùng uuid khóa request và hash nội dung. Cùng khóa và nội dung trả cùng website. Khóa dùng với nội dung khác trả 409. Domain, commerce, brand, owner, gói và profile cùng transaction. Tên miền trùng rollback cả tenant. [Provisioning](../../apps/api/src/saas/provisioning.ts) · [Wizard](../../apps/web/src/components/saas/wizard.tsx) · [S5-01](../PHASE_05_TEST_REPORT.md)
