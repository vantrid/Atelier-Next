# Nghiên cứu giao diện điều phối AI · Giai đoạn 3

Phạm vi nghiên cứu gồm tài liệu công khai và hình minh họa trong tài liệu của các sản phẩm tham chiếu. Các đề xuất dưới đây dùng để thiết kế và kiểm thử Atelier. Việc kiểm chứng giao diện chạy thật của Atelier được ghi riêng trong hồ sơ nghiệm thu Giai đoạn 3.

## Nguồn và quyết định thiết kế

| Quan sát từ tài liệu chính thức | Áp dụng tại Atelier |
| --- | --- |
| n8n phân biệt lịch sử phiên bản workflow với lần thực thi. Danh sách lần chạy có phạm vi truy cập cùng bộ lọc workflow, trạng thái và thời điểm. Một lần thử lại có thể tiếp tục từ bước lỗi bằng trạng thái đã lưu. [Danh sách lần chạy](https://docs.n8n.io/workflows/executions/all-executions/) · [Lịch sử lần chạy của workflow](https://docs.n8n.io/workflows/executions/single-workflow-executions/) | Hiển thị nguồn kích hoạt, phiên bản cấu hình và dòng thời gian của từng lần chạy. Khi có nhiều lần thử, hiển thị số lần, bước lỗi và lần tiếp theo. Nút thử lại chỉ xuất hiện khi API xác nhận thao tác và trạng thái hợp lệ. |
| Zendesk trình bày hội thoại, người xử lý và thông tin khách trong cùng không gian làm việc. Nhân viên có thể xem phần trao đổi trước khi được chuyển giao. [Agent Workspace](https://support.zendesk.com/hc/en-us/articles/4408821259930-About-the-Zendesk-Agent-Workspace) · [Luồng nhắn tin và chuyển giao](https://support.zendesk.com/hc/en-us/articles/4408821905434-Agent-Workspace-for-messaging) | Hộp thư dùng ba vùng gồm hàng đợi, hội thoại và ngữ cảnh. Thao tác tiếp nhận cập nhật tên người phụ trách. Chỉ đưa đơn hàng, sản phẩm và phần tóm tắt vào ngữ cảnh khi có dữ liệu và người dùng được quyền đọc. |
| Power Automate tập hợp yêu cầu đang chờ và cung cấp bước xác nhận quyết định cùng nhận xét. [Quản lý yêu cầu phê duyệt](https://learn.microsoft.com/en-us/power-automate/approve-reject-requests) | Trung tâm phê duyệt cho thấy nội dung sẽ thực thi, phiên bản, hạn duyệt và hậu quả trước khi xác nhận. Quyết định lưu trên bản hiện hành. Yêu cầu thay đổi làm rõ việc cần làm cho người lập đề xuất. |
| OpenAI Agents SDK mô tả trace cho toàn bộ lần chạy và span cho các bước như gọi công cụ, kiểm tra chính sách và chuyển giao. Tài liệu chỉ rõ dữ liệu đầu vào và đầu ra có thể nhạy cảm. [Tracing](https://openai.github.io/openai-agents-js/guides/tracing/) | Dùng correlation ID để tra cứu cùng một công việc xuyên qua hàng đợi, công cụ và kết quả. Phía quản trị nền tảng xem trạng thái kỹ thuật và số liệu tổng hợp. Timeline theo quyền trình bày dữ kiện nghiệp vụ, loại hành động và mã lỗi đã chuẩn hóa. |

## Cấu trúc theo vai trò

| Khu vực | Thông tin ưu tiên | Hành động cần kiểm chứng |
| --- | --- | --- |
| Platform AI Control Center | Sức khỏe worker và provider, hàng đợi, lần chạy lỗi, hạn mức và usage theo nguồn. Cấu hình provider, model và Agent có phiên bản, trạng thái và hiệu lực. | Lọc theo shop và thời gian, mở metadata lần chạy, lưu cấu hình hợp lệ, tắt provider hoặc Agent theo quyền. Trạng thái credential chỉ phản ánh đã có, thiếu hoặc chưa kiểm tra. |
| Shop Owner AI Center | Việc cần xử lý trước, gồm yêu cầu chờ duyệt, cảnh báo và lần chạy thất bại. Hiển thị hạn mức, tri thức, lịch và workflow của shop. | Mở nguồn của kết quả, kiểm tra phiên bản tri thức, hẹn lịch có múi giờ, duyệt hoặc từ chối thao tác đúng quyền. |
| Staff AI Workspace | Hàng đợi, phần hội thoại được chọn và ngữ cảnh liên quan. Luôn có tên người phụ trách hoặc nhãn chờ tiếp nhận. | Tiếp nhận, trả lời, chuyển người xử lý, đóng hoặc bàn giao lại AI khi API hỗ trợ. Tải lại sau xung đột tiếp nhận và giữ nội dung chưa gửi tại chỗ. |
| AI Shopping Assistant | Dòng hội thoại nhiều lượt, trạng thái gần nhất và phương án yêu cầu nhân viên. Nhãn riêng cho AI, nhân viên và hệ thống. | Khôi phục lịch sử, mở sản phẩm cùng shop, thao tác giỏ khi được phép, yêu cầu hỗ trợ và phục hồi kết nối. Xác nhận đơn tiếp tục nằm ở checkout. |

## Trạng thái và thứ bậc thông tin

- Dùng lại palette theo vai trò, typography, shell điều hướng, form, bảng, drawer, badge và timeline của Giai đoạn 2. Storefront giữ token riêng của Nếp Studio và Mộc Dịu. Nhãn tiếng Việt luôn đi cùng màu trạng thái. [Design System](02_DESIGN_SYSTEM.md) · [Danh mục thành phần](11_COMPONENT_LIBRARY.md)
- Hàng chờ duyệt, hàng chờ nhân viên và lần thử lại có lý do và bước tiếp theo. Lần chạy kết thúc có kết quả hoặc mã lỗi rõ ràng. Với dòng thời gian, dùng thời điểm, tác nhân, trạng thái và dữ kiện cần thiết trong từng mục. Có thể bật chi tiết khi người dùng cần kiểm tra nguồn hoặc công cụ đã dùng.
- Nút quyết định trong duyệt hiển thị sau nội dung và tác động. Với bản cũ, đã thu hồi hoặc hết hạn, giải thích trạng thái và cung cấp đường về đề xuất hiện hành nếu có. Chỉ hiển thị chi phí dự kiến khi có dữ liệu và đơn vị tính, kèm nhãn nguồn.
- Với thông báo, trình bày loại sự kiện, độ ưu tiên, thời điểm, trạng thái đọc và đích đến mà người dùng có quyền mở. Dashboard phân biệt trạng thái thiếu số liệu, số không đã đo và số mô phỏng. Token do provider báo cáo, giá ước tính và chi phí đối soát có nhãn riêng.
- Chat ưu tiên câu trả lời ngắn. Thẻ sản phẩm đưa tên, giá, tồn theo tool nghiệp vụ và liên kết đến sản phẩm. Nguồn từ tri thức hiển thị tên tài liệu hoặc phiên bản khi có. Trong trạng thái chờ nhân viên, thông báo hàng đợi bằng ngôn ngữ trung thực và giữ lịch sử để tiếp tục.

## Responsive và kiểm thử có thể quan sát

- Kiểm 360, 390, 768, 1024, 1280, 1440 và 1920 px. Hộp thư chuyển từ ba vùng sang danh sách và màn hình chi tiết ở chiều rộng hẹp. Bộ lọc có thể thu gọn và bảng tự cuộn trong vùng của nó. Timeline có tên bước và thời điểm trên bố cục dọc.
- Duyệt bàn phím theo thứ tự đọc. Dialog có tiêu đề được đọc, đặt focus hợp lý khi mở, hỗ trợ Escape và trả focus về nút mở hoặc vị trí tiếp theo phù hợp. Kiểm focus còn nhìn thấy khi mở chat hoặc cuộn. [WAI Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · [WCAG 2.2 về focus bị che](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)
- Khi AI bắt đầu, hoàn tất, lỗi hoặc chuyển giao, phát thông báo trạng thái ngắn mà không chuyển focus. Với streaming, ưu tiên đọc theo tin hoặc trạng thái hoàn chỉnh, tránh đọc từng ký tự. Khi mất mạng, giữ bản nháp và công bố kết quả thử lại sau khi người dùng khôi phục kết nối. [WCAG 2.2 về thông báo trạng thái](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)
- Kiểm CTA mua và thanh toán vẫn dễ tiếp cận khi chat đóng. Trên mobile, kiểm chiều cao nội dung khi bàn phím hiển thị, đường đóng chat, chế độ reduced motion và tình trạng hết phiên. Kết quả theo từng trình duyệt, thiết bị và trình đọc màn hình được ghi theo phạm vi đã chạy.
