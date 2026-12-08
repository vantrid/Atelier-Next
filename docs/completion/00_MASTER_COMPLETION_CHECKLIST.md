# Checklist hoàn thiện ATELIER

Đợt kiểm 08/12/2026 dùng mã từ RC.2 ACL fix, checkpoint phát hành `2b93de01`, phát triển thành **0.6.0-rc.3**. Các cổng A–F có trạng thái riêng. PASS yêu cầu bằng chứng đúng môi trường, FAIL ghi phép thử không đạt, BLOCKED ghi điều kiện còn thiếu, NOT TESTED ghi phạm vi chưa chạy và NOT APPLICABLE ghi phần ngoài phạm vi đã xác nhận.

| Giai đoạn | Hồ sơ chính |
| --- | --- |
| A · AI | [Groq](01_GROQ_LIVE_REPORT.md) · [Tám Agent](02_AI_AGENT_EVALUATION.md) · [Runtime](03_AI_RUNTIME_IMPROVEMENTS.md) |
| B · Tích hợp | [VNPAY](04_PAYMENT_INTEGRATION.md) · [GHN](05_SHIPPING_INTEGRATION.md) · [Billing](06_SAAS_BILLING.md) |
| C · Sản phẩm | [Nghiệp vụ và quyết định](07_BUSINESS_RULES_REVIEW.md) · [Giao diện](08_UI_UX_REVIEW.md) |
| D · Vận hành | [Bảo mật](09_SECURITY_REPORT.md) · [Hiệu suất](10_PERFORMANCE_REPORT.md) · [Triển khai](11_PRODUCTION_DEPLOYMENT.md) · [Phục hồi](12_BACKUP_AND_RECOVERY.md) |
| E · Người dùng | [UAT](13_UAT_REPORT.md) · [Pilot](14_PILOT_REPORT.md) |
| F · Phát hành | [Hồi quy](15_FINAL_TEST_REPORT.md) · [Cổng phát hành](16_RELEASE_READINESS.md) · [Việc còn mở](17_REMAINING_ISSUES.md) · [Nghiệm thu](18_FINAL_ACCEPTANCE_REPORT.md) |

Mỗi dòng CSV có người chịu trách nhiệm, phụ thuộc, mã nguồn, phép kiểm, bằng chứng và bước kế tiếp. [MASTER_CHECKLIST.csv](MASTER_CHECKLIST.csv)
