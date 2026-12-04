# Ma trận phân quyền

IAM-01, IAM-02, STF-01, TEN-01. Dấu ✓ nghĩa thao tác được cấp khi tài nguyên đúng scope. “Cấp” là quyền staff do owner gán từ allowlist. Khách đăng nhập trong GĐ1 có tài khoản được provision từ fixture hoặc đăng ký tại shop. Quản trị nền tảng đăng nhập trên host nền tảng.

| Thao tác | Khách vãng lai | Khách đăng nhập | Nhân viên | Chủ shop | Admin nền tảng |
| --- | --- | --- | --- | --- | --- |
| Xem, tìm, lọc catalog đã đăng | ✓ | ✓ | ✓ | ✓ | ✓ ở storefront công khai |
| Xem tài khoản, tác vụ AI của mình | | ✓ | ✓ | ✓ | ✓ ở realm admin của mình |
| Tạo yêu cầu AI tìm sản phẩm / hỗ trợ | | ✓ | Cấp `AI_RUN` | ✓ | |
| Xem hàng đợi AI toàn shop | | | Cấp `AI_VIEW` | ✓ | |
| Xem catalog nội bộ và danh mục | | | Cấp `CATALOG_EDIT` | ✓ | |
| Tạo và sửa bản nháp | | | Cấp `CATALOG_EDIT` | ✓ | |
| Đề xuất đăng qua AI | | | Cấp `CATALOG_EDIT` và `AI_RUN` | ✓ | |
| Duyệt đăng hoặc từ chối | | | Cấp `APPROVE` | ✓ | |
| Nhận, đóng, trả lại hộp việc | | | Cấp `HANDOFF` | ✓ | |
| Sửa brand và cấp quyền staff | | | | ✓ | Cấu hình ban đầu lúc tạo |
| Xem audit tenant | | | | ✓ | |
| Tạo, ngừng, bật shop và cấp quota | | | | | ✓ |
| Xem nhật ký nền tảng | | | | | ✓ |

GĐ2–6 mở rộng quyền tách thao tác đọc/ghi/phê duyệt đối với khách hàng, kho, vendor, tài chính, Marketing, hỗ trợ, billing và secrets. AI chỉ dùng permission của công cụ và người yêu cầu trong tenant. Support grant tạm thời có purpose, fields, thời hạn, ticket, người cấp và người thực hiện. Không cấp vai admin nền tảng trong membership shop.

## Quyền thương mại Giai đoạn 2

| Quyền | Hành động |
| --- | --- |
| CUSTOMER của shop | Địa chỉ, hồ sơ, giỏ, báo giá, checkout và đơn của mình. Đổi trả/hội thoại cùng tài khoản. |
| ORDERS | Danh sách, xác nhận, chuẩn bị, đóng gói, hoàn thành và hủy đơn theo trạng thái. |
| SHIPPING | Bàn giao, chuyển giao, ghi giao thành công/thất bại và kiểm nhận kiện hoàn. |
| INVENTORY | Kiểm kê, điều chỉnh tồn và đọc sổ biến động theo SKU. |
| PURCHASE | Nhà cung cấp, hàng cung cấp, đơn nhập, nhận hàng và truy xuất chứng từ mua. |
| RETURNS | Duyệt hoặc từ chối, kiểm nhận hàng và đóng yêu cầu. |
| REFUNDS | Phê duyệt khoản hoàn trong giới hạn đã thu và hàng thực nhận. |
| FINANCE | Báo cáo, chi phí và đối soát. Chủ shop xác nhận chi phí kỳ. |
| CUSTOMERS | Danh sách khách của tenant. |
| HANDOFF | Hội thoại và hộp việc. Chỉ người được phân công trả lời ở trạng thái nhân viên đang phụ trách. |

Owner có các quyền kinh doanh trong shop. Staff được cấp từng quyền. Platform quản lý metadata và tín hiệu tổng hợp. Ảnh mới chưa gắn nội dung công khai chỉ người có CATALOG_EDIT hoặc APPROVE được xem.

## Quyền điều phối Giai đoạn 3

| Vai trò/quyền | Phạm vi |
| --- | --- |
| CUSTOMER | Hội thoại của chính tài khoản, yêu cầu nhân viên, giỏ theo thẻ SKU đã tư vấn. |
| HANDOFF | Hàng đợi hỗ trợ và hội thoại được phân công. Chỉ người phụ trách gửi tin. |
| AI_VIEW, AI_RUN | Xem trạng thái/usage theo quyền, khởi tạo công việc theo nhóm nghiệp vụ tương ứng. |
| APPROVE | Xem và quyết định snapshot. Worker kiểm thêm quyền của người duyệt và người yêu cầu. |
| OWNER | Kho tri thức, lịch, triage, chính sách shop và quyền chia sẻ trace kỹ thuật trong một giờ. |
| PLATFORM_ADMIN | Provider/model, policy shop, telemetry và support ticket. Trace chỉ cho người xử lý ticket còn hiệu lực. |


## Quyền đọc và thực thi Giai đoạn 4

Staff cần FINANCE để mở báo cáo kinh doanh. Operations yêu cầu AI_VIEW cùng INVENTORY và ORDERS; dữ liệu giao nhận và trả hàng cần thêm quyền tương ứng. Supplier yêu cầu PURCHASE và INVENTORY. Trợ lý chủ shop và cấu hình chiến dịch chỉ cho OWNER. Phê duyệt Marketing quyền APPROVE có thể xem nội dung và nguồn liên quan trong quyền, trường tài chính vẫn khóa theo FINANCE. Quản trị nền tảng cấp hạn mức ngày, kiểm Groq có chủ đích và theo dõi tổng hợp.

[Chi tiết theo Agent](ai-agents/11_AGENT_PERMISSION_MATRIX.md)

## Quyền SaaS

| Vai trò | Quyền |
| --- | --- |
| Platform Admin | Cung cấp website, cấp mã kích hoạt, xác minh domain, phát hành phiên bản, thuê bao, chứng từ, đối soát mock, giám sát và xử lý ticket đã nhận |
| Owner | Xem dịch vụ và chứng từ tenant qua hostname, tạo giao dịch thử, gửi yêu cầu gói, gia hạn và ticket. Quản lý tệp chưa được tham chiếu. |
| Staff | Nghiệp vụ theo grant hiện tại. Hồ sơ nguồn cần PURCHASE; duyệt intake cần PURCHASE, CATALOG_EDIT và APPROVE. |
| Khách | Mua hàng và hỗ trợ theo quyền của website, được tiếp tục xử lý đơn cũ khi dịch vụ hạn chế. Không có quyền vào billing SaaS. |

Entitlement thu hẹp tập quyền hiện hành, giữ các chốt ở API và worker. Ticket dịch vụ cần phân công để admin đọc chi tiết. Trace kỹ thuật dùng grant tối đa một giờ và thu hồi. [Hỗ trợ](saas/20_SUPPORT_CENTER.md)
