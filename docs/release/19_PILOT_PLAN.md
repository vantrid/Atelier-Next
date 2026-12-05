# Kế hoạch pilot

**BLOCKED** cho người dùng thật. Cụm fixture sẵn để chủ nền tảng diễn tập. Bắt đầu từ một shop khi có người đại diện đồng ý và đủ điều kiện trong Release Readiness Matrix.

1. Chốt shop, chủ thể phục vụ, luồng thanh toán/giao nhận, phạm vi dữ liệu, vùng lưu, retention, giờ trực và đầu mối hỗ trợ. Đưa giá và điều khoản cho người tham gia duyệt.
2. Chọn hạ tầng và tên miền, thực hiện kiểm thử trình duyệt trên thiết bị thật nếu có, kiểm gate bảo mật, TLS, restore/rollback, merchant hoặc chính sách COD-only được xác nhận. Cấp quyền Agent và giới hạn rõ trước khi mở.
3. Diễn tập UAT theo vai trò. Ghi lỗi P0/P1 và xử lý trước khi nhận người dùng thật. Quyết định bắt đầu, dừng, hoặc quay lại fixture do chủ nền tảng.
4. Ghi thời gian hoạt động từ audit, số workflow và số hoàn thành, lượt chuyển giao, lỗi, token thật nếu được duyệt, chi phí có đối soát, trải nghiệm mua và phản hồi thực. Phân biệt hệ đo của thử nghiệm và hoạt động ngoài thị trường.
5. Dừng nếu xuất hiện truy cập chéo, giao dịch sai, lỗi P0/P1, vượt phạm vi dữ liệu hoặc quota. Thu hồi quyền, tắt egress và thực hiện runbook. Người có thẩm quyền duyệt mở lại.

[UAT](18_UAT_PLAN.md) · [Điều kiện phát hành](20_RELEASE_READINESS.md)
