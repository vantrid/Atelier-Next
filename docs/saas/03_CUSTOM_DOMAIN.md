# Registry tên miền

Một hostname chuẩn hóa có một dòng trên toàn nền tảng. Mỗi tenant có tối đa một tên miền chính. Hostname .localhost giữ đường vào quản lý cục bộ. Tên miền riêng đi qua Pending, Verified hoặc Revoked. Registry khóa theo shop khi đổi primary. Khi TXT đổi chủ hoặc admin thu hồi, tên miền chính trở lại hostname cục bộ. Gỡ khỏi registry yêu cầu thu hồi trước.

DNS và tình trạng TLS hiển thị riêng. Chuyển hướng alias được kiểm ở ingress staging. Alias Live cần được cấu hình từ các tên miền đã xác minh và chứng chỉ tương ứng. [Registry](../../apps/api/src/saas/domains.ts) · [Schema](../../db/migrations/013_saas_websites.sql)
