# Vấn đề còn mở và người phụ trách

| Ưu tiên | Mục | Chủ trì | Điều kiện mở |
| --- | --- | --- | --- |
| P0 | Production và pilot | Chủ nền tảng, vận hành và shop | Chốt một cửa hàng, máy chủ, domain, CAB bảo mật, vận hành, mở/rút lui và cách bàn giao production. |
| P0 | Điều khoản và chính sách chính thức | Chủ nền tảng, pháp chế, kế toán | Duyệt [18 nhóm quyết định](../handover/DECISIONS.md) gồm chính sách nghiệp vụ, dữ liệu, kế toán, thuế, hạ tầng và pilot. |
| P0 | Giao dịch chính thức | Chủ nền tảng và kế toán | Tách merchant tiền shop và SaaS, đối soát, hoàn phí và hóa đơn điện tử. |
| P1 | Groq Live, chất lượng model | Chủ nền tảng và phụ trách dữ liệu | Thay khóa đã lộ, xác nhận Free Plan và cho phép synthetic smoke hoặc từng Agent. |
| P1 | Sandbox | Chủ nền tảng và shop | Merchant VNPAY, IPN HTTPS, GHN ShopId/token staging và kịch bản được duyệt. |
| P1 | Phục hồi đích | Vận hành | Cài PITR và offsite, diễn tập mất key và duyệt RPO/RTO sau đo. |
| P1 | UAT | Chủ nền tảng và shop | Chỉ định người thử theo vai trò, ghi phản hồi và giải quyết lỗi chặn. |
| P2 | Ma trận thủ công, tải SSE dài | QA và vận hành | Chọn thiết bị, công nghệ hỗ trợ, kích thước workload và đo trên staging đích. |

Provisioning hiện giới hạn local/staging, thanh toán dịch vụ thật đang là cổng chưa mở. Xác nhận phương án production trước khi thay kiểm soát môi trường. [Quyết định chính sách](07_BUSINESS_RULES_REVIEW.md) · [Readiness](16_RELEASE_READINESS.md)
