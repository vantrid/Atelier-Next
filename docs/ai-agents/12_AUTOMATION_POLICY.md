# Chính sách tự động hóa

AUTO gồm truy vấn, cảnh báo, soạn nháp và đề xuất. APPROVAL_REQUIRED áp dụng cho đăng sản phẩm và Facebook mock. HUMAN_HANDOFF dùng khi thiếu dữ liệu, yêu cầu con người, hết hạn mức hoặc lỗi. DENY áp dụng khi vượt quyền, lộ credential, thao tác trái tenant hoặc có khả năng tạo chi phí ngoài ngân sách.

Kho, hoàn tiền và checkout vẫn dùng quyền nghiệp vụ. Hiệu ứng dữ liệu nội bộ ghi cùng giao dịch kết quả. Ngưỡng tài chính và số người duyệt vẫn thuộc các quyết định trước pilot. [Ma trận duyệt](../08_APPROVAL_MATRIX.md) · [Tool Registry](../../apps/api/src/ai-platform/tools.ts)
