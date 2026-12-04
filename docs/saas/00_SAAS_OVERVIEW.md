# SaaS Atelier

Next.js BFF, NestJS và PostgreSQL/RLS phục vụ nhiều website trong cùng codebase. Mỗi tenant tiếp tục sở hữu catalog, khách hàng, nhân viên, đơn, tri thức và phiên AI riêng. Control plane có registry website, tên miền, gói, thuê bao, chứng từ thử nghiệm và hỗ trợ. Giao dịch mua hàng dùng ledger riêng.

Môi trường local và staging sử dụng fixture, cùng adapter Facebook, VNPay, GHN và thanh toán SaaS mô phỏng. Egress Groq mặc định tắt. Thông tin chi phí Live cần chứng từ đã được phép. [Kiến trúc](../09_SYSTEM_ARCHITECTURE.md) · [API](../12_API_SPECIFICATION.md) · [Ma trận baseline](PHASE_05_BASELINE_MATRIX.md)
