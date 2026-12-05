# Kiểm định chức năng

| Nhóm | Đường thực thi | Kiểm thành công và ngoại lệ |
| --- | --- | --- |
| Phiên, tài khoản và nhân viên | Access, StoreController, ShopController | Token hash, host riêng, đăng ký, cấp quyền và thu hồi. Vai trò sai bị từ chối tại backend. AT-02, AT-04, P6-01. |
| Tạo shop, thương hiệu, catalog và domain | SaaS provisioning, shop theme, domain challenge, catalog | Transaction tạo site, lỗi giữa chừng và idempotency, quyền định tuyến DNS, lọc theo ngành thứ ba. S5-01, S5-02, UX5-01, UX6-01. |
| Nhập hàng, NCC, kho, duyệt sản phẩm | Inventory, supplier intake, event tick | Nhận một phần, số lượng vượt, phí nhập, giá vốn, tài liệu nguồn và duyệt trước công khai. C2-04, A4-03, S5-09, P6-06. |
| Giỏ, checkout, COD, thanh toán và vận chuyển | Quote, order, thanh toán và shipping | Báo giá thay đổi, reserve đồng thời, hết hạn, replay, lỗi IPN mock, chăm sóc và đơn cũ khi hạn chế dịch vụ. C2-02–07, S5-04, UX6-02. |
| Trả hàng, hoàn tiền và tài chính | Return case, ledger, báo cáo | Xét quyền, kiểm chất lượng hàng, chỉ hoàn theo số đã thu, đối soát và kỳ chi phí. C2-04, C2-08, UX2-02. |
| Tám Agent | Công cụ tenant, orchestrator, scheduler, event, approval và handoff | Local/mock, transport fixture, kiểm giữa hai lượt gọi và đo diễn tập một ngày. P6-02, P6-03, P6-06. |
| Thuê bao, billing, sao lưu và hỗ trợ | SaaS service, billing, backup và ticket | Chốt kỳ, giá phiên bản, thất bại đối soát, điều chỉnh, RLS, drill giữ tenant khác. S5-03–10, UX5-02, UX5-03. |

Kiểm định tìm thấy hai tuyến GET danh sách media trùng nhau. Sau khi hợp nhất, nhân viên có quyền catalog đọc danh sách ảnh hợp lệ, và ảnh ticket được phân loại riêng ở schema 017. Nút tính tổng cần địa chỉ được chọn. Bài browser đã được sửa để chọn địa chỉ fixture trước khi yêu cầu báo giá. [API](../FINAL_API_CATALOG.md) · [Hồi quy](../FINAL_TEST_REPORT.md)
