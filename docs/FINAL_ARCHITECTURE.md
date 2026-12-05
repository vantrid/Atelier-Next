# Kiến trúc toàn dự án

Monorepo npm workspaces gồm apps/web (Next.js), apps/api (NestJS và worker) và packages/contracts (Zod và TypeScript). Reverse proxy chấm dứt TLS và chuyển Host cùng bằng chứng ingress. BFF Next.js nhận cookie, xác thực Origin cho thay đổi dữ liệu và gọi API loopback. API ràng buộc tenant và quyền rồi dùng SQL có tham số và RLS. PostgreSQL giữ catalog, orders, ledger, outbox và workflow. Worker lấy khóa, thực thi sau approval, ghi kết quả cùng chứng từ hoặc backlog.

Nguồn thật theo nghiệp vụ ưu tiên đọc DB đã giới hạn quyền. Groq adapter qua API người vận hành cấp riêng cho smoke/workflow fixture. Các adapter ngoài chưa đủ điều kiện dùng mock và giữ trạng thái rõ. Khóa runtime và khóa migration sử dụng vai trò độc lập.

[Sơ đồ kiến trúc, ERD, Use Case, Activity, Sequence, vòng đời và AI](diagrams/14_PHASE_06_RELEASE.md) · [ADR](09_SYSTEM_ARCHITECTURE.md) · [Bảo mật](release/07_SECURITY_AUDIT.md) · [Triển khai](release/15_PRODUCTION_DEPLOYMENT.md)
