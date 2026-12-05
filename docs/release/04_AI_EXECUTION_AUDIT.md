# Đường thực thi AI

Baseline 0.5.0 dùng Groq ở probe fixture do Platform Admin khởi tạo. Registry từ chối phân công Groq vào đường chạy mặc định. Worker gọi MockProvider ở bước tạo quyết định và có các nhánh xác định dùng domain tools. Thông tin probe chỉ chứng minh phản hồi của lần probe.

RC bổ sung đường opt-in trong chính worker. Cụm pilot loopback tạo dữ liệu tổng hợp, người vận hành chọn đúng một shop và một nhóm Agent. Sau khi phê duyệt riêng, Orchestrator gom căn cứ từ tenant đã ràng buộc. Groq yêu cầu một công cụ đọc, backend kiểm tra quyền và schema rồi đọc lại dữ liệu theo registry. Lượt thứ hai dùng JSON Schema độc lập và chỉ nhận quyết định tiếp tục hoặc chuyển người. Backend trình bày số liệu chính xác và tiếp tục yêu cầu phê duyệt nghiệp vụ ở các hành động quan trọng.

Luồng pilot chỉ gửi các trường cố định gồm số và boolean, kèm loại căn cứ. Tên, địa chỉ, nhật ký chat, trích dẫn nguyên văn, số đơn và UUID nghiệp vụ ở lại backend. Lượt thử dùng ledger FIXTURE và không có phí. Không bật paid fallback. Quyền Agent, hiệu lực phê duyệt, lease và chat revision được kiểm lại trước lúc gọi hoặc ghi kết quả.

| Nhóm | Công cụ đọc căn cứ qua registry |
| --- | --- |
| Bán hàng | Tồn và giá SKU, giỏ hoặc chính sách |
| CSKH | Đơn của người mua hoặc đếm nguồn chính sách |
| Sản phẩm, Marketing | Kiểm tra draft/công khai, biến thể hoạt động và đủ mô tả |
| Vận hành | Số đơn, tồn thấp hoặc tồn theo SKU |
| Nhà cung cấp | Số lượng đề xuất, số NCC và hàng đang về |
| Phân tích | Doanh số và kỳ so sánh do backend tính |
| Chủ shop | Tổng hợp công việc, chờ duyệt và chuyển giao |

P6-02 chạy tám nhóm với 16 lượt transport fixture. P6-03 kiểm một lượt đã cấp và thu hồi quyền giữa hai lượt. P6-06 chạy lịch và sự kiện ở chế độ mock. [Mã workflow Groq](../../apps/api/src/ai-platform/groq-workflow.ts) · [Orchestrator](../../apps/api/src/ai-platform/orchestrator.ts) · [Minh chứng 8 Agent](../ui-ux/evidence/phase-06/agent-transport.json)
