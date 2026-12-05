# Xác minh mã nguồn và artifact

SHA do người dùng báo trùng tệp backup trước Giai đoạn 5. Bản phát hành 0.5.0 chứa 458 tệp, source tree khớp working tree trước Giai đoạn 6. Git HEAD chưa có commit. Cả bản repack và RC dùng cây Git được cố định qua index riêng, có lockfile, migration, tài liệu và ảnh được phép chia sẻ. [Biên bản baseline](../PHASE_06_BASELINE_VERIFICATION.md)

Cách xác minh. So sánh checksum ZIP với ARCHIVE_SHA256.txt bên cạnh. Giải nén ở thư mục mới. Dùng node scripts/package-release.mjs --verify <đường dẫn giải nén> từ workspace, rồi npm ci và npm run build tại bản giải nén. Kiểm trước khi cài để kiểm đủ danh sách tệp. Metadata kiểm từng blob nguồn và phiên bản schema. Nội dung SHA256SUMS.txt bao phủ nguồn, hai manifest và danh sách tệp. ARCHIVE_SHA256.txt xác minh ZIP từ bên ngoài.

Quy tắc đóng gói được thực thi ở [package-release.mjs](../../scripts/package-release.mjs). Phiên bản 0.6.0-rc.1 được chọn cho nghiệm thu cục bộ. Không đặt tag hoặc đẩy repository.
