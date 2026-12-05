# Đối chiếu tầm nhìn sản phẩm

ATELIER cung cấp phần mềm và vận hành website riêng cho từng cửa hàng. Hostname xác định shop, khách xem catalog của shop đó, và đơn hàng thuộc shop. Trang quản trị nền tảng có danh sách website, gói và tình trạng vận hành. Chủ shop bán hàng qua website của mình. Mô hình doanh thu đề xuất gồm phí tháng và phí AI theo mức sử dụng đủ chứng từ.

Ma trận cuối chứa 20 yêu cầu mục 5 với mối nối từ quy tắc, module, tệp, API, bảng dữ liệu, màn hình và ca kiểm tới bằng chứng. Các điều kiện phát hành dùng ID REL để ghi ưu tiên và người quyết định. [Ma trận tầm nhìn và phát hành](22_FINAL_TRACEABILITY.csv)

| Nhóm | Kết luận có bằng chứng |
| --- | --- |
| Website và vai trò 1–6 | Ba thương hiệu, catalog công khai, giao dịch COD và bàn giao bằng token một lần được kiểm tra cục bộ. DNS thật và nghiệm thu chủ shop còn chờ. |
| Thanh toán 7 | COD chạy cục bộ. Hợp đồng VNPAY Sandbox và mock được kiểm với fixture, chưa có giao dịch sandbox được nhà cung cấp xác nhận. |
| AI và vận hành 8–15 | Tám nhóm đi qua nghiệp vụ, duyệt, giới hạn và chuyển giao. Có kiểm thử Groq qua transport giả lập. Facebook thực thi ở adapter mock. |
| Giám sát 16–18 | Chủ shop đọc số liệu theo quyền. Nền tảng xem website và telemetry. Kiểm ba tenant cho billing, media và ticket. |
| Doanh thu 19–20 | Bộ máy thuê bao và chứng từ nội bộ chạy với giá fixture. Phí AI đủ điều kiện hiện bằng 0 trên bộ fixture. Thương mại thực tế chờ giá, thuế, chính sách và đối soát. |

[Build và hồi quy](../FINAL_TEST_REPORT.md) · [Phạm vi nghiệm thu](../FINAL_ACCEPTANCE_REPORT.md)
