# Dung lượng và giới hạn

Bản thử dùng Next.js, API NestJS, PostgreSQL và một worker trên cùng máy. Kết quả đo nằm trong [báo cáo tải](10_LOAD_TEST_REPORT.md). Cần lấy lại mẫu theo số shop, khách, sản phẩm, SKU, dòng đơn, kích thước ảnh và workflow đồng thời của pilot. Dùng media byte thực, tốc độ tăng chứng từ, p95 theo nhóm và độ sâu queue để quyết định tăng pool hoặc tách worker.

| Tài nguyên | Kiểm soát hiện tại |
| --- | --- |
| API và PostgreSQL | Pool API 12 kết nối mỗi tiến trình, có timeout và RLS. Catalog phân trang. Chưa đo trên dữ liệu lớn nhiều năm. |
| Queue | PostgreSQL, lease và hãng mock. Lượt nền ưu tiên khách rồi công việc được phép. Theo dõi độ sâu và thời gian chờ. |
| Media | WebP trong PostgreSQL, quota theo plan, snapshot fixture có checksum. Object storage và retention offsite chờ hạ tầng. |
| Groq | Tối đa 20 request/phút, 800/24 giờ, 6.000 token/phút, 160.000/24 giờ. Trần Console hoặc header thấp hơn được ưu tiên. Không mua gói dự phòng. |

Khi có đợt Groq Live được duyệt, chia giới hạn 24 giờ thấp hơn cho số lượt thực mỗi ca. Lấy min với số token thật trung bình trên mỗi ca, rồi áp dụng giới hạn phút, tỉ lệ chuyển giao và phần tài nguyên dành cho chat. Quy mô pilot ban đầu đề xuất **một shop** qua dữ liệu vận hành và chủ nền tảng phê duyệt. Kết quả fixture không thiết lập năng lực Groq hoặc SLA.
