# GHN và giao nhận

Hợp đồng cục bộ dùng địa chỉ hai cấp hoặc cũ, POST tính phí, POST tạo vận đơn với mã nội bộ ổn định, GET tracking và POST hủy trên dev gateway. RC.3 áp trần COD 50 triệu VND trong chuẩn bị vận đơn và xác minh tracking. Theo dõi sự kiện giao thất bại, trả hàng và hủy qua hợp đồng trạng thái. Trạng thái đã thu COD và đã chuyển COD có hai trường riêng và chỉ cập nhật khi trùng ShopId, mã vận đơn, mã nội bộ và số tiền. Webhook chưa xác minh là thông báo để tra lại bằng credentials shop.

**BLOCKED** cho GHN Sandbox. Người sở hữu shop cần cấp ShopId và token staging đúng tenant, mã phường/hệ địa chỉ, chính sách hoàn/trả và xác nhận phạm vi gửi thử. Cấu hình token server-side và hostname staging đã cố định. Kịch bản nghiệm thu gồm phí theo kiện, tạo/lặp với code ổn định, theo dõi → giao thất bại/hoàn, hủy trước khi lấy hàng, thu COD và đối soát chuyển tiền tách nhau. Các thao tác local đi qua giao thủ công hoặc GHN Mock, chưa có vận đơn thực gửi provider trong đợt kiểm.

[Tạo đơn](https://developer.ghn.vn/vi/docs/order/create) · [Tính phí](https://developer.ghn.vn/vi/docs/order/calculate-fee) · [Tracking](https://developer.ghn.vn/vi/docs/order/info) · [Hủy](https://developer.ghn.vn/vi/docs/order/cancel) · [Hợp đồng](../../apps/api/src/commerce/sandbox-contracts.ts)
