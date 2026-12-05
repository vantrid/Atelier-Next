# Xác minh bàn giao Giai đoạn 5

Kiểm tra ngày 05/12/2026 trên Windows, Node 24.19.0, npm 11.17.0, PostgreSQL 18 portable và Microsoft Edge.

## Đối chiếu hai tệp ZIP

| Nguồn | Commit | Phiên bản package và lockfile | Migration | Tệp |
| --- | --- | --- | --- | ---: |
| SHA-256 `0a9e21103eb7923ba04a499089cb4487410eba43b358f37e0bd005724519eb82` | `9cd300b` | 0.1.0 | 001–012 | 366 |
| `.atelier/releases/phase-05-0.5.0-20261204-231129/atelier-source.zip` | `d13b82d` | 0.5.0 | 001–016 | 458 |

SHA-256 của hàng đầu khớp từng byte với `.atelier/phase5-backup-20261204-215952/source.zip`, tức snapshot tạo trước khi làm Giai đoạn 5. SHA-256 của hàng thứ hai là `dd9128ea3cde651632218a6cc6b871f41c0f4c02c3ce2f093147b610205dd66d`, khớp manifest cũ. Bản thứ hai chứa `apps/api/src/saas/`, hai bộ kiểm Giai đoạn 5, báo cáo, staging và backup. Dữ kiện xác định nội dung bản được gửi thuộc checkpoint cũ. Nhật ký chuyển tệp không có trong repo, nên chưa xác định được thao tác đã chọn tệp nào để gửi.

`main` chưa có commit, do đó không có Git HEAD để dùng làm nguồn phát hành. Working tree trước khi thực hiện có cùng tree `b499353035df1940881d67566b07887fd8f63fd9` với `d13b82d`. Checkpoint `8db05c75a773da940b93453d5f6628d0bd01500a` chụp nguồn qua index riêng và xác nhận Git status giữ nguyên. Đối chiếu cả hai ZIP với blob Git, có chuẩn hóa CRLF/LF cho các tệp văn bản, và kiểm SHA-256 gốc của 16 migration. 12 migration đầu khớp byte với checkpoint cũ. [Minh chứng đối chiếu](ui-ux/evidence/phase-06/artifact-comparison.json)

## Chạy lại từ ZIP

| Hạng mục | Kết quả |
| --- | --- |
| Cài từ lockfile | Thành công trong thư mục giải nén riêng |
| Build contracts, NestJS, Next.js | Thành công |
| Vitest và Edge | **66/66** và **27/27**, khớp số ca Giai đoạn 5 |
| TLS staging | Cửa hàng 200, sai SNI/host 421, đi vòng ingress 404, sai Origin 403, cookie bảo mật |
| Docs | 145 yêu cầu, 30 nhóm, 183 đường dẫn tham chiếu và hồ sơ các giai đoạn |
| Phụ thuộc và credential | Audit báo 0 phát hiện. Quét chữ ký ở working tree, ref Git và log local ghi 0 dấu hiệu khớp |

[Kết quả test](ui-ux/evidence/phase-06/baseline-tests.txt) · [Smoke staging](ui-ux/evidence/phase-06/baseline-staging.json)

## Bản 0.5.0 đã đóng gói lại

Dùng đúng commit `d13b82d`. Bản mới nằm tại `.atelier/releases/phase-05-0.5.0-verified-20261205/atelier-source.zip`, SHA-256 `881b908cc3477aad98d3077488493f2714a51d5a0e72fe9821d6d09a8385ba20`. Có SOURCE_MANIFEST.json, RELEASE_MANIFEST.json, FILES.txt và SHA256SUMS.txt trong ZIP. ARCHIVE_SHA256.txt xác nhận ZIP ở bên ngoài. Đã kiểm từng tệp sau giải nén, chạy lại npm ci và build trên chính bản mới. Nguồn khớp với bản đã chạy đủ 93 ca. Không có file runtime, thông tin đăng nhập, backup, database, môi trường thật hoặc node_modules trong gói.
