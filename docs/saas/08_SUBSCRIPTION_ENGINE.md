# Thuê bao và kỳ dịch vụ

Một tenant có một thuê bao, kỳ tháng tham chiếu thể hiện bản ghi điều khoản. Ngày bắt đầu và ngày kết thúc là ngày nghiệp vụ trong Asia/Ho_Chi_Minh hoặc UTC, biểu diễn kỹ thuật bằng timestamp. Hệ thống giữ ngày neo và kẹp đến ngày cuối tháng thiếu ngày. Ví dụ neo 31/01 đi qua 28 hoặc 29/02 rồi trở về 31/03.

Gia hạn tạo kỳ kế tiếp với request key, khóa thuê bao và giữ kỳ đang chạy. Đổi gói theo lịch có hiệu lực khi lập kỳ chưa tạo tiếp theo. Kỳ dùng thử miễn phí, giá theo kỳ chính thức vẫn là fixture. Proration, thuế, chính sách hủy và ân hạn chờ xác nhận. [Lịch kỳ](../../apps/api/src/saas/service.ts)
