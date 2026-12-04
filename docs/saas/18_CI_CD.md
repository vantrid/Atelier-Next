# Kiểm định bản phát hành

Workflow chạy theo workflow_dispatch trên Windows runner có Node 24, Edge và OpenSSL. Pipeline cài từ lockfile, build và kiểm kiểu, chạy Vitest, PostgreSQL, Edge, kiểm checksum migration, dependency audit, quét credential và verify hồ sơ. Artifact đóng gói cây Git có checksum, schema, version, revision và UTC.

Hồ sơ này dùng hướng dẫn GitHub Actions. Workflow chưa chạy từ một repository từ xa. Bộ lệnh tương đương được chạy cục bộ. Cổng release Live cần phê duyệt riêng, giữ backup, smoke qua hostname đã cho phép và phương án rollback. [Pipeline](../../.github/workflows/staging-validation.yml) · [GitHub workflow dispatch](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)
