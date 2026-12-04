# Chi phí và dung lượng

Ngân sách API AI là 0 VNĐ. Cổng nội bộ 20 RPM, 800 RPD, 6.000 TPM, 160.000 TPD và giới hạn nghiêm hơn của organization vẫn áp dụng cho mọi gói. Lập kế hoạch tải dựa trên lượt bán hàng giờ cao điểm, token tối đa mỗi request, tỷ lệ handoff và số worker. Các fixture hiện tại dùng bytea, giới hạn media theo gói và snapshot staging 64 MiB.

Tách chi phí máy chủ, database, ingress, lưu trữ, backup, domain, hỗ trợ và chi phí Groq. Lấy báo giá hạ tầng sau khi chủ nền tảng chọn vùng, ngân sách và tải pilot. Mục tiêu đề xuất để thảo luận là RPO 24 giờ và RTO 4 giờ, cần xác nhận bằng hạ tầng thật. [Quyết định đang chờ](../18_OPEN_QUESTIONS.md) · [Kết quả drill](../PHASE_05_TEST_REPORT.md)
