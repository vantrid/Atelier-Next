# Quyền theo vai trò

| Luồng | Khách công khai | Khách đăng nhập | Staff | Owner | Platform Admin |
| --- | --- | --- | --- | --- | --- |
| Xem sản phẩm đã công khai | Có theo host | Có theo host | Có | Có | Qua storefront |
| Giỏ, thanh toán và theo dõi đơn | Yêu cầu đăng nhập | Của mình | Xử lý theo ORDERS hoặc SHIPPING | Theo shop | Chỉ telemetry theo quyền |
| Sản phẩm, kho, nhập và NCC | Không | Không | CATALOG_EDIT, INVENTORY, PURCHASE theo grant | Theo shop | Không đọc nghiệp vụ mặc định |
| Duyệt, nhận handoff và hoàn tiền | Không | Gửi yêu cầu cá nhân | APPROVE, HANDOFF, REFUNDS theo grant | Theo chính sách và scope shop | Không tự phê duyệt thay |
| Tài chính và SaaS | Không | Không | Chỉ tài chính shop nếu có FINANCE | Shop mình | Giá/gói, đối soát SaaS và thống kê nền tảng |
| AI | Catalog công khai | Chat và công cụ của mình | Theo AI_RUN/AI_VIEW và quyền nghiệp vụ | Giám sát, cấp quyền theo shop | Quota toàn nền tảng, provider, model và kill switch |
| Domain và kỹ thuật | Xem qua domain hợp lệ | Xem qua domain hợp lệ | Theo phạm vi nghiệp vụ | Xem service và gửi ticket | Provisioning, registry và grant hỗ trợ giới hạn |
| Ảnh hỗ trợ | Không | Không | Không qua đường ảnh catalog | Theo ticket của shop | Theo phân công và quyền ticket |

Backend kết hợp actor đang hoạt động, hostname, tenant, grant, entitlement và trạng thái tài nguyên. UI chỉ thể hiện các quyền đã cấp. [Ma trận chi tiết](05_PERMISSION_MATRIX.md) · [Phiên và RBAC](../apps/api/src/auth.ts) · [Minh chứng ba tenant](ui-ux/evidence/phase-06/three-tenant-controls.json)
