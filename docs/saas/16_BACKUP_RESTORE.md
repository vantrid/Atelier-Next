# Sao lưu và khôi phục

Snapshot PostgreSQL repeatable read giữ registry, quyền, nghiệp vụ, billing, AI configuration và bytea media. Mã hóa AES-256-GCM và kiểm SHA-256, xác thực tag và checksum migration. Ảnh fixture có checksum và phải có trong deployment artifact. Phiên đăng nhập và link thiết lập mật khẩu dùng một lần nằm ngoài snapshot. Hội thoại hết hạn được dọn trước commit phục hồi.

Restore toàn nền tảng chỉ cho database có marker thử nghiệm trên cụm loopback riêng và đích chưa có tenant. Tenant export chỉ chứa dòng của tenant và cần registry tương thích khi import. ID/slug đã có bị từ chối để giữ tenant khác. Dữ liệu demo kiểm sau phục hồi về checksum media, chứng từ, RLS và retention. Công cụ logical staging giới hạn payload dữ liệu 64 MiB. Kế hoạch production dùng phương án restore và PITR của PostgreSQL đã được đội vận hành xác nhận. [Công cụ](../../scripts/backup.mjs) · [Restore drill](../../tests/core/phase5-infra.test.mjs) · [PostgreSQL Backup and Restore](https://www.postgresql.org/docs/18/backup.html)

Phép đo fixture có 92 bảng toàn nền tảng, 80 bảng tenant và 8 tệp ảnh mẫu. Ghi snapshot mã hóa mất 122 ms, restore toàn nền tảng 605 ms và import riêng tenant 52 ms sau khi đích đã có schema. Tuổi snapshot ở thời điểm restore là 1560 ms. Số đo chỉ mô tả cụm thử. [Minh chứng drill](../ui-ux/evidence/phase-05/restore-drill.json)
