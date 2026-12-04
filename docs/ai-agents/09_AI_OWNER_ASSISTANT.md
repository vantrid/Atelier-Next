# AI Owner Assistant

Chủ shop chọn câu hỏi gợi ý hoặc viết yêu cầu tổng hợp. Worker điều phối ba nhóm dữ liệu theo câu hỏi, gồm vận hành, báo cáo và hoạt động AI. Kết quả có timeline truy vết theo shop. Khi Agent nguồn đã tắt, phần đọc dữ liệu của Agent đó được bỏ qua. [Điều phối](../../apps/api/src/ai-platform/orchestrator.ts)

Màn hình hỗ trợ lịch sử yêu cầu, xem nguồn và chạy so sánh kỳ. Mỗi câu hỏi là workflow riêng. Hành động như thay giá, nhập hàng và hoàn tiền thuộc UI nghiệp vụ và quyền tương ứng. [Giao diện](../../apps/web/src/components/ai-platform/business-tasks.tsx) · [Kiểm thử](../PHASE_04_TEST_REPORT.md)
