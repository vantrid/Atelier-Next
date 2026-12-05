# Tổng kết ATELIER AI Commerce

ATELIER giúp một nhà cung cấp dịch vụ mở nhiều website bán hàng độc lập. Chủ cửa hàng cần quản lý sản phẩm, kho, đơn, nhân viên, chi phí và chăm sóc khách từ một nơi. Nhà cung cấp cần tạo site, giữ ranh giới dữ liệu giữa các shop, cấp quota và thu phí dịch vụ. Mỗi shop có host, thương hiệu, tài khoản, catalog và nghiệp vụ riêng. Doanh thu dự kiến gồm phí thuê bao và phí AI có chứng từ đủ điều kiện.

Người mua có thể xem hàng, lọc, đăng ký, chọn SKU, hỏi AI và tự xác nhận giao dịch. Staff xử lý nhập hàng, giao vận, đơn, đổi trả và handoff theo quyền. Chủ shop giám sát doanh thu, AI, Marketing, quy trình duyệt và dịch vụ. Chủ nền tảng cấp gói, quản lý domain, API, quota, billing, backup và hỗ trợ có kiểm soát. Phần đề xuất từ AI vẫn phải đi qua quyền, quota, dữ liệu nguồn và quy tắc nghiệp vụ.

Bản **0.6.0-rc.1** là bản mã nguồn, local và staging loopback. Ba cửa hàng mẫu hoạt động, có 8 nhóm Agent và flow nghiệp vụ. Nghiệm thu thương mại cần hạ tầng, tên miền, chính sách và UAT thật. Môi trường mặc định dùng mock và egress tắt. Ngân sách Groq API là 0 VNĐ. Chi phí hạ tầng chưa được chốt.

| Hồ sơ | Nội dung |
| --- | --- |
| [Kiến trúc](FINAL_ARCHITECTURE.md) · [Cơ sở dữ liệu](FINAL_DATABASE_DESIGN.md) · [API](FINAL_API_CATALOG.md) | Ranh giới mã, schema, luồng và hợp đồng |
| [Quy tắc](FINAL_BUSINESS_RULES.md) · [Phân quyền](FINAL_PERMISSION_MATRIX.md) · [Agent](FINAL_AI_AGENT_CATALOG.md) | Quyết định nghiệp vụ, AI và kiểm soát |
| [Màn hình](FINAL_SCREEN_INVENTORY.md) · [Ảnh](release/14_VISUAL_QA_REPORT.md) | Bốn khu vực và bằng chứng |
| [Kiểm thử](FINAL_TEST_REPORT.md) · [Nghiệm thu](FINAL_ACCEPTANCE_REPORT.md) · [Vấn đề còn lại](FINAL_REMAINING_ISSUES.md) | Kết quả, giới hạn và điều kiện để đưa ra thị trường |
| [Hướng dẫn](manual/DEPLOYMENT_GUIDE.md) · [Công suất](release/11_CAPACITY_PLANNING.md) | Vận hành local, staging và quy trình production |
