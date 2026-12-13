# Khôi phục Git ngày 13/12/2026

Thư mục D:\Atelier-Next. HEAD ban đầu là refs/heads/main chưa sinh, không có index, remote hoặc mục reflog. Có 1.237 object rời, 7 ref backup và 6 ref release. Git fsck kiểm đầy đủ, phát hiện một blob rời `32df67c`, giữ nguyên. Có 13 commit qua tất cả ref, gồm các nhánh snapshot riêng. Không ghép lịch sử độc lập.

Ref `refs/atelier-releases/phase6-0.6.0-rc.3-review-20261210-180936` trỏ tới `ad3a3fe2e4a771c1024b0e590b7ccd8b56ef7b74`, cha `3f84efa`, tree `ecdf487ee388af74012e098ac8439fb7b3621313`. Đây là commit gốc.

- Kiểm 7 thư mục phát hành trong .atelier/releases. Cả 6 ZIP có ARCHIVE_SHA256.txt khớp, bản Phase 5 đầu tiên thiếu tệp đối chiếu này. ZIP RC.3 review có SHA-256 `c3ef4b2121499791f0dc3a832d54cd70531db96d0d6d59b9ccca1c11a696e41b`.
- Đối chiếu SOURCE_MANIFEST.json, SHA256SUMS.txt, tên và blob trong tree, 657 tệp trong ZIP. Cây làm việc có 620 tệp khớp nguyên byte, 37 tệp tài liệu và bằng chứng khớp khi quy CRLF về LF. Không có tệp nguồn thêm, thiếu hoặc chỉnh sửa nội dung sau checkpoint trước đợt này. Dữ liệu runtime được giữ riêng. Checksum cục bộ xác minh tính nhất quán, chưa có chữ ký độc lập.
- Quét trước sửa bằng scripts/scan-secrets.mjs trên 506 tệp văn bản, 784 blob lịch sử, 76 log. Không có phát hiện theo mẫu. Không đưa .env, .atelier hoặc runtime vào Git.
- Trước khi nối main, tạo `.atelier/recovery-20261213-103053/` chứa git-original, files.txt, worktree.tar SHA-256 `b34ccface15853ffa8748afe019b43c31fdace587bb4c205b3ca28e1defb8632` và history.bundle SHA-256 `cdd425160a89b17c7db949c604d6dedecfa97e4544833627a4e18fb1db6f3e4a`. Git bundle verify đạt đủ 13 ref. Đây là sao lưu cùng ổ đĩa, không bao gồm DB và không thay thế offsite.
- Nạp index bằng `git read-tree ad3a3fe` không cập nhật tệp, kiểm diff sạch rồi `git update-ref` tạo main chỉ khi ref chưa tồn tại. Kiểm lại git status sạch và git log đúng chuỗi cũ. Không tạo baseline thay thế hay thay đổi ref release.

## Khi cần kiểm tra lại lịch sử

Chạy `git fsck --full`, `git show-ref`, `git log --all --graph --oneline`, kiểm hash bundle và chạy `git bundle verify .atelier/recovery-20261213-103053/history.bundle`. Nếu cần phục hồi, nhập bundle trong kho mới rỗng, giữ ref gốc và xác minh tree trước khi sao chép bất kỳ tệp nào. Bundle trước phiên không có thay đổi phát triển về sau. Không ghi đè workspace đang dùng.
