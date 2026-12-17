# ATELIER · Phương án để Atelier-Next tiếp nhận Atelier-Fashion

**14/12/2026 · Phân tích cục bộ · Chờ phê duyệt · Chưa kết nối**

## Mục lục

**[Chương 48 · Kiểm định mới nhất](#kq48)** · [71 việc](#tasks48) · [69 ca kiểm](#checks48) · [Chạy thử](#lab48)

**[Cập nhật ngày 15/12/2026 · Chương 47](#kq47)** · [Trạng thái 71 việc](#tasks47) · [Kết quả 69 ca kiểm](#checks47) · [Chạy thử](#lab47)

- [01. Tổng quan nhiệm vụ tích hợp](#c01)
- [02. Hồ sơ và kiểm kê Atelier-Fashion](#c02)
- [03. Kiến trúc Atelier-Fashion](#c03)
- [04. Danh sách chức năng Atelier-Fashion](#c04)
- [05. Cơ sở dữ liệu Atelier-Fashion](#c05)
- [06. API Atelier-Fashion](#c06)
- [07. Giao diện và trải nghiệm Atelier-Fashion](#c07)
- [08. Hệ thống AI Atelier-Fashion](#c08)
- [09. Hồ sơ và kiểm kê Atelier-Next](#c09)
- [10. Khả năng quản lý hiện tại của Atelier-Next](#c10)
- [11. So sánh công nghệ và kiến trúc](#c11)
- [12. Ma trận đối chiếu toàn bộ chức năng](#c12)
- [13. So sánh quy tắc nghiệp vụ](#c13)
- [14. Ma trận ánh xạ API](#c14)
- [15. Ma trận ánh xạ cơ sở dữ liệu](#c15)
- [16. Các chức năng trùng lặp, thiếu và không tương thích](#c16)
- [17. Phân tích và đánh giá các phương án tích hợp](#c17)
- [18. Phương án kiến trúc được đề xuất](#c18)
- [19. Thiết kế Existing Website Onboarding](#c19)
- [20. Phân định quyền sở hữu dữ liệu](#c20)
- [21. Kế hoạch Data Migration](#c21)
- [22. Thiết kế API Adapter và đồng bộ](#c22)
- [23. Thiết kế tích hợp tám AI Agent](#c23)
- [24. Thiết kế xác thực và phân quyền](#c24)
- [25. Phân tích bảo mật](#c25)
- [26. Thiết kế giao diện quản lý website đã tiếp nhận](#c26)
- [27. Kế hoạch kiểm thử tích hợp](#c27)
- [28. Rủi ro, giới hạn, chi phí và rollback](#c28)
- [29. Kế hoạch triển khai chi tiết](#c29)
- [30. Checklist, quyết định cần phê duyệt và kết luận](#c30)

<a id="c01"></a>

## Chương 01. Tổng quan nhiệm vụ tích hợp

**Khuyến nghị để chủ nền tảng xem xét** — B rồi C. Chọn đúng một shop Fashion, liên kết với một tenant riêng, so khớp danh mục ở chế độ chỉ đọc. Sau khi có bằng chứng ngang chức năng và phục hồi, lần lượt trao quyền ghi cho Next. Giữ URL, React SPA, ứng dụng di động, nhận diện và luồng mua đặc thù. Đơn mới, tồn khả dụng và thanh toán phải chuyển cùng một ranh giới giao dịch. Chưa duyệt thì Fashion tiếp tục vận hành độc lập.

**Điểm chặn đầu tiên** — kho mã Fashion tự quản lý nhiều shop. Cần xác nhận shop mặc định hay slug cụ thể, chủ sở hữu và hostname. Việc có quyền với một tên miền chưa chứng minh quyền với mọi shop dưới /s/. Không tự nhận toàn bộ registry.

### Phạm vi và độ tin cậy ngày 14/12/2026

- F là D:/Atelier/fashion, N là D:/Atelier-Next. Tên tệp tương đối tính từ dự án trong từng phần. B là D:/Atelier/BaoCao_PhanTich khi dùng để chỉ tài liệu. Số A thuộc API F, FN thuộc danh mục N, CF là năng lực kinh doanh. Số trong cột API viết tắt tiền tố A.
- Đọc tĩnh bản làm việc, Git cục bộ, cú pháp JS/TS, SQL, hồ sơ, bằng chứng lưu và metadata. Đã xử lý 88 tệp B, 37 Markdown trong F và 238 Markdown trong N, tổng 363 tệp tính cả bản lưu và định dạng trùng. CSV chính thức N và bằng chứng kỹ thuật ngoài tập này được đối chiếu riêng. Đọc toàn văn bằng công cụ, lập chỉ mục và xem kỹ các phần liên quan. Không tính mỗi bản chuyển định dạng là một nguồn xác nhận độc lập.
- Tổng tệp là git ls-files. Mã tự viết được **ước lượng** theo dòng vật lý khác trắng có cả chú thích, test, CSS, SQL và cấu hình mã, từ tệp theo dõi có đuôi ts/tsx/mts/js/mjs/html/css/java/swift/sql/cmd/py. Loại thư viện, đầu ra build, cache, tài liệu, thiết kế, gói sinh native và ví dụ test native. Có thể còn khung sinh tự động. Không suy số dòng tác giả từ bundle hay số lượng bằng chứng.
- Ghi nhận có mã, HTTP thành công trong fixture cũ, UI, mock, thiếu tương đương và chưa rõ riêng biệt. Tên cột, guard và chữ ký lấy từ metadata hoặc khai báo tĩnh. Chưa xác minh dữ liệu hàng, biến môi trường riêng, cấu hình thật, tình trạng DNS, thiết bị, lịch sử dịch vụ ngoài, phiên hoạt động, độ đúng nghiệp vụ hay hiệu năng sau tích hợp. Không gọi GitHub, API, build, test động, tạo tài khoản, chạy migration hoặc chạm trial. Các chương 17–30 mô tả phương án chờ duyệt.
- Đọc nhanh quyết định ở [chương 30](#c30), các xung đột tại [chương 13](#c13), hợp đồng ở [chương 14](#c14) và [chương 15](#c15), tiêu chí tại [chương 27](#c27). Mở bảng thu gọn để truy vết chi tiết.

<a id="c02"></a>

## Chương 02. Hồ sơ và kiểm kê Atelier-Fashion

**Ảnh chụp F** — main tại d480e1fd053387ec567cde4cd56376bfc50f0a93. Một commit quan sát được, không tag. origin trỏ repository Atelier-Fashion đã nêu, origin/main cục bộ cùng mốc. Chưa kiểm tra HEAD từ xa. Có một tên tệp lạ chưa theo dõi chứa đoạn “git branch -M main”, giữ nguyên. Không có diff tracked. package.json ghi 1.0.0 cho F, chưa chứng minh tình trạng phát hành.

| Thước đo | F | N |
| --- | --- | --- |
| Tệp theo dõi | 970 | 672 |
| Mã được phân tích | 232 | 185 |
| Dòng khác trắng | 44141 | 23054 |
| Trong đó số tệp tests/ | 60 | 22 |
| Tài liệu Markdown trong kho thuộc tập đọc | 37 | 238 |

F phục vụ shop thời trang từ tìm mẫu, chọn màu và cỡ, đặt COD đến vận hành kho, theo dõi đơn, chăm sóc và tiếp thị. Khách vãng lai cần mua được mà chưa có tài khoản. Owner cần theo dõi chi phí, staff cần quyền đúng nhiệm vụ. Quản trị nền tảng F có phạm vi liên shop riêng. Yêu cầu phi chức năng nổi bật là giữ ngữ cảnh shop qua đường dẫn, chống đặt lặp, truy nguyên thay đổi, giao diện di động, duy trì dữ liệu khi nâng cấp và giới hạn chi phí AI.

| Nguồn trong B | Kết quả đối chiếu và giá trị sử dụng |
| --- | --- |
| 00–05, 09, 19 | BR và vai trò khớp các nhóm route, đặc biệt giỏ guest, quote, hủy và kiểm nhận. Quyền thực thi theo middleware và từng handler. |
| 06–08, 10–11, 22–25 | Phân tầng và sơ đồ có ích để tìm điểm nối. So lại bằng khai báo động platform, bảng SQLite, component và danh mục ở dưới. |
| 12–18, 21 | Fixture và hướng dẫn cài đặt giúp chọn hồi quy. Thông tin GitHub, thời gian đáp ứng và tình trạng môi trường chỉ đúng tại lần ghi nhận. |
| 20 MD/DOCX/PDF, 35 | Cùng chủ đề tổng hợp. Không cộng thành nhiều nghiệm thu. Dùng số chi tiết từ 32–34. |
| 26–31 | Giả thuyết thị trường, khách hàng và kinh doanh cần kiểm chứng. Không căn cứ vào đây để chốt nhu cầu, giá SaaS, chuyển consent hay quy mô hạ tầng. |
| 32–34, MinhChung, SoDo | Chứng cứ API, giao diện 375/1440, kiến trúc và quy trình. HTTP 2xx chưa bao phủ mọi vai trò, lỗi, dữ liệu hay hợp đồng. |
| SaoLuu_Truoc_NghiemThu_2026-12-03 | Bản trước nghiệm thu dùng nhận biết diễn biến. Khi lệch dùng mã hiện tại rồi mới đến bằng chứng đúng mốc. |

**Bằng chứng lịch sử F** — B/32, 33, 34 và MinhChung/kiem_thu_2026-12-03.json ghi Node 164/164, Chrome 79/79, 19 tài nguyên precache, đồng bộ Capacitor. Gradle gặp mã 9009 thiếu Java, iOS chưa có kết quả thiết bị. Kiểm phụ thuộc thời điểm đó ghi 1 critical, 3 high, 2 moderate, bỏ dev còn 2 high. Cần đánh giá lại theo lockfile trước kết nối. Không dùng kết quả tải fixture để suy công suất production. Kho evidence và bản lưu có thể chứa dữ liệu riêng, không tái xuất log, trace hoặc ảnh thật.

**Khác biệt cần lưu ý** — một commit cục bộ không tái hiện toàn bộ dòng thời gian kể trong B/30. Nhãn chatbot chung chưa diễn đạt quyền provider ở cấp nền tảng, khả năng đảo kết quả gửi hoặc giới hạn của Sandbox. Đọc thêm ch.08 về mốc tính quota. Bảng dưới gồm cả 42 tài liệu lưu trước và 46 tệp còn lại, theo quy ước phân loại thư mục.

<details><summary>Bảng B01–B88 · tệp đã xử lý và dấu vết SHA-256 rút gọn</summary>

| ID | Đường dẫn B | SHA đầu |
| --- | --- | --- |
| B01 | 00_README.md | 69c7e99bae84 |
| B02 | 01_Tong_quan_du_an.md | dade43fc4f6d |
| B03 | 02_Ban_chat_bai_toan_va_van_de_thuc_te.md | bc88486a683d |
| B04 | 03_Phan_tich_nghiep_vu.md | 8e05a214b94f |
| B05 | 04_Quy_tac_nghiep_vu.md | 769231d75e1e |
| B06 | 05_Chuc_nang_va_phan_quyen.md | b3ac9e12b600 |
| B07 | 06_Cong_nghe_va_kien_truc.md | f06e1b8e315b |
| B08 | 07_Co_so_du_lieu.md | 95aa91744e87 |
| B09 | 08_Phan_tich_chi_tiet_ma_nguon.md | f9684970d3db |
| B10 | 09_Luong_xu_ly_he_thong.md | d253dc61065f |
| B11 | 10_Phan_tich_AI.md | c423d2c2df21 |
| B12 | 11_Phan_tich_UI_UX.md | 616442beaec7 |
| B13 | 12_Kiem_thu.md | aee08e794559 |
| B14 | 13_Bao_mat_va_hieu_suat.md | 026a087480d5 |
| B15 | 14_Doi_chieu_GitHub_va_ma_nguon_local.md | 1451ba1b8586 |
| B16 | 15_Danh_gia_muc_do_hoan_thien.md | 468acc5f589f |
| B17 | 16_De_xuat_cai_tien.md | 1789b4495e62 |
| B18 | 17_Huong_dan_cai_dat_va_su_dung.md | 8af473589fca |
| B19 | 18_Lo_trinh_doc_hieu_du_an.md | 4132f0cf68e3 |
| B20 | 19_Cau_hoi_va_tra_loi_bao_ve_du_an.md | 3235e478674f |
| B21 | 20_Bao_cao_tong_hop.docx | fe4be329fa20 |
| B22 | 20_Bao_cao_tong_hop.md | 743be43352d0 |
| B23 | 20_Bao_cao_tong_hop.pdf | 80f5624159e2 |
| B24 | 21_Nhat_ky_phan_tich.md | a1ad007cda3b |
| B25 | 22_Ma_tran_truy_vet.md | 16fe6c3eda86 |
| B26 | 23_Danh_muc_ma_nguon.csv | 65ec514109b7 |
| B27 | 24_Danh_muc_tai_lieu.csv | 146632d3ffb1 |
| B28 | 25_Phan_tich_tai_lieu_du_an.md | bc3c56910a31 |
| B29 | 26_Phan_tich_thi_truong_va_khach_hang.md | 93093c455219 |
| B30 | 27_Phan_tich_mo_hinh_kinh_doanh.md | 74cc1cd045e5 |
| B31 | 28_Doi_chieu_tai_lieu_va_ma_nguon.md | 8d70e2935376 |
| B32 | 29_Phan_tich_du_lieu_khao_sat.md | c7ce84836bd8 |
| B33 | 30_Lich_su_phat_trien_du_an.md | 4ce060bd9f96 |
| B34 | 31_Cac_van_de_can_xac_nhan.md | 0f57be90ffbd |
| B35 | 32_Bao_cao_nghiem_thu_cuoi_cung.md | 6b085bae0f95 |
| B36 | 33_Danh_sach_noi_dung_con_thieu.md | 2af6ef804f9c |
| B37 | 34_Ma_tran_kiem_tra_do_bao_phu.csv | f52485a476da |
| B38 | 35_Tom_tat_toan_bo_du_an.md | 3fd15967149f |
| B39 | MinhChung/dashboard_1440px_fixture.png | 28222d06e0c6 |
| B40 | MinhChung/hieu_suat_2026-12-03.json | 92c3e68b556f |
| B41 | MinhChung/kiem_thu_2026-12-03.json | 10932328ce6b |
| B42 | MinhChung/shop_375px_fixture.png | 25354ac6e332 |
| B43 | SaoLuu_Truoc_NghiemThu_2026-12-03/00_README.md | 3c634d49e45b |
| B44 | SaoLuu_Truoc_NghiemThu_2026-12-03/01_Tong_quan_du_an.md | dade43fc4f6d |
| B45 | SaoLuu_Truoc_NghiemThu_2026-12-03/02_Ban_chat_bai_toan_va_van_de_thuc_te.md | bc88486a683d |
| B46 | SaoLuu_Truoc_NghiemThu_2026-12-03/03_Phan_tich_nghiep_vu.md | cac808870eca |
| B47 | SaoLuu_Truoc_NghiemThu_2026-12-03/04_Quy_tac_nghiep_vu.md | 8bae7543de0d |
| B48 | SaoLuu_Truoc_NghiemThu_2026-12-03/05_Chuc_nang_va_phan_quyen.md | 720a888390f3 |
| B49 | SaoLuu_Truoc_NghiemThu_2026-12-03/06_Cong_nghe_va_kien_truc.md | 04e6bf9985e8 |
| B50 | SaoLuu_Truoc_NghiemThu_2026-12-03/07_Co_so_du_lieu.md | c1075b2db95d |
| B51 | SaoLuu_Truoc_NghiemThu_2026-12-03/08_Phan_tich_chi_tiet_ma_nguon.md | f9684970d3db |
| B52 | SaoLuu_Truoc_NghiemThu_2026-12-03/09_Luong_xu_ly_he_thong.md | b8c6c562984e |
| B53 | SaoLuu_Truoc_NghiemThu_2026-12-03/10_Phan_tich_AI.md | 348ac1cd48a7 |
| B54 | SaoLuu_Truoc_NghiemThu_2026-12-03/11_Phan_tich_UI_UX.md | 616442beaec7 |
| B55 | SaoLuu_Truoc_NghiemThu_2026-12-03/12_Kiem_thu.md | 8e51080e02f1 |
| B56 | SaoLuu_Truoc_NghiemThu_2026-12-03/13_Bao_mat_va_hieu_suat.md | cb8b5d44d0d4 |
| B57 | SaoLuu_Truoc_NghiemThu_2026-12-03/14_Doi_chieu_GitHub_va_ma_nguon_local.md | 1451ba1b8586 |
| B58 | SaoLuu_Truoc_NghiemThu_2026-12-03/15_Danh_gia_muc_do_hoan_thien.md | 468acc5f589f |
| B59 | SaoLuu_Truoc_NghiemThu_2026-12-03/16_De_xuat_cai_tien.md | 1789b4495e62 |
| B60 | SaoLuu_Truoc_NghiemThu_2026-12-03/17_Huong_dan_cai_dat_va_su_dung.md | 8af473589fca |
| B61 | SaoLuu_Truoc_NghiemThu_2026-12-03/18_Lo_trinh_doc_hieu_du_an.md | 4132f0cf68e3 |
| B62 | SaoLuu_Truoc_NghiemThu_2026-12-03/19_Cau_hoi_va_tra_loi_bao_ve_du_an.md | 43a280a82f01 |
| B63 | SaoLuu_Truoc_NghiemThu_2026-12-03/20_Bao_cao_tong_hop.docx | 5ad4faeea5e4 |
| B64 | SaoLuu_Truoc_NghiemThu_2026-12-03/20_Bao_cao_tong_hop.md | f8cd96317629 |
| B65 | SaoLuu_Truoc_NghiemThu_2026-12-03/20_Bao_cao_tong_hop.pdf | b1d128e24865 |
| B66 | SaoLuu_Truoc_NghiemThu_2026-12-03/21_Nhat_ky_phan_tich.md | a1ad007cda3b |
| B67 | SaoLuu_Truoc_NghiemThu_2026-12-03/22_Ma_tran_truy_vet.md | 64bb0f13832a |
| B68 | SaoLuu_Truoc_NghiemThu_2026-12-03/23_Danh_muc_ma_nguon.csv | 65ec514109b7 |
| B69 | SaoLuu_Truoc_NghiemThu_2026-12-03/24_Danh_muc_tai_lieu.csv | 146632d3ffb1 |
| B70 | SaoLuu_Truoc_NghiemThu_2026-12-03/25_Phan_tich_tai_lieu_du_an.md | bc3c56910a31 |
| B71 | SaoLuu_Truoc_NghiemThu_2026-12-03/26_Phan_tich_thi_truong_va_khach_hang.md | 93093c455219 |
| B72 | SaoLuu_Truoc_NghiemThu_2026-12-03/27_Phan_tich_mo_hinh_kinh_doanh.md | 74cc1cd045e5 |
| B73 | SaoLuu_Truoc_NghiemThu_2026-12-03/28_Doi_chieu_tai_lieu_va_ma_nguon.md | 8d70e2935376 |
| B74 | SaoLuu_Truoc_NghiemThu_2026-12-03/29_Phan_tich_du_lieu_khao_sat.md | c7ce84836bd8 |
| B75 | SaoLuu_Truoc_NghiemThu_2026-12-03/30_Lich_su_phat_trien_du_an.md | 4ce060bd9f96 |
| B76 | SaoLuu_Truoc_NghiemThu_2026-12-03/31_Cac_van_de_can_xac_nhan.md | 0f57be90ffbd |
| B77 | SaoLuu_Truoc_NghiemThu_2026-12-03/MinhChung/dashboard_1440px_fixture.png | 28222d06e0c6 |
| B78 | SaoLuu_Truoc_NghiemThu_2026-12-03/MinhChung/hieu_suat_2026-12-03.json | 92c3e68b556f |
| B79 | SaoLuu_Truoc_NghiemThu_2026-12-03/MinhChung/kiem_thu_2026-12-03.json | 10932328ce6b |
| B80 | SaoLuu_Truoc_NghiemThu_2026-12-03/MinhChung/shop_375px_fixture.png | 25354ac6e332 |
| B81 | SaoLuu_Truoc_NghiemThu_2026-12-03/SoDo/01_nghiep_vu.png | 0da419b0856d |
| B82 | SaoLuu_Truoc_NghiemThu_2026-12-03/SoDo/02_kien_truc.png | 2423478e68bb |
| B83 | SaoLuu_Truoc_NghiemThu_2026-12-03/SoDo/03_co_so_du_lieu.png | 6aa43535681d |
| B84 | SaoLuu_Truoc_NghiemThu_2026-12-03/SoDo/04_luong_xu_ly.png | b75a9fa4bf2f |
| B85 | SoDo/01_nghiep_vu.png | 44dbd97f836d |
| B86 | SoDo/02_kien_truc.png | 8f407877b7e2 |
| B87 | SoDo/03_co_so_du_lieu.png | f4b6892319e8 |
| B88 | SoDo/04_luong_xu_ly.png | edc8bad68c31 |

</details>

**Kiểm kê bổ sung** — B có 63 MD, 5 CSV, 4 JSON, 2 DOCX, 2 PDF (mỗi bản 7 trang) và 12 PNG gồm sơ đồ, ảnh fixture. Không thấy Excel, PPT, HTML hoặc SQL độc lập trong tập B. Đã trích văn bản, đối chiếu chỉ mục và xem ảnh thu nhỏ. Phần hình ảnh, bố cục và nội dung nhúng không được kiểm chứng từng pixel. F có src, server, public, android, ios, scripts, tests, docs, design-system và evidence. Kiểm kê evidence riêng ở mức metadata, không công bố dữ liệu thô.

**Tải cũ có thể dùng làm mốc thử lại** — B/MinhChung/hieu_suat_2026-12-03.json dùng 1.000 mẫu sản phẩm và 10.000 đơn tổng hợp. Với 150 yêu cầu đọc ở mỗi mức đồng thời 1, 8, 24, p95 lần lượt khoảng 121,8 / 225,9 / 582,4 ms. Đợt đặt hàng 16 luồng ghi 1 đơn, 15 xung đột dự kiến, 4 replay và tồn cuối 0. Thiết kế IT11–12 và IT30 cần đo lại cả trước và sau nối trong cùng điều kiện.

<a id="c03"></a>

## Chương 03. Kiến trúc Atelier-Fashion

**Đường xử lý F** — Vite phục vụ SPA khi phát triển. Khi chạy máy chủ, server/index.mjs gắn Express, chọn DB_PATH hoặc data/shop.sqlite, tạo context, đăng ký router và phục vụ tài nguyên. server/runtime/tenant-pool.mjs phân phối tới worker theo slug. Phân biệt dữ liệu platform ở gốc, DB và uploads của từng shop. server/middleware/access.mjs kết hợp cookie, quyền, khóa và giới hạn. Handler truyền DTO cho dịch vụ hoặc thực hiện SQL trực tiếp. Điều này buộc phải rà cả nhánh ghi ở router, job và tool khi chuyển quyền.

### S01 · Kiến trúc F từ mã

```mermaid
flowchart LR
 Web[SPA React] --> Scope[shop-scope]
 Mobile[Capacitor] --> Web
 Scope --> Express[server/index.mjs]
 Express --> Default[Shop mặc định và platform]
 Express --> Pool[tenant-pool]
 Pool --> Worker[worker-context theo slug]
 Default --> Root[(SQLite gốc)]
 Worker --> Routes[access và routes]
 Routes --> Service[services và AI]
 Service --> Shop[(SQLite shop)]
 Service --> Files[uploads]
 Service -. hợp đồng .-> Drivers[integrations]
```

### Danh bạ thành phần F

Mỗi dòng ghép tên mô-đun với trách nhiệm của tầng và khai báo có tên tìm qua cây cú pháp. Dấu ba chấm chỉ tham số phân rã hoặc chưa diễn giải. Số sau tên là dòng khai báo. Phụ thuộc là import tĩnh trực tiếp, cột dữ liệu ghi tên bảng khớp chuỗi SQL hoặc hàm truy cập nhận diện được. Tên trùng cần kiểm lại ngữ cảnh. Kết hợp bảng A ở ch.04–06 để biết hành vi. Ước lượng ảnh hưởng theo tầng, chưa truy vết đầy đủ callback vô danh, import động, kiểu trả về suy diễn, mã sinh hay từng nhánh nội hàm.

<details><summary>F · 232 tệp theo đường dẫn, khai báo và luồng</summary>

| Đường dẫn | Dòng | Thành phần / hàm(dữ liệu vào) và dòng | Vai trò và đầu ra theo tầng | Phụ thuộc | Bảng hoặc điểm gọi | Phụ thuộc F và xử lý |
| --- | --- | --- | --- | --- | --- | --- |
| START.cmd | 7 | START | Tham số/môi trường → thao tác quản trị | — | — | Theo công cụ, cách ly đường dẫn |
| android/app/src/main/java/com/atelier/fashionshop/MainActivity.java | 3 | MainActivity | Cấu hình/sự kiện → vòng đời ứng dụng | — | — | Kiểm URL và build |
| capacitor.config.ts | 18 | capacitor | Cấu hình/sự kiện → vòng đời ứng dụng | @capacitor/cli ./scripts/native-url.mjs | — | Kiểm URL và build |
| index.html | 1 | index | Tài nguyên → hiển thị | — | — | Thấp, giữ |
| ios/App/App/AppDelegate.swift | 35 | AppDelegate | Cấu hình/sự kiện → vòng đời ứng dụng | — | — | Kiểm URL và build |
| ios/App/App/SceneDelegate.swift | 18 | SceneDelegate | Cấu hình/sự kiện → vòng đời ứng dụng | — | — | Kiểm URL và build |
| playwright.config.ts | 18 | playwright | Cấu hình/sự kiện → vòng đời ứng dụng | @playwright/test | — | Kiểm URL và build |
| public/offline.html | 102 | offline | Tài nguyên → hiển thị | — | — | Thấp, giữ |
| public/sw.js | 62 | sw | Fetch → cache/offline | — | — | Đổi phiên bản cache |
| scripts/backup-library.mjs | 144 | inventory(root):15 · walk(path):18 · checkDatabase(path):34 · backupShop(source,destination):43 · restoreShop(sourceDirectory,destination):100 | Tham số/môi trường → thao tác quản trị | node:sqlite node:crypto node:fs node:path | — | Theo công cụ, cách ly đường dẫn |
| scripts/backup.mjs | 11 | backup | Tham số/môi trường → thao tác quản trị | node:path node:crypto ./backup-library.mjs | — | Theo công cụ, cách ly đường dẫn |
| scripts/bootstrap-platform-admin.mjs | 64 | bootstrap-platform-admin | Tham số/môi trường → thao tác quản trị | ./interactive-secret.mjs node:sqlite node:fs node:path node:crypto node:readline/promises ../server/services/password-service.mjs zod ../server/runtime/data-lock.mjs | schema_migrations users platform_audit | Theo công cụ, cách ly đường dẫn |
| scripts/cap-sync.mjs | 30 | cap-sync | Tham số/môi trường → thao tác quản trị | node:os node:module node:path | — | Theo công cụ, cách ly đường dẫn |
| scripts/check-design.mjs | 60 | lum(hex):26 | Tham số/môi trường → thao tác quản trị | node:fs node:child_process node:crypto | — | Theo công cụ, cách ly đường dẫn |
| scripts/concurrent-load.mjs | 231 | percentile(values,p):14 · reads(concurrency):31 | Tham số/môi trường → thao tác quản trị | node:assert/strict node:sqlite node:crypto node:fs node:path node:os ../tests/helpers.mjs ../tests/fixtures/management-lists.mjs | products orders ai_usage customer_chat_messages ai_telemetry | Theo công cụ, cách ly đường dẫn |
| scripts/evaluate-ai-live.mjs | 105 | numberArg(name,fallback,max):11 | Tham số/môi trường → thao tác quản trị | node:fs node:perf_hooks ../server/ai/provider.mjs | — | Theo công cụ, cách ly đường dẫn |
| scripts/finalize-pwa.mjs | 51 | walk(dir):10 | Tham số/môi trường → thao tác quản trị | node:crypto node:fs node:path | — | Theo công cụ, cách ly đường dẫn |
| scripts/interactive-secret.mjs | 31 | readSecret(label):1 · onData(data):8 | Tham số/môi trường → thao tác quản trị | — | — | Theo công cụ, cách ly đường dẫn |
| scripts/migrate-demo-images.mjs | 132 | planDemoImages(db):7 · applyDemoImages(db):51 | Tham số/môi trường → thao tác quản trị | node:sqlite node:path node:crypto node:fs ../server/database/demo-products.mjs ../server/runtime/data-lock.mjs | products inventory_ledger product_media_flags product_images schema_migrations | Theo công cụ, cách ly đường dẫn |
| scripts/migration-library.mjs | 113 | quote(name):7 · encode(value):8 · rows(db,table,columns):12 · tables(db):17 · versions(db):24 · fingerprint(db):31 · verifyMigration(source,target):41 | SQLite → DDL/seed/version | node:sqlite node:fs node:path node:assert/strict ../server/database/migrations.mjs | schema_migrations | Cao, chỉ đọc cấu trúc |
| scripts/native-url.d.mts | 1 | native-url | Tham số/môi trường → thao tác quản trị | — | — | Theo công cụ, cách ly đường dẫn |
| scripts/native-url.mjs | 24 | nativeServerOrigin(value):1 | Tham số/môi trường → thao tác quản trị | — | — | Theo công cụ, cách ly đường dẫn |
| scripts/platform-backup-library.mjs | 192 | hash(file):15 · privateFile(path):18 · safeTenantPath(root,id):23 · backupPlatform(source,destination):32 · restorePlatform(source,destination):108 | Tham số/môi trường → thao tác quản trị | node:sqlite node:fs node:path node:crypto ./backup-library.mjs ../server/runtime/data-lock.mjs | tenant_registry | Theo công cụ, cách ly đường dẫn |
| scripts/platform-backup.mjs | 13 | platform-backup | Tham số/môi trường → thao tác quản trị | node:path node:crypto ./platform-backup-library.mjs | — | Theo công cụ, cách ly đường dẫn |
| scripts/platform-restore.mjs | 7 | platform-restore | Tham số/môi trường → thao tác quản trị | ./platform-backup-library.mjs | — | Theo công cụ, cách ly đường dẫn |
| scripts/prepare-native.mjs | 20 | prepare-native | Tham số/môi trường → thao tác quản trị | node:child_process ./native-url.mjs | — | Theo công cụ, cách ly đường dẫn |
| scripts/recover-platform-admin.mjs | 69 | recover-platform-admin | Tham số/môi trường → thao tác quản trị | node:sqlite node:readline/promises node:path node:fs zod ../server/services/password-service.mjs ../server/runtime/data-lock.mjs ./interactive-secret.mjs | users account_access sessions password_reset_tokens platform_audit | Theo công cụ, cách ly đường dẫn |
| scripts/render-icons.mjs | 65 | render-icons | Tham số/môi trường → thao tác quản trị | @playwright/test node:fs | — | Theo công cụ, cách ly đường dẫn |
| scripts/restore.mjs | 11 | restore | Tham số/môi trường → thao tác quản trị | ./backup-library.mjs | — | Theo công cụ, cách ly đường dẫn |
| scripts/source-package.mjs | 393 | checkSecrets(data,name,privateValues):112 · cleanName(name):130 · allowedSourcePath(input):131 · crc32(data):180 · inspectPackage(buffer,privateValues):185 · packageSource(root,destination):267 · walk(path):283 | Tham số/môi trường → thao tác quản trị | node:crypto node:zlib node:fs node:path node:url node:util | — | Theo công cụ, cách ly đường dẫn |
| scripts/verify-source-package.py | 91 | verify-source-package | Tham số/môi trường → thao tác quản trị | — | — | Theo công cụ, cách ly đường dẫn |
| scripts/verify-upgrade.mjs | 20 | verify-upgrade | Tham số/môi trường → thao tác quản trị | node:fs node:path node:crypto ./migration-library.mjs | — | Theo công cụ, cách ly đường dẫn |
| server/ai/agent.mjs | 369 | tool(description,schema,execute):18 · runAgent(ctx,…):23 · guard():71 | Context/tool → quyết định hoặc usage | ./platform-quota.mjs node:crypto zod ./config.mjs ./provider.mjs ./input.mjs ./runtime.mjs | customer_chat_sessions ai_usage ai_tool_executions | Cao, thay gateway |
| server/ai/business-tools.mjs | 81 | businessTools(ctx):8 | Context/tool → quyết định hoặc usage | zod ./agent.mjs ../services/analytics-service.mjs ../services/catalog-service.mjs | — | Cao, thay gateway |
| server/ai/config.mjs | 69 | num(key,fallback,min,max):18 · aiConfig(ctx):20 · aiConfigured():47 · audit(ctx,actor,action,target,result,channel):52 | Context/tool → quyết định hoặc usage | zod | ai_settings ai_audit_logs | Cao, thay gateway |
| server/ai/conversation-state.mjs | 45 | key(id):2 · readConversationState(ctx,id,actor):3 · writeConversationState(ctx,id,actor,state):13 · removeConversationState(ctx,id):28 · pruneConversationState(ctx):35 | Context/tool → quyết định hoặc usage | — | ai_settings customer_chat_sessions | Cao, thay gateway |
| server/ai/event-stream.mjs | 18 | openEventStream(res):2 · cleanup():15 | Context/tool → quyết định hoặc usage | — | — | Cao, thay gateway |
| server/ai/input.mjs | 422 | normalizeInput(value):2 · foldText(value):11 · moneyMatches(text):19 · privacyText(value):53 · normalizePhoneVN(value):90 · wantsHuman(folded,keywords):97 · choice(text,pattern,accept):130 · analyzeInput(value,…):159 · result(route,reply,error):168 · canonical(key,value):354 | Context/tool → quyết định hoặc usage | — | — | Cao, thay gateway |
| server/ai/order-tools.mjs | 62 | orderTools(ctx,c,actor):6 · check():8 · change(a):16 | Context/tool → quyết định hoặc usage | zod ./agent.mjs ../services/checkout-service.mjs ../services/sales-order-service.mjs ./config.mjs | customer_chat_sessions | Cao, thay gateway |
| server/ai/platform-quota.mjs | 170 | aiBudgetDay(value):2 · platformQuotaService(path,shopId,source,fail):6 · get(q,v):9 · run(q,v):10 · tx(fn):11 · importShop(id,local):27 · key(id):50 · reserve(id,day,amount):51 · settle(id,input,output,status):81 · summary(day):104 · shopActive():126 · release(id):135 · state():141 · save(dailyLimit,revision,actor):149 · close():168 | Context/tool → quyết định hoặc usage | node:sqlite | ai_usage platform_ai_reservations platform_ai_budget platform_shop tenant_registry platform_audit | Cao, thay gateway |
| server/ai/provider.mjs | 194 | providerDescriptor():5 · client():45 · class OpenAIProvider:51 · turn(…):55 · chatMessages(input,instructions):92 · class ChatCompletionsProvider:124 · turn(…):128 · createProvider():183 | Context/tool → quyết định hoặc usage | openai node:crypto | — | Cao, thay gateway |
| server/ai/runtime.mjs | 280 | state(ctx):3 · number(name,fallback,max):8 · errorInfo(error,signal):19 · retryDelay(error,attempt):96 · retryLimit():107 · delay(ms,signal):108 · cancel():111 · abortableTask(task,signal):122 · cancel():125 · abortableEvents(iterable,signal):136 · cancel():142 · circuitCheck(ctx,provider):167 · circuitResult(ctx,provider,error):175 · recordTelemetry(ctx,data):201 · telemetrySummary(ctx):239 · percentile(values,p):251 | Context/tool → quyết định hoặc usage | node:crypto | ai_telemetry | Cao, thay gateway |
| server/ai/sales-tools.mjs | 68 | salesTools(ctx,conversation,actor):6 | Context/tool → quyết định hoặc usage | zod ./agent.mjs ../services/catalog-service.mjs ./config.mjs ../services/operations-service.mjs | customer_chat_sessions | Cao, thay gateway |
| server/database/channel-binding-migration.mjs | 7 | channel-binding-migration | SQLite → DDL/seed/version | — | tenant_channel_bindings | Cao, chỉ đọc cấu trúc |
| server/database/demo-products.mjs | 50 | demo-products | SQLite → DDL/seed/version | — | — | Cao, chỉ đọc cấu trúc |
| server/database/direct-marketing-migration.mjs | 25 | direct-marketing-migration | SQLite → DDL/seed/version | — | marketing_identities marketing_identity_challenges marketing_channel_state marketing_channel_events marketing_dispatches marketing_deliveries marketing_delivery_events marketing_unsubscribe_tokens marketing_delivery_reviews | Cao, chỉ đọc cấu trúc |
| server/database/facebook-migration.mjs | 12 | facebook-migration | SQLite → DDL/seed/version | — | marketing_jobs marketing_job_assets marketing_post_metrics | Cao, chỉ đọc cấu trúc |
| server/database/initialize.mjs | 19 | initializeDatabase(dbPath):5 | SQLite → DDL/seed/version | node:sqlite node:fs node:path ./migrations.mjs | users sessions settings products orders conversations messages | Cao, chỉ đọc cấu trúc |
| server/database/integration-migration.mjs | 28 | integration-migration | SQLite → DDL/seed/version | — | marketing_messages channel_events sandbox_payments sandbox_refunds sandbox_shipments sandbox_shipment_events marketing_campaigns marketing_jobs marketing_job_events marketing_consent_events | Cao, chỉ đọc cấu trúc |
| server/database/media-migration.mjs | 6 | media-migration | SQLite → DDL/seed/version | — | media_assets product_images product_media_flags | Cao, chỉ đọc cấu trúc |
| server/database/migrations.mjs | 164 | migrate(db):13 | SQLite → DDL/seed/version | ./operations-migration.mjs ./integration-migration.mjs ./facebook-migration.mjs ./direct-marketing-migration.mjs ./platform-migration.mjs ./tenancy-migration.mjs ./channel-binding-migration.mjs ./media-migration.mjs ./recovery-migration.mjs ./platform-ai-migration.mjs | schema_migrations ai_settings customer_chat_sessions customer_chat_messages ai_audit_logs ai_tool_executions ai_usage order_drafts order_metadata conversation_assignments marketing_messages channel_events channel_outbound shipments shipment_events orders checkout_quotes inventory_ledger products order_returns ai_telemetry | Cao, chỉ đọc cấu trúc |
| server/database/operations-migration.mjs | 11 | operations-migration | SQLite → DDL/seed/version | — | suppliers purchase_receipts product_costs product_knowledge shop_knowledge order_financials | Cao, chỉ đọc cấu trúc |
| server/database/platform-ai-migration.mjs | 8 | platform-ai-migration | SQLite → DDL/seed/version | — | platform_ai_providers platform_ai_provider_versions platform_ai_budget platform_ai_reservations ai_usage | Cao, chỉ đọc cấu trúc |
| server/database/platform-migration.mjs | 8 | platform-migration | SQLite → DDL/seed/version | — | platform_shop account_access platform_audit ai_config_versions | Cao, chỉ đọc cấu trúc |
| server/database/recovery-migration.mjs | 6 | recovery-migration | SQLite → DDL/seed/version | — | password_recovery_requests password_reset_tokens | Cao, chỉ đọc cấu trúc |
| server/database/tenancy-migration.mjs | 9 | tenancy-migration | SQLite → DDL/seed/version | — | tenant_registry platform_knowledge_approvals | Cao, chỉ đọc cấu trúc |
| server/index.mjs | 330 | abortStreams():24 · all(sql,args):68 · get(sql,args):69 · run(sql,args):70 · tx(fn):71 · fail(status,message):82 · product(p):83 · order(o):84 · products():90 · orders():92 · now():94 · safeUser(u):95 · abortUserStreams(userId):219 · shopActive():229 · shutdown():306 | Host/path/phiên → shop và quyền | ./middleware/access.mjs ./routes/catalog-routes.mjs ./routes/checkout-routes.mjs ./routes/shop-management-routes.mjs ./services/provider-settings-service.mjs ./routes/platform-ai-routes.mjs ./ai/platform-quota.mjs ./routes/auth-routes.mjs ./database/demo-products.mjs ./services/media-service.mjs ./routes/media-routes.mjs ./routes/knowledge-routes.mjs ./services/password-service.mjs ./routes/platform-routes.mjs ./routes/sales-routes.mjs ./routes/owner-chat.mjs ./routes/marketing-routes.mjs ./routes/channel-routes.mjs ./routes/shipping-routes.mjs express ./database/initialize.mjs node:crypto node:fs node:path zod ./routes/ai-control-routes.mjs ./routes/operations-routes.mjs ./routes/list-routes.mjs ./routes/sandbox-routes.mjs ./services/tenant-service.mjs ./runtime/tenant-pool.mjs ./routes/tenant-routes.mjs ./runtime/worker-context.mjs node:worker_threads ./runtime/data-lock.mjs | products orders settings product_media_flags inventory_ledger users tenant_registry customer_chat_sessions | Cao, giữ ranh giới |
| server/integrations/channels.mjs | 254 | eq(a,b):4 · error(status,message):9 · fresh(value,maxAge):11 · channelAdapters(env,transport):18 · metaReady():19 · zaloReady():26 · send(url,headers,body,signal):33 · sendReady():48 · challenge(query):54 · receive(raw,headers):64 · send(externalId,text,occurred,signal):125 · sendReady():143 · receive(raw,headers):149 · send(externalId,text,occurred,signal):222 · check(adapter,externalId,scope,occurred):238 | Hợp đồng provider → thông điệp/trạng thái | node:crypto zod | — | Cao, cô lập mô phỏng |
| server/integrations/direct-marketing.mjs | 266 | directError(code,…):19 · class EmailMarketingProvider:32 · ready():33 · scope():36 · status():39 · verify():46 · send():49 · sendVerification():52 · class DirectChannelProvider:56 · scope():67 · configured():72 · ready():82 · status():101 · zaloRequest(path,…):109 · verify(…):152 · validate(snapshot):178 · send(…):191 · directProviders(options):262 | Hợp đồng provider → thông điệp/trạng thái | ./facebook-page.mjs | — | Cao, cô lập mô phỏng |
| server/integrations/facebook-page.mjs | 427 | facebookError(code,…):24 · facebookMessage(content,promotionText):40 · count(v):42 · facebookPermalink(value):43 · class FacebookPagePublisher:63 · credentialsReady():76 · destination():83 · ready():86 · fingerprint():94 · status():106 · assertConfigured():125 · proof():128 · request(path,…):133 · verify(…):228 · publish(…):304 · check():322 · readPost(id,…):384 · metrics(id,…):410 | Hợp đồng provider → thông điệp/trạng thái | node:crypto zod | — | Cao, cô lập mô phỏng |
| server/integrations/ghn.mjs | 140 | class GHNSandboxProvider:28 · requireReady():40 · request(path,body,method):48 · quote(parcel):69 · createLabel(…):80 · track(trackingCode):99 · verifyWebhook(body,headers):117 | Hợp đồng provider → thông điệp/trạng thái | zod ./shipping.mjs ./provider-utils.mjs | — | Cao, cô lập mô phỏng |
| server/integrations/marketing.mjs | 23 | class MarketingPublisher:5 · ready():6 · publish():9 · marketingPublishers(options):15 | Hợp đồng provider → thông điệp/trạng thái | ./facebook-page.mjs | — | Cao, cô lập mô phỏng |
| server/integrations/payment.mjs | 16 | class PaymentProvider:2 · createIntent():7 · verifyCallback():10 · refund():13 | Hợp đồng provider → thông điệp/trạng thái | ./provider-utils.mjs | — | Cao, cô lập mô phỏng |
| server/integrations/provider-utils.mjs | 29 | providerError(status,message,code):2 · secureEqual(a,b):4 · providerJson(transport,url,init):9 | Hợp đồng provider → thông điệp/trạng thái | node:crypto | — | Cao, cô lập mô phỏng |
| server/integrations/shipping.mjs | 27 | class ShippingProvider:3 · createLabel():8 · track():16 · verifyWebhook():21 | Hợp đồng provider → thông điệp/trạng thái | — | — | Cao, cô lập mô phỏng |
| server/integrations/vnpay.mjs | 214 | encode(v):7 · vnpCanonical(p):14 · reference(id):19 · uuid(ref):20 · vnpDate(date):22 · class VNPaySandboxProvider:27 · ready():39 · hash(data):47 · createIntent(…):52 · verifyCallback(query):88 · refund(…):133 | Hợp đồng provider → thông điệp/trạng thái | node:crypto ../runtime/worker-context.mjs node:net zod ./payment.mjs ./provider-utils.mjs | — | Cao, cô lập mô phỏng |
| server/middleware/access.mjs | 166 | mountRequestSecurity(app,…):9 · verify(req,res,buf):20 · createAccessMiddleware(…):126 · logged(req,res,next):127 · owner(req,res,next):129 · staff(roles):136 · rate(key,limit):146 · dispose():165 | Host/path/phiên → shop và quyền | express node:crypto ../runtime/worker-context.mjs | users sessions account_access platform_shop | Cao, giữ ranh giới |
| server/routes/ai-control-routes.mjs | 286 | mountControlRoutes(app,ctx):20 · prune():262 | HTTP → guard → handler → đáp ứng | ../ai/platform-quota.mjs ../runtime/worker-context.mjs ./marketing-routes.mjs node:crypto zod ../ai/config.mjs ../services/analytics-service.mjs ./sales-routes.mjs ./owner-chat.mjs ../ai/runtime.mjs ../ai/conversation-state.mjs | ai_usage customer_chat_sessions order_metadata ai_audit_logs ai_tool_executions ai_config_versions ai_settings users customer_chat_messages conversation_assignments orders order_drafts | Cao, chặn ghi theo A |
| server/routes/auth-routes.mjs | 181 | mountAuthRoutes(app,ctx):12 · session(res,user):14 | HTTP → guard → handler → đáp ứng | node:crypto zod ../runtime/worker-context.mjs ../services/password-service.mjs ../ai/config.mjs ../services/recovery-service.mjs | sessions users settings account_access password_reset_tokens | Cao, chặn ghi theo A |
| server/routes/catalog-routes.mjs | 180 | mountCatalogRoutes(app,ctx,media):5 | HTTP → guard → handler → đáp ứng | node:crypto zod ../ai/config.mjs ../services/inventory-service.mjs | products inventory_ledger | Cao, chặn ghi theo A |
| server/routes/channel-routes.mjs | 431 | mountChannelRoutes(app,ctx,…):14 · enabled(channel):19 · interaction(id):22 · ready(c):30 · recover():206 · drain():217 · finish(status):242 · onEvent():316 · dispose():425 | HTTP → guard → handler → đáp ứng | node:crypto ../runtime/worker-context.mjs zod ../integrations/channels.mjs ../ai/config.mjs ../ai/agent.mjs ../ai/sales-tools.mjs ./sales-routes.mjs ../ai/input.mjs ../ai/conversation-state.mjs | channel_events channel_outbound customer_chat_messages customer_chat_sessions | Cao, chặn ghi theo A |
| server/routes/checkout-routes.mjs | 68 | mountCheckoutRoutes(app,ctx):4 | HTTP → guard → handler → đáp ứng | ../services/checkout-service.mjs ../services/order-lifecycle-service.mjs ./sales-routes.mjs | orders order_metadata shipments | Cao, chặn ghi theo A |
| server/routes/direct-marketing-routes.mjs | 122 | mountDirectMarketingRoutes(app,ctx,…):8 · dispose():117 | HTTP → guard → handler → đáp ứng | zod ../integrations/direct-marketing.mjs ../services/marketing-identity-service.mjs ../services/direct-marketing-service.mjs | — | Cao, chặn ghi theo A |
| server/routes/knowledge-routes.mjs | 41 | mountKnowledgeRoutes(app,ctx):3 · read():4 | HTTP → guard → handler → đáp ứng | zod ../services/operations-service.mjs | product_knowledge shop_knowledge products | Cao, chặn ghi theo A |
| server/routes/list-routes.mjs | 33 | mountListRoutes(app,ctx):4 | HTTP → guard → handler → đáp ứng | ../services/list-service.mjs ../services/csv.mjs | orders | Cao, chặn ghi theo A |
| server/routes/marketing-planning-route.mjs | 79 | mountMarketingPlanningRoute(app,ctx,controllers):6 · onEvent(event,data):57 | HTTP → guard → handler → đáp ứng | zod ../ai/config.mjs ../ai/agent.mjs ../ai/runtime.mjs ./sales-routes.mjs | marketing_jobs | Cao, chặn ghi theo A |
| server/routes/marketing-routes.mjs | 286 | mountMarketingRoutes(app,ctx):36 · readMedia(url):40 · insert(d,userId):52 · onEvent(event,data):242 · dispose():280 | HTTP → guard → handler → đáp ứng | node:crypto zod ../ai/config.mjs ../ai/agent.mjs ../services/catalog-service.mjs ./sales-routes.mjs ../ai/input.mjs ../ai/runtime.mjs ../services/marketing-schedule-service.mjs ./marketing-schedule-routes.mjs ./marketing-planning-route.mjs ../integrations/marketing.mjs ../services/marketing-media.mjs node:path ./direct-marketing-routes.mjs | marketing_messages marketing_jobs marketing_dispatches | Cao, chặn ghi theo A |
| server/routes/marketing-schedule-routes.mjs | 216 | mountMarketingScheduleRoutes(app,ctx,schedule):7 · remote(fn):8 | HTTP → guard → handler → đáp ứng | node:crypto zod ../services/marketing-schedule-service.mjs ../ai/config.mjs | marketing_campaigns marketing_jobs marketing_deliveries marketing_dispatches marketing_job_events marketing_consent_events | Cao, chặn ghi theo A |
| server/routes/media-routes.mjs | 63 | mountMediaRoutes(app,ctx,media,uploads):4 · setHeaders(res):56 | HTTP → guard → handler → đáp ứng | express node:crypto ../runtime/worker-context.mjs | users sessions account_access products | Cao, chặn ghi theo A |
| server/routes/operations-routes.mjs | 155 | mountOperationsRoutes(app,ctx):4 · paging(q):8 | HTTP → guard → handler → đáp ứng | zod ../services/operations-service.mjs ../ai/config.mjs | users password_reset_tokens suppliers purchase_receipts inventory_ledger order_financials ai_audit_logs | Cao, chặn ghi theo A |
| server/routes/owner-chat.mjs | 193 | mountOwnerChat(app,ctx):10 · send(event,data):107 · onEvent(event,data):144 | HTTP → guard → handler → đáp ứng | node:crypto zod ../ai/agent.mjs ../ai/business-tools.mjs ../ai/config.mjs ../ai/input.mjs ../ai/runtime.mjs ../ai/event-stream.mjs | conversations messages | Cao, chặn ghi theo A |
| server/routes/platform-ai-routes.mjs | 67 | mountPlatformAIRoutes(app,ctx,abortStreams):5 · idFor(req):8 · view(id):13 | HTTP → guard → handler → đáp ứng | zod ./platform-routes.mjs ../services/tenant-service.mjs ../runtime/tenant-pool.mjs | — | Cao, chặn ghi theo A |
| server/routes/platform-routes.mjs | 157 | platformOnly(req,res,next):6 · mountPlatformRoutes(app,ctx,abortStreams):14 | HTTP → guard → handler → đáp ứng | zod ../services/platform-account-service.mjs ../services/tenant-service.mjs ../services/password-service.mjs ../services/recovery-service.mjs | password_recovery_requests users account_access platform_audit | Cao, chặn ghi theo A |
| server/routes/sales-routes.mjs | 488 | salesIdentity(req,res):24 · ownedConversation(ctx,req,id):43 · newConversation(ctx,req):58 · mountSalesRoutes(app,ctx):72 · saveRequest(status):203 · replay(event,data):258 · send(event,data):355 · onEvent(event,data):434 | HTTP → guard → handler → đáp ứng | ../runtime/worker-context.mjs node:crypto zod ../ai/config.mjs ../ai/agent.mjs ../ai/sales-tools.mjs ../ai/order-tools.mjs ../services/sales-order-service.mjs ../services/catalog-service.mjs ../ai/input.mjs ../ai/conversation-state.mjs ../ai/runtime.mjs ../ai/event-stream.mjs | customer_chat_sessions customer_chat_messages ai_settings ai_usage | Cao, chặn ghi theo A |
| server/routes/sandbox-routes.mjs | 72 | mountSandboxRoutes(app,ctx,providers):3 | HTTP → guard → handler → đáp ứng | ../services/sandbox-service.mjs ../integrations/ghn.mjs | sandbox_payments sandbox_refunds sandbox_shipments | Cao, chặn ghi theo A |
| server/routes/shipping-routes.mjs | 78 | mountShippingRoutes(app,ctx):4 | HTTP → guard → handler → đáp ứng | zod ../services/shipping-service.mjs ../services/order-lifecycle-service.mjs | orders order_metadata | Cao, chặn ghi theo A |
| server/routes/shop-management-routes.mjs | 80 | mountShopManagementRoutes(app,ctx):3 | HTTP → guard → handler → đáp ứng | zod ../services/order-lifecycle-service.mjs | settings conversations messages | Cao, chặn ghi theo A |
| server/routes/tenant-routes.mjs | 159 | mountTenantGateway(app,tenants,pool):5 · mountTenantRoutes(app,ctx,tenants,pool,abortStreams):38 | HTTP → guard → handler → đáp ứng | zod ./platform-routes.mjs ../services/tenant-service.mjs | tenant_registry | Cao, chặn ghi theo A |
| server/runtime/data-lock.mjs | 47 | assertServerStopped(dbPath):9 · acquireDataLock(dbPath):32 | Host/path/phiên → shop và quyền | node:fs node:path | — | Cao, giữ ranh giới |
| server/runtime/tenant-pool.mjs | 244 | tenantEnvironment(path,source):33 · tenantPool(tenants,providerSettings):59 · ensure(id,…):62 · stop(id):130 · proxy(req,res,id,path,…):146 · disconnected():224 · dispose():234 · stopAll():243 | Host/path/phiên → shop và quyền | node:worker_threads node:crypto node:fs node:path node:util node:http | — | Cao, giữ ranh giới |
| server/runtime/worker-context.mjs | 21 | readCookie(req,name):10 · workerCapability(req,res,next):17 | Host/path/phiên → shop và quyền | node:worker_threads | — | Cao, giữ ranh giới |
| server/services/analytics-service.mjs | 155 | analyticsService(ctx):13 · period(args):14 · summary(args):32 · inventory():97 · crm():113 · compare(a):140 | DTO và trạng thái → kết quả miền | zod | orders users | Cao, đối chiếu trước rút |
| server/services/catalog-service.mjs | 107 | fold(s):14 · searchText(value):20 · oneEdit(a,b):28 · matchRank(product,query):47 · catalogService(ctx):61 · card(p):62 · search(args):66 · detail(id):90 · categories():98 | DTO và trạng thái → kết quả miền | zod | products | Cao, đối chiếu trước rút |
| server/services/checkout-service.mjs | 303 | digest(value):50 · checkoutService(ctx):54 · feePolicy():55 · quote(raw):83 · issue(raw,actor):135 · review(message):159 · create(raw,userId,…):162 · work():186 · lookup(actor,idempotencyKey):292 | DTO và trạng thái → kết quả miền | zod node:crypto ./inventory-service.mjs ../ai/input.mjs | settings products checkout_quotes orders order_metadata | Cao, đối chiếu trước rút |
| server/services/csv.mjs | 30 | csvCell(value):1 · orderCSV(rows):12 | DTO và trạng thái → kết quả miền | — | — | Cao, đối chiếu trước rút |
| server/services/direct-marketing-service.mjs | 708 | limits(n,fallback,max):13 · directMarketingService(ctx,…):17 · ready(channel):27 · dispatch(id):36 · log(id,status,code):38 · update(id,status,code):46 · row(id):56 · eligible(i,…):61 · approval(d):100 · summarize(id):124 · invalidate(message):150 · closeUnknown(actor,id,input):175 · campaignChanged(id,status):210 · channels():230 · verify(channel,options):238 · recipients(channel):242 · list():258 · detail(id):263 · schedule(actor,input):278 · approve(actor,id,input):385 · control(actor,id,input):449 · drain():486 · guard():583 · dispose():703 | DTO và trạng thái → kết quả miền | node:crypto zod ../integrations/direct-marketing.mjs ./marketing-identity-service.mjs ../ai/config.mjs | marketing_dispatches marketing_delivery_events marketing_deliveries marketing_identities users marketing_channel_state marketing_messages marketing_campaigns marketing_delivery_reviews | Cao, đối chiếu trước rút |
| server/services/inventory-service.mjs | 91 | inventoryKey(…):1 · inventoryService(ctx):4 · change(…):5 | DTO và trạng thái → kết quả miền | — | inventory_ledger products | Cao, đối chiếu trước rút |
| server/services/list-service.mjs | 131 | listService(ctx):35 · readPage(query,from,where,params,select,sort,map):37 · productFilter(query):62 · products(input):80 · inventory(input):93 · orders(input):108 | DTO và trạng thái → kết quả miền | zod ../ai/input.mjs | — | Cao, đối chiếu trước rút |
| server/services/marketing-identity-service.mjs | 338 | hash(v):9 · publicMarketingOrigin(env):12 · marketingIdentityService(ctx,…):27 · scope(channel):31 · consent(user,channel):32 · withdraw(i,source,evidence):38 · bind(c,externalId,event):48 · list(user):92 · challenge(user,input):109 · verifyEmail(input):189 · unlink(user,id):209 · capture(channel,e):227 · unsubscribeUrl(identity,deliveryKey):305 · unsubscribe(input):324 | DTO và trạng thái → kết quả miền | node:crypto ../runtime/worker-context.mjs zod ../integrations/direct-marketing.mjs ../ai/config.mjs | marketing_consent_events marketing_identities marketing_identity_challenges users marketing_channel_events marketing_channel_state marketing_unsubscribe_tokens | Cao, đối chiếu trước rút |
| server/services/marketing-media.mjs | 36 | readMarketingMedia(url,uploads):4 | DTO và trạng thái → kết quả miền | node:fs node:path ../integrations/facebook-page.mjs | — | Cao, đối chiếu trước rút |
| server/services/marketing-schedule-service.mjs | 641 | marketingScheduleService(ctx,…):16 · log(id,status,code):23 · job(id):31 · ready(channel):34 · destination():36 · approvalError(r):37 · approve(actor,r,input):50 · update(id,status,code):114 · recover():124 · channels():134 · list():148 · events(id):152 · schedule(actor,input):159 · control(actor,id,input):226 · invalidateMessage(id):267 · approvePublication(actor,id,input):286 · verifyConnection(…):293 · reconcile(actor,id,input,…):296 · normalize(v):325 · refreshMetrics(actor,id,…):372 · drain():426 · guard():513 · onAsset(position,providerId,pageId):536 · dispose():636 | DTO và trạng thái → kết quả miền | node:crypto zod ../ai/config.mjs ../integrations/marketing.mjs ../integrations/facebook-page.mjs | marketing_job_events marketing_jobs users marketing_messages marketing_campaigns marketing_post_metrics marketing_job_assets | Cao, đối chiếu trước rút |
| server/services/media-service.mjs | 387 | sampleImage(path):21 · mediaService(ctx,uploads):25 · asset(url):27 · thumbnail(url):29 · exists(url):34 · allowedForProduct(url,p):52 · ensureCover(p):66 · images(p):88 · present(p):105 · upload(bytes,type,actor,authorize):120 · saveAlbum(id,body,actor):222 · canRead(req,url):287 · remove(url,actor):328 · quote(s):338 | DTO và trạng thái → kết quả miền | sharp node:crypto node:fs node:path zod ../runtime/worker-context.mjs ../ai/config.mjs | media_assets product_media_flags product_images products orders customer_chat_messages order_metadata | Cao, đối chiếu trước rút |
| server/services/operations-service.mjs | 482 | digest(x):47 · receipt(row):49 · knowledgeService(ctx):51 · read(productId):52 · save(productId,body,actor):73 · operationsService(ctx):130 · addSupplier(body,actor):131 · draftReceipt(body,actor):147 · confirmReceipt(key,body,actor):202 · adjust(body,actor):260 · fee():311 · saveFee(body,actor):319 · financial(key,body,actor):340 · report(from,to):393 | DTO và trạng thái → kết quả miền | node:crypto zod ./inventory-service.mjs ../ai/config.mjs | product_knowledge shop_knowledge products users platform_knowledge_approvals suppliers purchase_receipts product_costs inventory_ledger settings orders order_financials order_returns | Cao, đối chiếu trước rút |
| server/services/order-lifecycle-service.mjs | 277 | orderLifecycleService(ctx):14 · change(id,actor,raw):15 · contradictions():81 · parseReturn(row):86 · list(id):92 · requested(id,actor,raw):100 · receive(id,actor,raw):177 | DTO và trạng thái → kết quả miền | zod node:crypto ./inventory-service.mjs ./checkout-service.mjs ../ai/config.mjs | orders shipments order_returns | Cao, đối chiếu trước rút |
| server/services/password-service.mjs | 17 | hashPassword(password):2 · checkPassword(password,encoded):6 | DTO và trạng thái → kết quả miền | node:crypto | — | Cao, đối chiếu trước rút |
| server/services/platform-account-service.mjs | 95 | platformAccountService(tenants,fail):4 · transaction(db,fn):5 · list(shopId,q):16 · create(d,actor):40 · setStatus(shopId,id,status,actor):64 | DTO và trạng thái → kết quả miền | node:crypto ./password-service.mjs | users account_access sessions password_reset_tokens | Cao, đối chiếu trước rút |
| server/services/provider-settings-service.mjs | 174 | cleanEnv(env):10 · providerSettingsService(ctx):19 · row(id):21 · custom(r):23 · defaultEnv():30 · overrides(id):38 · describe(id,effective):48 · save(id,body,actor):76 · applyDefault():172 | DTO và trạng thái → kết quả miền | node:crypto zod | platform_ai_providers platform_ai_provider_versions | Cao, đối chiếu trước rút |
| server/services/recovery-service.mjs | 120 | digest(token):3 · recoveryService(db,fail):4 · get(q,v):5 · run(q,v):6 · tx(fn):7 · request(email):18 · issue(userId,actor,verification):38 · reset(token,newPassword):82 | DTO và trạng thái → kết quả miền | node:crypto ./password-service.mjs | users password_recovery_requests account_access password_reset_tokens sessions | Cao, đối chiếu trước rút |
| server/services/sales-order-service.mjs | 238 | salesOrderService(ctx):12 · current(id):14 · cart(id):19 · setCart(id,items,…):64 · update(id,line,remove):96 · prepare(c,actor,raw):115 · confirm(c,actor,userId,raw):147 · status(c,userId,id):211 | DTO và trạng thái → kết quả miền | ./shipping-service.mjs node:crypto zod ./checkout-service.mjs ../ai/config.mjs ./inventory-service.mjs | customer_chat_sessions products order_drafts orders | Cao, đối chiếu trước rút |
| server/services/sandbox-service.mjs | 340 | sandboxService(ctx,…):6 · paymentRow(id):13 · status():18 · createIntent(actor,input,ip):24 · callback(query,apply):60 · refund(actor,input,ip):129 · createShipment(actor,input):210 · shipmentCallback(body,headers):283 | DTO và trạng thái → kết quả miền | node:crypto zod ../integrations/ghn.mjs ../integrations/vnpay.mjs ../ai/config.mjs | sandbox_payments sandbox_refunds sandbox_shipments sandbox_shipment_events | Cao, đối chiếu trước rút |
| server/services/shipping-service.mjs | 160 | shippingService(ctx,provider):17 · validOrder(order,old):18 · syncOrder(id,state,completedAt):33 · read(id):46 · change(id,actor,raw):57 · applyVerifiedEvent(raw):106 | DTO và trạng thái → kết quả miền | zod ../ai/config.mjs ../integrations/shipping.mjs | orders shipments shipment_events | Cao, đối chiếu trước rút |
| server/services/tenant-service.mjs | 245 | tenantService(ctx,dbPath):23 · record(id):25 · path(id):39 · withDb(id,fn):59 · audit(actor,action,target,result):74 · summary(id):83 · create(body,actor):98 · setStatus(id,status,actor):158 · finishCreation(id,actor,success):172 · bindChannels(id,env):184 · bySlug(slug):239 · list():241 | DTO và trạng thái → kết quả miền | node:sqlite node:crypto node:fs node:path zod ../database/initialize.mjs ./password-service.mjs | tenant_registry platform_shop settings platform_audit users account_access ai_usage tenant_channel_bindings | Cao, đối chiếu trước rút |
| src/App.tsx | 396 | navForRole(role):67 · Shell():77 · StoreHeader():186 · logout():191 · RouteEffects():268 · App():291 · update():295 | Props/state → UI/sự kiện | ./pages/Shipping react react-router-dom lucide-react @capacitor/app @capacitor/core ./lib ./components ./pages/Store ./pages/Auth ./pages/Account ./pages/PasswordRecovery ./pages/Manage ./pages/Products ./pages/AIUsage ./pages/Platform ./pages/Inbox ./pages/Marketing ./pages/SalesChat ./pages/Chat ./pages/Operations ./pages/MarketingIdentity | api | Qua DTO, thử lại tương tác |
| src/app/AppProvider.tsx | 169 | useApp():25 · AppProvider(…):26 · readCart(key):32 · changed(event):113 · focused():116 · changed(event):136 | Props/state → UI/sự kiện | react ../types ../shop-scope ../shared/api | api | Qua DTO, thử lại tương tác |
| src/components.tsx | 259 | Pagination(…):11 · Button(…):65 · ErrorBox(…):85 · Loading():117 · Empty(…):127 · PageHeading(…):145 · Badge(…):170 · Modal(…):175 · Brand(…):230 · ArrowLink(…):246 | Props/state → UI/sự kiện | react lucide-react react-router-dom ./lib ./usePagedList | — | Giữ, kiểm ngữ cảnh |
| src/features/account/ChangePassword.tsx | 62 | ChangePassword():6 · submit(e):11 | Props/state → UI/sự kiện | react react-router-dom ../../lib ../../components ./PasswordField | api | Qua DTO, thử lại tương tác |
| src/features/account/PasswordField.tsx | 38 | PasswordField(…):2 | Props/state → UI/sự kiện | react | — | Giữ, kiểm ngữ cảnh |
| src/features/customers/Customers.tsx | 78 | Customers():14 | Props/state → UI/sự kiện | react lucide-react ../../lib ../../components ../../types ../orders/Orders | useData | Qua DTO, thử lại tương tác |
| src/features/dashboard/Dashboard.tsx | 175 | Stats(…):21 · Dashboard():62 | Props/state → UI/sự kiện | react-router-dom lucide-react ../../lib ../../components ../../types ../orders/Orders | useData | Qua DTO, thử lại tương tác |
| src/features/knowledge/KnowledgePanel.tsx | 139 | KnowledgePanel(…):10 · save(e):42 | Props/state → UI/sự kiện | react ../../lib ../../components | useData api | Qua DTO, thử lại tương tác |
| src/features/media/AlbumEditor.tsx | 264 | AlbumEditor(…):11 · AlbumForm(…):36 · change(id,patch):55 · move(index,delta):60 · save():67 | Props/state → UI/sự kiện | react ./media.css lucide-react ../../types ../../lib ../../components ../../shop-scope ./product-images ./upload | useData api | Qua DTO, thử lại tương tác |
| src/features/media/ProductGallery.tsx | 79 | ProductGallery(…):7 | Props/state → UI/sự kiện | react ./media.css ../../types ../../shop-scope ./product-images | — | Giữ, kiểm ngữ cảnh |
| src/features/media/media.css | 70 | media | Tài nguyên → hiển thị | — | — | Thấp, giữ |
| src/features/media/product-images.ts | 23 | productImages(product):3 · productPhoto(product,color):18 | Tham số/kiểu → dữ liệu UI | ../../types | — | Giữ, kiểm ngữ cảnh |
| src/features/media/upload.ts | 15 | uploadProductImage(file):2 | Tham số/kiểu → dữ liệu UI | ../../shop-scope | fetch apiPath | Qua DTO, thử lại tương tác |
| src/features/operations/AuditOperations.tsx | 34 | AuditOperations():3 | Props/state → UI/sự kiện | ../../lib ./shared | useData | Qua DTO, thử lại tương tác |
| src/features/operations/FeeOperations.tsx | 57 | FeeOperations():5 · save(e):10 | Props/state → UI/sự kiện | react ../../lib ../../components ./shared | useData api | Qua DTO, thử lại tương tác |
| src/features/operations/FinanceOperations.tsx | 229 | FinanceOperations():16 · FinancialForm(…):127 · local(s):136 · save(e):138 · amount(k):141 · time(k):142 | Props/state → UI/sự kiện | react ../../lib ../../components ../../types ./shared | useData api | Qua DTO, thử lại tương tác |
| src/features/operations/ReturnOperations.tsx | 236 | ReturnOperations():6 · ReturnForm(…):71 · create(e):75 · ReturnReceipt(…):133 · receive(e):145 | Props/state → UI/sự kiện | react ../../lib ../../components ../../types ./shared | useData api | Qua DTO, thử lại tương tác |
| src/features/operations/StaffOperations.tsx | 66 | StaffOperations():5 · save(e):11 | Props/state → UI/sự kiện | react ../../lib ../../components ./shared | useData api | Qua DTO, thử lại tương tác |
| src/features/operations/StockOperations.tsx | 419 | StockOperations():21 · refresh():45 · supplier(e):50 · receipt(e):70 · adjust(e):94 | Props/state → UI/sự kiện | react ../../lib ../../components ../../types ./shared | useData api | Qua DTO, thử lại tương tác |
| src/features/operations/shared.tsx | 70 | today():3 · useAction():5 · run(work,after):13 · Block(…):46 · QueryState(…):60 | Props/state → UI/sự kiện | react ../../components | — | Giữ, kiểm ngữ cảnh |
| src/features/orders/Orders.tsx | 227 | OrderList(…):17 · Orders():47 · update():65 | Props/state → UI/sự kiện | react react-router-dom lucide-react ../../lib ../../components ../../types ../../usePagedList | usePagedList api | Qua DTO, thử lại tương tác |
| src/features/platform/CreateShop.tsx | 95 | CreateShop(…):4 · submit(e):8 | Props/state → UI/sự kiện | react ../../lib ../../components | api | Qua DTO, thử lại tương tác |
| src/features/platform/PasswordSupport.tsx | 163 | PasswordSupport(…):5 · RecoveryRequests(…):100 | Props/state → UI/sự kiện | react ../../lib ../../components ../account/PasswordField | api useData | Qua DTO, thử lại tương tác |
| src/features/platform/ProviderSettings.tsx | 290 | ProviderSettings(…):22 · PlatformBudget():200 | Props/state → UI/sự kiện | react ../../lib ../../components | useData api | Qua DTO, thử lại tương tác |
| src/features/platform/ShopDirectory.tsx | 148 | ShopDirectory(…):18 · toggle(s):42 | Props/state → UI/sự kiện | react ../../lib ../../components | useData api | Qua DTO, thử lại tương tác |
| src/features/reports/Reports.tsx | 113 | Reports():15 · download():19 | Props/state → UI/sự kiện | react react-router-dom lucide-react ../../lib ../../components ../../types ../../shop-scope ../dashboard/Dashboard | useData fetch apiPath | Qua DTO, thử lại tương tác |
| src/features/settings/SettingsPage.tsx | 102 | SettingsPage():7 · save(e):11 | Props/state → UI/sự kiện | react lucide-react ../../lib ../../types ../../components ../account/ChangePassword | api | Qua DTO, thử lại tương tác |
| src/lib.tsx | 4 | lib | Props/state → UI/sự kiện | — | — | Giữ, kiểm ngữ cảnh |
| src/main.tsx | 48 | main | Props/state → UI/sự kiện | ./shop-scope react react-dom/client react-router-dom @fontsource/be-vietnam-pro/vietnamese-400.css @fontsource/be-vietnam-pro/vietnamese-600.css @fontsource/be-vietnam-pro/latin-400.css @fontsource/be-vietnam-pro/latin-600.css @fontsource/noto-sans/vietnamese-400.css @fontsource/noto-sans/vietnamese-600.css @fontsource/noto-sans/latin-400.css @fontsource/noto-sans/latin-600.css ./styles.css ./App ./lib @capacitor/core | — | Giữ, kiểm ngữ cảnh |
| src/pages/AIControl.tsx | 257 | PlatformAIControl(…):41 · save(e):50 | Props/state → UI/sự kiện | react ../lib ../components | useData api | Qua DTO, thử lại tương tác |
| src/pages/AIUsage.tsx | 70 | AIUsage():19 | Props/state → UI/sự kiện | ../lib ../components | useData | Qua DTO, thử lại tương tác |
| src/pages/Account.tsx | 77 | Account():8 · save(e):13 | Props/state → UI/sự kiện | react react-router-dom ../App ../lib ../types ../components ../features/account/ChangePassword | api | Qua DTO, thử lại tương tác |
| src/pages/Auth.tsx | 158 | Auth(…):7 · submit(e):18 | Props/state → UI/sự kiện | react react-router-dom lucide-react ../lib ../types ../components | api | Qua DTO, thử lại tương tác |
| src/pages/Chat.tsx | 370 | Chat():14 · select(cid):42 · send(value):63 | Props/state → UI/sự kiện | ../shop-scope react lucide-react ../lib ../types ../components | useData api fetch apiPath | Qua DTO, thử lại tương tác |
| src/pages/DirectMarketing.tsx | 670 | previewText(value,channel):62 · at(v):109 · DirectMarketing(…):115 · reload():138 · submit(e):148 · open(id):175 · close():188 · control(j,action):193 · CloseUnknown(…):595 | Props/state → UI/sự kiện | react ../lib ../components ./FacebookPublishing | useData api | Qua DTO, thử lại tương tác |
| src/pages/FacebookPublishing.tsx | 307 | publicationReason(code):35 · FacebookConnection(…):37 · verify():51 · PublicationCheckbox(…):130 · PublicationPreview(…):153 · ApprovePublication(…):180 · submit(e):200 · ReconcilePublication(…):241 · submit(e):252 · safeFacebookLink(value):295 | Props/state → UI/sự kiện | ../shop-scope react ../lib ../components | api | Qua DTO, thử lại tương tác |
| src/pages/Inbox.tsx | 349 | Inbox():32 · load(cid):45 · action(action,newStatus):67 · ChannelStatus():309 | Props/state → UI/sự kiện | react react-router-dom ../lib ../components | useData api | Qua DTO, thử lại tương tác |
| src/pages/IntegrationStatus.tsx | 43 | IntegrationStatus():3 | Props/state → UI/sự kiện | ../lib ../components | useData | Qua DTO, thử lại tương tác |
| src/pages/Manage.tsx | 60 | More():16 | Props/state → UI/sự kiện | react react-router-dom lucide-react ../lib ../components ../App | api | Qua DTO, thử lại tương tác |
| src/pages/Marketing.tsx | 534 | Marketing():42 · generate(e):52 · transition(d,status):75 · DraftEditor(…):276 · submit(e):297 | Props/state → UI/sự kiện | ../shop-scope react ../lib ../components ../types ./MarketingCalendar ./DirectMarketing | useData api | Qua DTO, thử lại tương tác |
| src/pages/MarketingCalendar.tsx | 733 | time(v):74 · MarketingCalendar(…):80 · reload():108 · mutate(path,method,body,success):114 · createCampaign(e):134 · showHistory(j):148 · ScheduleEditor(…):615 · submit(e):632 | Props/state → UI/sự kiện | react ../lib ../components ./FacebookPublishing | useData api | Qua DTO, thử lại tương tác |
| src/pages/MarketingConsent.tsx | 94 | MarketingConsent():16 · change(channel,granted):21 | Props/state → UI/sự kiện | react ../lib ../components ./MarketingIdentity | useData api | Qua DTO, thử lại tương tác |
| src/pages/MarketingIdentity.tsx | 219 | MarketingIdentity():17 · link(channel):30 · MarketingTokenAction(…):163 | Props/state → UI/sự kiện | ../shop-scope react ../lib ../components | useData api | Qua DTO, thử lại tương tác |
| src/pages/Operations.tsx | 72 | Operations():12 | Props/state → UI/sự kiện | ../features/knowledge/KnowledgePanel ../features/operations/StaffOperations ../features/operations/StockOperations ../features/operations/FeeOperations ../features/operations/FinanceOperations ../features/operations/ReturnOperations ../features/operations/AuditOperations react ../lib ../components ./operations.css | — | Giữ, kiểm ngữ cảnh |
| src/pages/PasswordRecovery.tsx | 116 | PasswordRecovery(…):6 · submit(e):30 | Props/state → UI/sự kiện | react react-router-dom ../lib ../components ../features/account/PasswordField | api | Qua DTO, thử lại tương tác |
| src/pages/Platform.tsx | 346 | Platform():46 · change(path,body,method):74 | Props/state → UI/sự kiện | ../features/platform/ShopDirectory ../features/platform/ProviderSettings ../features/platform/PasswordSupport ../features/platform/CreateShop ../features/knowledge/KnowledgePanel react react-router-dom ../lib ../components ./AIControl | useData api | Qua DTO, thử lại tương tác |
| src/pages/Products.tsx | 630 | makeVariant():28 · Editor(…):34 · submit(e):53 · change(i,key,value):98 · Products():286 · archive():308 · Inventory():489 · save(e):508 | Props/state → UI/sự kiện | ../features/media/AlbumEditor ../features/media/product-images ../features/media/upload ../shop-scope react lucide-react ../lib ../usePagedList ../types ../components | api usePagedList | Qua DTO, thử lại tương tác |
| src/pages/SalesChat.tsx | 917 | SalesChat():39 · update():47 · SalesProductCard(…):93 · add():104 · SalesPanel(…):179 · draftKey(id):221 · readDraft(id):223 · loadCart(id):235 · list():251 · select(id):256 · ensure():336 · syncCart():357 · handoff():382 · send(value):404 | Props/state → UI/sự kiện | ../features/media/product-images ../shop-scope react react-router-dom lucide-react ../lib ../components ./SalesCheckout ../types | requestAnimationFrame api fetch apiPath | Qua DTO, thử lại tương tác |
| src/pages/SalesCheckout.tsx | 250 | SalesCheckout(…):15 · prepare(e):44 · confirm():87 | Props/state → UI/sự kiện | react react-router-dom ../lib ../components ../types | api | Qua DTO, thử lại tương tác |
| src/pages/Shipping.tsx | 322 | ShipmentTracking(…):34 · Shipping():78 · save(o,values):88 | Props/state → UI/sự kiện | react react-router-dom ../lib ./IntegrationStatus ../components ../types | useData api | Qua DTO, thử lại tương tác |
| src/pages/Store.tsx | 871 | Landing():43 · ProductDetail(…):166 · Store():248 · Cart():431 · quantity(id,delta):483 · submit(e):492 · confirmOrder():520 · MyOrders():811 | Props/state → UI/sự kiện | ../usePagedList ../features/media/ProductGallery ../features/media/product-images ../shop-scope ./Shipping react react-router-dom lucide-react ../App ./MarketingConsent ../lib ../types ../components | usePagedList api useData | Qua DTO, thử lại tương tác |
| src/pages/operations.css | 82 | operations | Tài nguyên → hiển thị | — | — | Thấp, giữ |
| src/shared/api.ts | 53 | class ApiError:2 · api(path,options):13 | Tham số/kiểu → dữ liệu UI | ../shop-scope | fetch apiPath | Qua DTO, thử lại tương tác |
| src/shared/format.ts | 21 | money(v):1 · date(v):5 · validPhone(value):18 | Tham số/kiểu → dữ liệu UI | — | — | Giữ, kiểm ngữ cảnh |
| src/shared/useData.ts | 27 | useData(path):3 | Tham số/kiểu → dữ liệu UI | react ./api | api | Qua DTO, thử lại tương tác |
| src/shop-scope.ts | 19 | baseForPath(path):1 · apiPath(path):5 · mediaPath(path):6 · shopStorageKey(key):8 · scopedStorage(kind):10 · getItem(key):12 · setItem(key,value):13 · removeItem(key):15 | Tham số/kiểu → dữ liệu UI | — | — | Giữ, kiểm ngữ cảnh |
| src/styles.css | 3496 | styles | Tài nguyên → hiển thị | — | — | Thấp, giữ |
| src/types.ts | 94 | types | Tham số/kiểu → dữ liệu UI | — | — | Giữ, kiểm ngữ cảnh |
| src/usePagedList.ts | 111 | usePagedList(endpoint,filters):13 · setFilter(key,value):83 · setPage(value):91 | Tham số/kiểu → dữ liệu UI | react react-router-dom ./lib | request.set request.toString api | Qua DTO, thử lại tương tác |
| tests/account-ui.spec.ts | 123 | account-ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright node:crypto ./browser-platform | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/agent-safety.test.mjs | 405 | context():10 · get(sql,a):18 · all(sql,a):19 · run(sql,a):20 · now():21 · fail(status,message):22 · tx(fn):23 · products():34 · owner():35 · rate():36 · turn():45 · onEvent():74 · turn(…):96 · onEvent():112 · turn():132 · onEvent():156 · receiveReady():226 · sendReady():227 · send(args):229 · get():234 · post():234 · products():285 · receiveReady():347 · sendReady():348 · send():350 · get():356 · post():356 | Fixture và yêu cầu → assertion | ../server/services/catalog-service.mjs node:test node:assert/strict node:sqlite node:crypto zod ../server/database/migrations.mjs ../server/ai/agent.mjs ../server/routes/channel-routes.mjs | users products orders ai_tool_executions ai_usage ai_settings customer_chat_sessions customer_chat_messages channel_events | Giữ test, thay địa chỉ ở cụm riêng |
| tests/ai-input-runtime.test.mjs | 677 | context():22 · get(sql,args):30 · all(sql,args):31 · run(sql,args):32 · now():33 · fail(status,message):34 · tx(fn):35 · agent(ctx,provider,extra):48 · products():160 · turn():189 · turn():228 · turn():238 · turn():247 · turn():265 · turn():315 · turn():358 · turn():403 · create(request):427 · create(request):489 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto node:sqlite zod ../server/ai/input.mjs ../server/ai/agent.mjs ../server/ai/provider.mjs ../server/ai/runtime.mjs ../server/database/migrations.mjs ./helpers.mjs ../server/services/catalog-service.mjs | users products orders ai_usage customer_chat_sessions ai_settings | Giữ test, thay địa chỉ ở cụm riêng |
| tests/ai-lifecycle-http.test.mjs | 208 | body(text,requestId):33 · ask(data):38 · receipt(id):43 · usages():49 · events(text):50 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto node:sqlite ./helpers.mjs | ai_settings ai_usage messages | Giữ test, thay địa chỉ ở cụm riêng |
| tests/ai-lifecycle-ui.spec.ts | 40 | ai-lifecycle-ui | Fixture và yêu cầu → assertion | @playwright/test ./browser-auth | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/ai-lifecycle.test.mjs | 253 | context(t):11 · now():20 · get(sql,args):21 · run(sql,args):22 · fail(status,message):23 · tx(fn):24 · agent(ctx,provider,extra):37 · set():57 · flushHeaders():58 · write(text):59 · turn():83 · turn():137 · turn():183 · turn():204 · turn():220 · turn():242 · onEvent(event):252 | Fixture và yêu cầu → assertion | node:test node:events ../server/ai/event-stream.mjs node:assert/strict node:sqlite zod ../server/database/migrations.mjs ../server/ai/agent.mjs ../server/ai/runtime.mjs | users products orders ai_usage ai_settings | Giữ test, thay địa chỉ ở cụm riêng |
| tests/api.test.mjs | 307 | call(path,method,body,auth):14 · preview(body,auth):30 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:child_process node:fs node:path node:crypto | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/auth-refresh-ui.spec.ts | 52 | auth-refresh-ui | Fixture và yêu cầu → assertion | @playwright/test ./browser-auth | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/automation-ui.spec.ts | 151 | automation-ui | Fixture và yêu cầu → assertion | @playwright/test ./browser-auth @axe-core/playwright | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/browser-auth.ts | 23 | loginOwner(page):8 | Fixture và yêu cầu → assertion | @playwright/test | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/browser-platform.ts | 30 | loginPlatform(page,email):6 | Fixture và yêu cầu → assertion | @playwright/test node:sqlite node:crypto node:path ../server/services/password-service.mjs | users | Giữ test, thay địa chỉ ở cụm riêng |
| tests/browser-setup.ts | 60 | setup():4 | Fixture và yêu cầu → assertion | node:child_process node:fs node:path | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/business.test.mjs | 293 | business | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto ./helpers.mjs | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/commerce-audit.test.mjs | 327 | products():42 · sale(ps):73 · stocks(ps):97 · ask(name,args):243 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto ./helpers.mjs | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/commerce-regressions.test.mjs | 560 | product(stock):48 · preview(p,quantity,auth):67 · confirm(q):84 · stock(p):85 · dispatch(id,delivered):87 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto node:sqlite node:path ./helpers.mjs | orders inventory_ledger shipments | Giữ test, thay địa chỉ ở cụm riêng |
| tests/customer-session-ui.spec.ts | 214 | customer(page,base):12 | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright node:crypto node:fs ./browser-platform | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/direct-marketing-ui.spec.ts | 290 | direct-marketing-ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright ./browser-auth | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/direct-marketing.test.mjs | 608 | env():13 · reply(d,status):33 · harness():34 · scope():46 · ready():52 · status():53 · verify():54 · sendVerification(d):55 · send(d):59 · clock():67 · now():77 · now(v):80 · close():83 · consent(h,user,channel,granted):89 · link(h,user,channel,uid):98 · draft(h,channel,ids):113 · parse(kind,time,oa):228 · clock():347 · clock():409 · transport(url):437 · transport(url,init):535 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto ./integration-context.mjs ../server/services/marketing-identity-service.mjs ../server/services/direct-marketing-service.mjs ../server/integrations/direct-marketing.mjs ../server/integrations/channels.mjs | users marketing_consent_events marketing_identities marketing_messages marketing_campaigns marketing_identity_challenges marketing_deliveries | Giữ test, thay địa chỉ ở cụm riêng |
| tests/facebook-page.test.mjs | 510 | env():15 · token():24 · response(body,status,headers):31 · fixture(options):33 · transport(url,init):38 · input():67 · transport(u):104 · readMedia():115 · onAsset(a):126 · transport(u):168 · readMedia():210 · readMedia():223 · onAsset():233 · guard():236 · seed(ctx):299 · readMedia():326 · transport(u):376 · clock():385 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto node:fs node:os node:path ../server/integrations/facebook-page.mjs ../server/services/marketing-media.mjs ../server/services/marketing-schedule-service.mjs ./integration-context.mjs | marketing_messages marketing_campaigns marketing_job_assets users | Giữ test, thay địa chỉ ở cụm riêng |
| tests/facebook-publishing-ui.spec.ts | 174 | facebook-publishing-ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright ./browser-auth | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/fixtures/ai-provider.mjs | 96 | class FixtureProvider:3 · turn(…):4 | Fixture và yêu cầu → assertion | ../../server/ai/runtime.mjs | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/fixtures/management-lists.mjs | 84 | seedManagementLists(db,…):4 | Fixture và yêu cầu → assertion | node:crypto | products orders | Giữ test, thay địa chỉ ở cụm riêng |
| tests/fixtures/quota-worker.mjs | 21 | fail(status,message):8 | Fixture và yêu cầu → assertion | node:worker_threads node:sqlite ../../server/ai/platform-quota.mjs | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/helpers.mjs | 109 | testServer(port,extra):7 · call(path,method,body,cookie):38 · stop():68 · stopAsync():69 · platformFixture(server):90 | Fixture và yêu cầu → assertion | node:sqlite ../server/services/password-service.mjs node:crypto node:child_process node:fs node:path | users | Giữ test, thay địa chỉ ở cụm riêng |
| tests/integration-context.mjs | 31 | integrationContext():3 · get(s,a):11 · all(s,a):12 · run(s,a):13 · now():14 · fail(status,message):15 · tx(fn):16 · owner():27 · rate():28 · products():29 | Fixture và yêu cầu → assertion | node:sqlite ../server/database/migrations.mjs | users products orders | Giữ test, thay địa chỉ ở cụm riêng |
| tests/integration-management.test.mjs | 374 | input():167 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto ./helpers.mjs | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/integrations.test.mjs | 534 | meta(mid,timestamp):26 · zalo(msg_id):42 · signed(channel,data):50 · json():258 · json():293 · get(sql,a):481 · run(sql,a):482 · tx(fn):483 · now():494 · fail(status,message):495 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto node:sqlite node:path ../server/integrations/channels.mjs ../server/services/shipping-service.mjs ../server/integrations/shipping.mjs ./helpers.mjs | customer_chat_messages channel_events ai_usage orders shipments | Giữ test, thay địa chỉ ở cụm riêng |
| tests/marketing-calendar-ui.spec.ts | 222 | marketing-calendar-ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright ./browser-auth | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/marketing-schedule.test.mjs | 242 | arm(svc,j):6 · seed(ctx,now):8 · destination():68 · ready():69 · publish():70 · destination():109 · ready():110 · publish():111 · clock():117 · clock():134 · destination():153 · ready():154 · publish():155 · clock():161 · destination():191 · ready():192 · publish():193 · ready():225 · publish():226 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto ./integration-context.mjs ../server/services/marketing-schedule-service.mjs | marketing_messages marketing_campaigns marketing_jobs | Giữ test, thay địa chỉ ở cụm riêng |
| tests/media-ui.spec.ts | 114 | media-ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright node:crypto ./browser-auth | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/media.test.mjs | 473 | upload(bytes,type,auth):34 · image(url,auth):42 · album(p,rows,coverId):47 · get(q,v):77 · all(q,v):78 · run(q,v):79 · now():80 · fail(status,message):81 · tx(fn):82 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto node:fs node:path node:sqlite sharp ./helpers.mjs ../server/database/initialize.mjs ../server/services/media-service.mjs ../scripts/migrate-demo-images.mjs ../server/database/demo-products.mjs | media_assets users products inventory_ledger | Giữ test, thay địa chỉ ở cụm riêng |
| tests/migration-preservation.test.mjs | 151 | legacy(db,variants):12 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:sqlite node:fs node:path ../server/database/migrations.mjs ../scripts/migration-library.mjs | users sessions products orders conversations schema_migrations | Giữ test, thay địa chỉ ở cụm riêng |
| tests/native-url.test.mjs | 25 | native-url | Fixture và yêu cầu → assertion | node:test node:assert/strict ../scripts/native-url.mjs | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/operations-ui.spec.ts | 138 | operations-ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright node:fs ./browser-auth | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/operations.test.mjs | 489 | get(sql,a):363 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto node:sqlite node:path ./helpers.mjs | inventory_ledger product_costs | Giữ test, thay địa chỉ ở cụm riêng |
| tests/order-automation.test.mjs | 287 | draft(auth,product,quantity):39 · confirm(x,auth,extra):61 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto ./helpers.mjs | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/pagination-ui.spec.ts | 241 | pagination-ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright node:sqlite node:path node:fs ./fixtures/management-lists.mjs ./browser-auth | orders products | Giữ test, thay địa chỉ ở cụm riêng |
| tests/pagination.test.mjs | 257 | read(path,cookie):46 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:sqlite node:path node:fs ./helpers.mjs ./fixtures/management-lists.mjs | products orders | Giữ test, thay địa chỉ ở cụm riêng |
| tests/platform-ai-ui.spec.ts | 112 | platform-ai-ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright ./browser-platform | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/platform-ai.test.mjs | 358 | call(shop,path,method,body,cookie):69 · fail(status,message):268 · fail(status,message):347 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:worker_threads node:sqlite node:fs node:path node:crypto ./helpers.mjs ../server/ai/platform-quota.mjs ../server/database/initialize.mjs ../server/database/migrations.mjs | users platform_audit platform_ai_provider_versions platform_ai_reservations schema_migrations ai_usage | Giữ test, thay địa chỉ ở cụm riêng |
| tests/platform-ui.spec.ts | 72 | platform-ui | Fixture và yêu cầu → assertion | @playwright/test node:sqlite node:path node:crypto @axe-core/playwright ../server/services/password-service.mjs ./browser-auth | users | Giữ test, thay địa chỉ ở cụm riêng |
| tests/platform.test.mjs | 250 | platform | Fixture và yêu cầu → assertion | node:test node:assert/strict node:path node:sqlite ./helpers.mjs | users ai_config_versions | Giữ test, thay địa chỉ ở cụm riêng |
| tests/pwa-build.test.mjs | 42 | build(worker):20 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:fs node:path node:child_process | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/pwa-ui.spec.ts | 57 | pwa-ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright node:fs | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/recovery.test.mjs | 328 | dbOpen():16 · fail(status,message):227 · post(slug,body):302 · login(slug,password):317 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:sqlite node:crypto node:path ./helpers.mjs ../server/database/initialize.mjs ../server/services/recovery-service.mjs ../server/services/password-service.mjs | password_recovery_requests password_reset_tokens users platform_audit account_access | Giữ test, thay địa chỉ ở cụm riêng |
| tests/release-and-backup.test.mjs | 183 | release-and-backup | Fixture và yêu cầu → assertion | node:test node:assert/strict node:sqlite node:fs node:path ../scripts/source-package.mjs ../scripts/backup-library.mjs | users orders | Giữ test, thay địa chỉ ở cụm riêng |
| tests/sales-ui.spec.ts | 151 | sales-ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/sales.test.mjs | 288 | ask(text):241 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:sqlite node:crypto ./helpers.mjs ../server/database/migrations.mjs | users products orders conversations schema_migrations | Giữ test, thay địa chỉ ở cụm riêng |
| tests/sandbox-providers.test.mjs | 467 | signed(p):23 · success(id,amount):31 · transport():44 · transport(url,init):115 · json():152 · transport(url,init):186 · json():207 · transport():274 · transport(url,init):310 · json():345 · transport(url,init):392 · json():397 · json():405 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto ./integration-context.mjs ../server/services/sandbox-service.mjs ../server/integrations/vnpay.mjs ../server/integrations/ghn.mjs | sandbox_payments orders sandbox_shipments shipments sandbox_refunds | Giữ test, thay địa chỉ ở cụm riêng |
| tests/telemetry-persistence.test.mjs | 158 | context(path):11 · now():19 · tx(fn):20 · owner():128 · rate():129 · staff():130 · all(sql,args):131 · get():135 · read(id):141 · json(value):146 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:sqlite node:fs node:path node:child_process ../server/database/migrations.mjs ../server/ai/runtime.mjs ../server/routes/ai-control-routes.mjs | users products orders ai_telemetry customer_chat_sessions customer_chat_messages ai_settings | Giữ test, thay địa chỉ ở cụm riêng |
| tests/tenancy-dev.test.mjs | 75 | tenancy-dev | Fixture và yêu cầu → assertion | node:test node:assert/strict node:path vite ./helpers.mjs | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/tenancy-runtime.test.mjs | 410 | req(shop,path,method,body,cookie,more):19 · dbPath(shop):26 · register(shop):59 · sent():127 · start(shop,cookie,signal):214 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto node:sqlite node:path node:fs ./helpers.mjs ../scripts/platform-backup-library.mjs ../server/runtime/data-lock.mjs | channel_events channel_outbound customer_chat_sessions tenant_registry | Giữ test, thay địa chỉ ở cụm riêng |
| tests/tenancy-ui.spec.ts | 152 | login(slug):49 | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright node:crypto ./browser-platform | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/tenancy.test.mjs | 530 | call(shop,path,method,body,cookie,extra):12 · create(slug):50 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto node:zlib node:sqlite node:path node:fs ./helpers.mjs ../server/runtime/tenant-pool.mjs | users orders | Giữ test, thay địa chỉ ở cụm riêng |
| tests/test_source_package.py | 63 | test_source_package | Fixture và yêu cầu → assertion | — | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/ui-refinement.spec.ts | 45 | ui-refinement | Fixture và yêu cầu → assertion | @playwright/test ./browser-auth | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/ui.spec.ts | 288 | ui | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright node:fs ./browser-auth | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/upgrade-ui.spec.ts | 284 | seedCart(page,quantity):4 · fillDelivery(page):24 | Fixture và yêu cầu → assertion | @playwright/test @axe-core/playwright | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/vietnamese-chat.test.mjs | 112 | detail():27 · ask(text):29 | Fixture và yêu cầu → assertion | node:test node:assert/strict node:crypto ./helpers.mjs | — | Giữ test, thay địa chỉ ở cụm riêng |
| tests/vietnamese-needs.test.mjs | 84 | vietnamese-needs | Fixture và yêu cầu → assertion | node:test node:assert/strict ../server/ai/input.mjs | — | Giữ test, thay địa chỉ ở cụm riêng |
| vite.config.ts | 16 | vite | Cấu hình/sự kiện → vòng đời ứng dụng | vite @vitejs/plugin-react @tailwindcss/vite | — | Kiểm URL và build |

</details>

<a id="c04"></a>

## Chương 04. Danh sách chức năng Atelier-Fashion

**Cách đọc** — 152 thao tác có mã, phân hệ và vai trò. staff(…) gồm owner và vai trò liệt kê. logged đòi đăng nhập, inboxAccess cho owner và hỗ trợ, returnsStaff cho owner, hỗ trợ và kho, platformOnly tách khỏi owner. Cột giao diện chỉ màn hình có chuỗi đường dẫn hoặc tiền tố liên quan, có thể là liên kết điều hướng, có cả callback máy chủ. Cột DB gồm bảng trực tiếp hoặc nhóm dữ liệu liên quan qua service, không hàm ý ghi vào mọi bảng. Phân loại chức năng kinh doanh kể cả phần chưa có ở [chương 12](#c12). Mức bằng chứng từ B/34, 129 tuyến từng có 2xx trong fixture, 13 chỉ thấy mã khác, 10 chưa quan sát. Các tuyến Sandbox và kênh mô phỏng vẫn là thử nghiệm kể cả khi có 2xx. Chi tiết HTTP ở ch.06.

### S02 · Use case F theo nhóm quyền hiện có

```mermaid
flowchart LR
 Guest[Khách] --> Browse([Tìm mẫu và chọn biến thể])
 Guest --> Quote([Báo giá và đặt COD])
 Guest --> Chat([Tư vấn])
 Buyer[Thành viên] --> Quote
 Buyer --> Own([Đơn của tôi và consent])
 Support[Hỗ trợ] --> Inbox([Nhận chat và xử lý đơn])
 Warehouse[Kho] --> Stock([Xuất nhập và giao nhận])
 Owner[Chủ shop] --> Stock
 Owner --> Inbox
 Owner --> Manage([Giá, chi phí và marketing])
 Admin[Quản trị F] --> Platform([Shop, khóa và provider])
```

| ID | Chức năng ngoài tuyến | Vai trò | Giao diện | API | Module | Dữ liệu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| U01 | Giỏ web | Khách | Cart | A001 lúc báo giá | AppProvider | localStorage | Có mã | src/app/AppProvider.tsx |
| U02 | Hiển thị gallery | Khách | ProductDetail | A129–130 | ProductGallery | album | Có mã UI | src/features/media/ProductGallery.tsx |
| U03 | Ngoại tuyến | Khách | offline | — | sw | cache | Có mã, chưa kiểm offline lần này | public/sw.js |
| U04 | Vỏ Android và iOS | Khách | WebView | dùng web | Capacitor | host | Chưa kiểm thiết bị | capacitor.config.ts |
| U05 | Backup đa shop | Vận hành | CLI | — | platform-backup | DB và media | Có công cụ | scripts/platform-backup.mjs |
| U06 | Gói SaaS như N | Platform | — | — | — | — | Chưa tìm thấy | CF32 |
| U07 | Giao dịch provider thật trọn vòng | Owner | IntegrationStatus | A074–078 | sandbox | sandbox_* | Chưa nghiệm thu | B/33 |

<details><summary>A001–A152 · kiểm kê thao tác theo vai trò</summary>

| ID | Chức năng | Vai trò hoặc chốt truy cập | Giao diện | API | Module và dòng | Database liên quan | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A001 | Báo giá giỏ | actor shop / guest | Store.tsx | POST /api/checkout/quote | server/routes/checkout-routes.mjs:6 | checkout_quotes, orders, inventory_ledger | Đã quan sát 2xx | B/34 A001 |
| A002 | Tra lần đặt theo khóa | actor shop / guest | Store.tsx | GET /api/checkout/requests/:idempotencyKey | server/routes/checkout-routes.mjs:10 | checkout_quotes, orders, inventory_ledger | Đã quan sát 2xx | B/34 A002 |
| A003 | Liệt kê đơn guest | guest cookie | Store.tsx | GET /api/guest/orders | server/routes/checkout-routes.mjs:32 | orders, order_metadata | Đã quan sát 2xx | B/34 A003 |
| A004 | Vận đơn guest | guest cookie | Shipping.tsx | GET /api/guest/orders/:id/shipment | server/routes/checkout-routes.mjs:41 | orders, order_metadata, shipments | Đã quan sát 2xx | B/34 A004 |
| A005 | Tình trạng dịch vụ | kiểm trong handler / công khai | AppProvider.tsx | GET /api/health | server/routes/auth-routes.mjs:40 | users, settings | Đã quan sát 2xx | B/34 A005 |
| A006 | Đăng nhập | kiểm trong handler / công khai | App.tsx, ChangePassword.tsx, CreateShop.tsx, Account.tsx, Auth.tsx, Manage.tsx, PasswordRecovery.tsx, Platform.tsx | POST /api/login | server/routes/auth-routes.mjs:88 | users, sessions, account_access | Đã quan sát 2xx | B/34 A006 |
| A007 | Đăng xuất | kiểm trong handler / công khai | App.tsx, Manage.tsx, Platform.tsx | POST /api/logout | server/routes/auth-routes.mjs:110 | sessions | Đã quan sát 2xx | B/34 A007 |
| A008 | Xem sử dụng AI shop | ctx.owner | AIUsage.tsx | GET /api/manage/ai-control | server/routes/ai-control-routes.mjs:91 | ai_usage | Đã quan sát 2xx | B/34 A008 |
| A009 | Phân tích shop | ctx.owner | Dashboard, Reports | GET /api/manage/analytics | server/routes/ai-control-routes.mjs:253 | orders, order_financials | Đã quan sát 2xx | B/34 A009 |
| A010 | Tra audit | ctx.owner | AuditOperations | GET /api/manage/audit | server/routes/operations-routes.mjs:145 | ai_audit_logs | Đã quan sát 2xx | B/34 A010 |
| A011 | Trạng thái kênh | ctx.owner | Inbox | GET /api/manage/channels | server/routes/channel-routes.mjs:99 | channel_events | Đã quan sát 2xx | B/34 A011 |
| A012 | Chat quản trị | ctx.owner | Chat.tsx | POST /api/manage/chat | server/routes/owner-chat.mjs:11 | conversations, messages | Đã quan sát 2xx | B/34 A012 |
| A013 | Danh sách chat quản trị | owner | Chat.tsx | GET /api/manage/conversations | server/routes/shop-management-routes.mjs:56 | conversations | Đã quan sát 2xx | B/34 A013 |
| A014 | Nội dung chat quản trị | owner | Chat.tsx | GET /api/manage/conversations/:id | server/routes/shop-management-routes.mjs:64 | conversations, messages | Chưa có bằng chứng HTTP 2xx | B/34 A014 |
| A015 | Danh sách khách | owner | Customers | GET /api/manage/customers | server/routes/shop-management-routes.mjs:29 | users, sessions, account_access | Đã quan sát 2xx | B/34 A015 |
| A016 | Báo cáo tài chính | ctx.owner | FinanceOperations | GET /api/manage/financial-report | server/routes/operations-routes.mjs:142 | orders, order_financials | Đã quan sát 2xx | B/34 A016 |
| A017 | Hộp thư | inboxAccess | Inbox.tsx | GET /api/manage/inbox | server/routes/ai-control-routes.mjs:112 | users, customer_chat_messages, customer_chat_sessions, ai_settings | Đã quan sát 2xx | B/34 A017 |
| A018 | Chi tiết hội thoại | inboxAccess | Inbox.tsx | GET /api/manage/inbox/:id | server/routes/ai-control-routes.mjs:131 | customer_chat_sessions, ai_settings, customer_chat_messages, conversation_assignments, orders, order_metadata | Đã quan sát 2xx | B/34 A018 |
| A019 | Xử lý phân công | inboxAccess | Inbox.tsx | PATCH /api/manage/inbox/:id | server/routes/ai-control-routes.mjs:162 | customer_chat_sessions, conversation_assignments | Đã quan sát 2xx | B/34 A019 |
| A020 | Trả lời thủ công | inboxAccess | Inbox.tsx | POST /api/manage/inbox/:id/reply | server/routes/ai-control-routes.mjs:212 | customer_chat_sessions, customer_chat_messages | Đã quan sát 2xx | B/34 A020 |
| A021 | Trạng thái tích hợp | ctx.owner | IntegrationStatus | GET /api/manage/integrations | server/routes/sandbox-routes.mjs:5 | Cấu hình tích hợp | Đã quan sát 2xx | B/34 A021 |
| A022 | Điều chỉnh kho | warehouse | StockOperations.tsx | POST /api/manage/inventory-adjustments | server/routes/operations-routes.mjs:100 | products, inventory_ledger | Đã quan sát 2xx | B/34 A022 |
| A023 | Sổ kho | warehouse | StockOperations.tsx | GET /api/manage/inventory-ledger | server/routes/operations-routes.mjs:103 | inventory_ledger | Đã quan sát 2xx | B/34 A023 |
| A024 | Kho phân trang | ctx.staff("warehouse") | Products / Inventory | GET /api/manage/inventory/page | server/routes/list-routes.mjs:26 | products, inventory_ledger | Đã quan sát 2xx | B/34 A024 |
| A025 | Tri thức shop | ctx.staff("support") | KnowledgePanel | GET /api/manage/knowledge | server/routes/knowledge-routes.mjs:14 | product_knowledge, shop_knowledge | Đã quan sát 2xx | B/34 A025 |
| A026 | Danh sách nội dung | ctx.owner | Marketing.tsx | GET /api/manage/marketing | server/routes/marketing-routes.mjs:78 | marketing_messages | Đã quan sát 2xx | B/34 A026 |
| A027 | Tạo nội dung | ctx.owner | Marketing.tsx | POST /api/manage/marketing | server/routes/marketing-routes.mjs:85 | marketing_messages, marketing_jobs, marketing_campaigns | Đã quan sát 2xx | B/34 A027 |
| A028 | Xóa nội dung | ctx.owner | Marketing.tsx | DELETE /api/manage/marketing/:id | server/routes/marketing-routes.mjs:152 | marketing_messages, marketing_jobs, marketing_dispatches | Đã quan sát 2xx | B/34 A028 |
| A029 | Sửa nội dung | ctx.owner | Marketing.tsx | PATCH /api/manage/marketing/:id | server/routes/marketing-routes.mjs:90 | marketing_messages | Đã quan sát 2xx | B/34 A029 |
| A030 | Xem lịch | ctx.owner | Marketing.tsx, MarketingCalendar.tsx | GET /api/manage/marketing/calendar | server/routes/marketing-schedule-routes.mjs:53 | marketing_messages, marketing_jobs, marketing_campaigns | Đã quan sát 2xx | B/34 A030 |
| A031 | Duyệt công bố | ctx.owner | FacebookPublishing.tsx, Marketing.tsx, MarketingCalendar.tsx | POST /api/manage/marketing/calendar/:id/approve-publication | server/routes/marketing-schedule-routes.mjs:26 | marketing_messages, marketing_jobs, marketing_campaigns | Chưa có bằng chứng HTTP 2xx | B/34 A031 |
| A032 | Điều khiển lịch | ctx.owner | FacebookPublishing.tsx, Marketing.tsx, MarketingCalendar.tsx | POST /api/manage/marketing/calendar/:id/control | server/routes/marketing-schedule-routes.mjs:59 | marketing_messages, marketing_jobs, marketing_campaigns | Đã quan sát 2xx | B/34 A032 |
| A033 | Sự kiện lịch | ctx.owner | FacebookPublishing.tsx, Marketing.tsx, MarketingCalendar.tsx | GET /api/manage/marketing/calendar/:id/events | server/routes/marketing-schedule-routes.mjs:65 | marketing_job_events | Đã quan sát 2xx | B/34 A033 |
| A034 | Chỉ số bài | ctx.owner | FacebookPublishing.tsx, Marketing.tsx, MarketingCalendar.tsx | POST /api/manage/marketing/calendar/:id/metrics | server/routes/marketing-schedule-routes.mjs:42 | marketing_post_metrics | Chưa có bằng chứng HTTP 2xx | B/34 A034 |
| A035 | Đối chiếu bài | ctx.owner | FacebookPublishing.tsx, Marketing.tsx, MarketingCalendar.tsx | POST /api/manage/marketing/calendar/:id/reconcile | server/routes/marketing-schedule-routes.mjs:34 | marketing_jobs | Chưa có bằng chứng HTTP 2xx | B/34 A035 |
| A036 | Liệt kê chiến dịch | ctx.owner | DirectMarketing.tsx, Marketing.tsx, MarketingCalendar.tsx | GET /api/manage/marketing/campaigns | server/routes/marketing-schedule-routes.mjs:68 | marketing_campaigns | Đã quan sát 2xx | B/34 A036 |
| A037 | Tạo chiến dịch | ctx.owner | DirectMarketing.tsx, Marketing.tsx, MarketingCalendar.tsx | POST /api/manage/marketing/campaigns | server/routes/marketing-schedule-routes.mjs:75 | marketing_campaigns | Đã quan sát 2xx | B/34 A037 |
| A038 | Sửa chiến dịch | ctx.owner | Marketing.tsx, MarketingCalendar.tsx | PATCH /api/manage/marketing/campaigns/:id | server/routes/marketing-schedule-routes.mjs:99 | marketing_campaigns, marketing_jobs, marketing_deliveries, marketing_dispatches, marketing_job_events | Đã quan sát 2xx | B/34 A038 |
| A039 | Kênh tiếp thị | ctx.owner | Marketing.tsx, MarketingCalendar.tsx | GET /api/manage/marketing/channels | server/routes/marketing-schedule-routes.mjs:50 | Cấu hình kênh | Đã quan sát 2xx | B/34 A039 |
| A040 | Danh sách gửi trực tiếp | ctx.owner | DirectMarketing.tsx, Marketing.tsx | GET /api/manage/marketing/direct | server/routes/direct-marketing-routes.mjs:87 | marketing_dispatches, marketing_deliveries | Đã quan sát 2xx | B/34 A040 |
| A041 | Lập lượt gửi | ctx.owner | DirectMarketing.tsx, Marketing.tsx | POST /api/manage/marketing/direct | server/routes/direct-marketing-routes.mjs:93 | marketing_dispatches, marketing_deliveries | Chưa có bằng chứng HTTP 2xx | B/34 A041 |
| A042 | Xử lý lần gửi chưa rõ | ctx.owner | DirectMarketing.tsx, Marketing.tsx | POST /api/manage/marketing/direct-deliveries/:id/close-unknown | server/routes/direct-marketing-routes.mjs:17 | marketing_deliveries, marketing_delivery_reviews | Chưa có bằng chứng HTTP 2xx | B/34 A042 |
| A043 | Chi tiết lượt gửi | ctx.owner | DirectMarketing.tsx, Marketing.tsx | GET /api/manage/marketing/direct/:id | server/routes/direct-marketing-routes.mjs:90 | marketing_dispatches, marketing_deliveries | Chưa có bằng chứng HTTP 2xx | B/34 A043 |
| A044 | Duyệt lượt gửi | ctx.owner | DirectMarketing.tsx, Marketing.tsx | POST /api/manage/marketing/direct/:id/approve | server/routes/direct-marketing-routes.mjs:99 | marketing_dispatches, marketing_deliveries | Chưa có bằng chứng HTTP 2xx | B/34 A044 |
| A045 | Điều khiển gửi | ctx.owner | DirectMarketing.tsx, Marketing.tsx | POST /api/manage/marketing/direct/:id/control | server/routes/direct-marketing-routes.mjs:102 | marketing_dispatches, marketing_deliveries | Chưa có bằng chứng HTTP 2xx | B/34 A045 |
| A046 | Danh sách kênh trực tiếp | ctx.owner | DirectMarketing.tsx, Marketing.tsx | GET /api/manage/marketing/direct/channels | server/routes/direct-marketing-routes.mjs:60 | Cấu hình kênh | Đã quan sát 2xx | B/34 A046 |
| A047 | Xác minh kênh | ctx.owner | DirectMarketing.tsx, Marketing.tsx | POST /api/manage/marketing/direct/channels/:channel/verify | server/routes/direct-marketing-routes.mjs:63 | Cấu hình kênh | Chưa có bằng chứng HTTP 2xx | B/34 A047 |
| A048 | Danh sách người nhận | ctx.owner | DirectMarketing.tsx, Marketing.tsx | GET /api/manage/marketing/direct/recipients | server/routes/direct-marketing-routes.mjs:82 | marketing_identities, marketing_consent_events | Đã quan sát 2xx | B/34 A048 |
| A049 | Kiểm tra Facebook | ctx.owner | FacebookPublishing | POST /api/manage/marketing/facebook/verify | server/routes/marketing-schedule-routes.mjs:20 | Cấu hình Page | Chưa có bằng chứng HTTP 2xx | B/34 A049 |
| A050 | Gợi ý nội dung | ctx.owner | Marketing.tsx | POST /api/manage/marketing/generate | server/routes/marketing-routes.mjs:178 | marketing_messages, marketing_jobs, marketing_campaigns | Đã quan sát 2xx | B/34 A050 |
| A051 | Lập lịch | ctx.owner | Marketing.tsx, MarketingCalendar.tsx | POST /api/manage/marketing/schedule | server/routes/marketing-schedule-routes.mjs:56 | marketing_messages, marketing_jobs, marketing_campaigns | Đã quan sát 2xx | B/34 A051 |
| A052 | Đề xuất lịch | ctx.owner | Marketing.tsx, MarketingCalendar.tsx | POST /api/manage/marketing/suggest-schedule | server/routes/marketing-planning-route.mjs:7 | marketing_jobs | Đã quan sát 2xx | B/34 A052 |
| A053 | Gỡ media | ctx.owner | AlbumEditor | DELETE /api/manage/media/:file | server/routes/media-routes.mjs:38 | media_assets, product_images | Đã quan sát 2xx | B/34 A053 |
| A054 | Xem tài chính đơn | ctx.owner | FinanceOperations.tsx | GET /api/manage/order-financials/:id | server/routes/operations-routes.mjs:119 | order_financials | Đã quan sát 2xx | B/34 A054 |
| A055 | Cập nhật tài chính đơn | ctx.owner | FinanceOperations.tsx | PUT /api/manage/order-financials/:id | server/routes/operations-routes.mjs:130 | order_financials | Đã quan sát 2xx | B/34 A055 |
| A056 | So bất nhất đơn | returnsStaff | ReturnOperations | GET /api/manage/order-inconsistencies | server/routes/shipping-routes.mjs:20 | orders, order_metadata | Đã quan sát 2xx | B/34 A056 |
| A057 | Danh sách đơn quản trị | staff("support", "warehouse") | FinanceOperations.tsx, ReturnOperations.tsx | GET /api/manage/orders | server/routes/checkout-routes.mjs:60 | orders, order_metadata | Đã quan sát 2xx | B/34 A057 |
| A058 | Đổi trạng thái đơn | staff("support") | ReturnOperations.tsx, Orders.tsx | PATCH /api/manage/orders/:id | server/routes/checkout-routes.mjs:63 | orders, inventory_ledger | Đã quan sát 2xx | B/34 A058 |
| A059 | Xem trả hàng | returnsStaff | ReturnOperations | GET /api/manage/orders/:id/returns | server/routes/shipping-routes.mjs:9 | order_returns | Đã quan sát 2xx | B/34 A059 |
| A060 | Ghi yêu cầu trả | returnsStaff | ReturnOperations | POST /api/manage/orders/:id/returns | server/routes/shipping-routes.mjs:12 | order_returns | Đã quan sát 2xx | B/34 A060 |
| A061 | Xuất đơn CSV | ctx.owner | ReturnOperations.tsx, Orders.tsx, Reports.tsx | GET /api/manage/orders/export | server/routes/list-routes.mjs:9 | orders | Chưa có bằng chứng HTTP 2xx | B/34 A061 |
| A062 | Đơn theo trang | ctx.staff("support", "warehouse") | ReturnOperations.tsx, Orders.tsx | GET /api/manage/orders/page | server/routes/list-routes.mjs:29 | orders, order_metadata | Đã quan sát 2xx | B/34 A062 |
| A063 | Sản phẩm nội bộ | staff("warehouse") | StockOperations.tsx, Marketing.tsx, Products.tsx | GET /api/manage/products | server/routes/catalog-routes.mjs:10 | products, product_images | Đã quan sát 2xx | B/34 A063 |
| A064 | Tạo sản phẩm | owner | StockOperations.tsx, Marketing.tsx, Products.tsx | POST /api/manage/products | server/routes/catalog-routes.mjs:41 | products, inventory_ledger | Đã quan sát 2xx | B/34 A064 |
| A065 | Sửa sản phẩm | owner | AlbumEditor.tsx, Products.tsx | PUT /api/manage/products/:id | server/routes/catalog-routes.mjs:83 | products, inventory_ledger | Đã quan sát 2xx | B/34 A065 |
| A066 | Đọc album | ctx.owner | AlbumEditor.tsx, Products.tsx | GET /api/manage/products/:id/images | server/routes/media-routes.mjs:30 | products, product_images, media_assets | Đã quan sát 2xx | B/34 A066 |
| A067 | Lưu album | ctx.owner | AlbumEditor.tsx, Products.tsx | PUT /api/manage/products/:id/images | server/routes/media-routes.mjs:35 | media_assets, product_images | Đã quan sát 2xx | B/34 A067 |
| A068 | Chỉnh tồn mẫu | staff("warehouse") | AlbumEditor.tsx, Products.tsx | PATCH /api/manage/products/:id/stock | server/routes/catalog-routes.mjs:144 | products, inventory_ledger | Đã quan sát 2xx | B/34 A068 |
| A069 | Sản phẩm theo trang | ctx.staff("warehouse") | AlbumEditor.tsx, Products.tsx | GET /api/manage/products/page | server/routes/list-routes.mjs:23 | products, product_images | Đã quan sát 2xx | B/34 A069 |
| A070 | Danh sách phiếu nhập | warehouse | StockOperations.tsx | GET /api/manage/purchase-receipts | server/routes/operations-routes.mjs:76 | purchase_receipts, suppliers | Đã quan sát 2xx | B/34 A070 |
| A071 | Lập phiếu nhập | warehouse | StockOperations.tsx | POST /api/manage/purchase-receipts | server/routes/operations-routes.mjs:88 | suppliers, purchase_receipts | Đã quan sát 2xx | B/34 A071 |
| A072 | Xác nhận nhập | warehouse | StockOperations.tsx | POST /api/manage/purchase-receipts/:id/confirm | server/routes/operations-routes.mjs:91 | purchase_receipts, product_costs, inventory_ledger | Đã quan sát 2xx | B/34 A072 |
| A073 | Nhận hàng trả | warehouse | ReturnOperations.tsx | POST /api/manage/returns/:id/receive | server/routes/shipping-routes.mjs:17 | order_returns, inventory_ledger | Đã quan sát 2xx | B/34 A073 |
| A074 | Ước phí GHN thử | ctx.owner | Sandbox / handler | POST /api/manage/sandbox/ghn/fee | server/routes/sandbox-routes.mjs:37 | Tính phí thử | Chưa có bằng chứng HTTP 2xx | B/34 A074 |
| A075 | Tạo vận đơn thử | ctx.owner | Sandbox / handler | POST /api/manage/sandbox/ghn/shipments | server/routes/sandbox-routes.mjs:44 | sandbox_shipments | Chưa có bằng chứng HTTP 2xx | B/34 A075 |
| A076 | Lịch sử Sandbox | ctx.owner | Sandbox / handler | GET /api/manage/sandbox/history | server/routes/sandbox-routes.mjs:8 | sandbox_payments, sandbox_refunds, sandbox_shipments | Đã quan sát 2xx | B/34 A076 |
| A077 | Tạo yêu cầu thanh toán thử | ctx.owner | Sandbox / handler | POST /api/manage/sandbox/vnpay/intents | server/routes/sandbox-routes.mjs:23 | sandbox_payments | Chưa có bằng chứng HTTP 2xx | B/34 A077 |
| A078 | Hoàn thử | ctx.owner | Sandbox / handler | POST /api/manage/sandbox/vnpay/refunds | server/routes/sandbox-routes.mjs:30 | sandbox_payments, sandbox_refunds | Chưa có bằng chứng HTTP 2xx | B/34 A078 |
| A079 | Lưu cấu hình shop | owner | SettingsPage.tsx | PATCH /api/manage/settings | server/routes/shop-management-routes.mjs:49 | settings | Đã quan sát 2xx | B/34 A079 |
| A080 | Danh sách giao hàng | warehouse | Shipping.tsx | GET /api/manage/shipments | server/routes/shipping-routes.mjs:26 | orders, shipments | Đã quan sát 2xx | B/34 A080 |
| A081 | Cập nhật giao hàng | warehouse | Shipping.tsx | PATCH /api/manage/shipments/:id | server/routes/shipping-routes.mjs:36 | shipments, shipment_events | Đã quan sát 2xx | B/34 A081 |
| A082 | Lấy nhãn | ctx.owner | Shipping.tsx | POST /api/manage/shipments/:id/label | server/routes/shipping-routes.mjs:51 | orders, shipments | Chưa có bằng chứng HTTP 2xx | B/34 A082 |
| A083 | In phiếu đóng gói | warehouse | Shipping.tsx | GET /api/manage/shipments/:id/packing-slip | server/routes/shipping-routes.mjs:39 | orders, order_metadata, shipments | Đã quan sát 2xx | B/34 A083 |
| A084 | Đọc chính sách vận chuyển | ctx.owner | FeeOperations | GET /api/manage/shipping-policy | server/routes/operations-routes.mjs:113 | settings | Đã quan sát 2xx | B/34 A084 |
| A085 | Lưu chính sách vận chuyển | ctx.owner | FeeOperations | PUT /api/manage/shipping-policy | server/routes/operations-routes.mjs:116 | settings | Đã quan sát 2xx | B/34 A085 |
| A086 | Danh sách nhân viên | ctx.owner | StaffOperations.tsx | GET /api/manage/staff | server/routes/operations-routes.mjs:15 | users | Đã quan sát 2xx | B/34 A086 |
| A087 | Gán vai trò | ctx.owner | StaffOperations.tsx | POST /api/manage/staff | server/routes/operations-routes.mjs:22 | users, password_reset_tokens | Đã quan sát 2xx | B/34 A087 |
| A088 | Tóm tắt shop | owner | Dashboard.tsx, Reports.tsx | GET /api/manage/summary | server/routes/shop-management-routes.mjs:5 | orders, order_financials | Đã quan sát 2xx | B/34 A088 |
| A089 | Danh sách NCC | warehouse | StockOperations.tsx | GET /api/manage/suppliers | server/routes/operations-routes.mjs:63 | suppliers | Đã quan sát 2xx | B/34 A089 |
| A090 | Tạo NCC | warehouse | StockOperations.tsx | POST /api/manage/suppliers | server/routes/operations-routes.mjs:73 | suppliers | Đã quan sát 2xx | B/34 A090 |
| A091 | Tải ảnh lên | ctx.owner | AlbumEditor, Marketing | POST /api/manage/uploads | server/routes/media-routes.mjs:5 | media_assets, users, sessions, account_access | Đã quan sát 2xx | B/34 A091 |
| A092 | Ngừng nhận | link/token | App.tsx, MarketingIdentity.tsx | POST /api/marketing/unsubscribe | server/routes/direct-marketing-routes.mjs:55 | marketing_identities, marketing_consent_events | Chưa có bằng chứng HTTP 2xx | B/34 A092 |
| A093 | Xác minh email | link/token | App.tsx, MarketingIdentity.tsx | POST /api/marketing/verify-email | server/routes/direct-marketing-routes.mjs:50 | marketing_identity_challenges, marketing_identities | Chưa có bằng chứng HTTP 2xx | B/34 A093 |
| A094 | Xem phiên | kiểm trong handler / công khai | AppProvider.tsx | GET /api/me | server/routes/auth-routes.mjs:50 | users, sessions, account_access | Đã quan sát 2xx | B/34 A094 |
| A095 | Xem consent | ctx.logged | MarketingConsent.tsx | GET /api/me/marketing-consents | server/routes/marketing-schedule-routes.mjs:168 | marketing_consent_events | Đã quan sát 2xx | B/34 A095 |
| A096 | Sửa consent | ctx.logged | MarketingConsent.tsx | POST /api/me/marketing-consents | server/routes/marketing-schedule-routes.mjs:183 | marketing_consent_events | Đã quan sát 2xx | B/34 A096 |
| A097 | Xem định danh kênh | ctx.logged | MarketingIdentity.tsx | GET /api/me/marketing-identities | server/routes/direct-marketing-routes.mjs:23 | marketing_identities, marketing_consent_events | Đã quan sát 2xx | B/34 A097 |
| A098 | Rút liên kết kênh | ctx.logged | MarketingIdentity.tsx | DELETE /api/me/marketing-identities/:id | server/routes/direct-marketing-routes.mjs:47 | marketing_identities, marketing_consent_events | Đã quan sát 2xx | B/34 A098 |
| A099 | Thử thách liên kết | ctx.logged | MarketingIdentity.tsx | POST /api/me/marketing-identities/challenge | server/routes/direct-marketing-routes.mjs:35 | marketing_identity_challenges | Đã quan sát 2xx | B/34 A099 |
| A100 | Đơn thành viên | logged | App.tsx, Account.tsx, MarketingIdentity.tsx, SalesChat.tsx, SalesCheckout.tsx, Store.tsx | GET /api/my-orders | server/routes/checkout-routes.mjs:24 | orders | Đã quan sát 2xx | B/34 A100 |
| A101 | Vận đơn thành viên | ctx.logged | Shipping | GET /api/my-orders/:id/shipment | server/routes/shipping-routes.mjs:66 | orders, shipments | Đã quan sát 2xx | B/34 A101 |
| A102 | Đặt hàng | actor shop / guest | Store.tsx | POST /api/orders | server/routes/checkout-routes.mjs:16 | checkout_quotes, orders, inventory_ledger | Đã quan sát 2xx | B/34 A102 |
| A103 | Đổi mật khẩu | logged | ChangePassword.tsx | POST /api/password | server/routes/auth-routes.mjs:119 | users, sessions, password_reset_tokens | Đã quan sát 2xx | B/34 A103 |
| A104 | Yêu cầu đặt lại | kiểm trong handler / công khai | PasswordRecovery.tsx | POST /api/password/forgot | server/routes/auth-routes.mjs:154 | password_recovery_requests, users | Đã quan sát 2xx | B/34 A104 |
| A105 | Hoàn tất đặt lại | link/token | PasswordRecovery.tsx | POST /api/password/reset | server/routes/auth-routes.mjs:167 | password_reset_tokens, users, sessions | Đã quan sát 2xx | B/34 A105 |
| A106 | Tổng quan platform | platformOnly | Platform.tsx | GET /api/platform | server/routes/platform-routes.mjs:97 | platform_audit, users | Đã quan sát 2xx | B/34 A106 |
| A107 | Tài khoản platform quản lý | platformOnly | Platform.tsx | GET /api/platform/accounts | server/routes/platform-routes.mjs:110 | users, account_access | Đã quan sát 2xx | B/34 A107 |
| A108 | Đổi trạng thái tài khoản | platformOnly | PasswordSupport.tsx, Platform.tsx | PATCH /api/platform/accounts/:id | server/routes/platform-routes.mjs:130 | users, account_access, sessions | Đã quan sát 2xx | B/34 A108 |
| A109 | Hỗ trợ khôi phục | platformOnly | PasswordSupport | POST /api/platform/accounts/:id/password-recovery | server/routes/platform-routes.mjs:33 | users, password_reset_tokens, password_recovery_requests | Đã quan sát 2xx | B/34 A109 |
| A110 | Xem ngân sách AI | platformOnly | ProviderSettings.tsx | GET /api/platform/ai-budget | server/routes/platform-ai-routes.mjs:45 | platform_ai_budget, platform_ai_reservations | Đã quan sát 2xx | B/34 A110 |
| A111 | Sửa ngân sách AI | platformOnly | ProviderSettings.tsx | PUT /api/platform/ai-budget | server/routes/platform-ai-routes.mjs:48 | platform_ai_budget | Đã quan sát 2xx | B/34 A111 |
| A112 | Kiểm soát AI nền tảng | ctx.platform | Platform | GET /api/platform/ai-control | server/routes/ai-control-routes.mjs:21 | ai_usage, customer_chat_sessions, order_metadata, ai_audit_logs, ai_tool_executions | Đã quan sát 2xx | B/34 A112 |
| A113 | Tri thức nền tảng | ctx.platform | KnowledgePanel | GET /api/platform/knowledge | server/routes/knowledge-routes.mjs:17 | product_knowledge, shop_knowledge | Đã quan sát 2xx | B/34 A113 |
| A114 | Tạo chủ shop | platformOnly | Platform.tsx | POST /api/platform/owners | server/routes/platform-routes.mjs:121 | users, platform_audit | Đã quan sát 2xx | B/34 A114 |
| A115 | Hàng đợi khôi phục | platformOnly | PasswordSupport.tsx | GET /api/platform/password-recovery | server/routes/platform-routes.mjs:19 | password_recovery_requests, users | Đã quan sát 2xx | B/34 A115 |
| A116 | Xem provider | platformOnly | Platform | GET /api/platform/provider | server/routes/platform-ai-routes.mjs:27 | platform_ai_providers | Đã quan sát 2xx | B/34 A116 |
| A117 | Cấu hình provider | platformOnly | Platform | PUT /api/platform/provider | server/routes/platform-ai-routes.mjs:28 | platform_ai_providers, platform_ai_provider_versions | Đã quan sát 2xx | B/34 A117 |
| A118 | Cập nhật shop mặc định | platformOnly | Platform | PATCH /api/platform/shop | server/routes/platform-routes.mjs:148 | platform_shop | Đã quan sát 2xx | B/34 A118 |
| A119 | Danh sách shop | platformOnly | CreateShop.tsx, ShopDirectory.tsx | GET /api/platform/shops | server/routes/tenant-routes.mjs:39 | tenant_registry | Đã quan sát 2xx | B/34 A119 |
| A120 | Tạo shop | platformOnly | CreateShop.tsx, ShopDirectory.tsx | POST /api/platform/shops | server/routes/tenant-routes.mjs:69 | tenant_registry, platform_audit | Đã quan sát 2xx | B/34 A120 |
| A121 | Cập nhật shop | platformOnly | ShopDirectory.tsx, Platform.tsx | PATCH /api/platform/shops/:id | server/routes/tenant-routes.mjs:89 | tenant_registry, platform_audit | Đã quan sát 2xx | B/34 A121 |
| A122 | Xem AI từng shop | platformOnly | ShopDirectory.tsx, Platform.tsx | GET /api/platform/shops/:id/ai-control | server/routes/tenant-routes.mjs:110–158 | ai_settings, ai_usage | Đã quan sát 2xx | B/34 A122 |
| A123 | Cấu hình AI shop | platformOnly | ShopDirectory.tsx, Platform.tsx | PUT /api/platform/shops/:id/ai-control/settings | server/routes/tenant-routes.mjs:110–158 | ai_settings, ai_config_versions | Đã quan sát 2xx | B/34 A123 |
| A124 | Tri thức từng shop | platformOnly | ShopDirectory.tsx, Platform.tsx | GET /api/platform/shops/:id/knowledge | server/routes/tenant-routes.mjs:110–158 | product_knowledge, shop_knowledge | Đã quan sát 2xx | B/34 A124 |
| A125 | Sửa tri thức sản phẩm | platformOnly | ShopDirectory.tsx, Platform.tsx | PUT /api/platform/shops/:id/knowledge/products/:productId | server/routes/tenant-routes.mjs:110–158 | product_knowledge, shop_knowledge | Chưa có bằng chứng HTTP 2xx | B/34 A125 |
| A126 | Sửa tri thức shop | platformOnly | ShopDirectory.tsx, Platform.tsx | PUT /api/platform/shops/:id/knowledge/shop | server/routes/tenant-routes.mjs:110–158 | product_knowledge, shop_knowledge | Đã quan sát 2xx | B/34 A126 |
| A127 | Xem provider shop | platformOnly | ShopDirectory.tsx, Platform.tsx | GET /api/platform/shops/:id/provider | server/routes/platform-ai-routes.mjs:27 | platform_ai_providers | Đã quan sát 2xx | B/34 A127 |
| A128 | Sửa provider shop | platformOnly | ShopDirectory.tsx, Platform.tsx | PUT /api/platform/shops/:id/provider | server/routes/platform-ai-routes.mjs:28 | platform_ai_providers, platform_ai_provider_versions | Đã quan sát 2xx | B/34 A128 |
| A129 | Catalog công khai | kiểm trong handler / công khai | SalesChat.tsx, Store.tsx | GET /api/products | server/routes/catalog-routes.mjs:7 | products | Đã quan sát 2xx | B/34 A129 |
| A130 | Catalog công khai theo trang | kiểm trong handler / công khai | Store.tsx | GET /api/products/page | server/routes/list-routes.mjs:6 | products | Đã quan sát 2xx | B/34 A130 |
| A131 | Sửa hồ sơ | logged | SettingsPage.tsx, Account.tsx | PATCH /api/profile | server/routes/auth-routes.mjs:145 | users | Đã quan sát 2xx | B/34 A131 |
| A132 | Đăng ký | kiểm trong handler / công khai | App.tsx, Auth.tsx | POST /api/register | server/routes/auth-routes.mjs:73 | users | Đã quan sát 2xx | B/34 A132 |
| A133 | Thẻ sản phẩm | kiểm trong handler / công khai | SalesChat.tsx, Store.tsx | GET /api/sales/catalog/:id | server/routes/sales-routes.mjs:87 | products | Đã quan sát 2xx | B/34 A133 |
| A134 | Chat tư vấn | actor shop / guest | SalesChat.tsx | POST /api/sales/chat | server/routes/sales-routes.mjs:186 | ai_settings, ai_usage, customer_chat_messages, customer_chat_sessions | Đã quan sát 2xx | B/34 A134 |
| A135 | Cấu hình chat công khai | kiểm trong handler / công khai | SalesChat.tsx | GET /api/sales/config | server/routes/sales-routes.mjs:77 | ai_settings | Đã quan sát 2xx | B/34 A135 |
| A136 | Danh sách phiên tư vấn | actor shop / guest | SalesChat.tsx | GET /api/sales/conversations | server/routes/sales-routes.mjs:92 | customer_chat_sessions | Đã quan sát 2xx | B/34 A136 |
| A137 | Tạo phiên tư vấn | actor shop / guest | SalesChat.tsx | POST /api/sales/conversations | server/routes/sales-routes.mjs:105 | customer_chat_sessions | Đã quan sát 2xx | B/34 A137 |
| A138 | Xóa phiên | actor shop / guest | SalesChat.tsx, SalesCheckout.tsx | DELETE /api/sales/conversations/:id | server/routes/sales-routes.mjs:122 | customer_chat_sessions | Đã quan sát 2xx | B/34 A138 |
| A139 | Chi tiết phiên | actor shop / guest | SalesChat.tsx, SalesCheckout.tsx | GET /api/sales/conversations/:id | server/routes/sales-routes.mjs:108 | customer_chat_messages | Đã quan sát 2xx | B/34 A139 |
| A140 | Đọc giỏ chat | actor shop / guest | SalesChat.tsx, SalesCheckout.tsx | GET /api/sales/conversations/:id/cart | server/routes/sales-routes.mjs:142 | customer_chat_sessions | Đã quan sát 2xx | B/34 A140 |
| A141 | Ghi giỏ chat | actor shop / guest | SalesChat.tsx, SalesCheckout.tsx | PUT /api/sales/conversations/:id/cart | server/routes/sales-routes.mjs:146 | customer_chat_sessions, products | Đã quan sát 2xx | B/34 A141 |
| A142 | Xác nhận đặt qua chat | actor shop / guest | SalesChat.tsx, SalesCheckout.tsx | POST /api/sales/conversations/:id/confirm-order | server/routes/sales-routes.mjs:165 | order_drafts, orders, inventory_ledger | Đã quan sát 2xx | B/34 A142 |
| A143 | Chuyển nhân viên | actor shop / guest | SalesChat.tsx, SalesCheckout.tsx | POST /api/sales/conversations/:id/handoff | server/routes/sales-routes.mjs:130 | customer_chat_sessions | Đã quan sát 2xx | B/34 A143 |
| A144 | Đơn trong hội thoại | actor shop / guest | SalesChat.tsx, SalesCheckout.tsx | GET /api/sales/conversations/:id/orders/:orderId | server/routes/sales-routes.mjs:182 | orders, order_metadata | Đã quan sát 2xx | B/34 A144 |
| A145 | Soạn đơn qua chat | actor shop / guest | SalesChat.tsx, SalesCheckout.tsx | POST /api/sales/conversations/:id/prepare-order | server/routes/sales-routes.mjs:157 | customer_chat_sessions, customer_chat_messages, order_drafts | Đã quan sát 2xx | B/34 A145 |
| A146 | Callback GHN thử | provider / callback | Sandbox / handler | POST /api/sandbox/ghn/callback | server/routes/sandbox-routes.mjs:51 | sandbox_shipments, sandbox_shipment_events | Chưa có bằng chứng HTTP 2xx | B/34 A146 |
| A147 | IPN VNPAY thử | provider / callback | Sandbox / handler | GET /api/sandbox/vnpay/ipn | server/routes/sandbox-routes.mjs:58 | sandbox_payments | Chưa có bằng chứng HTTP 2xx | B/34 A147 |
| A148 | Return VNPAY thử | provider / callback | Sandbox / handler | GET /api/sandbox/vnpay/return | server/routes/sandbox-routes.mjs:58 | sandbox_payments | Chưa có bằng chứng HTTP 2xx | B/34 A148 |
| A149 | Khởi tạo | khởi tạo | Auth | POST /api/setup | server/routes/auth-routes.mjs:53 | users | Đã quan sát 2xx | B/34 A149 |
| A150 | Xác minh Messenger | challenge | IntegrationStatus | GET /api/webhooks/messenger | server/routes/channel-routes.mjs:116 | channel_events, tenant_channel_bindings | Đã quan sát 2xx | B/34 A150 |
| A151 | Sự kiện Messenger | provider / callback | IntegrationStatus | POST /api/webhooks/messenger | server/routes/channel-routes.mjs:120 | channel_events, tenant_channel_bindings | Đã quan sát 2xx | B/34 A151 |
| A152 | Sự kiện Zalo | provider / callback | IntegrationStatus | POST /api/webhooks/zalo | server/routes/channel-routes.mjs:120 | channel_events, tenant_channel_bindings | Đã quan sát 2xx | B/34 A152 |

</details>

<a id="c05"></a>

## Chương 05. Cơ sở dữ liệu Atelier-Fashion

server/database/initialize.mjs dùng DatabaseSync của node:sqlite, bật WAL, foreign_keys, khởi tạo bảng gốc và tên shop. server/database/migrations.mjs đặt latestSchemaVersion = 17, đọc schema_migrations, từ chối schema mới hơn rồi chạy các bước bổ sung. demo-products.mjs là nguồn mẫu, không coi seed là hàng thật. scripts/backup-library.mjs, platform-backup-library.mjs, restore.mjs và platform-restore.mjs tách bản lưu shop với bản lưu nền tảng.

Đã đọc metadata SQLite data/shop.sqlite (806.912 byte khi kiểm kê) ở chế độ chỉ đọc immutable, thấy 67 bảng, 470 cột, đối chiếu tên với DDL và B/34. Không đọc dòng nghiệp vụ, không mở bằng initializeDatabase, không xác nhận số migration đã áp dụng, toàn vẹn dữ liệu, số shop khác hoặc khả năng restore. Không thấy WAL đi kèm khi kiểm. Phải lấy snapshot nhất quán gồm media trước trích xuất sau này. SQLite TEXT thường chứa cấu trúc JSON, không suy kiểu từ tên cột.

### S03 · ERD F rút gọn, nét đứt biểu thị liên hệ logic cần kiểm tra

```mermaid
erDiagram
 users ||--o{ sessions : user_id
 users o|--o{ orders : user_id
 orders ||--o| order_metadata : order_id
 orders ||--o| order_financials : order_id
 orders ||--o{ order_returns : order_id
 orders ||--o| shipments : order_id
 products ||--o{ product_images : product_id
 products }o..o{ orders : items_JSON
 products ||..o{ inventory_ledger : variant_JSON
 suppliers ||..o{ purchase_receipts : supplier
 customer_chat_sessions ||..o{ customer_chat_messages : conversation
 tenant_registry ||..o{ tenant_channel_bindings : shop
```

Bảng dưới ghi thứ tự khóa, U là unique, I là index thường. Điều kiện CHECK trích tĩnh có thể rút gọn biểu thức lồng nhau. Danh mục cột và kiểu đầy đủ ở ch.15. Quan hệ không có FK, kể cả phần tử JSON, phải kiểm tra ở ứng dụng.

| Bảng | Số cột | PK | FK tham chiếu | Index và cột | CHECK nhận diện |
| --- | --- | --- | --- | --- | --- |
| account_access | 2 | user_id | user_id → users.id | U sqlite_autoindex_account_access_1(user_id) | status IN('active','locked') |
| ai_audit_logs | 7 | id | — | — | — |
| ai_config_versions | 5 | id | — | — | — |
| ai_settings | 2 | key | — | U sqlite_autoindex_ai_settings_1(key) | — |
| ai_telemetry | 4 | id | — | I ai_telemetry_request(request_id) | — |
| ai_tool_executions | 6 | id | — | — | — |
| ai_usage | 10 | id | — | I ai_usage_actor_day_kind(actor,day,kind) · I ai_usage_day(day) · U sqlite_autoindex_ai_usage_1(id) | — |
| channel_events | 9 | channel, event_id | conversation_id → customer_chat_sessions.id | I channel_conversation_event(conversation_id,occurred) · I channel_queue(status,received) · U sqlite_autoindex_channel_events_1(channel,event_id) | — |
| channel_outbound | 7 | id | conversation_id → customer_chat_sessions.id | U sqlite_autoindex_channel_outbound_1(id) | — |
| checkout_quotes | 8 | id | order_id → orders.id | I checkout_quote_actor(actor,created) · U sqlite_autoindex_checkout_quotes_2(order_id) · U sqlite_autoindex_checkout_quotes_1(id) | — |
| conversation_assignments | 5 | id | conversation_id → customer_chat_sessions.id | — | — |
| conversations | 4 | id | user_id → users.id | U sqlite_autoindex_conversations_1(id) | — |
| customer_chat_messages | 7 | id | conversation_id → customer_chat_sessions.id | I customer_messages_unread(conversation_id,role,created) · I customer_messages_latest(conversation_id) · I customer_message_history(conversation_id,created) · U sqlite_autoindex_customer_chat_messages_1(id) | role IN('user','assistant','human','system') |
| customer_chat_sessions | 13 | id | assigned_to → users.id · user_id → users.id | I customer_chat_guest(guest_hash,updated) · I customer_chat_owner(user_id,updated) · U sqlite_autoindex_customer_chat_sessions_2(channel,external_id) · U sqlite_autoindex_customer_chat_sessions_1(id) | human IN(0,1) |
| inventory_ledger | 11 | id | — | I inventory_ledger_product(product_id,variant_id,id) · U sqlite_autoindex_inventory_ledger_1(idempotency) | balance>=0 |
| marketing_campaigns | 7 | id | — | U sqlite_autoindex_marketing_campaigns_1(id) | status IN('draft','active','paused','cancelled') |
| marketing_channel_events | 3 | channel, event_id | — | U sqlite_autoindex_marketing_channel_events_1(channel,event_id) | — |
| marketing_channel_state | 5 | channel, external_id | — | U sqlite_autoindex_marketing_channel_state_1(channel,external_id) | — |
| marketing_consent_events | 8 | id | user_id → users.id | I marketing_consent_current(user_id,channel,id) | granted IN(0,1) |
| marketing_deliveries | 14 | id | consent_id → marketing_consent_events.id · identity_id → marketing_identities.id · dispatch_id → marketing_dispatches.id | U marketing_delivery_receipt(provider_id) · I marketing_delivery_due(status,next_attempt) · U sqlite_autoindex_marketing_deliveries_2(dispatch_id,identity_id) · U sqlite_autoindex_marketing_deliveries_1(id) | status IN('pending','processing','accepted','failed','uncertain','skipped','cancelled') · attempts BETWEEN 0 AND 3 |
| marketing_delivery_events | 5 | id | delivery_id → marketing_deliveries.id | — | — |
| marketing_delivery_reviews | 5 | id | actor → users.id · delivery_id → marketing_deliveries.id | — | — |
| marketing_dispatches | 14 | id | created_by → users.id · approved_by → users.id · campaign_id → marketing_campaigns.id · message_id → marketing_messages.id | U marketing_dispatch_revision(message_id,message_revision,channel) · U sqlite_autoindex_marketing_dispatches_1(id) | channel IN('messenger','zalo','email') · status IN('waiting_configuration','scheduled','paused','cancelled','processing','completed','uncertain') |
| marketing_identities | 7 | id | user_id → users.id | U marketing_identity_account(user_id,channel) · U sqlite_autoindex_marketing_identities_2(channel,external_id) · U sqlite_autoindex_marketing_identities_1(id) | channel IN('messenger','zalo','email') |
| marketing_identity_challenges | 7 | token_hash | user_id → users.id | I marketing_challenges_account(user_id,channel,expires_ms) · U sqlite_autoindex_marketing_identity_challenges_1(token_hash) | — |
| marketing_job_assets | 6 | job_id, attempt, position | job_id → marketing_jobs.id | U sqlite_autoindex_marketing_job_assets_1(job_id,attempt,position) | — |
| marketing_job_events | 5 | id | job_id → marketing_jobs.id | — | — |
| marketing_jobs | 20 | id | publication_approved_by → users.id · created_by → users.id · campaign_id → marketing_campaigns.id · message_id → marketing_messages.id | U marketing_provider_post(channel,provider_id) · I marketing_due(status,next_attempt) · U marketing_job_revision(message_id,message_revision) · U sqlite_autoindex_marketing_jobs_1(id) | channel IN('facebook_page','zalo','messenger','email') · status IN('scheduled','paused','cancelled','processing','succeeded','failed','uncertain','waiting_configuration') · attempts BETWEEN 0 AND 3 |
| marketing_messages | 14 | id | approved_by → users.id · created_by → users.id | I marketing_status(status,updated) · U sqlite_autoindex_marketing_messages_1(id) | status IN('draft','pending_approval','approved','published','publish_error') |
| marketing_post_metrics | 8 | job_id | job_id → marketing_jobs.id | U sqlite_autoindex_marketing_post_metrics_1(job_id) | — |
| marketing_unsubscribe_tokens | 3 | token_hash | identity_id → marketing_identities.id | U sqlite_autoindex_marketing_unsubscribe_tokens_1(token_hash) | — |
| media_assets | 8 | url | — | U sqlite_autoindex_media_assets_1(url) | — |
| messages | 6 | id | conversation_id → conversations.id | U sqlite_autoindex_messages_1(id) | — |
| order_drafts | 10 | id | order_id → orders.id · conversation_id → customer_chat_sessions.id | I order_drafts_actor(actor,created) · U sqlite_autoindex_order_drafts_2(order_id) · U sqlite_autoindex_order_drafts_1(id) | — |
| order_financials | 11 | order_id | recorded_by → users.id · order_id → orders.id | I financials_cod_date(cod_received_at) · U sqlite_autoindex_order_financials_1(order_id) | cogs>=0 · expense>=0 · cod_received>=0 · refund_amount>=0 |
| order_metadata | 8 | order_id | conversation_id → customer_chat_sessions.id · order_id → orders.id | U sqlite_autoindex_order_metadata_1(order_id) | — |
| order_returns | 13 | id | order_id → orders.id | I order_returns_order(order_id,created) · U sqlite_autoindex_order_returns_3(receive_key) · U sqlite_autoindex_order_returns_2(idempotency) · U sqlite_autoindex_order_returns_1(id) | status IN('requested','received') |
| orders | 14 | id | user_id → users.id | I orders_page_status(status,created,id) · I orders_page_created(created,id) · I orders_created_status(created,status) · I orders_completed_at(completed_at) · I orders_status_created(status,created) · U sqlite_autoindex_orders_2(idempotency) · U sqlite_autoindex_orders_1(id) | inventory_released IN(0,1) |
| password_recovery_requests | 5 | id | user_id → users.id | U password_recovery_pending(user_id) · U sqlite_autoindex_password_recovery_requests_1(id) | status IN('pending','issued','completed') |
| password_reset_tokens | 7 | token_hash | user_id → users.id | I password_reset_user(user_id,expires) · U sqlite_autoindex_password_reset_tokens_1(token_hash) | — |
| platform_ai_budget | 3 | id | — | U sqlite_autoindex_platform_ai_budget_1(id) | id='global' · daily_limit>=0 |
| platform_ai_provider_versions | 7 | id | — | — | — |
| platform_ai_providers | 8 | shop_id | shop_id → tenant_registry.id | U sqlite_autoindex_platform_ai_providers_1(shop_id) | mode IN('environment','inherit','custom','disabled') |
| platform_ai_reservations | 8 | id | — | I platform_ai_reservations_day(day,shop_id) · U sqlite_autoindex_platform_ai_reservations_1(id) | reserved>=0 |
| platform_audit | 6 | id | — | — | — |
| platform_knowledge_approvals | 4 | target | — | U sqlite_autoindex_platform_knowledge_approvals_1(target) | — |
| platform_shop | 3 | id | — | U sqlite_autoindex_platform_shop_1(id) | id='default' · status IN('active','locked') |
| product_costs | 5 | product_id, variant_id | receipt_id → purchase_receipts.id · product_id → products.id | U sqlite_autoindex_product_costs_1(product_id,variant_id) | unit_cost>=0 |
| product_images | 7 | id | product_id → products.id | I product_image_order(product_id,position,id) · U sqlite_autoindex_product_images_2(product_id,url) · U sqlite_autoindex_product_images_1(id) | position>=0 |
| product_knowledge | 6 | product_id | approved_by → users.id · product_id → products.id | U sqlite_autoindex_product_knowledge_1(product_id) | approved IN(0,1) |
| product_media_flags | 2 | product_id | product_id → products.id | U sqlite_autoindex_product_media_flags_1(product_id) | is_sample IN(0,1) |
| products | 10 | id | — | I products_page_active_category(active,category) · I products_page_category(category) · I products_page_active(active) · U sqlite_autoindex_products_2(sku) · U sqlite_autoindex_products_1(id) | — |
| purchase_receipts | 12 | id | confirmed_by → users.id · created_by → users.id · supplier_id → suppliers.id | I purchase_receipts_status(status,created) · U sqlite_autoindex_purchase_receipts_3(supplier_id,document_no) · U sqlite_autoindex_purchase_receipts_2(confirm_key) · U sqlite_autoindex_purchase_receipts_1(id) | status IN('draft','confirmed') |
| sandbox_payments | 11 | id | actor → users.id | U sqlite_autoindex_sandbox_payments_2(provider_id) · U sqlite_autoindex_sandbox_payments_1(id) | amount>0 · environment='sandbox' |
| sandbox_refunds | 7 | id | actor → users.id · payment_id → sandbox_payments.id | I sandbox_refunds_payment(payment_id,status) · U sqlite_autoindex_sandbox_refunds_1(id) | amount>0 |
| sandbox_shipment_events | 3 | event_id | shipment_id → sandbox_shipments.id | U sqlite_autoindex_sandbox_shipment_events_1(event_id) | — |
| sandbox_shipments | 9 | id | actor → users.id | U sqlite_autoindex_sandbox_shipments_2(tracking_code) · U sqlite_autoindex_sandbox_shipments_1(id) | — |
| schema_migrations | 2 | version | — | — | — |
| sessions | 3 | token | user_id → users.id | U sqlite_autoindex_sessions_1(token) | — |
| settings | 2 | key | — | U sqlite_autoindex_settings_1(key) | — |
| shipment_events | 5 | provider, event_id | order_id → orders.id | U sqlite_autoindex_shipment_events_1(provider,event_id) | — |
| shipments | 8 | order_id | order_id → orders.id | U sqlite_autoindex_shipments_1(order_id) | — |
| shop_knowledge | 6 | id | approved_by → users.id | U sqlite_autoindex_shop_knowledge_1(id) | approved IN(0,1) |
| suppliers | 6 | id | — | U sqlite_autoindex_suppliers_1(id) | — |
| tenant_channel_bindings | 3 | provider, external_id | shop_id → tenant_registry.id | I tenant_channel_shop(shop_id) · U sqlite_autoindex_tenant_channel_bindings_1(provider,external_id) | provider IN('messenger','zalo') |
| tenant_registry | 6 | id | — | U sqlite_autoindex_tenant_registry_2(slug) · U sqlite_autoindex_tenant_registry_1(id) | status IN('active','locked','provisioning','error') |
| users | 5 | id | — | U sqlite_autoindex_users_2(email) · U sqlite_autoindex_users_1(id) | — |

<a id="c06"></a>

## Chương 06. API Atelier-Fashion

Express kết hợp handler và middleware ở server/routes. 139 cặp method và path API trực tiếp khớp B/34. Xác định thêm 13 cặp từ vòng lặp và proxy trong platform-ai-routes.mjs:23–28 (4), tenant-routes.mjs:110–158 (5), sandbox-routes.mjs:57–58 (2), channel-routes.mjs:119 (2). Không tính đường trả manifest và SPA vào API. Tiền tố shop do gateway xử lý trước khi dispatch.

- src/shared/api.ts dùng api, ApiError, cookie cùng origin, X-Atelier-Client và JSON. Có giới hạn body JSON 64 KB và nhánh đọc raw riêng, kể cả webhook và ảnh JPEG/PNG/WebP đến 5 MB. Không dùng parser JSON chung cho các nhánh này. Kiểm quyền server cả với thao tác platform proxy.
- src/usePagedList.ts giữ q, page, pageSize 20, filter theo URL, trễ nhập 300 ms. Kết quả cần items, total, page, pageSize, totalPages. Giữ thứ tự xác định khi chuyển trang. Giỏ storefront và chat có vòng đời khác nhau.
- 401/403 khác với khóa 423, xung đột 409, giới hạn 429 và provider chưa sẵn sàng 503. A061 tải CSV, xử lý riêng header và encoding. SSE phải giữ thứ tự và thông báo kết thúc, không ghi lại khi trình duyệt nối lại. A146–152 là ngõ giao tiếp nhà cung cấp hoặc xác minh, không tái dùng cho đồng bộ shop.

<details><summary>Truy vết A · HTTP lịch sử theo hai nguồn trong B/34</summary>

| ID | Đầu vào thấy tại handler | Lời gọi tĩnh trực tiếp | Định dạng nhận diện | Test API | Chrome |
| --- | --- | --- | --- | --- | --- |
| A001 | body | post, rate, salesIdentity, checkoutService, issue | JSON | 201 × 21, 409 × 1 | 201 × 5 |
| A002 | params.idempotencyKey | salesIdentity, checkoutService, lookup | JSON | 200 × 1, 404 × 1 | 200 × 1 |
| A003 | xem middleware | salesIdentity | JSON | 200 × 2 | 200 × 5 |
| A004 | params.id | salesIdentity, fail | JSON | 200 × 1, 404 × 1 | 200 × 1, 404 × 1 |
| A005 | xem middleware | aiConfigured | JSON | 200 × 22 | 200 × 229 |
| A006 | body | post, rate, object, string, email, transform, toLowerCase | JSON | 200 × 31, 401 × 2 | 200 × 17 |
| A007 | xem middleware | post, readCookie, createHash, update, digest, clearCookie | JSON | — | 200 × 8 |
| A008 | xem middleware | aiBudgetDay, now, aiConfig, count, sum, coalesce, state | JSON | 200 × 2, 403 × 4 | 200 × 5 |
| A009 | query.from, query.to | analyticsService, summary, inventory, crm | JSON | 200 × 1, 400 × 1, 403 × 1 | — |
| A010 | query | paging | JSON | 200 × 1 | 200 × 4 |
| A011 | xem middleware | entries, receiveReady, sendReady, enabled | JSON | — | 200 × 5 |
| A012 | body | post, rate, aiConfig, object, string, max, uuid | SSE | 200 × 3, 403 × 1, 409 × 1, 503 × 1 | 200 × 1 |
| A013 | xem middleware | server/routes/shop-management-routes.mjs:56 | JSON | — | 200 × 12 |
| A014 | params.id | fail | JSON | — | — |
| A015 | xem middleware | Map, orders, values | JSON | — | 200 × 4 |
| A016 | query.from, query.to | report | JSON | 200 × 1, 403 × 1 | 200 × 4 |
| A017 | xem middleware | count, coalesce, privacyText | JSON | 200 × 1 | 200 × 7 |
| A018 | params.id | fail, ai_settings, VALUES, CONFLICT, now, reverse | JSON | 200 × 2, 403 × 1 | 200 × 4 |
| A019 | body, params.id | patch, object, enum, optional, strict, fail, abort | JSON | 200 × 2 | 200 × 2 |
| A020 | body, params.id | post, rate, object, string, trim, min, max | JSON | 201 × 1, 409 × 1 | 201 × 1 |
| A021 | xem middleware | server/routes/sandbox-routes.mjs:5 | JSON | 200 × 1, 401 × 1, 403 × 1 | 200 × 5 |
| A022 | body | post, adjust | JSON | 200 × 2, 409 × 2 | — |
| A023 | query | paging | JSON | 200 × 2, 401 × 1, 403 × 3 | 200 × 11 |
| A024 | query | staff, inventory | JSON | 200 × 8, 400 × 9, 401 × 1, 403 × 2 | 200 × 17 |
| A025 | xem middleware | staff, read | JSON | — | 200 × 4 |
| A026 | xem middleware | server/routes/marketing-routes.mjs:78 | JSON | — | 200 × 53 |
| A027 | body | post, tx, insert | JSON | 201 × 4, 400 × 2 | 201 × 10 |
| A028 | body, params.id | delete, object, number, int, positive, strict, tx | JSON | 200 × 1, 409 × 1 | 200 × 1 |
| A029 | body, params.id | patch, object, number, int, string, trim, min | JSON | 200 × 11, 400 × 1, 409 × 2 | 200 × 18 |
| A030 | xem middleware | list | JSON | 200 × 4, 401 × 1, 403 × 1 | 200 × 32 |
| A031 | params.id, body | post, approvePublication | JSON | 401 × 1, 403 × 1 | — |
| A032 | params.id, body | post, control | JSON | 200 × 1 | 200 × 12 |
| A033 | params.id | events | JSON | 200 × 1 | 200 × 4 |
| A034 | params.id | post, rate, remote, refreshMetrics | handler | 401 × 1, 403 × 1 | — |
| A035 | params.id, body | post, rate, remote, reconcile | handler | 401 × 1, 403 × 1 | — |
| A036 | xem middleware | server/routes/marketing-schedule-routes.mjs:68 | JSON | 401 × 1, 403 × 1 | 200 × 66 |
| A037 | body | post, object, string, trim, min, max, default | JSON | 201 × 1 | 201 × 9 |
| A038 | body, params.id | patch, object, number, int, positive, enum, optional | JSON | 200 × 3 | 200 × 9 |
| A039 | xem middleware | channels | JSON | — | 200 × 32 |
| A040 | xem middleware | list | JSON | 401 × 1, 403 × 1 | 200 × 14 |
| A041 | body | post, rate, schedule | JSON | 401 × 1, 403 × 1 | — |
| A042 | params.id, body | post, closeUnknown | JSON | 401 × 1, 403 × 1 | — |
| A043 | params.id | detail | JSON | — | — |
| A044 | params.id, body | post, approve | JSON | 401 × 1, 403 × 1 | — |
| A045 | params.id, body | post, control | JSON | 401 × 1, 403 × 1 | — |
| A046 | xem middleware | channels | JSON | 401 × 1, 403 × 1 | 200 × 14 |
| A047 | params.channel | post, rate, AbortController, setTimeout, abort, on, verify | JSON | 401 × 1, 403 × 1 | — |
| A048 | query.channel | recipients, enum | JSON | 401 × 1, 403 × 1 | 200 × 14 |
| A049 | xem middleware | post, rate, remote, verifyConnection | handler | 401 × 1, 403 × 1 | — |
| A050 | body | post, rate, AbortController, add, on, abort, aiConfig | JSON | 201 × 1 | — |
| A051 | body | post, schedule | JSON | 201 × 2, 401 × 1, 403 × 1, 409 × 2 | 201 × 4 |
| A052 | body | post, rate, AbortController, add, on, abort, object | JSON | 200 × 1, 400 × 1 | — |
| A053 | params.file | delete, test, fail, remove | JSON | 200 × 2, 404 × 1, 409 × 2 | — |
| A054 | params.id | string, regex | JSON | 200 × 2, 401 × 1, 403 × 3 | — |
| A055 | params.id, body | put, financial, string, regex | JSON | 200 × 1, 409 × 1 | — |
| A056 | xem middleware | contradictions | JSON | 200 × 2 | 200 × 4 |
| A057 | xem middleware | staff, orders | JSON | 200 × 12, 401 × 2, 403 × 1 | 200 × 8, 401 × 1 |
| A058 | params.id, body | patch, staff, orderLifecycleService, change | JSON | 200 × 12, 409 × 8 | 200 × 3 |
| A059 | params.id | list | JSON | 200 × 3, 401 × 1, 403 × 1 | — |
| A060 | params.id, body | post, requested | JSON | 201 × 3, 409 × 2 | — |
| A061 | xem middleware | orderCSV | CSV | — | — |
| A062 | query | staff, orders | JSON | 200 × 20, 400 × 9, 401 × 1, 403 × 1 | 200 × 19 |
| A063 | xem middleware | staff, products | JSON | 200 × 9, 401 × 3, 403 × 3 | 200 × 29 |
| A064 | body | post, randomUUID, allowedForProduct, fail, tx, products, VALUES | JSON | 201 × 14, 400 × 3 | 201 × 2 |
| A065 | body, params.id | put, tx, fail, allowedForProduct, Set, images, some | JSON | 200 × 3, 409 × 1 | 200 × 2 |
| A066 | params.id | fail, present | JSON | 200 × 1, 403 × 2 | 200 × 1 |
| A067 | params.id, body | put, saveAlbum | JSON | 200 × 2, 400 × 1, 401 × 1, 403 × 1, 409 × 1 | 200 × 1 |
| A068 | body, params.id | patch, staff, object, string, uuid, number, int | JSON | 200 × 3, 409 × 1 | 200 × 1 |
| A069 | query | staff, products | JSON | 200 × 11, 400 × 9, 401 × 1, 403 × 2 | 200 × 41 |
| A070 | query | paging | JSON | — | 200 × 12 |
| A071 | body | post, draftReceipt | JSON | 201 × 3, 409 × 1 | 201 × 1 |
| A072 | params.id, body | post, confirmReceipt, string, uuid | JSON | 200 × 2, 403 × 1, 409 × 1 | 200 × 1 |
| A073 | params.id, body | post, receive | JSON | 200 × 4, 403 × 1, 409 × 3 | — |
| A074 | body | post, rate, quote | JSON | — | — |
| A075 | body | post, rate, createShipment | JSON | 401 × 1, 403 × 1 | — |
| A076 | xem middleware | server/routes/sandbox-routes.mjs:8 | JSON | 200 × 1, 401 × 1, 403 × 1 | — |
| A077 | body | post, rate, createIntent | JSON | 401 × 1, 403 × 1, 503 × 1 | — |
| A078 | body | post, rate, refund | JSON | 401 × 1, 403 × 1 | — |
| A079 | body | patch, object, string, trim, min, max | JSON | — | 200 × 1 |
| A080 | xem middleware | IN, order, read | JSON | — | 200 × 7 |
| A081 | params.id, body | patch, change | JSON | 200 × 19, 400 × 1, 409 × 3 | 200 × 2 |
| A082 | body, params.id | post, object, literal, strict, fail, read, createLabel | JSON | 503 × 1 | — |
| A083 | params.id | fail, order, read | JSON | 200 × 1, 403 × 1 | 200 × 1 |
| A084 | xem middleware | fee | JSON | 200 × 2 | 200 × 4 |
| A085 | body | put, saveFee | JSON | 200 × 3, 403 × 1 | — |
| A086 | xem middleware | IN | JSON | 200 × 2, 401 × 1, 403 × 4 | 200 × 4 |
| A087 | body | post, object, string, email, transform, toLowerCase, enum | JSON | 200 × 7, 403 × 2, 409 × 3 | — |
| A088 | xem middleware | products, orders, reduce, flatMap, keys, slice | JSON | 200 × 1 | 200 × 10 |
| A089 | query | paging | JSON | 403 × 1 | 200 × 11 |
| A090 | body | post, addSupplier | JSON | 201 × 1 | 201 × 1 |
| A091 | body | post, rate, upload, split, shopActive, Boolean, EXISTS | JSON | 201 × 3, 400 × 1 | 201 × 3 |
| A092 | body | post, rate, unsubscribe | JSON | — | — |
| A093 | body | post, rate, verifyEmail | JSON | — | — |
| A094 | xem middleware | safeUser | JSON | 200 × 3 | 200 × 282 |
| A095 | xem middleware | IN, MAX | JSON | 200 × 4, 401 × 1 | 200 × 10 |
| A096 | body | post, object, enum, boolean, literal, strict, tx | JSON | 200 × 3, 400 × 1 | 200 × 2 |
| A097 | xem middleware | list, channels | JSON | 200 × 1, 401 × 1 | 200 × 6 |
| A098 | params.id | delete, unlink | JSON | 200 × 1, 404 × 1 | — |
| A099 | body | post, rate, challenge | JSON | 200 × 1, 503 × 1 | — |
| A100 | xem middleware | server/routes/checkout-routes.mjs:24 | JSON | 200 × 3 | 200 × 7, 401 × 4 |
| A101 | params.id | fail, read | JSON | 200 × 1, 404 × 1 | 200 × 3, 404 × 1 |
| A102 | body | post, rate, salesIdentity, checkoutService, create | JSON | 201 × 20, 400 × 5, 404 × 1, 409 × 6 | 201 × 4, 409 × 1 |
| A103 | body | post, rate, object, string, max, min, strict | JSON | 200 × 1, 403 × 1 | 200 × 1 |
| A104 | body | post, rate, object, string, email, max, transform | JSON | 202 × 2, 400 × 1 | 202 × 1 |
| A105 | body | post, rate, object, string, regex, min, max | JSON | 200 × 1, 400 × 1 | 200 × 1, 400 × 1 |
| A106 | xem middleware | list, reduce | JSON | 200 × 1, 403 × 3 | 200 × 6 |
| A107 | query | object, string, max, default, number, int, min | JSON | 200 × 1 | 200 × 6 |
| A108 | body, query.shopId, params.id | patch, object, enum, strict, string, uuid, setStatus | JSON | 200 × 3, 404 × 1, 409 × 1 | — |
| A109 | query.shopId, params.id, body | post, rate, string, uuid, object, max, trim | JSON | 200 × 2, 401 × 1, 403 × 4 | 200 × 1 |
| A110 | xem middleware | summary | JSON | 200 × 2, 401 × 1, 403 × 1 | 200 × 7 |
| A111 | body | put, object, number, int, min, max, strict | JSON | 200 × 2, 401 × 1, 403 × 1 | 200 × 2 |
| A112 | xem middleware | COUNT, COALESCE, SUM, aiConfig, aiConfigured, telemetrySummary, count | JSON | 200 × 4, 401 × 1, 403 × 1 | 200 × 2 |
| A113 | xem middleware | read | JSON | — | 200 × 2 |
| A114 | body | post, rate, create | JSON | 201 × 1, 400 × 2, 403 × 1 | 201 × 1 |
| A115 | query.shopId | record, ensure, withDb, prepare | JSON | 200 × 1, 403 × 1 | 200 × 5 |
| A116 | xem middleware | server/routes/platform-ai-routes.mjs:27 | động | 200 × 1, 401 × 1, 403 × 1 | 200 × 5 |
| A117 | xem middleware | server/routes/platform-ai-routes.mjs:28 | động | 200 × 1, 400 × 1, 401 × 1, 403 × 4, 409 × 1 | 200 × 2 |
| A118 | body | patch, object, enum, strict, setStatus, abortStreams | JSON | 200 × 2 | — |
| A119 | query | object, string, max, default, enum, number, int | JSON | — | 200 × 14 |
| A120 | body | post, rate, create, ensure, finishCreation, stop, audit | JSON | 201 × 9, 401 × 1, 409 × 1 | 201 × 3 |
| A121 | params.id, body | patch, object, enum, strict, setStatus, abortStreams, stop | JSON | 200 × 9, 409 × 1 | — |
| A122 | xem middleware | server/routes/tenant-routes.mjs:110–158 | động | 200 × 4 | 200 × 1 |
| A123 | xem middleware | server/routes/tenant-routes.mjs:110–158 | động | 200 × 4 | — |
| A124 | xem middleware | server/routes/tenant-routes.mjs:110–158 | động | — | 200 × 1 |
| A125 | xem middleware | server/routes/tenant-routes.mjs:110–158 | động | — | — |
| A126 | xem middleware | server/routes/tenant-routes.mjs:110–158 | động | 200 × 1 | — |
| A127 | xem middleware | server/routes/platform-ai-routes.mjs:27 | động | 401 × 1, 403 × 1 | 200 × 1 |
| A128 | xem middleware | server/routes/platform-ai-routes.mjs:28 | động | 200 × 3, 401 × 1, 403 × 1 | — |
| A129 | xem middleware | products | JSON | 200 × 39 | 200 × 44 |
| A130 | query | products | JSON | 200 × 4, 400 × 1 | 200 × 44 |
| A131 | body | patch, object, string, trim, min, max, safeUser | JSON | — | 200 × 1 |
| A132 | body | post, rate, fail, randomUUID, VALUES, hashPassword, session | JSON | 201 × 23 | 201 × 5 |
| A133 | params.id | catalogService, detail, string, uuid | JSON | 200 × 7 | 200 × 4 |
| A134 | body | post, rate, now, stringify, privacyText, slice, object | SSE | 200 × 51, 400 × 1, 409 × 2, 429 × 1, 503 × 2 | 200 × 11 |
| A135 | xem middleware | aiConfig, aiConfigured | JSON | 200 × 4 | 200 × 12 |
| A136 | xem middleware | server/routes/sales-routes.mjs:92 | JSON | — | 200 × 32 |
| A137 | xem middleware | post, rate, newConversation | JSON | 201 × 19 | 201 × 12 |
| A138 | params.id | delete, ownedConversation, abort, removeConversationState, audit | JSON | 200 × 1, 404 × 1 | — |
| A139 | params.id | ownedConversation, readConversationState, reverse | JSON | 200 × 22, 404 × 6 | 200 × 2 |
| A140 | params.id | ownedConversation, cart | JSON | 200 × 8 | 200 × 13 |
| A141 | params.id, body | put, ownedConversation, object, array, unknown, max, number | JSON | 200 × 10, 400 × 2, 409 × 1 | 200 × 1 |
| A142 | params.id, body | post, rate, ownedConversation, confirm | JSON | 201 × 3, 400 × 1, 404 × 1, 409 × 3 | 201 × 2 |
| A143 | params.id | post, ownedConversation, abort, now, audit | JSON | 200 × 1 | 200 × 2 |
| A144 | params.id, params.orderId | ownedConversation | JSON | 200 × 1, 404 × 1 | — |
| A145 | params.id, body | post, rate, ownedConversation, prepare | JSON | 201 × 5 | 201 × 1 |
| A146 | body | post, rate, shipmentCallback | JSON | — | — |
| A147 | xem middleware | server/routes/sandbox-routes.mjs:58 | động | — | — |
| A148 | xem middleware | server/routes/sandbox-routes.mjs:58 | động | — | — |
| A149 | body | post, rate, fail, tx, randomUUID, VALUES, hashPassword | JSON | 201 × 1, 403 × 1, 409 × 1 | — |
| A150 | query | type, challenge | handler | 200 × 1, 403 × 1 | — |
| A151 | xem middleware | server/routes/channel-routes.mjs:120 | động | 200 × 4, 403 × 2 | — |
| A152 | xem middleware | server/routes/channel-routes.mjs:120 | động | 200 × 2 | — |

</details>

**Bề mặt ngoài số 152** — server/routes/media-routes.mjs gắn middleware /api/media với media.canRead và phục vụ tệp. Cần bảo toàn GET/HEAD tài nguyên theo quyền và map URL sang FN141 khi phù hợp. /manifest.webmanifest, tệp tĩnh, route dự phòng SPA và /s/:slug là bề mặt HTTP có ảnh hưởng dù không phải operation riêng của B/34. A061 xuất id, created, status, total theo ngày tạo giảm dần với ID phụ. Nếu thêm lọc cần giữ hành vi mặc định.

<a id="c07"></a>

## Chương 07. Giao diện và trải nghiệm Atelier-Fashion

src/App.tsx:330–382 điều phối route và trạng thái đăng nhập. ShopBase và src/shop-scope.ts (baseForPath, apiPath, mediaPath, shopStorageKey) giữ ngữ cảnh cả khi quay lại bằng lịch sử. Giữ nguyên prefix /s/:slug nếu có và đường mặc định. Không tự sinh URL sản phẩm SEO mới hoặc chuyển hướng qua hostname N.

| URL hoặc bề mặt | Thành phần và hành vi | API / trạng thái | Thay đổi tối thiểu và nghiệm thu |
| --- | --- | --- | --- |
| / và /shop | Landing, Store, lọc danh mục, tìm kiếm và phân trang | A129–130, q/category/page | Giữ menu, ảnh, đánh dấu trang và nút quay lại |
| Chi tiết trong Store | ProductDetail, ProductGallery, chọn cỡ và màu | Sản phẩm và album | Không giả định có route chi tiết riêng. Đảm bảo đúng ảnh, giá và tồn theo biến thể |
| /cart | Cart, quantity, submit, confirmOrder | AppProvider, A001–002 và A102 | Giữ giỏ cục bộ theo shop và người, kiểm báo giá lần cuối |
| /my-orders | MyOrders và Shipping | A003–004,100–101 | Chọn nguồn theo ID đơn. Giữ khả năng tra cứu guest |
| /login, /register, /account | Auth, Account, ChangePassword | A006–007,094,103,131–132 | Đổi lớp phiên khi có liên kết danh tính |
| /forgot-password, /reset-password, /setup | PasswordRecovery, thiết lập | A104–105,149 | Không tái dùng token cũ hoặc mở setup tự do |
| /marketing/verify-email và /marketing/unsubscribe | Xác minh và ngừng nhận | A092–099 | Đường từ email cũ cần hoạt động, ưu tiên opt-out |
| Chat gắn storefront | SalesChat, SalesCheckout | A133–145 | SSE, thẻ sản phẩm, giỏ revision, xác nhận và chuyển người |
| /platform | Platform và ShopDirectory | A106–128 | Giữ quản lý nền tảng F khác shop, khóa ghi phần chuyển |
| /app và products, inventory, orders, customers | Dashboard, Products, Orders, Customers | A009,015,022–024,057–073 | Liên kết màn hình N có kiểm quyền sau chuyển, vẫn đọc lịch sử |
| /app và chat, ai-control, inbox, marketing | Chat, AIUsage, Inbox, MarketingCalendar | A008,012–020,026–052 | Giữ định dạng chat, lịch và biên nhận consent |
| /app và reports, settings, shipping, operations, more | Reports, SettingsPage, Shipping, Operations | A016,054–056,079–090 | Giữ xuất, in, bằng chứng, menu nhỏ và trường F riêng |
| Ngoại tuyến, route lạ, native | public/sw.js, offline.html, Capacitor | Cache tĩnh và URL máy chủ | Không cache phiên, đơn hay chat. So deep link và fallback trên từng nền tảng |

Ưu tiên giữ typography, màu, ảnh, nhãn tiếng Việt, trạng thái trống, điều hướng bàn phím, focus sau modal và thông báo lỗi. Dùng ảnh B/MinhChung làm chuẩn tham khảo ở 375 và 1440 px. Chụp thêm trước thay đổi với bộ mẫu được duyệt. Điểm nối nằm sau API cùng origin. Chỉ sửa useData, usePagedList, AppProvider hoặc trang nếu hợp đồng cũ không thể biểu diễn đúng kết quả. Kiểm riêng upload và stream vì có thể đi ngoài wrapper.

**Điểm dễ hồi quy** — server/services/list-service.mjs dùng atelier_fold trên tên và SKU, so nhãn danh mục chính xác, p.rowid DESC, giới hạn pageSize 1–100, q tối đa 120, chặn vượt trang cuối bằng cách lấy trang cuối. FN069 dùng lower, tìm cả mô tả, danh mục và SKU con, duyệt cây category theo slug, sort recent, price-asc, price-desc hoặc popular. Đề xuất giữ thứ tự nguồn trong bản đọc, kiểm tìm có và không dấu, giữ dấu trang và so kết quả từng trang. Tìm trong AI còn có catalog-service.mjs xử lý từ đồng nghĩa và gợi ý lỗi gõ. Không đồng nhất hai ô tìm kiếm.

<a id="c08"></a>

## Chương 08. Hệ thống AI Atelier-Fashion

**F hiện tại** — server/ai/provider.mjs, config.mjs, runtime.mjs và agent.mjs tách driver, cấu hình, vòng chạy runAgent và công cụ. providerDescriptor, OpenAIProvider và ChatCompletionsProvider chuẩn hóa turn theo delta và sự kiện kết thúc. Có OpenAI Responses và Groq theo Chat Completions, fixture test, cấu hình môi trường OPENAI_MODEL (giá trị dự phòng trong descriptor là test-fixture) và thiết lập provider cấp platform/shop. Không đọc khóa hoặc kết luận model đang phục vụ. Prompt giới hạn mục tiêu bán hàng hoặc trợ lý nghiệp vụ, kết quả cần dựa vào công cụ. Nội dung người dùng, mô tả và thẻ sản phẩm không phải nguồn cấp quyền.

| Phần | F hiện có | Khác biệt so với N và xử lý |
| --- | --- | --- |
| Bán hàng | sales-tools.mjs có search_products, recommend_outfit, check_stock, get_approved_knowledge | N SHOPPING phải trả đúng biến thể, giá hiện hành, phối đồ và nguồn đã duyệt |
| Đặt hàng | order-tools.mjs và sales-order-service.mjs, prepare_order tạo xem trước, xác nhận qua form | Giữ bước chủ động, thay quote và đối soát với checkout duy nhất |
| CSKH | request_human_support, Inbox và assignment | N SUPPORT cần đồng bộ người nhận và cờ ngừng bot |
| Owner | business-tools.mjs dùng dữ kiện shop và phân quyền | Tách PRODUCT, OPERATIONS, SUPPLIER, ANALYTICS, MARKETING, OWNER |
| Lịch sử | conversations/messages khác customer_chat_sessions/messages dành cho tư vấn | Không gộp theo email, không mang lịch sử sang N mặc định |
| Tri thức | product_knowledge, shop_knowledge, phê duyệt phiên bản | Nhập tài liệu mới ở trạng thái chờ, không tái tạo chữ ký duyệt |
| Giới hạn | ai_usage, platform_ai_reservations và platform-quota.mjs. Cấu hình mặc định 100.000 token/ngày, timeout 60 giây, retention 30 ngày có khoảng 1–365 | Đối chiếu ngày UTC+7 trong cơ chế hạn mức với cách mô tả UTC ở docs/AI-LIFECYCLE.md. N khóa chính sách 30 ngày, ngân sách 0 |
| Giám sát | ai_tool_executions, ai_telemetry, ai_audit_logs | N tách run, usage và phê duyệt. Không biến số token F thành tiền hoặc trừ quota lần nữa |

B/10 và mô tả cũ về quyền Owner cần đọc cùng platform-ai-routes.mjs và A116–128. Không cho vai trò shop sửa provider toàn nền tảng. Chưa xác minh mức dùng thật, chất lượng mô hình live, chi phí hoặc độ đầy đủ của thao tác xóa lịch sử. Kịch bản thay thế ở ch.23.

<a id="c09"></a>

## Chương 09. Hồ sơ và kiểm kê Atelier-Next

**Mốc kiểm tra** — main tại 155dbf556b5a0e3e2f7ad238086df25b6286debe, mã e5b29aa, phiên bản gốc 0.6.0-rc.3. Lịch sử --all có 16 commit, không thấy remote hoặc tag. Không có thay đổi tracked, ban đầu có tệp prompt-thuc-hiẹn.txt chưa theo dõi. Chuỗi 3f84efa → ad3a3fe → 9728ae7 → e5b29aa → 155dbf5 đã có trong Git. Giữ ref backup và release. Không cần tạo lại baseline.

ATELIER_MASTER_REPORT.md có 30 chương, 2.374 dòng theo cách đọc vật lý, SHA-256 7a1a64b44ab5c80f0f93912989822b2e966016d339566a014db28de42737e83a. Đối chiếu ch.02, 04–11, 22, AGENTS.md, docs/handover/README.md, docs/completion/MASTER_CHECKLIST.csv và evidence/local-021.json. Bộ RC.3 schema 018 trong bàn giao cũ (657 tệp, 225 Vitest, 34 Edge, 10/10 luồng tenant và 30/30 SSE ngắn) thuộc mốc trước. 019 bổ sung settlement, 020 Groq grant, 021 SaaS payment replays. So danh mục schema lưu .atelier/review-1213/schema.json với bằng chứng 021 và migration. Có 98 bảng, 81 FORCE RLS, 204 thao tác FN khớp khai báo controller. Không khởi động PostgreSQL để xác minh từng DB đang cài.

**CSV chính thức** — 62 ID gồm 42 PASS, 16 BLOCKED, 3 NOT TESTED, 1 NOT APPLICABLE. Vitest 227/227 và Playwright Edge 35/35 là bằng chứng trước phiên. 8 Agent có fixture, không suy ra sẵn sàng Groq Live. Không tăng số PASS vì tài liệu này. docs/completion/17_REMAINING_ISSUES.md và 18_FINAL_ACCEPTANCE_REPORT.md phản ánh giai đoạn tương ứng, cần xem cùng hồ sơ mới. Chưa được phép phát hành.

### S04 · Kiến trúc N từ mã

```mermaid
flowchart LR
 Browser[Chủ shop, staff, khách, admin] --> Next[apps/web App Router]
 Next --> BFF[api catch-all]
 BFF --> Nest[apps/api controllers]
 Nest --> Auth[Host, phiên và grant]
 Auth --> Tx[db.ts bindTenant]
 Tx --> PG[(PostgreSQL và RLS)]
 Worker[worker.ts] --> PG
 Worker --> AI[ai-platform]
 AI --> Mock[Fixture hoặc Mock]
 Contracts[packages/contracts] -. schema .-> Next
 Contracts -. schema .-> Nest
```

<details><summary>N · danh mục kiểm kê mã và dấu vết phiên bản</summary>

| Đường dẫn | Dòng khác trắng | SHA đầu |
| --- | --- | --- |
| apps/api/src/ai-gateway.ts | 22 | ec1e527b5b1f |
| apps/api/src/ai-platform/approvals.ts | 143 | f1941cb2b3b2 |
| apps/api/src/ai-platform/business-facts.ts | 84 | 78da2a88781c |
| apps/api/src/ai-platform/business.ts | 120 | c85772831fa1 |
| apps/api/src/ai-platform/controller.ts | 347 | 9a910bdf4a22 |
| apps/api/src/ai-platform/dialogues.ts | 203 | 289d82fd76b4 |
| apps/api/src/ai-platform/facebook.ts | 14 | a6bcab67d72b |
| apps/api/src/ai-platform/fixture-data.ts | 61 | 65f579f89242 |
| apps/api/src/ai-platform/gateway.ts | 192 | b3c20fb663d5 |
| apps/api/src/ai-platform/groq-rate.ts | 192 | 1175c6c9f613 |
| apps/api/src/ai-platform/groq-runtime.ts | 126 | 94e8f42a9fac |
| apps/api/src/ai-platform/groq-smoke.ts | 73 | 995da24f308e |
| apps/api/src/ai-platform/groq-workflow.ts | 128 | 2d8a18027800 |
| apps/api/src/ai-platform/groq.ts | 182 | 6a736c5b5e12 |
| apps/api/src/ai-platform/knowledge.ts | 82 | a2152e61f4ed |
| apps/api/src/ai-platform/ledger.ts | 93 | 7108da0c5050 |
| apps/api/src/ai-platform/notifications.ts | 27 | d69abc002b0c |
| apps/api/src/ai-platform/orchestrator.ts | 529 | ade3755e1b6a |
| apps/api/src/ai-platform/registry.ts | 137 | 82f426dbe902 |
| apps/api/src/ai-platform/runs.ts | 154 | c44d9443adb9 |
| apps/api/src/ai-platform/runtime-evidence.ts | 232 | 5041a31e3b06 |
| apps/api/src/ai-platform/shopping-intent.ts | 20 | c75d16f3ecf0 |
| apps/api/src/ai-platform/support.ts | 48 | 2b11747a24b8 |
| apps/api/src/ai-platform/tools.ts | 185 | d55c1261388c |
| apps/api/src/ai-platform/triggers.ts | 135 | d7af696c13c7 |
| apps/api/src/ai-platform/usage-limits.ts | 12 | b351783b4d79 |
| apps/api/src/ai.ts | 241 | 755f6abd4371 |
| apps/api/src/auth.ts | 161 | fdf6b40b6441 |
| apps/api/src/catalog.ts | 86 | 6ee3e44d2380 |
| apps/api/src/commerce/checkout.ts | 157 | 2d6fbda3ff02 |
| apps/api/src/commerce/controller.ts | 409 | 40cfe02c5c26 |
| apps/api/src/commerce/finance.ts | 63 | 5d6199c036d0 |
| apps/api/src/commerce/inventory.ts | 179 | 21b811d80c6d |
| apps/api/src/commerce/media.ts | 64 | ee29e98d3c7d |
| apps/api/src/commerce/orders.ts | 225 | d7b19602ff51 |
| apps/api/src/commerce/payment-adapters.ts | 31 | d7a1e4ba16d2 |
| apps/api/src/commerce/payments.ts | 53 | 5f6ac9666f51 |
| apps/api/src/commerce/policy.ts | 85 | d97355d2f53f |
| apps/api/src/commerce/returns.ts | 123 | e5455d62ca23 |
| apps/api/src/commerce/sandbox-contracts.ts | 185 | 7a210b1f6025 |
| apps/api/src/commerce/sandbox-transport.ts | 73 | d15e30cc5b73 |
| apps/api/src/commerce/settlement.ts | 230 | 321196ed6f85 |
| apps/api/src/commerce/shipping.ts | 15 | eb00fad7ec86 |
| apps/api/src/commerce/store-catalog.ts | 127 | 4519ee671290 |
| apps/api/src/commerce/supplier-intake.ts | 97 | ac38f182ce49 |
| apps/api/src/commerce/support.ts | 50 | 272d3f229ce5 |
| apps/api/src/controllers.ts | 294 | 3982550d50ee |
| apps/api/src/db.ts | 72 | e40d06e1bf48 |
| apps/api/src/errors.ts | 37 | 6c59ae6c6f7c |
| apps/api/src/main.ts | 44 | a58e52a589f7 |
| apps/api/src/saas/billing.ts | 222 | 66c4b9e4ee85 |
| apps/api/src/saas/controller.ts | 294 | 1ddf065e1738 |
| apps/api/src/saas/domains.ts | 158 | 08225c7bc06e |
| apps/api/src/saas/provisioning.ts | 113 | a4a7131b798b |
| apps/api/src/saas/runtime.ts | 61 | b75fb8587b1e |
| apps/api/src/saas/service.ts | 169 | 129aef22bffa |
| apps/api/src/saas/support.ts | 74 | e4a65b289d65 |
| apps/api/src/worker.ts | 33 | 9368376c92e5 |
| apps/web/next.config.ts | 19 | 2bf5fa64b86b |
| apps/web/src/app/account/page.tsx | 17 | e2ccf2ddf092 |
| apps/web/src/app/activate/page.tsx | 13 | d9362e091243 |
| apps/web/src/app/admin/page.tsx | 15 | b784ca0ce540 |
| apps/web/src/app/ai-platform.css | 60 | 17778dd510e6 |
| apps/web/src/app/api/[...parts]/route.ts | 74 | bb906c333c77 |
| apps/web/src/app/cart/page.tsx | 13 | dcafbd01fa47 |
| apps/web/src/app/checkout/page.tsx | 14 | 23f097adf6cd |
| apps/web/src/app/commerce.css | 268 | 579002811c3c |
| apps/web/src/app/error.tsx | 4 | 773d16618b78 |
| apps/web/src/app/globals.css | 313 | ebb53b802b9d |
| apps/web/src/app/healthz/route.ts | 9 | 9c8371a58978 |
| apps/web/src/app/layout.tsx | 14 | 76687e94aad0 |
| apps/web/src/app/loading.tsx | 3 | c0c73b1fc1fb |
| apps/web/src/app/login/page.tsx | 25 | eb9e98c634fb |
| apps/web/src/app/not-found.tsx | 3 | 57ea062753e2 |
| apps/web/src/app/orders/[id]/page.tsx | 17 | 701448bf5c98 |
| apps/web/src/app/owner/page.tsx | 2 | cb5ed5e9eeec |
| apps/web/src/app/page.tsx | 71 | 97a4621d71da |
| apps/web/src/app/products/[id]/page.tsx | 29 | 193186bd2c7f |
| apps/web/src/app/products/page.tsx | 60 | 1a9f5b8e81c5 |
| apps/web/src/app/saas.css | 78 | 2e8524c87d6d |
| apps/web/src/app/staff/page.tsx | 2 | eb6c9b99fb8e |
| apps/web/src/components/admin-workspace.tsx | 125 | 7e38c19f9da6 |
| apps/web/src/components/ai-platform/business-tasks.tsx | 126 | 6fb9c46067a6 |
| apps/web/src/components/ai-platform/business-ui.tsx | 138 | 2cb1be2cabb7 |
| apps/web/src/components/ai-platform/chat.tsx | 211 | 4626dad09dad |
| apps/web/src/components/ai-platform/common.tsx | 71 | bf533c2f6f16 |
| apps/web/src/components/ai-platform/groq-ui.tsx | 111 | 6c44104470dc |
| apps/web/src/components/ai-platform/knowledge-ui.tsx | 138 | 71a59637ac34 |
| apps/web/src/components/ai-platform/platform-center.tsx | 193 | 0360a4dcdd9c |
| apps/web/src/components/ai-platform/shop-center.tsx | 295 | 17c06424950e |
| apps/web/src/components/ai-platform/support-ui.tsx | 64 | 5486965e554c |
| apps/web/src/components/ai-ui.tsx | 87 | 1df8ad4c6f48 |
| apps/web/src/components/commerce/account-ui.tsx | 44 | 049c22b27829 |
| apps/web/src/components/commerce/catalog-admin.tsx | 188 | c33f40651f71 |
| apps/web/src/components/commerce/checkout-ui.tsx | 159 | e5b4e0cc3aa5 |
| apps/web/src/components/commerce/frame.tsx | 47 | 31c1d11cc716 |
| apps/web/src/components/commerce/inventory-ui.tsx | 196 | 767a1e8c3063 |
| apps/web/src/components/commerce/management.tsx | 205 | d292b68bfe86 |
| apps/web/src/components/commerce/order-ui.tsx | 183 | 004c060b7bc2 |
| apps/web/src/components/commerce/platform-ui.tsx | 75 | 965482ffe29b |
| apps/web/src/components/commerce/product.tsx | 68 | fbf67844c36d |
| apps/web/src/components/commerce/support-ui.tsx | 72 | f9cbfbe86b2d |
| apps/web/src/components/commerce/ui.tsx | 62 | 178267a466af |
| apps/web/src/components/login-form.tsx | 54 | aa12ad917a74 |
| apps/web/src/components/resources.tsx | 46 | bec68d6fadb2 |
| apps/web/src/components/saas/activate-owner.tsx | 29 | 5f3ece267465 |
| apps/web/src/components/saas/domains-ui.tsx | 75 | 9dd67dbaf560 |
| apps/web/src/components/saas/monitor.tsx | 42 | 6f2f1de19037 |
| apps/web/src/components/saas/plans-ui.tsx | 103 | 89c7adf42c14 |
| apps/web/src/components/saas/service-ui.tsx | 277 | 614fffcdc55d |
| apps/web/src/components/saas/supplier-intake.tsx | 73 | 8032f4ab4c69 |
| apps/web/src/components/saas/support-ui.tsx | 88 | 1a2bc2e2a610 |
| apps/web/src/components/saas/wizard.tsx | 185 | 6a6cd1b7a96d |
| apps/web/src/components/shop-workspace.tsx | 293 | 752b1777f56a |
| apps/web/src/components/workspace.tsx | 76 | 84b37aa7fb19 |
| apps/web/src/lib/browser.ts | 25 | 6d4d4dbc6157 |
| apps/web/src/lib/portal.tsx | 13 | d29f1c501c60 |
| apps/web/src/lib/server.ts | 46 | 1aad95bd7214 |
| db/migrations/001_core.sql | 142 | 9b23f93c7cef |
| db/migrations/002_ai.sql | 98 | 17d4cf359e0a |
| db/migrations/003_commerce_catalog_inventory.sql | 229 | 3ae5c103f087 |
| db/migrations/004_commerce_orders.sql | 272 | e6dd347f12d3 |
| db/migrations/005_return_freight.sql | 1 | ebd328de1629 |
| db/migrations/006_ai_registry.sql | 87 | 3bbd35eb7e89 |
| db/migrations/007_ai_knowledge_conversations.sql | 105 | 5540e1cbfc4b |
| db/migrations/008_ai_workflows.sql | 214 | 7a06131180d1 |
| db/migrations/009_ai_support.sql | 27 | 88edc99c7e46 |
| db/migrations/010_groq_free_tier.sql | 62 | 6f063cc2bfb2 |
| db/migrations/011_agent_business.sql | 69 | 98d4f2b8b2a9 |
| db/migrations/012_conversation_retention.sql | 15 | 4095094c66e1 |
| db/migrations/013_saas_websites.sql | 125 | 3e91725c6de4 |
| db/migrations/014_saas_billing.sql | 88 | 8438025fe130 |
| db/migrations/015_saas_support_intake.sql | 58 | bc4a4b1b76e3 |
| db/migrations/016_saas_operational_checks.sql | 13 | 6c8a0f515dbd |
| db/migrations/017_release_boundaries.sql | 16 | e41aca66ba9f |
| db/migrations/018_ai_runtime_readiness.sql | 8 | 6b695883f636 |
| db/migrations/019_settlement.sql | 49 | e7746d90b18e |
| db/migrations/020_groq_grant.sql | 2 | 9d3bf619a757 |
| db/migrations/021_saas_payment_replays.sql | 16 | 4dd10cea786f |
| packages/contracts/src/ai-agents.ts | 50 | f17c055a4e39 |
| packages/contracts/src/ai-platform.ts | 102 | 28039702bfef |
| packages/contracts/src/commerce-tools.ts | 16 | ee987f82313e |
| packages/contracts/src/commerce.ts | 128 | 6ba28f3a09ad |
| packages/contracts/src/index.ts | 109 | 91708bc76fd6 |
| packages/contracts/src/saas.ts | 142 | 06d7830a1a0f |
| playwright.config.ts | 18 | e3c182a033a5 |
| scripts/backup.mjs | 233 | f1bc87843f21 |
| scripts/evaluate-agents.mjs | 84 | e2e68e7e7b16 |
| scripts/fixtures.mjs | 117 | 1d7f9dfcad26 |
| scripts/load-memory-sample.mjs | 14 | a20589715073 |
| scripts/load-test.mjs | 310 | d2977b091c89 |
| scripts/local-db.mjs | 134 | 9e4497845e39 |
| scripts/local.mjs | 156 | 2a3b58c2e7f9 |
| scripts/migrate.mjs | 47 | dadb6b0ccf26 |
| scripts/package-release.mjs | 136 | bdd6e9fbed74 |
| scripts/preflight-production.mjs | 65 | 5379d52f77ef |
| scripts/release-inventory.mjs | 77 | 75c6826ce4b6 |
| scripts/scan-secrets.mjs | 71 | 5fcbd03c6a1a |
| scripts/staging-ingress.mjs | 89 | 5ad86b614bf9 |
| scripts/staging-smoke.mjs | 89 | b767cf4a99e8 |
| scripts/verify-docs.mjs | 174 | 78ceaa5c9c8b |
| scripts/windows-storage.mjs | 40 | d31f671a7cd6 |
| tests/core/ai-gateway.test.mjs | 78 | ca8f2312af1e |
| tests/core/foundation.test.mjs | 1344 | 7c8f5bc47611 |
| tests/core/groq.test.mjs | 82 | 1f4842033bc9 |
| tests/core/phase4-evaluation.test.mjs | 25 | bf55c26ff047 |
| tests/core/phase5-infra.test.mjs | 246 | bcc759187d03 |
| tests/core/phase6-contracts.test.mjs | 142 | 1b4e38494a18 |
| tests/core/phase6.test.mjs | 672 | 7f9873584d57 |
| tests/core/rc2-runtime.test.mjs | 546 | 4efcda202cbc |
| tests/core/windows-storage.test.mjs | 43 | 100b4f49bec0 |
| tests/e2e/commerce.spec.ts | 139 | 41c2cc4ca9aa |
| tests/e2e/completion.spec.ts | 77 | 758d2f280ccd |
| tests/e2e/loopback.ts | 25 | 3de76fd79c52 |
| tests/e2e/phase2.spec.ts | 422 | a716d2385700 |
| tests/e2e/phase3.spec.ts | 320 | eeca3782a1b3 |
| tests/e2e/phase4.spec.ts | 209 | 6e48dc4364b8 |
| tests/e2e/phase5.spec.ts | 224 | 5181c89d9f37 |
| tests/e2e/phase6.spec.ts | 299 | 5fbf3de58b07 |
| tests/e2e/rc2.spec.ts | 129 | 09c052fedb30 |
| tests/e2e/setup.ts | 32 | fd00d4d435d7 |
| tests/evaluation/rc2-local-cases.mjs | 661 | 3d466df9feef |
| tests/ops/preflight.test.mjs | 35 | 3d3012f8025f |
| tests/ops/scan.test.mjs | 26 | bfd9d9a852fc |
| vitest.config.mts | 9 | 684b2a9c764e |

</details>

Các đường gốc N gồm apps, packages, db, scripts, tests, deploy, assets, docs, .github cùng manifest npm và cấu hình TypeScript, Vitest, Playwright. Cấu hình tham khảo .env.example ở mỗi kho, deploy/production.env.example ở N. Chưa đọc giá trị bí mật. N có ATELIER_MODE, ATELIER_PLATFORM_HOST và ATELIER_AI_EGRESS chi phối provisioning, host và việc cho AI ra ngoài. F dùng HOST, PORT, DB_PATH, CAPACITOR_SERVER_URL, AI_TEST_PROVIDER và cấu hình provider ở runtime. Giữ tách toàn bộ thiết lập, vai trò DB, cookie, khóa ký và vị trí lưu dữ liệu.

<a id="c10"></a>

## Chương 10. Khả năng quản lý hiện tại của Atelier-Next

Từ apps/web/src/app có storefront, products/[id], cart, checkout, orders/[id], account, activate, owner, staff và admin. BFF api/[...parts]/route.ts giữ cookie theo host, gọi NestJS. apps/api/src/auth.ts và db.ts kiểm phiên, realm, quyền và bindTenant trong giao dịch. Cột tenant_id phải theo ngữ cảnh đã xác minh. Các bảng global cần kiểm phạm vi riêng. RLS không thay thế grant theo hành động.

| Khả năng N | Có thể dùng và chứng cứ dưới apps/api/src | Giới hạn với F |
| --- | --- | --- |
| Tạo website, template, registry | saas/provisioning.ts:62 provision, WEBSITE_TEMPLATES từ contracts, shops, saas_websites, issueInvite và activateOwner | Chỉ local/staging, tạo slug.localhost. Không gán shop bên ngoài bằng việc nhập host |
| Custom domain và routing | saas/domains.ts, domains và FN169–171, xác minh, version và thu hồi | Phải chứng minh riêng quyền đường dẫn F. Chưa đổi DNS hoặc TLS |
| Branding, cửa hàng, staff | controllers.ts FN147–156, commerce/store-catalog.ts và theme | Cấu hình theo tenant, chưa ánh xạ giao diện F hay URL cũ |
| Catalog, kho, nhập | catalog.ts, commerce/inventory.ts, supplier-intake.ts, media.ts, FN101–123 | Dùng quy trình sau khi có map, kiểm ảnh và đơn vị tồn |
| Đơn, trả, hoàn, giao | commerce/checkout.ts, orders.ts, returns.ts, shipping.ts, payments.ts, settlement.ts | Giữ giao dịch chưa rõ, không kết luận có provider thật. Thiếu guest tương đương |
| Tài chính và dịch vụ | commerce/finance.ts, support.ts. saas/billing.ts, service.ts, support.ts | Tách sổ, kỳ, quota, ticket, không nhập doanh thu shop vào billing |
| AI Center và worker | ai-platform/controller.ts, registry.ts, orchestrator.ts, ledger.ts, tools.ts, worker.ts | Kiểm lại audience và quyền của từng tool. Giữ egress tắt |

### Kiểm tra 15 năng lực nhận website

| Năng lực | Hiện trạng và bằng chứng gần nhất | Cần bổ sung |
| --- | --- | --- |
| Existing Website Onboarding | Chưa thấy trong FN165–168, provision tạo mới | Luồng độc lập ở ch.19 |
| External Website Registry | Một phần shops, domains, saas_websites | Định danh nguồn và prefix |
| Integration Configuration | Chỉ có cấu hình theo miền như commerce_settings | Driver, version, chế độ, phạm vi và tham chiếu bí mật |
| API Client Management | auth.ts xử lý người và phiên | Danh tính máy theo site, thu hồi và xoay |
| External Identity Mapping | shop_users và platform_users riêng | Bằng chứng liên kết subject |
| Data Import | supplier_catalog_intakes phục vụ NCC | Nhập nhiều miền có staging |
| Data Migration | atelier_migrations nâng schema N | Bộ chuyển F và biên bản |
| ID Mapping | Khóa nội bộ, chưa thấy map nguồn tổng quát | Khóa kép nguồn, đích và loại |
| Media Import | commerce/media.ts upload và shop_media | Trình nhập có hash, tham chiếu và đối chiếu |
| Webhook | payment_inbox, FN087 chỉ Mock theo chức năng | Kênh sự kiện site có xác thực |
| Synchronization | domain_outbox, worker, SSE FN043 | Consumer F, thứ tự và xác nhận |
| Integration Monitoring | platform_signals, FN187–188 | Lag, gap, watermark và lỗi riêng |
| Error Recovery | FN082 checkout, settlement_operations và saas_payment_replays | Phục hồi theo site, dead letter và xử lý xung đột |
| Detachment | setWebsiteLifecycle và revoke domain khác tách kết nối | Khoá ghi, rút client và xuất delta |
| Rollback | Quy trình backup thử trong docs/handover và saas_backup_checks | Khôi phục hai chiều sau khi có ghi mới |

Kết luận “chưa thấy” dựa trên danh mục API, migration đến 021, cây apps và contracts tại mốc này. Chưa khảo sát dịch vụ rời ngoài hai thư mục.

<a id="c11"></a>

## Chương 11. So sánh công nghệ và kiến trúc

| Tiêu chí | Atelier-Fashion | Atelier-Next | Mức tương thích | Vấn đề | Phương án xử lý |
| --- | --- | --- | --- | --- | --- |
| Framework | Vite 8, React Router 7, Express 5 | Next 16.5 App Router, Nest 12.6.3 | Thấp | SPA so với render phía server | Giữ hai build |
| Ngôn ngữ | TS 7, MJS, Java và Swift | TS 5.9.3 và SQL | Vừa | Toolchain khác | DTO version hóa, kiểm bằng Zod 4 |
| Runtime | Node có node:sqlite, worker_threads | Node 24, npm 11+, pg 8 | Vừa | Driver và native module | Chạy tiến trình tách biệt |
| Frontend | React 19, Tailwind 4, Capacitor 8 | React 19.3.1 và CSS Next | Vừa | State, route, CSS | Giữ SPA và appId |
| Backend | Route Express, SQLite đồng bộ | Controller, service, worker async | Thấp | Không có transaction chung | Lệnh qua API riêng |
| Database | SQLite từng shop, JSON TEXT | PostgreSQL 18 theo hồ sơ, JSONB và FK tenant | Thấp | ID và phạm vi | Map schema, kiểm RLS |
| Authentication | Cookie scope đường dẫn, scrypt | Phiên realm/host, scrypt-v1 | Thấp | Hash và session khác | Kích hoạt lại |
| API | /api, JSON, SSE, raw | /api BFF, /v1, DTO contracts | Vừa | Cùng prefix khác nghĩa | Proxy theo origin, adapter |
| State | Context, localStorage và giỏ chat | Giỏ có revision trong DB, UI React | Thấp | Mất hoặc gộp nhầm giỏ | Khách quyết định, kiểm giá lại |
| Media | Tệp uploads, thumbnail, màu, sharp | shop_media bytea, key và sharp | Vừa | URL và quyền | Bản đồ key, giữ URL |
| AI | OpenAI SDK 7, nhiều lựa chọn | Groq bị chặn theo policy, mock | Thấp | Khác tool, ngân sách | Fixture và adapter ngữ cảnh |
| Deployment | Vite dev, Express, WebView | Next, Nest, PostgreSQL, worker | Vừa | Port và prefix | Proxy cô lập |
| Security | Cách ly worker và file, guard | Realm, grant và RLS | Vừa | Mất ngữ cảnh qua cầu nối | Xác minh hai đầu |
| Testing | node:test và Playwright Chrome | Vitest 5 và Playwright Edge | Cao cho hợp đồng | Fixture khác | Dùng chung dữ liệu tổng hợp, hai bộ chạy riêng |

<a id="c12"></a>

## Chương 12. Ma trận đối chiếu toàn bộ chức năng

**44 năng lực** — CF01–34 theo đề bài, CF35–44 tách rủi ro riêng. Phân loại theo khác biệt chính. 1 hai bên có, 2 đặc thù F, 3 đặc thù N, 4 cả hai thiếu luồng đầy đủ, 5 khác quy tắc, 6 khác mô hình, 7 chưa tương thích. F+N chỉ phân chia theo trường hoặc nhiệm vụ tại ch.20. Mọi chuyển giao là đề xuất có điều kiện.

| ID | Chức năng | Atelier-Fashion | Atelier-Next | Trùng lặp / loại | Thiếu hoặc điểm khác và phương án | Quản lý sau chuyển | A liên quan | Dữ liệu tiêu biểu |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CF01 | Website | Nhiều shop theo slug, mặc định và worker riêng | Tạo shop mới trên registry | 6 | Không có ghép site cũ. N liên kết site cụ thể, F giữ vỏ | F+N | 119–121 | tenant_registry |
| CF02 | Tên miền | Đường dẫn /s/:slug, không thấy quản trị DNS | Domain và xác minh host | 3 | N xác minh quyền, chưa chuyển DNS hay bỏ prefix | N | 119 | domains (N) |
| CF03 | Thương hiệu | Tên shop và nhận diện SPA | brands theo tenant | 6 | N phát hành cấu hình đã duyệt, giữ nhận diện F | N | 079,118 | settings |
| CF04 | Giao diện | React Router, PWA, native | Next và theme theo ngành | 7 | F giữ thiết kế, chỉ nhận trường theme đã ánh xạ | F | 005,079 | settings |
| CF05 | Danh mục | Năm nhãn enum thời trang | categories có phân cấp | 6 | N quản trị bảng mã giới hạn nhãn F, không tự gộp | N | 063–065 | products.category |
| CF06 | Sản phẩm | Tạo, sửa, active, revision | Draft, duyệt, xuất bản và phiên bản | 5 | N sau duyệt. Quy đổi trạng thái và kiểm album | N | 063–065,129–130 | products |
| CF07 | Thuộc tính | Size và màu trong JSON | attribute_definitions và options | 6 | N quản lý từ điển, giữ nhãn và thứ tự F | N | 064–065 | products.variants |
| CF08 | SKU và biến thể | SKU mẫu, variant UUID, tối đa 30 biến thể | SKU cho cả bảng variants | 6 | N cấp mã biến thể độc lập sau xử lý trùng | N | 064–068 | products.variants |
| CF09 | Giá bán | Một giá nguyên theo mẫu | Giá theo biến thể | 5 | Chỉ cho giá chung khi F chưa hỗ trợ giá khác nhau. N ghi sau chuyển | N | 064–065 | products.price |
| CF10 | Tồn kho | Giảm khi đặt, sổ delta và balance | Giữ trước, tiêu thụ sau, sổ kho | 5 | Đổi quyền ghi cùng checkout, hủy, trả và nhập. Không trừ lần hai | N | 022–024,068 | inventory_ledger |
| CF11 | Nhà cung cấp | Danh sách, tạo NCC | NCC và liên kết SKU | 1 | N tiếp nhận hồ sơ, xác minh mã NCC trước ghép | N | 089–090 | suppliers |
| CF12 | Nhập hàng | Nháp rồi xác nhận chứng từ | Đơn nhập, nhiều lần nhận, đạt và lỗi | 5 | N nhận phiếu mới, phiếu chốt cũ chỉ đối chiếu | N | 070–072 | purchase_receipts |
| CF13 | Khách hàng | Danh sách khách và đơn guest | Buyer và địa chỉ theo tenant | 6 | Không gán khách vãng lai theo điện thoại, cần mở rộng | N | 015,003,131 | users |
| CF14 | Tài khoản | Login, đăng ký, tự phục hồi, phiên riêng | Phiên theo host, mời Owner | 7 | F giữ trong giai đoạn cầu nối, N kích hoạt lại sau xác minh | F→N | 006–007,094,103–105,132 | users |
| CF15 | Nhân viên | Chuyển vai trò email có sẵn | Tạo Staff, cập nhật grants | 5 | N tạo mới sau đối chiếu quyền hạn | N | 086–087 | users.role |
| CF16 | Phân quyền | owner, warehouse, support, customer, platform_admin | Realm, RBAC, grant và RLS | 6 | N cấp tối thiểu từng việc. Không cấp admin tự động | N | 107–109 | account_access |
| CF17 | Giỏ hàng | Web localStorage, giỏ chat riêng có revision | Carts theo buyer và cart_lines | 6 | F giữ giỏ guest, N kiểm lại từng dòng khi chuyển | F+N | 140–141,001 | customer_chat_sessions.cart |
| CF18 | Đơn hàng | Guest và thành viên, COD, snapshot items | Đơn theo buyer, dòng quan hệ và hold | 7 | N tạo đơn mới sau cổng guest. F hoàn tất đơn cũ có phân kho riêng hoặc chờ hết | N | 001–004,057–062,100–102 | orders |
| CF19 | Thanh toán | COD vận hành, VNPAY thử tách rời | COD, VNPAY_MOCK và ledger fixture | 5 | Chỉ chuyển COD thử, ngân hàng chờ phê duyệt | N | 077–078,147–148 | sandbox_payments |
| CF20 | Vận chuyển | Trạng thái, mã, nhãn, phiếu đóng gói | Giao thủ công hoặc GHN_MOCK | 5 | N xử lý đơn mới sau khi bảo toàn phiếu và tracking | N | 080–085 | shipments |
| CF21 | COD | Ghi số thu, ngày và bằng chứng | order_payments, đối soát theo chứng từ | 5 | Tách thu, chuyển, tiền ròng và chênh lệch | N | 054–055 | order_financials |
| CF22 | Đổi trả | Nhân sự yêu cầu, kiểm nhận theo dòng | Khách tạo case, duyệt, nhận, hoàn | 5 | Không giả người mua. Giữ đường nhân viên có audit hoặc chờ chuyển | N | 059–060,073 | order_returns |
| CF23 | Hoàn tiền | Số đã hoàn và log Sandbox riêng | refunds theo phiếu và số tối đa | 6 | N cần bằng chứng từng lần, không chuyển tổng thành khoản hoàn mới | N | 055,078 | order_financials.refund_amount |
| CF24 | CSKH | Inbox, phân công, trả lời, bàn giao | Handoff, chat, hỗ trợ gắn đơn | 1 | N nhận hội thoại mới có phạm vi, giữ lịch sử hợp lệ | N | 017–020 | conversation_assignments |
| CF25 | Marketing | Lịch, campaign, phê duyệt, Page, gửi trực tiếp | Lịch và Facebook Mock, consent đơn giản | 7 | F giữ lịch sử, dừng phát ra ngoài, không hạ mức consent | F | 026–052 | marketing_jobs |
| CF26 | AI tư vấn | Chat stream, gợi ý phối đồ, size, màu và giỏ | Shopping, Support, tool và nguồn kiểm lại | 7 | N cần hợp đồng trả thẻ, ngữ cảnh và gợi ý phối đồ | N | 133–145 | customer_chat_sessions |
| CF27 | Tám Agent | Bộ công cụ theo mục đích, chưa thấy registry 8 Agent như N | 8 profile có fixture | 3 | N điều phối đúng vai trò, kiểm tiếng Việt và phạm vi | N | 008,012,134 | ai_tool_executions |
| CF28 | Doanh thu | Theo ngày tạo hoặc hoàn tất tùy báo cáo | Báo cáo tài chính theo kỳ | 5 | N chuẩn hóa ngày ghi nhận, giữ so sánh định nghĩa F | N | 009,016 | orders |
| CF29 | Chi phí | COGS và chi phí theo đơn | Chi phí theo ngày, giá vốn theo dòng | 6 | Thêm liên kết chi phí theo đơn, không ghi kép | N | 054–055 | order_financials |
| CF30 | Lợi nhuận | Phụ thuộc chi phí đã ghi | Phụ thuộc giá vốn và xác nhận kỳ | 5 | N nêu thiếu chứng từ, không lấy 0 thay số thiếu | N | 016 | product_costs |
| CF31 | Thống kê | Tổng quan, analytics và xuất CSV đơn | Tổng quan, finance, CSV chứng từ SaaS | 7 | Giữ CSV đơn F, mở rộng xuất tương đương ở N | N | 009,061,088 | orders |
| CF32 | Gói SaaS | Chưa thấy gói, kỳ và sổ thu dịch vụ tương đương | Gói, entitlement, thanh toán Mock | 3 | N duy nhất. Không phát sinh phí thật | N | — | saas_statements (N) |
| CF33 | Quota và usage AI | Token ngày shop và budget chung | Trần Groq tổ chức, tenant, Agent và sổ usage | 5 | N sở hữu lượt mới. Tách usage lịch sử và quota đang giữ | N | 110–112 | platform_ai_reservations |
| CF34 | Giám sát và hỗ trợ | Health, telemetry, audit, quyền nền tảng | Monitor, ticket, trace và readiness | 1 | Mở rộng N bằng trạng thái kết nối, lag, lỗi, đối soát | N | 005,010,106 | ai_telemetry |
| CF35 | Đặt không đăng nhập | Guest actor và cookie riêng | Chưa có checkout guest tương đương | 2 | Giữ F đến khi N có guest an toàn | F→N | 003–004,102 | order_metadata.actor |
| CF36 | Album theo màu | Thứ tự, thumbnail, màu và ảnh mẫu | Album, alt và asset biến thể | 6 | Mở rộng liên hệ ảnh theo màu, không mất thumbnail | F+N | 066–067,091 | product_images |
| CF37 | Kênh ngoài | Messenger, Zalo, webhook và binding | Facebook Mock | 2 | Cô lập kênh, giữ binding cũ ở F, chỉ test fixture | F | 011,150–152 | tenant_channel_bindings |
| CF38 | Tiếp thị trực tiếp | Định danh, consent theo kênh, opt-out, review gửi | Không có mô hình đa kênh tương đương | 2 | F lưu chứng từ, không chuyển quyền gửi | F | 040–048,092–099 | marketing_consent_events |
| CF39 | Web di động và native | Service worker, Capacitor Android và iOS | Web responsive, chưa thấy vỏ tương đương | 2 | Giữ appId, URL, kiểm cache và deep link | F | — | Cache trình duyệt |
| CF40 | Quên mật khẩu | Yêu cầu phục hồi và token có hạn | Mời Owner riêng, không phải reset khách | 2 | Bổ sung reset an toàn trước đổi IdP | F→N | 104–105,109,115 | password_reset_tokens |
| CF41 | Tiếp nhận website ngoài | Không thấy quy trình tổng thể | Chưa có luồng nhận hệ thống ngoài | 4 | Xây registry tích hợp dùng chung tại N | N | — | Đề xuất external_sites |
| CF42 | Khôi phục và tách website | Script backup shop và nền tảng | Khôi phục cụm thử, chưa có detach ngoài | 4 | Thiết kế nhật ký chuyển quyền và delta ngược | F+N | — | Đề xuất integration_runs |
| CF43 | Hỗ trợ SaaS | Inbox phục vụ khách, không tương đương support nền tảng | Ticket, file, phân công, trace hạn quyền | 3 | Dùng N cho trợ giúp kỹ thuật, không nhập chat vào ticket | N | — | saas_support_posts (N) |
| CF44 | Nhãn và phiếu đóng gói | Có handler, một phần phụ thuộc provider | Chưa thấy đường tương đương trực tiếp | 2 | Giữ in từ F qua DTO được phép, thử hồi quy | F | 082–083 | shipments |

<a id="c13"></a>

## Chương 13. So sánh quy tắc nghiệp vụ

Đối chiếu B/04, 09 với F server/services và N apps/api/src/commerce. Các cách giải quyết dưới đây chờ chủ nền tảng chốt. Khi không thể biểu diễn đúng quy tắc, giữ nghiệp vụ ở nguồn.

| ID | Quy trình | F | N | Xử lý đề xuất |
| --- | --- | --- | --- | --- |
| BRX01 | Tạo mẫu | catalog-service, active, nhãn ngành | products, categories, trạng thái PUBLISHED | Tạo nháp, xác minh taxonomy và duyệt trước khi bán |
| BRX02 | Đổi giá | Giá chung | store-catalog lấy min giá SKU active | Chặn giá khác nhau trước khi UI hỗ trợ. Báo lại và xác nhận |
| BRX03 | SKU | SKU mẫu và UUID trong JSON | Mã theo variant | Bảng liên kết ổn định, phân biệt hết hàng và ngừng bán |
| BRX04 | Tồn | inventory-service giảm khi đặt | checkout RESERVE, tồn khả dụng bằng on_hand trừ reserved | Đếm tại mốc, khóa mọi đầu ghi, không biến số đã trừ thành hold |
| BRX05 | Nhập | purchase_receipts, xác nhận | purchase_orders, receipt_lines, phân bổ chi phí | Không tạo nhập lần hai. Chuyển phiếu mở khi khớp từng dòng |
| BRX06 | Tạo đơn | checkout-service:11–37,140. 1–50 dòng, tối đa 99, tên, phone VN, địa chỉ tự do, quote 15 phút | checkout.ts giới hạn 40 dòng giỏ, 99 mỗi dòng, buyer và địa chỉ có cấu trúc, quote 10 phút | Chặn vượt 40 cho đến khi duyệt mở rộng, không tự tách, bổ sung địa chỉ, báo giá lại khi đổi nguồn |
| BRX07 | Thanh toán | COD, thử riêng sandbox | order_payments, payment_inbox, settlement | Tách tạo đơn và xác nhận thu. Không dùng callback thử làm chứng từ |
| BRX08 | Giao nhận | pending → confirmed → shipping → completed | NEW → CONFIRMED → PREPARING → PACKED → HANDED_OVER → IN_TRANSIT hoặc giao trực tiếp → DELIVERED rồi hoàn tất theo chính sách. Có DELIVERY_FAILED | Chiếu một chiều, hiển thị thêm bước chi tiết, không suy thời điểm giao từ completed |
| BRX09 | COD | Số thu và ngày, evidence_ref | captured, reconciled_at, settlement_day | Đối soát thu hộ và tiền về độc lập, cần chứng từ |
| BRX10 | Hủy | pending hoặc confirmed, inventory_released | orders.ts kiểm trạng thái và hold | Chặn hủy mơ hồ sau bàn giao. Mỗi đơn giải phóng một lần |
| BRX11 | Đổi trả | Staff lập, kiểm lượng cộng dồn | Khách yêu cầu, duyệt nhận, hạn theo nhóm | Chốt ngày và quyền tạo hộ. Tách hàng nhận và hàng đủ tái nhập |
| BRX12 | Hoàn tiền | Tổng trên order_financials | refunds và giới hạn theo khoản đã thu | Giữ số cũ trong lịch sử, không biến thành lần chi mới |
| BRX13 | CSKH | Inbox, bàn giao, trả lời kênh | Handoff, thread, conversation | Chọn một người nhận, tắt bot khi chuyển |
| BRX14 | Marketing | Theo kênh và consent có chứng cứ | Facebook Mock và lịch | Không gửi, giữ opt-out kể cả sau tách |
| BRX15 | Doanh thu | analytics theo ngày tạo và tài chính theo hoàn tất | finance.ts tổng theo kỳ | Lập hai báo cáo song song, chốt ngày, phí, hoàn, trạng thái được tính |
| BRX16 | Chi phí | Chi phí đơn và product_costs gần nhất | shop_expenses và cogs_micros | Không lấy giá mới làm giá vốn lịch sử. Tách vốn với chi phí |
| BRX17 | Lợi nhuận | Phụ thuộc ghi nhận chi phí | COGS theo dòng và review kỳ | So tiền thuần trừ giá vốn và chi phí cùng kỳ. Đánh dấu thiếu dữ kiện |
| BRX18 | Tài khoản | Có khách vãng lai và tự phục hồi | buyer, địa chỉ và mời Owner | Liên kết tự nguyện, xử lý trùng bằng xác minh |
| BRX19 | Phân quyền | role cố định theo shop | grant theo chức năng và realm | Cấp lại từng quyền, tách quản trị F và N |

Đối chiếu sâu order-lifecycle-service.mjs:7 với orders.ts:126. Không tự phát chuỗi CONFIRM, PREPARE, PACK, DISPATCH chỉ vì F báo shipping. Các bước cần bằng chứng riêng. Không biến DELIVERY_FAILED thành cancelled, không dùng giá trị “chưa biết phí” làm miễn phí.

**Chi tiết giới hạn** — F server/routes/catalog-routes.mjs:13–49 nhận SKU dài 2–40, giá nguyên từ 1.000 đến 100.000.000, tối đa 30 biến thể và năm nhãn Áo, Áo khoác, Quần, Đầm, Phụ kiện. Nhánh cập nhật thay JSON variants và ghi nhận chênh lệch kho. F list-service coi dưới 5 là ít hàng, N có variants.reorder_point theo SKU. Giữ điều kiện F đến khi duyệt thay. N commerce/orders.ts:126 trở đi cho CANCEL từ NEW, CONFIRMED, PREPARING, PACKED theo quyền, khách chỉ tự hủy đơn NEW chưa thu. FAILED_RETURN đưa DELIVERY_FAILED về CANCELLED sau bước xử lý riêng. RECONCILE kiểm FINANCE, đã giao, mã đối chiếu, trạng thái và số đã thu. Không cấp mặc nhiên quyền hủy hoặc đối soát qua A058.

<a id="c14"></a>

## Chương 14. Ma trận ánh xạ API

**Phân loại 152 thao tác** — 0 dùng trực tiếp xuyên hệ thống. A cần adapter (43), E mở rộng N (63), F giữ tạm (32), X không tương thích (12), R có thể rút trong phạm vi shop sau nghiệm thu (2). Một dòng có nhiều FN chỉ nhóm khả năng phối hợp hoặc tham chiếu. Không tự chạy tất cả method liệt kê. GET chỉ đọc, thao tác tạo/sửa/xóa cần phân quyền riêng. Dấu — là chưa có đích an toàn. Không tự đổi luồng platform hoặc Sandbox thành lệnh shop.

- Ví dụ A130 cần q, category đã đổi slug, page và thứ tự ổn định. FN069 storefrontCatalog trả rows,total,page,pages,categories,facets theo 12 dòng. F cần 20. Đề xuất endpoint đọc tương thích theo snapshot, offset = (page − 1) × 20, trả items và totalPages làm tròn lên. Chốt thứ tự với khóa phụ ID. Không ghép trang khác phiên bản. A129 danh sách cũ cần xử lý phân trang toàn bộ nếu client yêu cầu.
- A091 nhận raw. FN123 qua commerce/media.ts:48–51 nhận base64, kiểm độ dài giải mã tối đa 1.125.000 byte. Lưu bản gốc riêng, chuyển bản dẫn xuất có kiểm định sau duyệt hoặc báo chặn, không giảm chất lượng âm thầm. FN141 không tự cho phép ảnh riêng. A061 cần xuất CSV đơn riêng. FN181/197 chỉ dành cho SaaS.
- Đầu vào qua schema đích ở packages/contracts và handler. Xác thực cookie F chưa cấp quyền ở N. Cần cả actor và quyền site. Ánh xạ lỗi theo ch.22. Luồng A134 cần chuyển từ phản hồi trực tiếp sang POST tin và GET SSE, kiểm hủy, mất kết nối, trùng event. Các phương thức giao tiếp ngoài chờ duyệt riêng.

| ID | API F | Method | API N ứng viên | Method N tương ứng | Request mapping | Response mapping | Quyền F → kiểm FN | Phương án |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A001 | /api/checkout/quote | POST | FN080 /v1/commerce/quotes | POST | items và contact → giỏ chuẩn + địa chỉ + phương thức | báo giá mới kèm hạn, không nhận token F | actor shop / guest → customer | E |
| A002 | /api/checkout/requests/:idempotencyKey | GET | FN082 /v1/commerce/recovery | GET | khóa UUID + actor → key của buyer | mã đơn tương ứng hoặc chưa xác định | actor shop / guest → customer | A |
| A003 | /api/guest/orders | GET | FN083 /v1/commerce/orders · FN084 /v1/commerce/orders/:id | GET · GET | cookie guest + mã đơn | đơn và vận đơn đúng actor, chưa có buyer | guest cookie → customer | F |
| A004 | /api/guest/orders/:id/shipment | GET | FN083 /v1/commerce/orders · FN084 /v1/commerce/orders/:id | GET · GET | cookie guest + mã đơn | đơn và vận đơn đúng actor, chưa có buyer | guest cookie → customer | F |
| A005 | /api/health | GET | FN134 /health | GET | kiểm từng dịch vụ nội bộ | chỉ công bố trạng thái tối thiểu | kiểm trong handler / công khai → Nội bộ | A |
| A006 | /api/login | POST | FN136 /v1/auth/login | POST | xác thực tại bên giữ danh tính | phiên BFF riêng, không chuyển cookie | kiểm trong handler / công khai → Theo realm | A |
| A007 | /api/logout | POST | FN139 /v1/auth/logout | POST | thu hồi phiên liên kết | kết thúc phiên và xóa cache phạm vi | kiểm trong handler / công khai → Phiên | A |
| A008 | /api/manage/ai-control | GET | FN001 /v1/ai-center/overview · FN013 /v1/ai-center/usage | GET · GET | scope shop và kỳ | ghép usage, quota, bỏ bí mật | ctx.owner → AI_VIEW | A |
| A009 | /api/manage/analytics | GET | FN126 /v1/commerce/manage/finance | GET | kỳ UTC+7, định nghĩa doanh thu | tách báo cáo bán và sổ tài chính | ctx.owner → FINANCE | E |
| A010 | /api/manage/audit | GET | FN133 /v1/commerce/manage/events | GET | lọc actor, thời gian và loại sự kiện | đối chiếu tenant audit, không lẫn platform | ctx.owner → owner | E |
| A011 | /api/manage/channels | GET | — | — | binding shop | chỉ trạng thái cấu hình đã che | ctx.owner → chưa nối | F |
| A012 | /api/manage/chat | POST | FN007 /v1/ai-center/business/tasks · FN016 /v1/ai-center/workflows | POST · POST | câu hỏi owner → nhiệm vụ có schema | stream F cần chuyển từ workflow N | ctx.owner → AI_RUN + quyền nhiệm vụ | E |
| A013 | /api/manage/conversations | GET | FN014 /v1/ai-center/workflows · FN015 /v1/ai-center/workflows/:id | GET · GET | mã hội thoại quản trị | lịch sử riêng, workflow chưa tương đương | owner → AI_VIEW | F |
| A014 | /api/manage/conversations/:id | GET | FN014 /v1/ai-center/workflows · FN015 /v1/ai-center/workflows/:id | GET · GET | mã hội thoại quản trị | lịch sử riêng, workflow chưa tương đương | owner → AI_VIEW | F |
| A015 | /api/manage/customers | GET | FN129 /v1/commerce/manage/customers | GET | lọc, phân trang và tenant | khách theo quyền, tách guest | owner → CUSTOMERS | A |
| A016 | /api/manage/financial-report | GET | FN126 /v1/commerce/manage/finance | GET | kỳ UTC+7, định nghĩa doanh thu | tách báo cáo bán và sổ tài chính | ctx.owner → FINANCE | E |
| A017 | /api/manage/inbox | GET | FN035 /v1/ai-center/conversations · FN038 /v1/ai-center/conversations/:id | GET · GET | conversation ID đã map | inbox, transcript, phân công | inboxAccess → Phiên | A |
| A018 | /api/manage/inbox/:id | GET | FN035 /v1/ai-center/conversations · FN038 /v1/ai-center/conversations/:id | GET · GET | conversation ID đã map | inbox, transcript, phân công | inboxAccess → Phiên | A |
| A019 | /api/manage/inbox/:id | PATCH | FN040 /v1/ai-center/conversations/:id/actions | POST | action + revision và người nhận | trạng thái handoff mới | inboxAccess → Phiên | A |
| A020 | /api/manage/inbox/:id/reply | POST | FN039 /v1/ai-center/conversations/:id/messages | POST | body và khóa gửi | tin đã ghi, phân biệt AI và nhân viên | inboxAccess → Phiên | A |
| A021 | /api/manage/integrations | GET | FN188 /v1/platform/saas/readiness | GET | chỉ scope shop, không gọi thẳng quyền admin | tóm tắt chức năng kết nối | ctx.owner → Admin | E |
| A022 | /api/manage/inventory-adjustments | POST | FN103 /v1/commerce/manage/inventory | POST | delta và revision → kiểm tồn gốc và physical đích | balance sau ghi | warehouse → INVENTORY | A |
| A023 | /api/manage/inventory-ledger | GET | FN101 /v1/commerce/manage/inventory · FN102 /v1/commerce/manage/inventory/:id | GET · GET | lọc low, map variant và trang | tách tồn vật lý, giữ và khả dụng | warehouse → INVENTORY / PURCHASE / INVENTORY | A |
| A024 | /api/manage/inventory/page | GET | FN101 /v1/commerce/manage/inventory · FN102 /v1/commerce/manage/inventory/:id | GET · GET | lọc low, map variant và trang | tách tồn vật lý, giữ và khả dụng | ctx.staff("warehouse") → INVENTORY / PURCHASE / INVENTORY | A |
| A025 | /api/manage/knowledge | GET | FN023 /v1/ai-center/knowledge · FN025 /v1/ai-center/knowledge/:id | GET · GET | lọc theo audience | revision đang hiệu lực | ctx.staff("support") → OWNER | A |
| A026 | /api/manage/marketing | GET | FN003 /v1/ai-center/business · FN006 /v1/ai-center/business/campaigns | GET · POST | draft, media, revision và campaign | cần CRUD bản nháp riêng | ctx.owner → AI_VIEW / OWNER | E |
| A027 | /api/manage/marketing | POST | FN003 /v1/ai-center/business · FN006 /v1/ai-center/business/campaigns | GET · POST | draft, media, revision và campaign | cần CRUD bản nháp riêng | ctx.owner → AI_VIEW / OWNER | E |
| A028 | /api/manage/marketing/:id | DELETE | FN003 /v1/ai-center/business · FN006 /v1/ai-center/business/campaigns | GET · POST | draft, media, revision và campaign | cần CRUD bản nháp riêng | ctx.owner → AI_VIEW / OWNER | E |
| A029 | /api/manage/marketing/:id | PATCH | FN003 /v1/ai-center/business · FN006 /v1/ai-center/business/campaigns | GET · POST | draft, media, revision và campaign | cần CRUD bản nháp riêng | ctx.owner → AI_VIEW / OWNER | E |
| A030 | /api/manage/marketing/calendar | GET | FN020 /v1/ai-center/schedules · FN021 /v1/ai-center/schedules · FN022 /v1/ai-center/schedules/:id · FN018 /v1/ai-center/approvals · FN019 /v1/ai-center/approvals/:id/decision | GET · POST · PUT · GET · POST | job, action, revision và snapshot | lịch, phê duyệt, sự kiện Mock | ctx.owner → OWNER / APPROVE | E |
| A031 | /api/manage/marketing/calendar/:id/approve-publication | POST | FN020 /v1/ai-center/schedules · FN021 /v1/ai-center/schedules · FN022 /v1/ai-center/schedules/:id · FN018 /v1/ai-center/approvals · FN019 /v1/ai-center/approvals/:id/decision | GET · POST · PUT · GET · POST | job, action, revision và snapshot | lịch, phê duyệt, sự kiện Mock | ctx.owner → OWNER / APPROVE | E |
| A032 | /api/manage/marketing/calendar/:id/control | POST | FN020 /v1/ai-center/schedules · FN021 /v1/ai-center/schedules · FN022 /v1/ai-center/schedules/:id · FN018 /v1/ai-center/approvals · FN019 /v1/ai-center/approvals/:id/decision | GET · POST · PUT · GET · POST | job, action, revision và snapshot | lịch, phê duyệt, sự kiện Mock | ctx.owner → OWNER / APPROVE | E |
| A033 | /api/manage/marketing/calendar/:id/events | GET | FN020 /v1/ai-center/schedules · FN021 /v1/ai-center/schedules · FN022 /v1/ai-center/schedules/:id · FN018 /v1/ai-center/approvals · FN019 /v1/ai-center/approvals/:id/decision | GET · POST · PUT · GET · POST | job, action, revision và snapshot | lịch, phê duyệt, sự kiện Mock | ctx.owner → OWNER / APPROVE | E |
| A034 | /api/manage/marketing/calendar/:id/metrics | POST | — | — | mã bài và chứng từ cũ | không hỏi mạng, giữ kết quả lịch sử | ctx.owner → chưa nối | F |
| A035 | /api/manage/marketing/calendar/:id/reconcile | POST | — | — | mã bài và chứng từ cũ | không hỏi mạng, giữ kết quả lịch sử | ctx.owner → chưa nối | F |
| A036 | /api/manage/marketing/campaigns | GET | FN003 /v1/ai-center/business · FN006 /v1/ai-center/business/campaigns | GET · POST | chiến dịch, trạng thái và phiên bản | cần vòng đời campaign tương ứng | ctx.owner → AI_VIEW / OWNER | E |
| A037 | /api/manage/marketing/campaigns | POST | FN003 /v1/ai-center/business · FN006 /v1/ai-center/business/campaigns | GET · POST | chiến dịch, trạng thái và phiên bản | cần vòng đời campaign tương ứng | ctx.owner → AI_VIEW / OWNER | E |
| A038 | /api/manage/marketing/campaigns/:id | PATCH | FN003 /v1/ai-center/business · FN006 /v1/ai-center/business/campaigns | GET · POST | chiến dịch, trạng thái và phiên bản | cần vòng đời campaign tương ứng | ctx.owner → AI_VIEW / OWNER | E |
| A039 | /api/manage/marketing/channels | GET | FN005 /v1/ai-center/business/facebook | PUT | shop, kênh phù hợp | chỉ Page Mock | ctx.owner → OWNER | E |
| A040 | /api/manage/marketing/direct | GET | — | — | mã lượt gửi, identity, consent và snapshot | chặn gửi, giữ chứng từ và opt-out | ctx.owner → chưa nối | F |
| A041 | /api/manage/marketing/direct | POST | — | — | mã lượt gửi, identity, consent và snapshot | chặn gửi, giữ chứng từ và opt-out | ctx.owner → chưa nối | F |
| A042 | /api/manage/marketing/direct-deliveries/:id/close-unknown | POST | — | — | mã lượt gửi, identity, consent và snapshot | chặn gửi, giữ chứng từ và opt-out | ctx.owner → chưa nối | F |
| A043 | /api/manage/marketing/direct/:id | GET | — | — | mã lượt gửi, identity, consent và snapshot | chặn gửi, giữ chứng từ và opt-out | ctx.owner → chưa nối | F |
| A044 | /api/manage/marketing/direct/:id/approve | POST | — | — | mã lượt gửi, identity, consent và snapshot | chặn gửi, giữ chứng từ và opt-out | ctx.owner → chưa nối | F |
| A045 | /api/manage/marketing/direct/:id/control | POST | — | — | mã lượt gửi, identity, consent và snapshot | chặn gửi, giữ chứng từ và opt-out | ctx.owner → chưa nối | F |
| A046 | /api/manage/marketing/direct/channels | GET | — | — | mã lượt gửi, identity, consent và snapshot | chặn gửi, giữ chứng từ và opt-out | ctx.owner → chưa nối | F |
| A047 | /api/manage/marketing/direct/channels/:channel/verify | POST | — | — | mã lượt gửi, identity, consent và snapshot | chặn gửi, giữ chứng từ và opt-out | ctx.owner → chưa nối | F |
| A048 | /api/manage/marketing/direct/recipients | GET | — | — | mã lượt gửi, identity, consent và snapshot | chặn gửi, giữ chứng từ và opt-out | ctx.owner → chưa nối | F |
| A049 | /api/manage/marketing/facebook/verify | POST | — | — | mã lượt gửi, identity, consent và snapshot | chặn gửi, giữ chứng từ và opt-out | ctx.owner → chưa nối | F |
| A050 | /api/manage/marketing/generate | POST | FN016 /v1/ai-center/workflows · FN018 /v1/ai-center/approvals | POST · GET | mục tiêu + sản phẩm → Marketing | bản nháp để duyệt | ctx.owner → AI_RUN + quyền nhiệm vụ / APPROVE | E |
| A051 | /api/manage/marketing/schedule | POST | FN006 /v1/ai-center/business/campaigns · FN021 /v1/ai-center/schedules | POST · POST | gợi ý giờ và lịch có múi giờ | chỉ lịch Mock đã duyệt | ctx.owner → OWNER | E |
| A052 | /api/manage/marketing/suggest-schedule | POST | FN006 /v1/ai-center/business/campaigns · FN021 /v1/ai-center/schedules | POST · POST | gợi ý giờ và lịch có múi giờ | chỉ lịch Mock đã duyệt | ctx.owner → OWNER | E |
| A053 | /api/manage/media/:file | DELETE | FN068 /v1/commerce/manage/media/:key | DELETE | URL → assetKey map | kiểm tham chiếu trước xóa | ctx.owner → owner | A |
| A054 | /api/manage/order-financials/:id | GET | FN126 /v1/commerce/manage/finance · FN127 /v1/commerce/manage/expenses | GET · POST | chi phí theo đơn, COD, hoàn, evidence | biên bản chênh lệch, không tự tạo bút toán | ctx.owner → FINANCE | E |
| A055 | /api/manage/order-financials/:id | PUT | FN126 /v1/commerce/manage/finance · FN127 /v1/commerce/manage/expenses | GET · POST | chi phí theo đơn, COD, hoàn, evidence | biên bản chênh lệch, không tự tạo bút toán | ctx.owner → FINANCE | E |
| A056 | /api/manage/order-inconsistencies | GET | — | — | lọc đơn và luồng bất nhất | hàng đợi xử lý thủ công | returnsStaff → chưa nối | E |
| A057 | /api/manage/orders | GET | FN095 /v1/commerce/manage/orders | GET | lọc, phân trang, trạng thái đã dịch | đơn theo grant | staff("support", "warehouse") → ORDERS / SHIPPING / RETURNS / REFUNDS / FINANCE | A |
| A058 | /api/manage/orders/:id | PATCH | FN097 /v1/commerce/manage/orders/:id/action | POST | revision + trạng thái → action hợp lệ | phiên bản mới, 409 nếu lệch | staff("support") → ORDERS / SHIPPING / FINANCE | A |
| A059 | /api/manage/orders/:id/returns | GET | FN098 /v1/commerce/manage/returns · FN099 /v1/commerce/manage/returns/:id · FN088 /v1/commerce/returns | GET · GET · POST | nhân viên và số lượng theo dòng | cần tạo thay khách có audit | returnsStaff → RETURNS / REFUNDS / customer | E |
| A060 | /api/manage/orders/:id/returns | POST | FN098 /v1/commerce/manage/returns · FN099 /v1/commerce/manage/returns/:id · FN088 /v1/commerce/returns | GET · GET · POST | nhân viên và số lượng theo dòng | cần tạo thay khách có audit | returnsStaff → RETURNS / REFUNDS / customer | E |
| A061 | /api/manage/orders/export | GET | — | — | quyền tải, mặc định toàn bộ đơn theo thứ tự cũ | CSV đơn, không dùng CSV SaaS | ctx.owner → chưa nối | E |
| A062 | /api/manage/orders/page | GET | FN095 /v1/commerce/manage/orders | GET | lọc, phân trang, trạng thái đã dịch | đơn theo grant | ctx.staff("support", "warehouse") → ORDERS / SHIPPING / RETURNS / REFUNDS / FINANCE | A |
| A063 | /api/manage/products | GET | FN152 /v1/shop/catalog · FN117 /v1/commerce/manage/products/:id | GET · GET | lọc SKU, trang | danh mục nội bộ | staff("warehouse") → CATALOG_EDIT | A |
| A064 | /api/manage/products | POST | FN154 /v1/shop/products · FN118 /v1/commerce/manage/products/:id/variants | POST · POST | mẫu, SKU, màu và size → nháp + biến thể | mapping ID, chưa xuất bản | owner → CATALOG_EDIT | A |
| A065 | /api/manage/products/:id | PUT | FN155 /v1/shop/products/:id · FN119 /v1/commerce/manage/products/:id/variants/:variant · FN121 /v1/commerce/manage/products/:id/state | PUT · PUT · POST | revision, giá, options và trạng thái | cập nhật có duyệt | owner → CATALOG_EDIT / owner | A |
| A066 | /api/manage/products/:id/images | GET | FN117 /v1/commerce/manage/products/:id · FN120 /v1/commerce/manage/products/:id/gallery | GET · PUT | màu, thứ tự, alt, assetKey | album theo màu cần mở rộng | ctx.owner → CATALOG_EDIT | E |
| A067 | /api/manage/products/:id/images | PUT | FN117 /v1/commerce/manage/products/:id · FN120 /v1/commerce/manage/products/:id/gallery | GET · PUT | màu, thứ tự, alt, assetKey | album theo màu cần mở rộng | ctx.owner → CATALOG_EDIT | E |
| A068 | /api/manage/products/:id/stock | PATCH | FN103 /v1/commerce/manage/inventory | POST | SKU + số kiểm + lý do + khóa | sổ kho đã xác minh | staff("warehouse") → INVENTORY | A |
| A069 | /api/manage/products/page | GET | FN152 /v1/shop/catalog · FN117 /v1/commerce/manage/products/:id | GET · GET | lọc SKU, trang | danh mục nội bộ | ctx.staff("warehouse") → CATALOG_EDIT | A |
| A070 | /api/manage/purchase-receipts | GET | FN109 /v1/commerce/manage/purchases · FN110 /v1/commerce/manage/purchases/:id · FN111 /v1/commerce/manage/purchases · FN112 /v1/commerce/manage/purchases/:id/receive | GET · GET · POST · POST | NCC, số phiếu, dòng → đơn nhập và nhận tách | kết quả nhận từng dòng, không nhập lại hàng đã nhận | warehouse → PURCHASE | E |
| A071 | /api/manage/purchase-receipts | POST | FN109 /v1/commerce/manage/purchases · FN110 /v1/commerce/manage/purchases/:id · FN111 /v1/commerce/manage/purchases · FN112 /v1/commerce/manage/purchases/:id/receive | GET · GET · POST · POST | NCC, số phiếu, dòng → đơn nhập và nhận tách | kết quả nhận từng dòng, không nhập lại hàng đã nhận | warehouse → PURCHASE | E |
| A072 | /api/manage/purchase-receipts/:id/confirm | POST | FN109 /v1/commerce/manage/purchases · FN110 /v1/commerce/manage/purchases/:id · FN111 /v1/commerce/manage/purchases · FN112 /v1/commerce/manage/purchases/:id/receive | GET · GET · POST · POST | NCC, số phiếu, dòng → đơn nhập và nhận tách | kết quả nhận từng dòng, không nhập lại hàng đã nhận | warehouse → PURCHASE | E |
| A073 | /api/manage/returns/:id/receive | POST | FN100 /v1/commerce/manage/returns/:id/action | POST | số nhận, nhập lại, khóa | case RECEIVED, hoàn riêng | warehouse → RETURNS / REFUNDS | A |
| A074 | /api/manage/sandbox/ghn/fee | POST | — | — | không chuyển intent, vận đơn hay mã xác nhận thử | lưu bằng chứng fixture tách sổ | ctx.owner → chưa nối | X |
| A075 | /api/manage/sandbox/ghn/shipments | POST | — | — | không chuyển intent, vận đơn hay mã xác nhận thử | lưu bằng chứng fixture tách sổ | ctx.owner → chưa nối | X |
| A076 | /api/manage/sandbox/history | GET | — | — | không chuyển intent, vận đơn hay mã xác nhận thử | lưu bằng chứng fixture tách sổ | ctx.owner → chưa nối | X |
| A077 | /api/manage/sandbox/vnpay/intents | POST | — | — | không chuyển intent, vận đơn hay mã xác nhận thử | lưu bằng chứng fixture tách sổ | ctx.owner → chưa nối | X |
| A078 | /api/manage/sandbox/vnpay/refunds | POST | — | — | không chuyển intent, vận đơn hay mã xác nhận thử | lưu bằng chứng fixture tách sổ | ctx.owner → chưa nối | X |
| A079 | /api/manage/settings | PATCH | FN148 /v1/shop/brand · FN124 /v1/commerce/manage/theme · FN125 /v1/commerce/manage/settings | PUT · PUT · PUT | danh sách trường được duyệt | cấu hình đã version hóa | owner → OWNER / owner | E |
| A080 | /api/manage/shipments | GET | FN095 /v1/commerce/manage/orders · FN096 /v1/commerce/manage/orders/:id · FN097 /v1/commerce/manage/orders/:id/action | GET · GET · POST | tracking, state → transition | vận đơn trong chi tiết đơn | warehouse → ORDERS / SHIPPING / RETURNS / REFUNDS / FINANCE / ORDERS / SHIPPING / FINANCE | A |
| A081 | /api/manage/shipments/:id | PATCH | FN095 /v1/commerce/manage/orders · FN096 /v1/commerce/manage/orders/:id · FN097 /v1/commerce/manage/orders/:id/action | GET · GET · POST | tracking, state → transition | vận đơn trong chi tiết đơn | warehouse → ORDERS / SHIPPING / RETURNS / REFUNDS / FINANCE / ORDERS / SHIPPING / FINANCE | A |
| A082 | /api/manage/shipments/:id/label | POST | — | — | đơn, vận đơn và quyền in | nhãn và phiếu cũ | ctx.owner → chưa nối | F |
| A083 | /api/manage/shipments/:id/packing-slip | GET | — | — | đơn, vận đơn và quyền in | nhãn và phiếu cũ | warehouse → chưa nối | F |
| A084 | /api/manage/shipping-policy | GET | FN072 /v1/commerce/settings · FN125 /v1/commerce/manage/settings | GET · PUT | phiên bản, phí và phạm vi | phí đã duyệt, chặn legacy chưa rõ | ctx.owner → Theo host / owner | E |
| A085 | /api/manage/shipping-policy | PUT | FN072 /v1/commerce/settings · FN125 /v1/commerce/manage/settings | GET · PUT | phiên bản, phí và phạm vi | phí đã duyệt, chặn legacy chưa rõ | ctx.owner → Theo host / owner | E |
| A086 | /api/manage/staff | GET | FN149 /v1/shop/staff · FN150 /v1/shop/staff · FN151 /v1/shop/staff/:id | GET · POST · PATCH | email và role → grant được cấp mới | xác nhận tài khoản staff | ctx.owner → OWNER | E |
| A087 | /api/manage/staff | POST | FN149 /v1/shop/staff · FN150 /v1/shop/staff · FN151 /v1/shop/staff/:id | GET · POST · PATCH | email và role → grant được cấp mới | xác nhận tài khoản staff | ctx.owner → OWNER | E |
| A088 | /api/manage/summary | GET | FN156 /v1/shop/overview | GET | tenant và kỳ | tổng quan theo quyền | owner → OWNER / STAFF, lọc theo quyền | A |
| A089 | /api/manage/suppliers | GET | FN104 /v1/commerce/manage/suppliers · FN105 /v1/commerce/manage/suppliers | GET · POST | NCC, liên hệ và ghi chú | mã NCC đã liên kết | warehouse → PURCHASE | A |
| A090 | /api/manage/suppliers | POST | FN104 /v1/commerce/manage/suppliers · FN105 /v1/commerce/manage/suppliers | GET · POST | NCC, liên hệ và ghi chú | mã NCC đã liên kết | warehouse → PURCHASE | A |
| A091 | /api/manage/uploads | POST | FN123 /v1/commerce/manage/media | POST | bytes đã kiểm → upload theo schema N | assetKey và URL F tương thích | ctx.owner → CATALOG_EDIT | A |
| A092 | /api/marketing/unsubscribe | POST | FN008 /v1/ai-center/business/consent · FN009 /v1/ai-center/business/consent | GET · PUT | chứng minh theo kênh, token chỉ ở F | không quy về một boolean | link/token → Phiên | F |
| A093 | /api/marketing/verify-email | POST | FN008 /v1/ai-center/business/consent · FN009 /v1/ai-center/business/consent | GET · PUT | chứng minh theo kênh, token chỉ ở F | không quy về một boolean | link/token → Phiên | F |
| A094 | /api/me | GET | FN138 /v1/auth/me | GET | phiên đã xác thực | tài khoản lọc theo realm | kiểm trong handler / công khai → Phiên | A |
| A095 | /api/me/marketing-consents | GET | FN008 /v1/ai-center/business/consent · FN009 /v1/ai-center/business/consent | GET · PUT | chứng minh theo kênh, token chỉ ở F | không quy về một boolean | ctx.logged → Phiên | F |
| A096 | /api/me/marketing-consents | POST | FN008 /v1/ai-center/business/consent · FN009 /v1/ai-center/business/consent | GET · PUT | chứng minh theo kênh, token chỉ ở F | không quy về một boolean | ctx.logged → Phiên | F |
| A097 | /api/me/marketing-identities | GET | FN008 /v1/ai-center/business/consent · FN009 /v1/ai-center/business/consent | GET · PUT | chứng minh theo kênh, token chỉ ở F | không quy về một boolean | ctx.logged → Phiên | F |
| A098 | /api/me/marketing-identities/:id | DELETE | FN008 /v1/ai-center/business/consent · FN009 /v1/ai-center/business/consent | GET · PUT | chứng minh theo kênh, token chỉ ở F | không quy về một boolean | ctx.logged → Phiên | F |
| A099 | /api/me/marketing-identities/challenge | POST | FN008 /v1/ai-center/business/consent · FN009 /v1/ai-center/business/consent | GET · PUT | chứng minh theo kênh, token chỉ ở F | không quy về một boolean | ctx.logged → Phiên | F |
| A100 | /api/my-orders | GET | FN083 /v1/commerce/orders · FN084 /v1/commerce/orders/:id | GET · GET | buyer + order ID | đơn cá nhân và tracking | logged → customer | A |
| A101 | /api/my-orders/:id/shipment | GET | FN083 /v1/commerce/orders · FN084 /v1/commerce/orders/:id | GET · GET | buyer + order ID | đơn cá nhân và tracking | ctx.logged → customer | A |
| A102 | /api/orders | POST | FN081 /v1/commerce/checkout | POST | map buyer, quoteId, idempotencyKey → key | đơn một lần, guest cần bổ sung | actor shop / guest → customer | E |
| A103 | /api/password | POST | — | — | đổi và phục hồi chỉ ở IdP sở hữu | không tái dùng phiên hoặc token | logged → chưa nối | F |
| A104 | /api/password/forgot | POST | — | — | đổi và phục hồi chỉ ở IdP sở hữu | không tái dùng phiên hoặc token | kiểm trong handler / công khai → chưa nối | F |
| A105 | /api/password/reset | POST | — | — | đổi và phục hồi chỉ ở IdP sở hữu | không tái dùng phiên hoặc token | link/token → chưa nối | F |
| A106 | /api/platform | GET | FN146 /v1/platform/operations · FN164 /v1/platform/saas/summary | GET · GET | admin thật tại N | tổng hợp có quyền | platformOnly → Admin | A |
| A107 | /api/platform/accounts | GET | FN167 /v1/platform/saas/websites/:id/invite · FN194 /v1/saas/activate-owner | POST · POST | chọn tenant, user và hành động | mời owner khác khóa, reset tài khoản | platformOnly → Admin / Mã mời một lần | E |
| A108 | /api/platform/accounts/:id | PATCH | FN167 /v1/platform/saas/websites/:id/invite · FN194 /v1/saas/activate-owner | POST · POST | chọn tenant, user và hành động | mời owner khác khóa, reset tài khoản | platformOnly → Admin / Mã mời một lần | E |
| A109 | /api/platform/accounts/:id/password-recovery | POST | FN167 /v1/platform/saas/websites/:id/invite · FN194 /v1/saas/activate-owner | POST · POST | chọn tenant, user và hành động | mời owner khác khóa, reset tài khoản | platformOnly → Admin / Mã mời một lần | E |
| A110 | /api/platform/ai-budget | GET | FN044 /v1/platform/ai-center/groq · FN045 /v1/platform/ai-center/groq · FN056 /v1/platform/ai-center/shops/:id/policy · FN057 /v1/platform/ai-center/shops/:id/policy | GET · PUT · GET · PUT | budget cũ chỉ tham chiếu | quota N theo chính sách đã chốt | platformOnly → Admin | E |
| A111 | /api/platform/ai-budget | PUT | FN044 /v1/platform/ai-center/groq · FN045 /v1/platform/ai-center/groq · FN056 /v1/platform/ai-center/shops/:id/policy · FN057 /v1/platform/ai-center/shops/:id/policy | GET · PUT · GET · PUT | budget cũ chỉ tham chiếu | quota N theo chính sách đã chốt | platformOnly → Admin | E |
| A112 | /api/platform/ai-control | GET | FN047 /v1/platform/ai-center/overview · FN060 /v1/platform/ai-center/usage | GET · GET | kỳ, tenant, model | mức sử dụng tách loại | ctx.platform → Admin | A |
| A113 | /api/platform/knowledge | GET | FN023 /v1/ai-center/knowledge · FN026 /v1/ai-center/knowledge · FN027 /v1/ai-center/knowledge/:id · FN028 /v1/ai-center/knowledge/:id/action | GET · POST · PUT · POST | nguồn theo shop, audience và duyệt lại | không chuyển quyền admin sang owner | ctx.platform → OWNER | E |
| A114 | /api/platform/owners | POST | FN167 /v1/platform/saas/websites/:id/invite · FN194 /v1/saas/activate-owner | POST · POST | chọn tenant, user và hành động | mời owner khác khóa, reset tài khoản | platformOnly → Admin / Mã mời một lần | E |
| A115 | /api/platform/password-recovery | GET | FN167 /v1/platform/saas/websites/:id/invite · FN194 /v1/saas/activate-owner | POST · POST | chọn tenant, user và hành động | mời owner khác khóa, reset tài khoản | platformOnly → Admin / Mã mời một lần | E |
| A116 | /api/platform/provider | GET | — | — | không nhận provider, base URL hay khóa F | N chỉ dùng Groq theo cấu hình N | platformOnly → chưa nối | X |
| A117 | /api/platform/provider | PUT | — | — | không nhận provider, base URL hay khóa F | N chỉ dùng Groq theo cấu hình N | platformOnly → chưa nối | X |
| A118 | /api/platform/shop | PATCH | FN144 /v1/platform/shops/:id · FN168 /v1/platform/saas/websites/:id | PATCH · PATCH | trạng thái, version và phạm vi khóa | phân biệt khóa shop và ngừng gói | platformOnly → Admin | E |
| A119 | /api/platform/shops | GET | FN142 /v1/platform/shops · FN165 /v1/platform/saas/websites | GET · GET | ghi danh liên kết đã kiểm | trả site và tenant kèm trạng thái | platformOnly → Admin | E |
| A120 | /api/platform/shops | POST | FN166 /v1/platform/saas/websites | POST | thay riêng luồng tạo mới sau chuyển | không dùng tạo mới để nhận shop cũ | platformOnly → Admin | R |
| A121 | /api/platform/shops/:id | PATCH | FN144 /v1/platform/shops/:id · FN168 /v1/platform/saas/websites/:id | PATCH · PATCH | trạng thái, version và phạm vi khóa | phân biệt khóa shop và ngừng gói | platformOnly → Admin | E |
| A122 | /api/platform/shops/:id/ai-control | GET | FN056 /v1/platform/ai-center/shops/:id/policy · FN057 /v1/platform/ai-center/shops/:id/policy · FN058 /v1/platform/ai-center/shops/:id/agents · FN059 /v1/platform/ai-center/shops/:id/agents/:code | GET · PUT · GET · PUT | shop đích và policy đã duyệt | trạng thái Agent và quota | platformOnly → Admin | A |
| A123 | /api/platform/shops/:id/ai-control/settings | PUT | FN056 /v1/platform/ai-center/shops/:id/policy · FN057 /v1/platform/ai-center/shops/:id/policy · FN058 /v1/platform/ai-center/shops/:id/agents · FN059 /v1/platform/ai-center/shops/:id/agents/:code | GET · PUT · GET · PUT | shop đích và policy đã duyệt | trạng thái Agent và quota | platformOnly → Admin | A |
| A124 | /api/platform/shops/:id/knowledge | GET | FN023 /v1/ai-center/knowledge · FN026 /v1/ai-center/knowledge · FN027 /v1/ai-center/knowledge/:id · FN028 /v1/ai-center/knowledge/:id/action | GET · POST · PUT · POST | nguồn theo shop, audience và duyệt lại | không chuyển quyền admin sang owner | platformOnly → OWNER | E |
| A125 | /api/platform/shops/:id/knowledge/products/:productId | PUT | FN023 /v1/ai-center/knowledge · FN026 /v1/ai-center/knowledge · FN027 /v1/ai-center/knowledge/:id · FN028 /v1/ai-center/knowledge/:id/action | GET · POST · PUT · POST | nguồn theo shop, audience và duyệt lại | không chuyển quyền admin sang owner | platformOnly → OWNER | E |
| A126 | /api/platform/shops/:id/knowledge/shop | PUT | FN023 /v1/ai-center/knowledge · FN026 /v1/ai-center/knowledge · FN027 /v1/ai-center/knowledge/:id · FN028 /v1/ai-center/knowledge/:id/action | GET · POST · PUT · POST | nguồn theo shop, audience và duyệt lại | không chuyển quyền admin sang owner | platformOnly → OWNER | E |
| A127 | /api/platform/shops/:id/provider | GET | — | — | không nhận provider, base URL hay khóa F | N chỉ dùng Groq theo cấu hình N | platformOnly → chưa nối | X |
| A128 | /api/platform/shops/:id/provider | PUT | — | — | không nhận provider, base URL hay khóa F | N chỉ dùng Groq theo cấu hình N | platformOnly → chưa nối | X |
| A129 | /api/products | GET | FN069 /v1/commerce/catalog · FN070 /v1/commerce/products/:id | GET · GET | lọc trang, trạng thái công khai, map ID | mẫu, giá, tồn và ảnh theo màu | kiểm trong handler / công khai → Theo host | A |
| A130 | /api/products/page | GET | FN069 /v1/commerce/catalog · FN070 /v1/commerce/products/:id | GET · GET | lọc trang, trạng thái công khai, map ID | mẫu, giá, tồn và ảnh theo màu | kiểm trong handler / công khai → Theo host | A |
| A131 | /api/profile | PATCH | FN073 /v1/commerce/profile | PUT | tên và trường cho phép | hồ sơ đã lọc | logged → customer | A |
| A132 | /api/register | POST | FN137 /v1/auth/register | POST | đăng ký tại IdP đích sau chuyển | khách đúng shop | kiểm trong handler / công khai → Theo host | A |
| A133 | /api/sales/catalog/:id | GET | FN069 /v1/commerce/catalog · FN070 /v1/commerce/products/:id | GET · GET | lọc trang, trạng thái công khai, map ID | mẫu, giá, tồn và ảnh theo màu | kiểm trong handler / công khai → Theo host | A |
| A134 | /api/sales/chat | POST | FN039 /v1/ai-center/conversations/:id/messages · FN043 /v1/ai-center/conversations/:id/events | POST · GET | nội dung + khóa → tin nhắn và SSE | tái tạo thẻ theo revision, không ghép delta mù | actor shop / guest → Phiên / Phiên và quyền hội thoại | E |
| A135 | /api/sales/config | GET | — | — | phạm vi công khai | khả dụng và lời chào, không trả cấu hình nội bộ | kiểm trong handler / công khai → chưa nối | E |
| A136 | /api/sales/conversations | GET | FN035 /v1/ai-center/conversations · FN037 /v1/ai-center/conversations · FN042 /v1/ai-center/conversations/:id · FN038 /v1/ai-center/conversations/:id | GET · POST · DELETE · GET | map conversation và actor | danh sách, mở, xóa, lịch sử có TTL | actor shop / guest → Phiên | E |
| A137 | /api/sales/conversations | POST | FN035 /v1/ai-center/conversations · FN037 /v1/ai-center/conversations · FN042 /v1/ai-center/conversations/:id · FN038 /v1/ai-center/conversations/:id | GET · POST · DELETE · GET | map conversation và actor | danh sách, mở, xóa, lịch sử có TTL | actor shop / guest → Phiên | E |
| A138 | /api/sales/conversations/:id | DELETE | FN035 /v1/ai-center/conversations · FN037 /v1/ai-center/conversations · FN042 /v1/ai-center/conversations/:id · FN038 /v1/ai-center/conversations/:id | GET · POST · DELETE · GET | map conversation và actor | danh sách, mở, xóa, lịch sử có TTL | actor shop / guest → Phiên | E |
| A139 | /api/sales/conversations/:id | GET | FN035 /v1/ai-center/conversations · FN037 /v1/ai-center/conversations · FN042 /v1/ai-center/conversations/:id · FN038 /v1/ai-center/conversations/:id | GET · POST · DELETE · GET | map conversation và actor | danh sách, mở, xóa, lịch sử có TTL | actor shop / guest → Phiên | E |
| A140 | /api/sales/conversations/:id/cart | GET | FN078 /v1/commerce/cart · FN079 /v1/commerce/cart · FN041 /v1/ai-center/conversations/:id/cart | GET · PUT · POST | revision giỏ chat và lựa chọn khách | không ghi đè giỏ web | actor shop / guest → customer / Phiên | E |
| A141 | /api/sales/conversations/:id/cart | PUT | FN078 /v1/commerce/cart · FN079 /v1/commerce/cart · FN041 /v1/ai-center/conversations/:id/cart | GET · PUT · POST | revision giỏ chat và lựa chọn khách | không ghi đè giỏ web | actor shop / guest → customer / Phiên | E |
| A142 | /api/sales/conversations/:id/confirm-order | POST | FN080 /v1/commerce/quotes · FN081 /v1/commerce/checkout | POST · POST | draft → báo giá mới, khách tự xác nhận | tra cứu mã đơn, không chuyển token | actor shop / guest → customer | E |
| A143 | /api/sales/conversations/:id/handoff | POST | FN040 /v1/ai-center/conversations/:id/actions | POST | lý do và mã hội thoại | trạng thái nhận người | actor shop / guest → Phiên | A |
| A144 | /api/sales/conversations/:id/orders/:orderId | GET | FN084 /v1/commerce/orders/:id | GET | chủ sở hữu và orderId | chỉ trạng thái đúng buyer hoặc guest đã chứng minh | actor shop / guest → customer | E |
| A145 | /api/sales/conversations/:id/prepare-order | POST | FN080 /v1/commerce/quotes · FN081 /v1/commerce/checkout | POST · POST | draft → báo giá mới, khách tự xác nhận | tra cứu mã đơn, không chuyển token | actor shop / guest → customer | E |
| A146 | /api/sandbox/ghn/callback | POST | — | — | xác thực đúng hợp đồng gốc | không chuyển callback vào Mock | provider / callback → chưa nối | X |
| A147 | /api/sandbox/vnpay/ipn | GET | — | — | xác thực đúng hợp đồng gốc | không chuyển callback vào Mock | provider / callback → chưa nối | X |
| A148 | /api/sandbox/vnpay/return | GET | — | — | xác thực đúng hợp đồng gốc | không chuyển callback vào Mock | provider / callback → chưa nối | X |
| A149 | /api/setup | POST | — | — | đóng bootstrap sau khi xác minh quyền | không cho tự tạo admin N | khởi tạo → chưa nối | R |
| A150 | /api/webhooks/messenger | GET | — | — | challenge, raw body, binding, event ID | giữ ở nguồn và tắt gửi ra ngoài | challenge → chưa nối | F |
| A151 | /api/webhooks/messenger | POST | — | — | challenge, raw body, binding, event ID | giữ ở nguồn và tắt gửi ra ngoài | provider / callback → chưa nối | F |
| A152 | /api/webhooks/zalo | POST | — | — | challenge, raw body, binding, event ID | giữ ở nguồn và tắt gửi ra ngoài | provider / callback → chưa nối | F |

### Tra ngược 204 thao tác N

Khai báo controller khớp method và path trong hồ sơ tổng hợp. Tên schema, nhãn quyền và đầu ra là mô tả rút từ danh mục FN, có thể chỉ phản ánh kiểu suy ra. Dấu — không xác nhận công khai hay miễn validation. Phải đọc thêm guard, quyền trên đối tượng, trạng thái và các tham số khi viết hợp đồng.

<details><summary>FN001–FN204 · nguồn controller, schema và đầu ra</summary>

| ID | Method và path | Tệp và handler | Validation ghi nhận | Quyền ghi nhận | Đầu ra tóm tắt | Liên quan F |
| --- | --- | --- | --- | --- | --- | --- |
| FN001 | GET /v1/ai-center/overview | apps/api/src/ai-platform/controller.ts · overview | — | AI_VIEW | { counts: QueryResultRow · quota: AiQuota · settings: AiSettings · } | A008 |
| FN002 | GET /v1/ai-center/settings | apps/api/src/ai-platform/controller.ts · settings | — | OWNER | AiSettings | N riêng |
| FN003 | GET /v1/ai-center/business | apps/api/src/ai-platform/controller.ts · business | — | AI_VIEW | BusinessHub | A026, A027, A028, A029, A036, A037, A038 |
| FN004 | PUT /v1/ai-center/business/automation | apps/api/src/ai-platform/controller.ts · setAutomation | businessAutomationInput | OWNER | { product: boolean · operations: boolean · version: number · } | N riêng |
| FN005 | PUT /v1/ai-center/business/facebook | apps/api/src/ai-platform/controller.ts · setFacebook | facebookPageInput | OWNER | { label: string · enabled: boolean · version: number · } | A039 |
| FN006 | POST /v1/ai-center/business/campaigns | apps/api/src/ai-platform/controller.ts · newCampaign | campaignInput | OWNER | { runId: string · id: string · } | A026, A027, A028, A029, A036, A037, A038, A051, A052 |
| FN007 | POST /v1/ai-center/business/tasks | apps/api/src/ai-platform/controller.ts · businessTask | businessTaskInput, reportInput | AI_RUN + quyền nhiệm vụ | AiWorkflowRow | A012 |
| FN008 | GET /v1/ai-center/business/consent | apps/api/src/ai-platform/controller.ts · consent | — | Phiên | { optedIn: boolean · updatedAt: string · } | A092, A093, A095, A096, A097, A098, A099 |
| FN009 | PUT /v1/ai-center/business/consent | apps/api/src/ai-platform/controller.ts · setConsent | marketingPreferenceInput | Phiên | { optedIn: boolean · updatedAt: string · } | A092, A093, A095, A096, A097, A098, A099 |
| FN010 | PUT /v1/ai-center/settings | apps/api/src/ai-platform/controller.ts · writeSettings | aiPolicyInput | OWNER | AiSettings | N riêng |
| FN011 | GET /v1/ai-center/agents | apps/api/src/ai-platform/controller.ts · listAgents | — | AI_VIEW | AiAgentView[] | N riêng |
| FN012 | PUT /v1/ai-center/agents/:code | apps/api/src/ai-platform/controller.ts · configureAgent | aiAgentInput, agentCode | OWNER | AiAgentView | N riêng |
| FN013 | GET /v1/ai-center/usage | apps/api/src/ai-platform/controller.ts · usage | usageFilter | AI_VIEW | { quota: AiQuota · rows: { agent: AgentCode · model: string · provider: string · kind: "MOCK" &#124; "UNKNOWN" &#124; "RELEASED" &#124; "REPORTED" &#124; "FIXTURE" · month: string · calls: number · units: number · input: number &#124; null · output: number &#124; null · cost: number &#124; null · }[] · } | A008 |
| FN014 | GET /v1/ai-center/workflows | apps/api/src/ai-platform/controller.ts · listWork | workFilter | AI_VIEW | AiWorkflowRow[] | A013, A014 |
| FN015 | GET /v1/ai-center/workflows/:id | apps/api/src/ai-platform/controller.ts · detailWork | — | AI_VIEW | AiWorkflowView | A013, A014 |
| FN016 | POST /v1/ai-center/workflows | apps/api/src/ai-platform/controller.ts · newWork | workInput | AI_RUN + quyền nhiệm vụ | AiWorkflowRow | A012, A050 |
| FN017 | POST /v1/ai-center/workflows/:id/cancel | apps/api/src/ai-platform/controller.ts · cancel | — | STAFF | { state: string · } | N riêng |
| FN018 | GET /v1/ai-center/approvals | apps/api/src/ai-platform/controller.ts · approvals | — | APPROVE | WorkflowApproval[] | A030, A031, A032, A033, A050 |
| FN019 | POST /v1/ai-center/approvals/:id/decision | apps/api/src/ai-platform/controller.ts · approve | approvalAction | APPROVE | WorkflowApproval | A030, A031, A032, A033 |
| FN020 | GET /v1/ai-center/schedules | apps/api/src/ai-platform/controller.ts · listSchedule | — | OWNER | AiSchedule[] | A030, A031, A032, A033 |
| FN021 | POST /v1/ai-center/schedules | apps/api/src/ai-platform/controller.ts · createSchedule | scheduleInput | OWNER | AiSchedule | A030, A031, A032, A033, A051, A052 |
| FN022 | PUT /v1/ai-center/schedules/:id | apps/api/src/ai-platform/controller.ts · updateSchedule | scheduleInput | OWNER | AiSchedule | A030, A031, A032, A033 |
| FN023 | GET /v1/ai-center/knowledge | apps/api/src/ai-platform/controller.ts · knowledge | — | OWNER | KnowledgeDoc[] | A025, A113, A124, A125, A126 |
| FN024 | GET /v1/ai-center/knowledge/search | apps/api/src/ai-platform/controller.ts · search | searchKnowledgeInput | Phiên | KnowledgeCitation[] | N riêng |
| FN025 | GET /v1/ai-center/knowledge/:id | apps/api/src/ai-platform/controller.ts · versions | — | OWNER | KnowledgeRevision[] | A025 |
| FN026 | POST /v1/ai-center/knowledge | apps/api/src/ai-platform/controller.ts · addDoc | knowledgeInput | OWNER | KnowledgeDoc | A113, A124, A125, A126 |
| FN027 | PUT /v1/ai-center/knowledge/:id | apps/api/src/ai-platform/controller.ts · updateDoc | knowledgeInput | OWNER | KnowledgeDoc | A113, A124, A125, A126 |
| FN028 | POST /v1/ai-center/knowledge/:id/action | apps/api/src/ai-platform/controller.ts · changeDoc | knowledgeAction | OWNER | KnowledgeDoc | A113, A124, A125, A126 |
| FN029 | DELETE /v1/ai-center/knowledge/:id | apps/api/src/ai-platform/controller.ts · deleteDoc | — | OWNER | { deleted: boolean · } | N riêng |
| FN030 | GET /v1/ai-center/notifications | apps/api/src/ai-platform/controller.ts · notices | — | STAFF | AiNotification[] | N riêng |
| FN031 | POST /v1/ai-center/notifications/:id/read | apps/api/src/ai-platform/controller.ts · read | — | STAFF | { read: boolean · } | N riêng |
| FN032 | GET /v1/ai-center/support | apps/api/src/ai-platform/controller.ts · support | — | OWNER | AiSupportView[] | N riêng |
| FN033 | POST /v1/ai-center/support | apps/api/src/ai-platform/controller.ts · requestSupport | aiSupportInput | OWNER | AiSupportView | N riêng |
| FN034 | POST /v1/ai-center/support/:id/action | apps/api/src/ai-platform/controller.ts · revokeSupport | aiSupportAction | OWNER | AiSupportView | N riêng |
| FN035 | GET /v1/ai-center/conversations | apps/api/src/ai-platform/controller.ts · threads | — | Phiên | ConversationListRow[] | A017, A018, A136, A137, A138, A139 |
| FN036 | GET /v1/ai-center/assignees | apps/api/src/ai-platform/controller.ts · assignees | — | HANDOFF | { id: string · name: string · }[] | N riêng |
| FN037 | POST /v1/ai-center/conversations | apps/api/src/ai-platform/controller.ts · open | conversationInput | Phiên | ConversationView | A136, A137, A138, A139 |
| FN038 | GET /v1/ai-center/conversations/:id | apps/api/src/ai-platform/controller.ts · thread | — | Phiên | ConversationView | A017, A018, A136, A137, A138, A139 |
| FN039 | POST /v1/ai-center/conversations/:id/messages | apps/api/src/ai-platform/controller.ts · message | messageInput | Phiên | ConversationView | A020, A134 |
| FN040 | POST /v1/ai-center/conversations/:id/actions | apps/api/src/ai-platform/controller.ts · action | conversationAction | Phiên | ConversationView &#124; { transferred: boolean · returned?: undefined · } &#124; { returned: boolean · transferred?: undefined · } | A019, A143 |
| FN041 | POST /v1/ai-center/conversations/:id/cart | apps/api/src/ai-platform/controller.ts · cart | aiCartInput | Phiên | unknown | A140, A141 |
| FN042 | DELETE /v1/ai-center/conversations/:id | apps/api/src/ai-platform/controller.ts · erase | — | Phiên | { deleted: boolean · } | A136, A137, A138, A139 |
| FN043 | GET /v1/ai-center/conversations/:id/events | apps/api/src/ai-platform/controller.ts · updates | — | Phiên và quyền hội thoại | SSE | A134 |
| FN044 | GET /v1/platform/ai-center/groq | apps/api/src/ai-platform/controller.ts · groq | — | Admin | GroqLimitView | A110, A111 |
| FN045 | PUT /v1/platform/ai-center/groq | apps/api/src/ai-platform/controller.ts · groqPolicy | groqApprovalInput | Admin | GroqLimitView | A110, A111 |
| FN046 | POST /v1/platform/ai-center/groq/probe | apps/api/src/ai-platform/controller.ts · groqProbe | groqSmokeInput | Admin | GroqSmokeResult | N riêng |
| FN047 | GET /v1/platform/ai-center/overview | apps/api/src/ai-platform/controller.ts · overview | — | Admin | { workflows: QueryResultRow · worker: PlatformSignals · providers: AiProviderView[] · models: AiModelView[] · } | A112 |
| FN048 | GET /v1/platform/ai-center/providers | apps/api/src/ai-platform/controller.ts · providers | — | Admin | AiProviderView[] | N riêng |
| FN049 | PUT /v1/platform/ai-center/providers | apps/api/src/ai-platform/controller.ts · provider | providerInput | Admin | AiProviderView | N riêng |
| FN050 | GET /v1/platform/ai-center/models | apps/api/src/ai-platform/controller.ts · models | — | Admin | AiModelView[] | N riêng |
| FN051 | POST /v1/platform/ai-center/models | apps/api/src/ai-platform/controller.ts · addModel | modelInput | Admin | AiModelView | N riêng |
| FN052 | PUT /v1/platform/ai-center/models/:id | apps/api/src/ai-platform/controller.ts · editModel | modelInput | Admin | AiModelView | N riêng |
| FN053 | POST /v1/platform/ai-center/models/:id/probe | apps/api/src/ai-platform/controller.ts · probe | — | Admin | { mode: "MOCK" &#124; "PROVIDER" · latencyMs: number · } | N riêng |
| FN054 | GET /v1/platform/ai-center/model-routes | apps/api/src/ai-platform/controller.ts · routes | — | Admin | AiRouteView[] | N riêng |
| FN055 | PUT /v1/platform/ai-center/model-routes/:code | apps/api/src/ai-platform/controller.ts · route | agentCode, modelRouteInput | Admin | AiRouteView | N riêng |
| FN056 | GET /v1/platform/ai-center/shops/:id/policy | apps/api/src/ai-platform/controller.ts · policy | — | Admin | { enabled: boolean · inventoryEvents: boolean · liveAggregates: boolean · fallback: boolean · costLimit: number · concurrency: number · retention: number · version: number · dailyUnits: number &#124; null · } | A110, A111, A122, A123 |
| FN057 | PUT /v1/platform/ai-center/shops/:id/policy | apps/api/src/ai-platform/controller.ts · setPolicy | aiPlatformPolicyInput | Admin | { enabled: boolean · inventoryEvents: boolean · liveAggregates: boolean · fallback: boolean · costLimit: number · concurrency: number · retention: number · version: number · dailyUnits: number &#124; null · } | A110, A111, A122, A123 |
| FN058 | GET /v1/platform/ai-center/shops/:id/agents | apps/api/src/ai-platform/controller.ts · listAgents | — | Admin | AiAgentView[] | A122, A123 |
| FN059 | PUT /v1/platform/ai-center/shops/:id/agents/:code | apps/api/src/ai-platform/controller.ts · configureAgent | agentCode, aiAgentInput | Admin | AiAgentView | A122, A123 |
| FN060 | GET /v1/platform/ai-center/usage | apps/api/src/ai-platform/controller.ts · usage | usageFilter | Admin | { agent: AgentCode · model: string · provider: string · kind: "MOCK" &#124; "UNKNOWN" &#124; "RELEASED" &#124; "REPORTED" &#124; "FIXTURE" · month: string · calls: number · units: number · input: number &#124; null · output: number &#124; null · cost: number &#124; null · }[] | A112 |
| FN061 | GET /v1/platform/ai-center/workflows | apps/api/src/ai-platform/controller.ts · work | workFilter | Admin | AiWorkflowRow[] | N riêng |
| FN062 | GET /v1/platform/ai-center/support | apps/api/src/ai-platform/controller.ts · support | — | Admin | AiSupportView[] | N riêng |
| FN063 | POST /v1/platform/ai-center/support/:id/action | apps/api/src/ai-platform/controller.ts · supportAction | aiSupportAction | Admin | AiSupportView | N riêng |
| FN064 | GET /v1/platform/ai-center/support/:id/trace | apps/api/src/ai-platform/controller.ts · trace | — | Admin | { data: QueryResultRow · timeline: { stage: string · step: number · tool: string &#124; null · code: string &#124; null · at: string · }[] · } | N riêng |
| FN065 | GET /v1/commerce/manage/intakes | apps/api/src/commerce/controller.ts · intakes | — | PURCHASE / APPROVE | (SupplierIntake & { targetVersion: number &#124; null · })[] | N riêng |
| FN066 | POST /v1/commerce/manage/intakes | apps/api/src/commerce/controller.ts · prepareIntake | supplierIntakeInput | PURCHASE | SupplierIntake & { targetVersion: number &#124; null · } | N riêng |
| FN067 | POST /v1/commerce/manage/intakes/:id/review | apps/api/src/commerce/controller.ts · reviewIntake | target, supplierIntakeDecision | APPROVE | SupplierIntake & { targetVersion: number &#124; null · } | N riêng |
| FN068 | DELETE /v1/commerce/manage/media/:key | apps/api/src/commerce/controller.ts · deleteMedia | assetKey | owner | { removed: boolean · } | A053 |
| FN069 | GET /v1/commerce/catalog | apps/api/src/commerce/controller.ts · publicCatalog | catalogFilters | Theo host | CatalogPage | A129, A130, A133 |
| FN070 | GET /v1/commerce/products/:id | apps/api/src/commerce/controller.ts · publicProduct | target | Theo host | CatalogItem | A129, A130, A133 |
| FN071 | GET /v1/commerce/theme | apps/api/src/commerce/controller.ts · publicTheme | — | Theo host | { version: number · logoAsset: string &#124; null · secondary: string · font: "editorial" &#124; "modern" · cardStyle: "image" &#124; "specs" · featured: string[] · about: string · footer: string · contact: string · social: string · policy: string · returnDays: number · refundFreight: boolean · returnRules: { categoryId: string · days: number · }[] · } | N riêng |
| FN072 | GET /v1/commerce/settings | apps/api/src/commerce/controller.ts · methods | — | Theo host | { onlineMock: boolean · ghnMock: boolean · cod: boolean · manualShipping: boolean · manualFee: number · ghnFee: number · mode: "MOCK_LOCAL" · } | A084, A085 |
| FN073 | PUT /v1/commerce/profile | apps/api/src/commerce/controller.ts · profile | profileInput | customer | { name: string · } | A131 |
| FN074 | GET /v1/commerce/addresses | apps/api/src/commerce/controller.ts · addresses | — | customer | Address[] | N riêng |
| FN075 | POST /v1/commerce/addresses | apps/api/src/commerce/controller.ts · addAddress | addressInput | customer | Address | N riêng |
| FN076 | PUT /v1/commerce/addresses/:id | apps/api/src/commerce/controller.ts · updateAddress | addressInput, target | customer | Address | N riêng |
| FN077 | DELETE /v1/commerce/addresses/:id | apps/api/src/commerce/controller.ts · removeAddress | target | customer | { removed: boolean · } | N riêng |
| FN078 | GET /v1/commerce/cart | apps/api/src/commerce/controller.ts · cart | — | customer | CartView | A140, A141 |
| FN079 | PUT /v1/commerce/cart | apps/api/src/commerce/controller.ts · updateCart | cartInput | customer | CartView | A140, A141 |
| FN080 | POST /v1/commerce/quotes | apps/api/src/commerce/controller.ts · quote | quoteInput | customer | Quote | A001, A142, A145 |
| FN081 | POST /v1/commerce/checkout | apps/api/src/commerce/controller.ts · checkout | checkoutInput | customer | OrderView | A102, A142, A145 |
| FN082 | GET /v1/commerce/recovery | apps/api/src/commerce/controller.ts · recovery | recoverInput | customer | OrderView | A002 |
| FN083 | GET /v1/commerce/orders | apps/api/src/commerce/controller.ts · orders | listFilters | customer | { rows: { total: number · id: string · number: string · customer: string · status: OrderState · placedAt: string · paymentStatus: string · shipmentStatus: string &#124; null · }[] · total: number · page: number · pages: number · } | A003, A004, A100, A101 |
| FN084 | GET /v1/commerce/orders/:id | apps/api/src/commerce/controller.ts · order | target | customer | OrderView | A003, A004, A100, A101, A144 |
| FN085 | POST /v1/commerce/orders/:id/action | apps/api/src/commerce/controller.ts · customerAction | target, orderActionInput | customer | OrderView | N riêng |
| FN086 | POST /v1/commerce/orders/:id/mock-payment | apps/api/src/commerce/controller.ts · mockPayment | target, paymentChoice | customer | { outcome: string · replayed: boolean · } | N riêng |
| FN087 | POST /v1/commerce/payment-notices/mock | apps/api/src/commerce/controller.ts · mockNotice | paymentNotice | Chữ ký Mock, local/staging | { outcome: string · replayed: boolean · } | N riêng |
| FN088 | POST /v1/commerce/returns | apps/api/src/commerce/controller.ts · requestReturn | returnInput | customer | { lines: { variantId: string · name: string · quantity: number · received: number · restocked: number · price: number · }[] · pendingRefund: boolean · refundMaximum: number · id: string · orderId: string · number: string · state: string · reason: string · decisionNote: string &#124; null · createdAt: string · } | A059, A060 |
| FN089 | GET /v1/commerce/returns/:id | apps/api/src/commerce/controller.ts · buyerReturn | target | customer | { lines: { variantId: string · name: string · quantity: number · received: number · restocked: number · price: number · }[] · pendingRefund: boolean · refundMaximum: number · id: string · orderId: string · number: string · state: string · reason: string · decisionNote: string &#124; null · createdAt: string · } | N riêng |
| FN090 | GET /v1/commerce/threads | apps/api/src/commerce/controller.ts · buyerThreads | — | customer | any[] | N riêng |
| FN091 | GET /v1/commerce/threads/:id | apps/api/src/commerce/controller.ts · buyerThread | target | customer | { messages: any[] · } | N riêng |
| FN092 | POST /v1/commerce/threads | apps/api/src/commerce/controller.ts · newThread | threadInput | customer | { messages: any[] · } | N riêng |
| FN093 | POST /v1/commerce/threads/:id/action | apps/api/src/commerce/controller.ts · replyThread | target, threadActionInput | customer | { messages: any[] · } | N riêng |
| FN094 | GET /v1/commerce/manage/work | apps/api/src/commerce/controller.ts · work | — | ORDERS / SHIPPING / PURCHASE / RETURNS / HANDOFF / APPROVE | { orders: QueryResultRow &#124; null · mayPack: boolean · mayShip: boolean · returns: QueryResultRow &#124; null · incoming: QueryResultRow &#124; null · waiting: QueryResultRow &#124; null · handoffs: QueryResultRow &#124; null · approvals: QueryResultRow &#124; null · } | N riêng |
| FN095 | GET /v1/commerce/manage/orders | apps/api/src/commerce/controller.ts · manageOrders | listFilters | ORDERS / SHIPPING / RETURNS / REFUNDS / FINANCE | { rows: { total: number · id: string · number: string · customer: string · status: OrderState · placedAt: string · paymentStatus: string · shipmentStatus: string &#124; null · }[] · total: number · page: number · pages: number · } | A057, A062, A080, A081 |
| FN096 | GET /v1/commerce/manage/orders/:id | apps/api/src/commerce/controller.ts · manageOrder | target | ORDERS / SHIPPING / RETURNS / REFUNDS / FINANCE | OrderView | A080, A081 |
| FN097 | POST /v1/commerce/manage/orders/:id/action | apps/api/src/commerce/controller.ts · orderAction | target, orderActionInput | ORDERS / SHIPPING / FINANCE | OrderView | A058, A080, A081 |
| FN098 | GET /v1/commerce/manage/returns | apps/api/src/commerce/controller.ts · returnList | — | RETURNS / REFUNDS | ReturnView[] | A059, A060 |
| FN099 | GET /v1/commerce/manage/returns/:id | apps/api/src/commerce/controller.ts · returnDetail | target | RETURNS / REFUNDS | { lines: { variantId: string · name: string · quantity: number · received: number · restocked: number · price: number · }[] · pendingRefund: boolean · refundMaximum: number · id: string · orderId: string · number: string · state: string · reason: string · decisionNote: string &#124; null · createdAt: string · } | A059, A060 |
| FN100 | POST /v1/commerce/manage/returns/:id/action | apps/api/src/commerce/controller.ts · returnAction | target, returnActionInput | RETURNS / REFUNDS | { lines: { variantId: string · name: string · quantity: number · received: number · restocked: number · price: number · }[] · pendingRefund: boolean · refundMaximum: number · id: string · orderId: string · number: string · state: string · reason: string · decisionNote: string &#124; null · createdAt: string · } | A073 |
| FN101 | GET /v1/commerce/manage/inventory | apps/api/src/commerce/controller.ts · inventory | listFilters | INVENTORY / PURCHASE | { rows: StockVariant[] · page: number · pages: number · total: number · } | A023, A024 |
| FN102 | GET /v1/commerce/manage/inventory/:id | apps/api/src/commerce/controller.ts · ledger | target | INVENTORY | any[] | A023, A024 |
| FN103 | POST /v1/commerce/manage/inventory | apps/api/src/commerce/controller.ts · adjustment | adjustInput | INVENTORY | { id: string · sku: string · productId: string · physical: number · held: number · reorderPoint: number · avgCost: string &#124; null · active: boolean · } &#124; { physical: number · quantity: number · note: string · } &#124; { physical: number · quantity: number · } | A022, A068 |
| FN104 | GET /v1/commerce/manage/suppliers | apps/api/src/commerce/controller.ts · vendorList | — | PURCHASE | Supplier[] | A089, A090 |
| FN105 | POST /v1/commerce/manage/suppliers | apps/api/src/commerce/controller.ts · vendorCreate | supplierInput | PURCHASE | Supplier | A089, A090 |
| FN106 | PUT /v1/commerce/manage/suppliers/:id | apps/api/src/commerce/controller.ts · vendorUpdate | supplierInput, target | PURCHASE | Supplier | N riêng |
| FN107 | GET /v1/commerce/manage/suppliers/:id/items | apps/api/src/commerce/controller.ts · vendorItems | target | PURCHASE | any[] | N riêng |
| FN108 | PUT /v1/commerce/manage/suppliers/:id/items | apps/api/src/commerce/controller.ts · vendorSupply | target, supplyInput | PURCHASE | any[] | N riêng |
| FN109 | GET /v1/commerce/manage/purchases | apps/api/src/commerce/controller.ts · purchaseList | — | PURCHASE | Omit&lt ·Purchase, "lines" &#124; "receipts"&gt ·[] | A070, A071, A072 |
| FN110 | GET /v1/commerce/manage/purchases/:id | apps/api/src/commerce/controller.ts · purchaseDetail | target | PURCHASE | Purchase | A070, A071, A072 |
| FN111 | POST /v1/commerce/manage/purchases | apps/api/src/commerce/controller.ts · purchaseCreate | purchaseInput | PURCHASE | Purchase | A070, A071, A072 |
| FN112 | POST /v1/commerce/manage/purchases/:id/receive | apps/api/src/commerce/controller.ts · purchaseReceipt | target, receiptInput | PURCHASE | Purchase | A070, A071, A072 |
| FN113 | GET /v1/commerce/manage/categories | apps/api/src/commerce/controller.ts · categoryList | — | CATALOG_EDIT | CategoryNode[] | N riêng |
| FN114 | POST /v1/commerce/manage/categories | apps/api/src/commerce/controller.ts · addCategory | categoryTreeInput | CATALOG_EDIT | { id: string · } | N riêng |
| FN115 | GET /v1/commerce/manage/attributes | apps/api/src/commerce/controller.ts · attributes | — | CATALOG_EDIT | { key: string · label: string · choices: string[] · filterable: boolean · }[] | N riêng |
| FN116 | PUT /v1/commerce/manage/attributes | apps/api/src/commerce/controller.ts · attribute | attributeInput | CATALOG_EDIT | { key: string · label: string · choices: string[] · filterable: boolean · }[] | N riêng |
| FN117 | GET /v1/commerce/manage/products/:id | apps/api/src/commerce/controller.ts · product | target | CATALOG_EDIT | { variants: any[] · images: { key: string · alt: string · }[] · pending: boolean · id: string · version: number · status: string · } | A063, A066, A067, A069 |
| FN118 | POST /v1/commerce/manage/products/:id/variants | apps/api/src/commerce/controller.ts · newVariant | target, variantInput | CATALOG_EDIT | { variants: any[] · images: { key: string · alt: string · }[] · pending: boolean · id: string · version: number · status: string · } | A064 |
| FN119 | PUT /v1/commerce/manage/products/:id/variants/:variant | apps/api/src/commerce/controller.ts · editVariant | target, variantInput | CATALOG_EDIT | { variants: any[] · images: { key: string · alt: string · }[] · pending: boolean · id: string · version: number · status: string · } | A065 |
| FN120 | PUT /v1/commerce/manage/products/:id/gallery | apps/api/src/commerce/controller.ts · gallery | target, galleryInput | CATALOG_EDIT | { variants: any[] · images: { key: string · alt: string · }[] · pending: boolean · id: string · version: number · status: string · } | A066, A067 |
| FN121 | POST /v1/commerce/manage/products/:id/state | apps/api/src/commerce/controller.ts · state | target, productStateInput | owner | { variants: any[] · images: { key: string · alt: string · }[] · pending: boolean · id: string · version: number · status: string · } | A065 |
| FN122 | GET /v1/commerce/manage/media | apps/api/src/commerce/controller.ts · images | — | CATALOG_EDIT | { key: string · bytes: number &#124; null · width: number &#124; null · height: number &#124; null · }[] | N riêng |
| FN123 | POST /v1/commerce/manage/media | apps/api/src/commerce/controller.ts · upload | uploadInput | CATALOG_EDIT | { key: string · width: number · height: number · } | A091 |
| FN124 | PUT /v1/commerce/manage/theme | apps/api/src/commerce/controller.ts · saveTheme | shopThemeInput | owner | { version: number · logoAsset: string &#124; null · secondary: string · font: "editorial" &#124; "modern" · cardStyle: "image" &#124; "specs" · featured: string[] · about: string · footer: string · contact: string · social: string · policy: string · returnDays: number · refundFreight: boolean · returnRules: { categoryId: string · days: number · }[] · } | A079 |
| FN125 | PUT /v1/commerce/manage/settings | apps/api/src/commerce/controller.ts · configure | settingsInput | owner | ShopSettings | A079, A084, A085 |
| FN126 | GET /v1/commerce/manage/finance | apps/api/src/commerce/controller.ts · report | reportInput | FINANCE | Report | A009, A016, A054, A055 |
| FN127 | POST /v1/commerce/manage/expenses | apps/api/src/commerce/controller.ts · expense | expenseInput | FINANCE | { id: string · } | A054, A055 |
| FN128 | POST /v1/commerce/manage/finance/review | apps/api/src/commerce/controller.ts · review | reportInput | owner | Report | N riêng |
| FN129 | GET /v1/commerce/manage/customers | apps/api/src/commerce/controller.ts · customers | listFilters | CUSTOMERS | { rows: any[] · total: number · page: number · pages: number · } | A015 |
| FN130 | GET /v1/commerce/manage/threads | apps/api/src/commerce/controller.ts · inbox | — | HANDOFF | any[] | N riêng |
| FN131 | GET /v1/commerce/manage/threads/:id | apps/api/src/commerce/controller.ts · inboxThread | target | HANDOFF | { messages: any[] · } | N riêng |
| FN132 | POST /v1/commerce/manage/threads/:id/action | apps/api/src/commerce/controller.ts · inboxAction | target, threadActionInput | HANDOFF | { messages: any[] · } | N riêng |
| FN133 | GET /v1/commerce/manage/events | apps/api/src/commerce/controller.ts · events | — | owner | any[] | A010 |
| FN134 | GET /health | apps/api/src/controllers.ts · health | — | Nội bộ | { status: string · } | A005 |
| FN135 | GET /v1/context | apps/api/src/controllers.ts · context | — | Theo host | Context | N riêng |
| FN136 | POST /v1/auth/login | apps/api/src/controllers.ts · login | loginSchema | Theo realm | { account: { id: string · name: string · email: string · role: Role · grants: ("AI_RUN" &#124; "AI_VIEW" &#124; "CATALOG_EDIT" &#124; "APPROVE" &#124; "HANDOFF" &#124; "ORDERS" &#124; "SHIPPING" &#124; "INVENTORY" &#124; "PURCHASE" &#124; "RETURNS" &#124; "REFUNDS" &#124; "FINANCE" &#124; "CUSTOMERS")[] · } · token: string · maxAge: number · } | A006 |
| FN137 | POST /v1/auth/register | apps/api/src/controllers.ts · register | accountSchema | Theo host | { registered: boolean · } | A132 |
| FN138 | GET /v1/auth/me | apps/api/src/controllers.ts · me | — | Phiên | { account: Account &#124; null · } | A094 |
| FN139 | POST /v1/auth/logout | apps/api/src/controllers.ts · logout | — | Phiên | { signedOut: boolean · } | A007 |
| FN140 | GET /v1/store/catalog | apps/api/src/controllers.ts · publicCatalog | catalogQuerySchema | Theo host | Catalog | N riêng |
| FN141 | GET /v1/media/:key | apps/api/src/controllers.ts · media | assetKey | Catalog công khai hoặc quyền ảnh | StreamableFile | N riêng |
| FN142 | GET /v1/platform/shops | apps/api/src/controllers.ts · list | — | Admin | ShopSummary[] | A119 |
| FN143 | POST /v1/platform/shops | apps/api/src/controllers.ts · create | shopCreateSchema | Admin | { host: string · ownerName: string · industry: Industry · id: string · createdAt: string · name: string · status: "ACTIVE" &#124; "SUSPENDED" · slug: string · aiLimit: number · } | N riêng |
| FN144 | PATCH /v1/platform/shops/:id | apps/api/src/controllers.ts · update | uuidSchema, shopUpdateSchema | Admin | ShopSummary | A118, A121 |
| FN145 | GET /v1/platform/audit | apps/api/src/controllers.ts · events | — | Admin | AuditEvent[] | N riêng |
| FN146 | GET /v1/platform/operations | apps/api/src/controllers.ts · operations | — | Admin | PlatformSignals | A106 |
| FN147 | GET /v1/shop/brand | apps/api/src/controllers.ts · readBrand | — | OWNER | { name: string · logo: string · eyebrow: string · headline: string · description: string · theme: "olive" &#124; "clay" &#124; "ink" · layout: "split" &#124; "cover" · accent: string · heroAsset: string &#124; null · } | N riêng |
| FN148 | PUT /v1/shop/brand | apps/api/src/controllers.ts · updateBrand | brandSchema | OWNER | { name: string · logo: string · eyebrow: string · headline: string · description: string · theme: "olive" &#124; "clay" &#124; "ink" · layout: "split" &#124; "cover" · accent: string · heroAsset: string &#124; null · } | A079 |
| FN149 | GET /v1/shop/staff | apps/api/src/controllers.ts · staff | — | OWNER | StaffMember[] | A086, A087 |
| FN150 | POST /v1/shop/staff | apps/api/src/controllers.ts · addStaff | staffCreateSchema | OWNER | StaffMember | A086, A087 |
| FN151 | PATCH /v1/shop/staff/:id | apps/api/src/controllers.ts · updateStaff | uuidSchema, staffUpdateSchema | OWNER | StaffMember | A086, A087 |
| FN152 | GET /v1/shop/catalog | apps/api/src/controllers.ts · internalCatalog | — | CATALOG_EDIT | Catalog | A063, A069 |
| FN153 | POST /v1/shop/categories | apps/api/src/controllers.ts · addCategory | categorySchema | CATALOG_EDIT | Category | N riêng |
| FN154 | POST /v1/shop/products | apps/api/src/controllers.ts · addProduct | productSchema | CATALOG_EDIT | Product | A064 |
| FN155 | PUT /v1/shop/products/:id | apps/api/src/controllers.ts · updateProduct | productUpdateSchema, uuidSchema | CATALOG_EDIT | Product | A065 |
| FN156 | GET /v1/shop/overview | apps/api/src/controllers.ts · overview | — | OWNER / STAFF, lọc theo quyền | Overview | A088 |
| FN157 | GET /v1/shop/approvals | apps/api/src/controllers.ts · approvalList | — | APPROVE | Approval[] | N riêng |
| FN158 | POST /v1/shop/approvals/:id/decision | apps/api/src/controllers.ts · approvalDecision | uuidSchema, decisionSchema | APPROVE | Approval | N riêng |
| FN159 | GET /v1/shop/handoffs | apps/api/src/controllers.ts · handoffList | — | HANDOFF | Handoff[] | N riêng |
| FN160 | POST /v1/shop/handoffs/:id/action | apps/api/src/controllers.ts · handoffAction | uuidSchema, handoffActionSchema | HANDOFF | Handoff | N riêng |
| FN161 | GET /v1/ai/jobs | apps/api/src/controllers.ts · jobList | — | Phiên | DemoJob[] | N riêng |
| FN162 | GET /v1/ai/jobs/:id | apps/api/src/controllers.ts · job | uuidSchema | Phiên | DemoJob | N riêng |
| FN163 | POST /v1/ai/jobs | apps/api/src/controllers.ts · queue | enqueueSchema | Phiên | DemoJob | N riêng |
| FN164 | GET /v1/platform/saas/summary | apps/api/src/saas/controller.ts · summary | — | Admin | ServiceSummary | A106 |
| FN165 | GET /v1/platform/saas/websites | apps/api/src/saas/controller.ts · websites | — | Admin | WebsiteView[] | A119 |
| FN166 | POST /v1/platform/saas/websites | apps/api/src/saas/controller.ts · provision | provisionInput | Admin | WebsiteProvisioning | A120 |
| FN167 | POST /v1/platform/saas/websites/:id/invite | apps/api/src/saas/controller.ts · invite | target | Admin | { code: string · host: string · expiresAt: string · } | A107, A108, A109, A114, A115 |
| FN168 | PATCH /v1/platform/saas/websites/:id | apps/api/src/saas/controller.ts · lifecycle | target, websiteChangeInput | Admin | WebsiteView | A118, A121 |
| FN169 | GET /v1/platform/saas/domains | apps/api/src/saas/controller.ts · domains | — | Admin | DomainView[] | N riêng |
| FN170 | POST /v1/platform/saas/domains | apps/api/src/saas/controller.ts · attach | domainCreateInput | Admin | { domain: DomainView · challenge: DomainChallenge · } | N riêng |
| FN171 | POST /v1/platform/saas/domains/:id/action | apps/api/src/saas/controller.ts · domainAction | target, domainActionInput | Admin | { domain: null · challenge: DomainChallenge &#124; null · } &#124; { domain: DomainView · challenge: DomainChallenge &#124; null · } | N riêng |
| FN172 | GET /v1/platform/saas/plans | apps/api/src/saas/controller.ts · plans | — | Admin | ServicePlan[] | N riêng |
| FN173 | POST /v1/platform/saas/plans | apps/api/src/saas/controller.ts · createPlan | createPlanInput | Admin | ServicePlan | N riêng |
| FN174 | POST /v1/platform/saas/plans/:id/versions | apps/api/src/saas/controller.ts · revise | target, planRevisionInput | Admin | ServicePlan | N riêng |
| FN175 | PATCH /v1/platform/saas/plans/:id | apps/api/src/saas/controller.ts · availability | target, planAvailabilityInput | Admin | { available: boolean · } | N riêng |
| FN176 | GET /v1/platform/saas/shops | apps/api/src/saas/controller.ts · shops | serviceListInput | Admin | { items: ServiceShop[] · page: number · more: boolean · } | N riêng |
| FN177 | GET /v1/platform/saas/shops/:tenant | apps/api/src/saas/controller.ts · shop | — | Admin | { shop: ControlShop · service: ServiceAccess · statements: ServiceStatement[] · usage: UsageSummary · requests: ServiceRequest[] · domains: DomainView[] · storageUsed: number · } | N riêng |
| FN178 | POST /v1/platform/saas/shops/:tenant/subscription | apps/api/src/saas/controller.ts · subscription | subscriptionActionInput | Admin | ServiceAccess | N riêng |
| FN179 | POST /v1/platform/saas/shops/:tenant/statements | apps/api/src/saas/controller.ts · issue | statementInput | Admin | StatementDetail | N riêng |
| FN180 | GET /v1/platform/saas/statements/:tenant/:id | apps/api/src/saas/controller.ts · readStatement | target | Admin | StatementDetail | N riêng |
| FN181 | GET /v1/platform/saas/statements/:tenant/:id/csv | apps/api/src/saas/controller.ts · exportStatement | target | Admin | string | N riêng |
| FN182 | POST /v1/platform/saas/statements/:tenant/:id/adjust | apps/api/src/saas/controller.ts · adjust | target, adjustmentInput | Admin | StatementAdjustment | N riêng |
| FN183 | POST /v1/platform/saas/payments/:tenant/:id/reconcile | apps/api/src/saas/controller.ts · reconcile | target, reconcilePaymentInput | Admin | ServicePayment | N riêng |
| FN184 | GET /v1/platform/saas/pricing | apps/api/src/saas/controller.ts · pricing | — | Admin | PricingVersion[] | N riêng |
| FN185 | POST /v1/platform/saas/pricing | apps/api/src/saas/controller.ts · priceVersion | pricingInput | Admin | PricingVersion | N riêng |
| FN186 | POST /v1/platform/saas/requests/:tenant/:id/decision | apps/api/src/saas/controller.ts · closeRequest | serviceRequestDecisionInput, target | Admin | ServiceRequest | N riêng |
| FN187 | GET /v1/platform/saas/monitor | apps/api/src/saas/controller.ts · monitor | — | Admin | { database: string · api: string · schema: string · worker: PlatformSignals · domains: DomainView[] · checkedAt: string · lastBackup: { scope: string · action: string · checkedAt: Date · tables: number · } · } | N riêng |
| FN188 | GET /v1/platform/saas/readiness | apps/api/src/saas/controller.ts · readiness | — | Admin | ReleaseObservations | A021 |
| FN189 | GET /v1/platform/saas/support | apps/api/src/saas/controller.ts · support | — | Admin | ServiceTicket[] | N riêng |
| FN190 | GET /v1/platform/saas/support/:id | apps/api/src/saas/controller.ts · supportDetail | target | Admin | ServiceTicketDetail | N riêng |
| FN191 | POST /v1/platform/saas/support/:id/action | apps/api/src/saas/controller.ts · claim | aiSupportAction, target | Admin | AiSupportView | N riêng |
| FN192 | POST /v1/platform/saas/support/:id/reply | apps/api/src/saas/controller.ts · reply | target, serviceTicketReply | Admin | ServiceTicketPost | N riêng |
| FN193 | GET /v1/platform/saas/support/:id/file/:post | apps/api/src/saas/controller.ts · file | target | Admin | StreamableFile | N riêng |
| FN194 | POST /v1/saas/activate-owner | apps/api/src/saas/controller.ts · activate | activateOwnerInput | Mã mời một lần | { activated: boolean · } | A107, A108, A109, A114, A115 |
| FN195 | GET /v1/saas/service | apps/api/src/saas/controller.ts · service | — | Owner | OwnerServiceView | N riêng |
| FN196 | GET /v1/saas/statements/:id | apps/api/src/saas/controller.ts · statement | target | Owner | StatementDetail | N riêng |
| FN197 | GET /v1/saas/statements/:id/csv | apps/api/src/saas/controller.ts · export | target | Owner | string | N riêng |
| FN198 | POST /v1/saas/payments | apps/api/src/saas/controller.ts · payment | startPaymentInput | Owner | ServicePayment | N riêng |
| FN199 | POST /v1/saas/requests | apps/api/src/saas/controller.ts · renewal | serviceRequestInput | Owner | ServiceRequest | N riêng |
| FN200 | GET /v1/saas/support | apps/api/src/saas/controller.ts · support | — | Owner | ServiceTicket[] | N riêng |
| FN201 | POST /v1/saas/support | apps/api/src/saas/controller.ts · ticket | serviceTicketInput | Owner | ServiceTicketDetail | N riêng |
| FN202 | GET /v1/saas/support/:id | apps/api/src/saas/controller.ts · supportDetail | target | Owner | ServiceTicketDetail | N riêng |
| FN203 | POST /v1/saas/support/:id/reply | apps/api/src/saas/controller.ts · reply | target, serviceTicketReply | Owner | ServiceTicketPost | N riêng |
| FN204 | GET /v1/saas/support/:id/file/:post | apps/api/src/saas/controller.ts · file | target | Owner | StreamableFile | N riêng |

</details>

<a id="c15"></a>

## Chương 15. Ma trận ánh xạ cơ sở dữ liệu

**Hai chiều kiểm kê** — 67 bảng SQLite, 470 cột so với 98 bảng N. Mỗi cột nguồn xuất hiện một lần. Cột đích ghi vị trí ngữ nghĩa gần nhất. Mọi đơn và sổ cũ mặc định chỉ đọc, kể cả khi có tên cột đích. Chuyển trạng thái đang hoạt động cần chứng từ, giá trị bắt buộc và quyết định riêng. Dấu ! là NOT NULL theo metadata. Kiểu ! của SQLite và PK đọc riêng. Trường không có ở F như tenant_id phải tạo từ liên kết site đã duyệt.

### S05 · ERD N rút gọn theo schema 021

```mermaid
erDiagram
 shops ||--o{ domains : tenant_id
 shops ||--o| saas_websites : tenant_id
 shops ||--o{ shop_users : tenant_id
 shops ||--o{ products : tenant_id
 categories ||--o{ products : category_id
 products ||--o{ variants : product_id
 variants ||--o{ stock_moves : variant_id
 shop_users ||--o{ orders : buyer_id
 orders ||--|{ order_lines : order_id
 variants ||--o{ order_lines : variant_id
 orders ||--o| order_payments : order_id
 orders ||--o{ return_cases : order_id
 orders ||--o{ refunds : order_id
 orders ||--o| shipments : order_id
```

### S06 · Data mapping đề xuất

```mermaid
flowchart LR
 Source[Shop F đã xác minh] --> Registry[Liên kết tenant]
 Registry --> IDs[Map ID theo loại]
 Product[products và variants JSON] --> IDs
 Images[Media F] --> Hash[Hash và kiểm ảnh] --> Asset[shop_media]
 IDs --> SKU[products và variants N]
 Asset --> SKU
 Old[orders.items và metadata] --> Validate[So dòng, số và trạng thái]
 Validate --> Archive[Lịch sử F mặc định]
 Validate -. cần duyệt .-> Extension[Kho lịch sử liên kết]
 Ledger[Sổ F] --> Balance[Đối chiếu số dư]
 Balance --> Opening[Mốc kho N đã duyệt]
```

### Đọc quy tắc theo tập dữ liệu

- Khóa map đề xuất unique(site_id, source_shop, loại, source_id) và unique(tenant_id, loại, đích) với liên kết 1–1. Cho phép tách mẫu thành nhiều variant bằng loại và ID con riêng. Lưu hash nguồn, revision, batch và lý do. Tránh lấy UUID cũ làm khóa toàn cục. Slug giữ làm alias trong site, không ghi đè shops.slug khi trùng. Chỉ chuyển một shop.
- products.variants[*].id → variants.id qua map, size/color → options, stock → đối chiếu on_hand và reserved, active và thứ tự do quy tắc được duyệt. products.price → giá từng SKU khi vẫn cùng giá. Cấp mã SKU con ổn định, không ghép tên màu có thể đổi. Thiếu variant, lặp mã, JSON lỗi, mẫu đã ngừng nhưng còn đơn phải được cách ly. Không sửa biến thể làm mất snapshot.
- orders.items[*] → order_lines.variant_id, quantity, unit_price và snapshot khi có đủ đơn giá lịch sử. So subtotal + delivery_fee với total, tách currency VND. Không lấy giá hiện tại thay giá lịch sử. quote_id, request_key, buyer_id, trạng thái giữ hàng và delivery_method bắt buộc khiến nhập trực tiếp đơn cũ bị chặn. Không tạo báo giá, người mua hay thời điểm giao giả. order_returns.items cần đối chiếu return_lines theo từng lượng bán, đã nhận và nhập lại. purchase_receipts.lines phải có purchase_id, đặt, nhận, hàng lỗi và chi phí được kiểm.
- Sổ kho, giá vốn, phí, hoàn và COD chỉ so khớp, không replay. Tiền dùng số nguyên, so bằng bigint, VND sang micros nhân 1.000.000 chỉ khi đơn vị được chứng minh. Tổng giá vốn đơn không suy được giá vốn mỗi dòng. Ngày ISO phải rõ offset, phân biệt epoch ms và ngày nghiệp vụ UTC+7. Không tự lấy ngày tạo làm ngày hoàn tất.
- users.password, session, token phục hồi, cấu hình provider, token bản nháp và bí mật loại khỏi gói nhập. user_id rỗng cần giữ guest riêng. Không gán lịch sử chỉ bằng trùng email/điện thoại. Tách audit và chứng cứ đã duyệt, ràng buộc 30 ngày cho chat cả khi giữ ở F. Đề xuất không nhập nội dung chat cũ. Với ai_usage chỉ đối chiếu tổng kỳ, không tạo run mới. Marketing giữ consent và bằng chứng rút quyền tại nguồn. sandbox_* không vào sổ thật. settings chỉ xét khóa được phép.
- Media cần map cả URL, bản thu nhỏ, màu, thứ tự, alt, trạng thái đã xóa và cờ ảnh mẫu. media_assets.bytes là thông tin dung lượng, shop_media.bytes là dữ liệu nhị phân, đọc tệp đã xác minh để tạo. Không tự tải URL ngoài hoặc khôi phục tệp đã xóa.

<details><summary>Ma trận F → N · 470 dòng trường, quy tắc và rủi ro</summary>

| Bảng cũ | Cột cũ | Bảng đích / nơi giữ | Cột đích | Kiểu | Quy tắc chuyển đổi | Rủi ro |
| --- | --- | --- | --- | --- | --- | --- |
| account_access | user_id | shop_users | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| account_access | status | shop_users | active | TEXT! → boolean! | R · Xác minh vai trò và phê duyệt lại | Nâng quyền |
| ai_audit_logs | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_audit_logs | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_audit_logs | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_audit_logs | channel | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_audit_logs | action | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_audit_logs | target | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_audit_logs | result | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_config_versions | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_config_versions | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_config_versions | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_config_versions | config_hash | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_config_versions | changed_fields | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_settings | key | — | — | TEXT PK | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| ai_settings | value | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| ai_telemetry | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_telemetry | request_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_telemetry | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_telemetry | payload | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| ai_tool_executions | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_tool_executions | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_tool_executions | conversation_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_tool_executions | tool | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_tool_executions | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_tool_executions | result | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_usage | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_usage | day | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_usage | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_usage | kind | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_usage | model | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_usage | reserved | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_usage | input_tokens | Lưu tại F | — | INTEGER | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_usage | output_tokens | Lưu tại F | — | INTEGER | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_usage | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| ai_usage | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_events | channel | Lưu tại F | — | TEXT! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_events | event_id | Lưu tại F | — | TEXT! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_events | conversation_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_events | message_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_events | received | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_events | occurred | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_events | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_events | response_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_events | lease_until | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_outbound | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_outbound | conversation_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_outbound | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_outbound | payload_hash | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_outbound | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_outbound | provider_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| channel_outbound | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| checkout_quotes | id | — | — | TEXT PK | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| checkout_quotes | actor | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| checkout_quotes | payload | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| checkout_quotes | preview | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| checkout_quotes | token_hash | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| checkout_quotes | expires | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| checkout_quotes | created | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| checkout_quotes | order_id | — | — | TEXT | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| conversation_assignments | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| conversation_assignments | conversation_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| conversation_assignments | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| conversation_assignments | action | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| conversation_assignments | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| conversations | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| conversations | user_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| conversations | title | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| conversations | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| customer_chat_messages | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| customer_chat_messages | conversation_id | ai_messages | conversation_id | TEXT! → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| customer_chat_messages | role | ai_messages | role | TEXT! → text! | Q · Bảng trạng thái được duyệt, chặn giá trị lạ | Lệch vòng đời |
| customer_chat_messages | content | ai_messages | body | TEXT! → text! | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| customer_chat_messages | cards | ai_messages | resources | TEXT! → jsonb! | J · Giải JSON theo schema và từng ID con | Sai hình dạng |
| customer_chat_messages | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| customer_chat_messages | created | ai_messages | sent_at | TEXT! → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| customer_chat_sessions | id | ai_conversations | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| customer_chat_sessions | user_id | ai_conversations | buyer_id | TEXT → uuid! | B · Chứng minh subject hoặc giữ lịch sử guest | Sai chủ đơn |
| customer_chat_sessions | guest_hash | — | — | TEXT | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| customer_chat_sessions | channel | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| customer_chat_sessions | external_id | — | — | TEXT | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| customer_chat_sessions | title | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| customer_chat_sessions | status | ai_conversations | state | TEXT! → text! | Q · Bảng trạng thái được duyệt, chặn giá trị lạ | Lệch vòng đời |
| customer_chat_sessions | human | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| customer_chat_sessions | assigned_to | ai_conversations | assigned_to | TEXT → uuid | R · Xác minh vai trò và phê duyệt lại | Nâng quyền |
| customer_chat_sessions | cart | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| customer_chat_sessions | created | ai_conversations | created_at | TEXT! → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| customer_chat_sessions | updated | ai_conversations | updated_at | TEXT! → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| customer_chat_sessions | cart_revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| inventory_ledger | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| inventory_ledger | product_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| inventory_ledger | variant_id | stock_moves | variant_id | TEXT! → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| inventory_ledger | delta | stock_moves | quantity | INTEGER! → integer! | K · Chỉ dùng đối chiếu biến động và mốc kiểm | Trừ tồn hai lần |
| inventory_ledger | balance | stock_moves | physical_balance | INTEGER! → integer! | K · Chỉ dùng đối chiếu biến động và mốc kiểm | Trừ tồn hai lần |
| inventory_ledger | source | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| inventory_ledger | reference | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| inventory_ledger | reason | stock_moves | note | TEXT! → text | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| inventory_ledger | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| inventory_ledger | idempotency | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| inventory_ledger | created | stock_moves | occurred_at | TEXT! → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| marketing_campaigns | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_campaigns | name | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_campaigns | objective | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_campaigns | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_campaigns | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_campaigns | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_campaigns | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_channel_events | channel | Lưu tại F | — | TEXT! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_channel_events | event_id | Lưu tại F | — | TEXT! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_channel_events | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_channel_state | channel | Lưu tại F | — | TEXT! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_channel_state | external_id | — | — | TEXT! PK | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| marketing_channel_state | last_interaction | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_channel_state | followed | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_channel_state | followed_at | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_consent_events | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_consent_events | user_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_consent_events | channel | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_consent_events | granted | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_consent_events | source | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_consent_events | policy_version | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_consent_events | evidence | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| marketing_consent_events | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | dispatch_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | identity_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | identity_proof | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| marketing_deliveries | consent_id | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | attempts | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | next_attempt | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | lease_until | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | provider_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | error_code | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | started_at | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_deliveries | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_delivery_events | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_delivery_events | delivery_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_delivery_events | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_delivery_events | code | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_delivery_events | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_delivery_reviews | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_delivery_reviews | delivery_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_delivery_reviews | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_delivery_reviews | note | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_delivery_reviews | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | message_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | message_revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | campaign_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | channel | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | snapshot | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | run_at | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | approved_by | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | approved_at | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | sender_scope | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | created_by | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_dispatches | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_identities | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_identities | user_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_identities | channel | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_identities | external_id | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| marketing_identities | verified_at | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_identities | revoked_at | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_identities | proof_event | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_identity_challenges | token_hash | — | — | TEXT PK | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| marketing_identity_challenges | user_id | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| marketing_identity_challenges | channel | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| marketing_identity_challenges | scope | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| marketing_identity_challenges | created_ms | — | — | INTEGER! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| marketing_identity_challenges | expires_ms | — | — | INTEGER! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| marketing_identity_challenges | consumed_at | — | — | TEXT | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| marketing_job_assets | job_id | Lưu tại F | — | TEXT! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_job_assets | attempt | Lưu tại F | — | INTEGER! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_job_assets | position | Lưu tại F | — | INTEGER! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_job_assets | page_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_job_assets | provider_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_job_assets | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_job_events | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_job_events | job_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_job_events | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_job_events | code | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_job_events | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | message_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | message_revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | campaign_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | channel | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | run_at | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | next_attempt | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | attempts | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | lease_until | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | provider_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | error_code | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | created_by | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | page_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | publication_approved_by | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | publication_approved_at | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | dispatched_at | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_jobs | permalink | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | title | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | kind | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | content | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| marketing_messages | product_ids | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | scheduled_at | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | created_by | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | approved_by | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | media_urls | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_messages | promotion_text | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_post_metrics | job_id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_post_metrics | provider_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_post_metrics | comments | Lưu tại F | — | INTEGER | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_post_metrics | reactions | Lưu tại F | — | INTEGER | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_post_metrics | shares | Lưu tại F | — | INTEGER | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_post_metrics | observed_at | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_post_metrics | checked_at | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_post_metrics | error_code | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| marketing_unsubscribe_tokens | token_hash | — | — | TEXT PK | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| marketing_unsubscribe_tokens | identity_id | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| marketing_unsubscribe_tokens | created | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| media_assets | url | shop_media | key | TEXT PK → text! | I · Map nội dung theo hash, kích thước và quyền | Ảnh hỏng, mất URL |
| media_assets | thumbnail | Mở rộng đề xuất | thumbnail | TEXT! | E · Cần trường mở rộng hoặc bảng liên kết | Mất đặc tính |
| media_assets | width | shop_media | width | INTEGER! → integer! | O · Kiểm thứ tự hoặc đo lại trên bản đích | Sai album hoặc kích thước |
| media_assets | height | shop_media | height | INTEGER! → integer! | O · Kiểm thứ tự hoặc đo lại trên bản đích | Sai album hoặc kích thước |
| media_assets | bytes | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| media_assets | created_by | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| media_assets | created | shop_media | created_at | TEXT! → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| media_assets | deleted_at | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| messages | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| messages | conversation_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| messages | role | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| messages | content | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| messages | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| messages | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_drafts | id | — | — | TEXT PK | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_drafts | conversation_id | — | — | TEXT | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_drafts | actor | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_drafts | payload | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_drafts | preview | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_drafts | total | — | — | INTEGER! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_drafts | token_hash | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_drafts | expires | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_drafts | created | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_drafts | order_id | — | — | TEXT | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_financials | order_id | order_payments | order_id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| order_financials | cogs | order_lines | cogs_micros | INTEGER → bigint | G · Không đủ để suy bình quân hoặc giá vốn dòng | Sai lợi nhuận |
| order_financials | expense | shop_expenses | amount | INTEGER → integer! | H · Chỉ so số, cần biên nhận và phân bổ | Tạo tiền lần hai |
| order_financials | cod_received | order_payments | captured | INTEGER → bigint! | H · Chỉ so số, cần biên nhận và phân bổ | Tạo tiền lần hai |
| order_financials | cod_received_at | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_financials | refund_amount | order_payments | refunded | INTEGER → bigint! | H · Chỉ so số, cần biên nhận và phân bổ | Tạo tiền lần hai |
| order_financials | refund_recorded_at | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_financials | evidence_ref | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_financials | recorded_by | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_financials | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_financials | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_metadata | order_id | orders | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| order_metadata | note | Mở rộng đề xuất | note | TEXT! | E · Cần trường mở rộng hoặc bảng liên kết | Mất đặc tính |
| order_metadata | payment_method | order_payments | provider | TEXT! → text! | Q · Bảng trạng thái được duyệt, chặn giá trị lạ | Lệch vòng đời |
| order_metadata | source | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_metadata | conversation_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_metadata | shipping_fee | orders | delivery_fee | INTEGER → integer! | V · Giữ VND nguyên, kiểm hạn mức và tổng | NULL, làm tròn hoặc tràn |
| order_metadata | subtotal | orders | subtotal | INTEGER → bigint! | V · Giữ VND nguyên, kiểm hạn mức và tổng | NULL, làm tròn hoặc tràn |
| order_metadata | actor | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_returns | id | return_cases | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| order_returns | order_id | return_cases | order_id | TEXT! → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| order_returns | status | return_cases | state | TEXT! → text! | Q · Bảng trạng thái được duyệt, chặn giá trị lạ | Lệch vòng đời |
| order_returns | items | return_lines | quantity | TEXT! → integer! | L · Tách dòng theo variant, lượng và snapshot | Sai tổng hoặc nhận hai lần |
| order_returns | reason | return_cases | reason | TEXT! → text! | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| order_returns | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_returns | created | return_cases | created_at | TEXT! → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| order_returns | received_at | return_cases | received_at | TEXT → timestamp with time zone | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| order_returns | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_returns | idempotency | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_returns | payload_hash | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| order_returns | receive_key | — | — | TEXT | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| order_returns | receive_hash | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| orders | id | orders | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| orders | user_id | orders | buyer_id | TEXT → uuid! | B · Chứng minh subject hoặc giữ lịch sử guest | Sai chủ đơn |
| orders | name | orders | address | TEXT! → jsonb! | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| orders | phone | orders | address | TEXT! → jsonb! | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| orders | address | orders | address | TEXT! → jsonb! | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| orders | items | order_lines | snapshot | TEXT! → jsonb! | L · Tách dòng theo variant, lượng và snapshot | Sai tổng hoặc nhận hai lần |
| orders | total | orders | total | INTEGER! → bigint! | V · Giữ VND nguyên, kiểm hạn mức và tổng | NULL, làm tròn hoặc tràn |
| orders | status | orders | status | TEXT! → text! | Q · Bảng trạng thái được duyệt, chặn giá trị lạ | Lệch vòng đời |
| orders | created | orders | placed_at | TEXT! → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| orders | idempotency | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| orders | payload_hash | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| orders | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| orders | completed_at | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| orders | inventory_released | Mở rộng đề xuất | inventory_released | INTEGER! | E · Cần trường mở rộng hoặc bảng liên kết | Mất đặc tính |
| password_recovery_requests | id | — | — | TEXT PK | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_recovery_requests | user_id | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_recovery_requests | status | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_recovery_requests | created | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_recovery_requests | updated | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_reset_tokens | token_hash | — | — | TEXT PK | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_reset_tokens | user_id | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_reset_tokens | expires | — | — | INTEGER! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_reset_tokens | used_at | — | — | INTEGER | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_reset_tokens | created | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_reset_tokens | issued_by | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| password_reset_tokens | verification | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| platform_ai_budget | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_budget | daily_limit | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_budget | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_provider_versions | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_provider_versions | shop_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_provider_versions | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_provider_versions | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_provider_versions | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_provider_versions | changed_fields | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_provider_versions | config_hash | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_providers | shop_id | — | — | TEXT PK | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| platform_ai_providers | mode | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| platform_ai_providers | base_url | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| platform_ai_providers | model | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| platform_ai_providers | protocol | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| platform_ai_providers | api_key | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| platform_ai_providers | revision | — | — | INTEGER! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| platform_ai_providers | updated | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| platform_ai_reservations | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_reservations | shop_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_reservations | day | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_reservations | reserved | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_reservations | input_tokens | Lưu tại F | — | INTEGER | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_reservations | output_tokens | Lưu tại F | — | INTEGER | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_reservations | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_ai_reservations | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_audit | id | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_audit | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_audit | action | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_audit | target | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_audit | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_audit | result | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_knowledge_approvals | target | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_knowledge_approvals | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_knowledge_approvals | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_knowledge_approvals | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| platform_shop | id | shops | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| platform_shop | name | shops | name | TEXT! → text! | D · Trực tiếp sau kiểm độ dài và hiển thị an toàn | Cắt chuỗi |
| platform_shop | status | shops | status | TEXT! → text! | Q · Bảng trạng thái được duyệt, chặn giá trị lạ | Lệch vòng đời |
| product_costs | product_id | Lưu tại F | — | TEXT! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| product_costs | variant_id | variants | id | TEXT! PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| product_costs | unit_cost | variants | avg_cost_micros | INTEGER! → bigint | G · Không đủ để suy bình quân hoặc giá vốn dòng | Sai lợi nhuận |
| product_costs | receipt_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| product_costs | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| product_images | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| product_images | product_id | product_images | product_id | TEXT! → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| product_images | url | product_images | asset_key | TEXT! → text! | I · Map nội dung theo hash, kích thước và quyền | Ảnh hỏng, mất URL |
| product_images | thumbnail | Mở rộng đề xuất | thumbnail | TEXT! | E · Cần trường mở rộng hoặc bảng liên kết | Mất đặc tính |
| product_images | color | Mở rộng đề xuất | color | TEXT | E · Cần trường mở rộng hoặc bảng liên kết | Mất đặc tính |
| product_images | alt | product_images | alt | TEXT! → text! | D · Trực tiếp sau kiểm độ dài và hiển thị an toàn | Cắt chuỗi |
| product_images | position | product_images | position | INTEGER! → integer! | O · Kiểm thứ tự hoặc đo lại trên bản đích | Sai album hoặc kích thước |
| product_knowledge | product_id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| product_knowledge | payload | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| product_knowledge | approved | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| product_knowledge | revision | ai_documents | revision | INTEGER! → integer! | Z · Giữ liên kết phiên bản, tạo nháp mới | Duyệt sai nguồn |
| product_knowledge | approved_by | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| product_knowledge | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| product_media_flags | product_id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| product_media_flags | is_sample | Mở rộng đề xuất | is_sample | INTEGER! | E · Cần trường mở rộng hoặc bảng liên kết | Mất đặc tính |
| products | id | products | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| products | name | products | name | TEXT! → text! | D · Trực tiếp sau kiểm độ dài và hiển thị an toàn | Cắt chuỗi |
| products | sku | products | sku | TEXT! → text! | S · Chuẩn hóa, đối chiếu duy nhất, giữ mã gốc | Va chạm hoa thường |
| products | category | products | category_id | TEXT! → uuid! | C · Map từ nhãn sang cây và slug đã duyệt | Gộp sai |
| products | description | products | description | TEXT! → text! | D · Trực tiếp sau kiểm độ dài và hiển thị an toàn | Cắt chuỗi |
| products | price | products / variants | price / price | INTEGER! → integer! / integer! | V · Giữ VND nguyên, kiểm hạn mức và tổng | NULL, làm tròn hoặc tràn |
| products | image | products | asset_key | TEXT! → text | I · Map nội dung theo hash, kích thước và quyền | Ảnh hỏng, mất URL |
| products | variants | variants | options | TEXT! → jsonb! | J · Giải JSON theo schema và từng ID con | Sai hình dạng |
| products | active | products | status | INTEGER! → text! | Q · Bảng trạng thái được duyệt, chặn giá trị lạ | Lệch vòng đời |
| products | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| purchase_receipts | id | purchase_receipts | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| purchase_receipts | supplier_id | purchase_orders | supplier_id | TEXT! → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| purchase_receipts | document_no | Mở rộng đề xuất | document_no | TEXT! | E · Cần trường mở rộng hoặc bảng liên kết | Mất đặc tính |
| purchase_receipts | lines | receipt_lines | accepted | TEXT! → integer! | L · Tách dòng theo variant, lượng và snapshot | Sai tổng hoặc nhận hai lần |
| purchase_receipts | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| purchase_receipts | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| purchase_receipts | created_by | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| purchase_receipts | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| purchase_receipts | confirmed_by | purchase_receipts | received_by | TEXT → uuid! | R · Xác minh vai trò và phê duyệt lại | Nâng quyền |
| purchase_receipts | confirmed_at | purchase_receipts | received_at | TEXT → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| purchase_receipts | confirm_key | — | — | TEXT | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| purchase_receipts | payload_hash | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | amount | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | provider | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | environment | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | provider_id | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | create_date | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | pay_date | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_payments | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_refunds | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_refunds | payment_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_refunds | amount | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_refunds | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_refunds | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_refunds | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_refunds | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipment_events | event_id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipment_events | shipment_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipment_events | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipments | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipments | actor | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipments | payload_hash | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipments | status | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipments | tracking_code | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipments | fee | Lưu tại F | — | INTEGER | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipments | event_time | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipments | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sandbox_shipments | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| schema_migrations | version | Lưu tại F | — | INTEGER PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| schema_migrations | applied_at | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| sessions | token | — | — | TEXT PK | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| sessions | user_id | — | — | TEXT | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| sessions | expires | — | — | INTEGER! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| settings | key | — | — | TEXT PK | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| settings | value | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| shipment_events | provider | Lưu tại F | — | TEXT! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| shipment_events | event_id | Lưu tại F | — | TEXT! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| shipment_events | order_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| shipment_events | state | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| shipment_events | created | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| shipments | order_id | shipments | order_id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| shipments | state | shipments | status | TEXT! → text! | Q · Bảng trạng thái được duyệt, chặn giá trị lạ | Lệch vòng đời |
| shipments | provider | shipments | provider | TEXT! → text! | Q · Bảng trạng thái được duyệt, chặn giá trị lạ | Lệch vòng đời |
| shipments | tracking_code | shipments | tracking | TEXT! → text! | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| shipments | tracking_url | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| shipments | updated | shipments | updated_at | TEXT! → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| shipments | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| shipments | event_time | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| shop_knowledge | id | Lưu tại F | — | TEXT PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| shop_knowledge | payload | — | — | TEXT! | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| shop_knowledge | approved | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| shop_knowledge | revision | ai_documents | revision | INTEGER! → integer! | Z · Giữ liên kết phiên bản, tạo nháp mới | Duyệt sai nguồn |
| shop_knowledge | approved_by | Lưu tại F | — | TEXT | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| shop_knowledge | updated | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| suppliers | id | suppliers | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| suppliers | name | suppliers | name | TEXT! → text! | D · Trực tiếp sau kiểm độ dài và hiển thị an toàn | Cắt chuỗi |
| suppliers | contact | suppliers | contact | TEXT! → text! | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| suppliers | notes | suppliers | note | TEXT! → text! | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| suppliers | revision | Lưu tại F | — | INTEGER! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| suppliers | created | suppliers | created_at | TEXT! → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| tenant_channel_bindings | provider | Lưu tại F | — | TEXT! PK | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| tenant_channel_bindings | external_id | — | — | TEXT! PK | U · Chưa đủ thông tin, cách ly và duyệt từng khóa | Nội dung tự do hoặc riêng tư |
| tenant_channel_bindings | shop_id | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| tenant_registry | id | shops | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| tenant_registry | slug | shops | slug | TEXT! → text! | S · Chuẩn hóa, đối chiếu duy nhất, giữ mã gốc | Va chạm hoa thường |
| tenant_registry | name | shops | name | TEXT! → text! | D · Trực tiếp sau kiểm độ dài và hiển thị an toàn | Cắt chuỗi |
| tenant_registry | status | shops | status | TEXT! → text! | Q · Bảng trạng thái được duyệt, chặn giá trị lạ | Lệch vòng đời |
| tenant_registry | created | shops | created_at | TEXT! → timestamp with time zone! | T · Giữ mốc gốc và offset, đổi UTC | Sai ngày và kỳ |
| tenant_registry | created_by | Lưu tại F | — | TEXT! | A · Giữ lịch sử tại nguồn theo thời hạn | Mất dấu vết nếu bỏ |
| users | id | shop_users | id | TEXT PK → uuid! | M · Map ID theo tenant, site và loại, kiểm FK | Trùng hoặc mồ côi |
| users | name | shop_users | name | TEXT! → text! | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| users | email | shop_users | email | TEXT! → text! | P · Giảm thiểu, xác minh căn cứ, chuẩn hóa riêng | Riêng tư hoặc mất nghĩa |
| users | password | — | — | TEXT! | X · Không nhập hoặc phát lại | Lộ bí mật hoặc quyền cũ |
| users | role | shop_users | role | TEXT! → text! | R · Xác minh vai trò và phê duyệt lại | Nâng quyền |

</details>

<details><summary>Đối chiếu ngược · 98 bảng và kiểu đích theo bằng chứng 021</summary>

| Bảng PostgreSQL | Cột và kiểu | Nguồn có trường liên hệ, nếu có |
| --- | --- | --- |
| ai_agent_settings | tenant_id uuid!, agent text!, enabled boolean!, max_tools integer!, version integer!, daily_units integer | N quản lý riêng hoặc chưa có phép chuyển |
| ai_business_settings | tenant_id uuid!, product_since timestamp with time zone, operations_since timestamp with time zone, version integer! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_campaigns | tenant_id uuid!, id uuid!, run_id uuid!, product_id uuid!, title text!, publish_at timestamp with time zone!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_cart_actions | tenant_id uuid!, conversation_id uuid!, request_key uuid!, input_hash text!, outcome jsonb! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_chunks | tenant_id uuid!, document_id uuid!, revision integer!, position integer!, body text!, normalized text!, search tsvector | N quản lý riêng hoặc chưa có phép chuyển |
| ai_conversations | tenant_id uuid!, id uuid!, buyer_id uuid!, order_id uuid, assigned_to uuid, state text!, reason text, summary text, revision integer!, next_sequence integer!, created_at timestamp with time zone!, updated_at timestamp with time zone!, expires_at timestamp with time zone! | customer_chat_sessions |
| ai_document_revisions | tenant_id uuid!, document_id uuid!, revision integer!, title text!, kind text!, audience text!, content text!, format text!, created_by uuid!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_documents | tenant_id uuid!, id uuid!, title text!, kind text!, audience text!, revision integer!, active_revision integer, status text!, created_by uuid!, updated_at timestamp with time zone! | product_knowledge, shop_knowledge |
| ai_event_deliveries | tenant_id uuid!, event_id uuid!, handler text!, run_id uuid, status text!, code text, handled_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_facebook_pages | tenant_id uuid!, label text!, enabled boolean!, version integer! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_groq_calls | id uuid!, approval_id uuid!, correlation_id uuid!, created_at timestamp with time zone!, reserved_input integer!, reserved_output integer!, state text!, input_tokens integer, output_tokens integer, reasoning_tokens integer, estimated_micros bigint, provider_request_id text, latency_ms integer, error_code text, purpose text!, observation text! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_groq_control | singleton boolean!, enabled boolean!, version integer!, approval_id uuid, approval_reference_hash text, approved_until timestamp with time zone, rpm integer, rpd integer, tpm integer, tpd integer, itpm integer, otpm integer, header_rpd integer, header_tpm integer, remaining_requests integer, remaining_tokens integer, request_reset_at timestamp with time zone, token_reset_at timestamp with time zone, blocked_until timestamp with time zone, health text, consecutive_errors integer!, fixture_tenant_id uuid, fixture_agent text, approved_calls integer!, workflow_mode text, smoke_key_digest text, smoke_fixtures text[]!, grant_key_digest text | N quản lý riêng hoặc chưa có phép chuyển |
| ai_jobs | tenant_id uuid!, id uuid!, requested_by uuid!, request_id uuid!, tool text!, input jsonb!, idempotency_key text!, input_hash text!, status text!, result jsonb, error_code text, attempts integer!, lease_token uuid, lease_until timestamp with time zone, available_at timestamp with time zone!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_marketing_preferences | tenant_id uuid!, buyer_id uuid!, opted_in boolean!, version integer!, updated_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_messages | tenant_id uuid!, conversation_id uuid!, seq integer!, actor_id uuid, role text!, body text!, resources jsonb!, idempotency_key uuid, sent_at timestamp with time zone! | customer_chat_messages |
| ai_mock_publications | tenant_id uuid!, run_id uuid!, id uuid!, content text!, channel text!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_model_health | model_id uuid!, window_start timestamp with time zone!, requests integer!, consecutive_errors integer!, open_until timestamp with time zone, last_error text, latency_ms integer, observed_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_model_routes | purpose text!, model_id uuid!, fallback_id uuid, version integer! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_models | id uuid!, provider_key text!, model_id text!, name text!, enabled boolean!, capabilities text[]!, context_tokens integer!, output_tokens integer!, requests_per_minute integer!, input_price bigint!, output_price bigint!, price_version integer!, version integer!, updated_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_notification_reads | tenant_id uuid!, notification_id uuid!, actor_id uuid!, read_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_notifications | tenant_id uuid!, id uuid!, kind text!, priority text!, entity_id uuid!, resource text!, permission text!, dedupe_key text!, title text!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_product_intakes | tenant_id uuid!, product_id uuid!, receipt_id uuid!, variant_id uuid!, run_id uuid!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_providers | key text!, name text!, driver text!, enabled boolean!, secret_ref text, version integer!, updated_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_run_signals | tenant_id uuid!, run_id uuid!, request_id uuid!, kind text!, state text!, step integer!, attempts integer!, error_code text, model_id uuid, updated_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_run_steps | tenant_id uuid!, run_id uuid!, seq bigint!, step integer!, stage text!, tool text, code text, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_runs | tenant_id uuid!, id uuid!, requested_by uuid!, request_id uuid!, kind text!, trigger text!, trigger_id uuid, conversation_id uuid, dedupe_key text!, input_hash text!, input jsonb!, working jsonb!, state text!, step integer!, attempts integer!, tool_calls integer!, agent_version integer, model_id uuid, lease uuid, lease_until timestamp with time zone, available_at timestamp with time zone!, deadline timestamp with time zone!, result jsonb, error_code text, created_at timestamp with time zone!, updated_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_schedules | tenant_id uuid!, id uuid!, actor_id uuid!, title text!, frequency text!, weekday integer!, minute_of_day integer!, timezone text!, missed text!, enabled boolean!, version integer!, last_at timestamp with time zone, next_at timestamp with time zone!, kind text! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_shop_settings | tenant_id uuid!, enabled boolean!, platform_enabled boolean!, inventory_events boolean!, allow_live_aggregates boolean!, allow_fallback boolean!, monthly_cost_micros bigint!, concurrent_limit integer!, retention_days integer!, version integer!, daily_units integer | N quản lý riêng hoặc chưa có phép chuyển |
| ai_support_requests | tenant_id uuid!, id uuid!, requested_by uuid!, topic text!, run_id uuid, trace_until timestamp with time zone, state text!, assigned_to uuid, version integer!, created_at timestamp with time zone!, updated_at timestamp with time zone!, subject text, priority text!, open_key uuid | N quản lý riêng hoặc chưa có phép chuyển |
| ai_usage | tenant_id uuid!, job_id uuid!, period_start date!, mode text!, units integer!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_usage_entries | tenant_id uuid!, id uuid!, run_id uuid!, model_id uuid!, request_id uuid!, agent text!, attempt_key text!, period_start date!, reserved integer!, max_cost bigint!, usage_kind text!, units integer, input_tokens integer, output_tokens integer, other_tokens integer, estimated_cost bigint, price_version integer!, latency_ms integer, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_usage_signals | tenant_id uuid!, period_start date!, usage_day date!, agent text!, model_id uuid!, usage_kind text!, units bigint!, input_tokens bigint!, output_tokens bigint!, estimated_cost bigint!, calls integer! | N quản lý riêng hoặc chưa có phép chuyển |
| ai_workflow_approvals | tenant_id uuid!, id uuid!, run_id uuid!, kind text!, entity_id uuid!, snapshot jsonb!, digest text!, requested_by uuid!, decided_by uuid, reason text, state text!, created_at timestamp with time zone!, expires_at timestamp with time zone!, decided_at timestamp with time zone | N quản lý riêng hoặc chưa có phép chuyển |
| approvals | tenant_id uuid!, id uuid!, job_id uuid!, product_id uuid!, product_version integer!, snapshot jsonb!, content_hash text!, requested_by uuid!, decided_by uuid, reason text, result jsonb, status text!, expires_at timestamp with time zone!, created_at timestamp with time zone!, decided_at timestamp with time zone | N quản lý riêng hoặc chưa có phép chuyển |
| atelier_migrations | name text!, sha256 text!, applied_at timestamp with time zone | N quản lý riêng hoặc chưa có phép chuyển |
| attribute_definitions | tenant_id uuid!, key text!, label text!, choices text[]!, filterable boolean! | N quản lý riêng hoặc chưa có phép chuyển |
| brands | tenant_id uuid!, name text!, logo text!, eyebrow text!, headline text!, description text!, theme text!, layout text!, accent text!, hero_asset text | N quản lý riêng hoặc chưa có phép chuyển |
| cart_lines | tenant_id uuid!, buyer_id uuid!, variant_id uuid!, quantity integer!, seen_price integer! | N quản lý riêng hoặc chưa có phép chuyển |
| carts | tenant_id uuid!, buyer_id uuid!, revision integer! | N quản lý riêng hoặc chưa có phép chuyển |
| categories | tenant_id uuid!, id uuid!, slug text!, name text!, parent_id uuid | N quản lý riêng hoặc chưa có phép chuyển |
| checkout_quotes | tenant_id uuid!, id uuid!, buyer_id uuid!, cart_revision integer!, payload jsonb!, expires_at timestamp with time zone!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| commerce_settings | tenant_id uuid!, cod boolean!, online_mock boolean!, manual_shipping boolean!, ghn_mock boolean!, manual_fee integer!, ghn_fee integer!, return_days integer!, return_by_category jsonb!, currency text!, merchant_code text!, merchant_secret text! | N quản lý riêng hoặc chưa có phép chuyển |
| customer_addresses | tenant_id uuid!, id uuid!, buyer_id uuid!, recipient text!, phone text!, street text!, ward text!, city text!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| domain_outbox | tenant_id uuid!, id uuid!, name text!, entity_id uuid!, dedupe_key text!, payload jsonb!, occurred_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| domains | host text!, tenant_id uuid!, verification text!, registry_id uuid!, primary_host boolean!, kind text!, version integer!, challenge_hash text, challenge_expires_at timestamp with time zone, checked_at timestamp with time zone, dns_result text, revoked_at timestamp with time zone, verified_until timestamp with time zone | N quản lý riêng hoặc chưa có phép chuyển |
| handoffs | tenant_id uuid!, id uuid!, job_id uuid!, reason text!, context jsonb!, assigned_to uuid, status text!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| order_history | tenant_id uuid!, id uuid!, order_id uuid!, event text!, status text!, note text, actor_id uuid, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| order_lines | tenant_id uuid!, order_id uuid!, variant_id uuid!, snapshot jsonb!, quantity integer!, unit_price integer!, cogs_micros bigint | order_financials, orders |
| order_payments | tenant_id uuid!, order_id uuid!, provider text!, reference uuid!, status text!, amount bigint!, captured bigint!, refunded bigint!, paid_at timestamp with time zone, reconciled_at timestamp with time zone, reconciliation_ref text, settlement_day date, settlement_tracking text | order_financials, order_metadata |
| orders | tenant_id uuid!, id uuid!, number text!, buyer_id uuid!, quote_id uuid!, request_key text!, status text!, stock_state text!, hold_until timestamp with time zone, address jsonb!, subtotal bigint!, delivery_fee integer!, total bigint!, currency text!, delivery_method text!, placed_at timestamp with time zone!, delivered_at timestamp with time zone, refund_freight boolean! | order_metadata, orders |
| payment_inbox | tenant_id uuid!, event_id text!, order_id uuid!, payload_hash text!, outcome text!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| platform_audit | id uuid!, actor_id uuid, request_id uuid, event text!, entity_id uuid!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| platform_sessions | digest text!, user_id uuid!, host text!, expires_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| platform_signals | tenant_id uuid!, queued integer!, running integer!, failures integer!, used integer!, observed_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| platform_users | id uuid!, name text!, email text!, password_hash text!, active boolean! | N quản lý riêng hoặc chưa có phép chuyển |
| product_images | tenant_id uuid!, product_id uuid!, position integer!, asset_key text!, alt text! | product_images |
| products | tenant_id uuid!, id uuid!, category_id uuid!, asset_key text, sku text!, name text!, description text!, price integer!, stock integer!, version integer!, status text!, attributes jsonb!, created_at timestamp with time zone! | products |
| purchase_lines | tenant_id uuid!, purchase_id uuid!, variant_id uuid!, ordered integer!, accepted integer!, rejected integer!, unit_cost integer! | N quản lý riêng hoặc chưa có phép chuyển |
| purchase_orders | tenant_id uuid!, id uuid!, supplier_id uuid!, state text!, note text!, created_by uuid!, created_at timestamp with time zone! | purchase_receipts |
| purchase_receipts | tenant_id uuid!, id uuid!, purchase_id uuid!, request_key text!, request_hash text!, extra_cost integer!, note text!, received_by uuid!, received_at timestamp with time zone! | purchase_receipts |
| quota_periods | tenant_id uuid!, period_start date!, used_units integer!, reserved_units integer!, reserved_cost bigint!, estimated_cost bigint! | N quản lý riêng hoặc chưa có phép chuyển |
| receipt_lines | tenant_id uuid!, purchase_id uuid!, receipt_id uuid!, variant_id uuid!, accepted integer!, rejected integer!, unit_cost integer!, allocated_micros bigint! | purchase_receipts |
| refunds | tenant_id uuid!, id uuid!, order_id uuid!, return_id uuid, amount bigint!, approved_by uuid!, reason text!, reference text!, created_at timestamp with time zone!, request_key uuid, request_hash text | N quản lý riêng hoặc chưa có phép chuyển |
| report_reviews | tenant_id uuid!, start_day date!, end_day date!, actor_id uuid!, reviewed_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| return_cases | tenant_id uuid!, id uuid!, order_id uuid!, state text!, reason text!, decision_note text, approved_by uuid, received_at timestamp with time zone, created_at timestamp with time zone! | order_returns |
| return_lines | tenant_id uuid!, order_id uuid!, return_id uuid!, variant_id uuid!, quantity integer!, received integer!, restocked integer! | order_returns |
| saas_backup_checks | id uuid!, scope text!, action text!, checked_at timestamp with time zone!, tables integer!, digest text | N quản lý riêng hoặc chưa có phép chuyển |
| saas_owner_invites | tenant_id uuid!, digest text!, owner_id uuid!, expires_at timestamp with time zone!, used_at timestamp with time zone | N quản lý riêng hoặc chưa có phép chuyển |
| saas_payment_replays | tenant_id uuid!, request_key uuid!, payment_id uuid!, recorded_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_periods | tenant_id uuid!, id uuid!, version_id uuid!, previous_id uuid, request_key uuid!, started_on date!, ended_on date!, starts_at timestamp with time zone!, ends_at timestamp with time zone!, kind text! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_plan_versions | id uuid!, plan_id uuid!, version integer!, monthly_vnd bigint!, currency text!, staff_limit integer!, storage_bytes bigint!, ai_units integer!, agents text[]!, custom_domain boolean!, marketing boolean!, reports boolean!, integrations boolean!, support_level text!, grace_days integer!, fixture boolean!, effective_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_plans | id uuid!, code text!, name text!, description text!, available boolean!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_pricing | id uuid!, version integer!, meter text!, rate_micros_vnd bigint!, included_units integer!, allow_overage boolean!, effective_at timestamp with time zone!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_provisioning_keys | request_key uuid!, tenant_id uuid! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_service_payments | tenant_id uuid!, id uuid!, statement_id uuid!, request_key uuid!, amount_vnd bigint!, adapter text!, state text!, event_key uuid, recorded_at timestamp with time zone!, settled_at timestamp with time zone, review_event uuid, review_started_at timestamp with time zone | N quản lý riêng hoặc chưa có phép chuyển |
| saas_service_requests | tenant_id uuid!, id uuid!, request_key uuid!, requested_by uuid!, kind text!, note text!, state text!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_statement_adjustments | tenant_id uuid!, id uuid!, statement_id uuid!, request_key uuid!, payment_id uuid, kind text!, amount_vnd bigint!, reason text!, acted_by uuid!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_statements | tenant_id uuid!, id uuid!, period_id uuid!, number text!, payer_name text!, pricing_id uuid, amount_vnd bigint!, currency text!, input_hash text!, lines jsonb!, usage_summary jsonb!, issued_at timestamp with time zone!, due_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_subscriptions | tenant_id uuid!, standing text!, next_plan_version uuid, anchor_day integer!, revision integer!, changed_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_support_posts | tenant_id uuid!, id uuid!, ticket_id uuid!, request_key uuid!, actor_role text!, actor_id uuid!, body text!, asset_key text, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| saas_websites | tenant_id uuid!, request_key uuid!, request_hash text!, template text!, lifecycle text!, locale text!, currency text!, billing_timezone text!, version integer!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| settlement_operations | tenant_id uuid!, request_key uuid!, order_id uuid!, return_id uuid, kind text!, account_code text!, amount_vnd bigint!, snapshot_hash text!, transaction_date text, approved_by uuid!, state text!, provider_ref text, transferred_at timestamp with time zone, evidence_ref text, reviewed_by uuid, created_at timestamp with time zone!, updated_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| shipments | tenant_id uuid!, order_id uuid!, provider text!, tracking text!, status text!, dispatched_at timestamp with time zone!, due_at timestamp with time zone!, updated_at timestamp with time zone! | shipments |
| shop_expenses | tenant_id uuid!, id uuid!, posting_date date!, amount integer!, note text!, actor_id uuid! | order_financials |
| shop_media | tenant_id uuid!, key text!, bytes bytea!, width integer!, height integer!, created_at timestamp with time zone! | media_assets |
| shop_sessions | tenant_id uuid!, digest text!, user_id uuid!, host text!, expires_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| shop_themes | tenant_id uuid!, config jsonb!, logo_asset text, version integer!, updated_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| shop_users | tenant_id uuid!, id uuid!, role text!, name text!, email text!, password_hash text!, grants text[]!, active boolean! | account_access, users |
| shops | id uuid!, slug text!, name text!, industry text!, status text!, ai_limit integer!, created_at timestamp with time zone!, owner_name text | platform_shop, tenant_registry |
| stock_moves | tenant_id uuid!, id uuid!, variant_id uuid!, kind text!, quantity integer!, held integer!, source_id uuid!, physical_balance integer!, held_balance integer!, unit_cost_micros bigint, note text, actor_id uuid, occurred_at timestamp with time zone! | inventory_ledger |
| supplier_catalog_intakes | tenant_id uuid!, id uuid!, request_key uuid!, supplier_id uuid!, vendor_sku text!, kind text!, state text!, input jsonb!, digest text!, target_variant uuid, target_product uuid, target_version integer, created_by uuid!, reviewed_by uuid, reason text, version integer!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| supplier_items | tenant_id uuid!, supplier_id uuid!, variant_id uuid!, vendor_sku text!, unit_cost integer! | N quản lý riêng hoặc chưa có phép chuyển |
| suppliers | tenant_id uuid!, id uuid!, name text!, contact text!, email text, note text!, active boolean!, created_at timestamp with time zone! | suppliers |
| support_messages | tenant_id uuid!, id uuid!, thread_id uuid!, actor_id uuid!, body text!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| support_threads | tenant_id uuid!, id uuid!, buyer_id uuid!, order_id uuid, subject text!, assigned_to uuid, status text!, updated_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| tenant_assets | tenant_id uuid!, key text!, fixture_file text, purpose text! | N quản lý riêng hoặc chưa có phép chuyển |
| tenant_audit | tenant_id uuid!, id uuid!, actor_id uuid, request_id uuid, event text!, entity_id uuid!, created_at timestamp with time zone! | N quản lý riêng hoặc chưa có phép chuyển |
| variants | tenant_id uuid!, id uuid!, product_id uuid!, sku text!, options jsonb!, price integer!, asset_key text, active boolean!, legacy boolean!, on_hand integer!, reserved integer!, reorder_point integer!, avg_cost_micros bigint | product_costs, products |

</details>

<a id="c16"></a>

## Chương 16. Các chức năng trùng lặp, thiếu và không tương thích

**Cổng tương thích trước chuyển** — đọc cùng các CF. Độ ưu tiên dưới đây dựa vào khả năng gây mất dữ liệu, sai tiền hoặc gián đoạn khách.

| Mức / nhóm | Trùng hoặc thiếu | Tác động | Điều kiện gỡ |
| --- | --- | --- | --- |
| P0 · phạm vi | Hai registry độc lập. Host và slug không đồng nhất | Truy cập nhầm tenant hoặc nhận cả nền tảng F | Kiểm soát host và shop đồng thời, thử âm bằng hai tenant |
| P0 · bán hàng | Hai checkout, hai cách trừ tồn và mã yêu cầu | Đơn trùng, âm kho, bán sai giá | Một bộ ghi, bảng đối chiếu lệnh, kiểm tải cạnh tranh, chuyển theo cụm |
| P0 · danh tính | Hash khác, khách guest, quyền platform | Khóa tài khoản hoặc gắn sai lịch sử | Xác minh lại và hỗ trợ guest trước đổi |
| P0 · tiền | Sandbox, COD và hoàn không chung sổ | Thu hoặc hoàn lặp | Chứng từ, quy trình chưa rõ, cấm tự gửi lại |
| P1 · nội dung | Cây danh mục, album, thumbnail, giới hạn ảnh, SKU | Sai giao diện, mất ảnh hoặc URL | Bản đồ URL và tập ảnh chuẩn, so thị giác và tìm kiếm |
| P1 · chăm sóc | Hai giỏ, hai bộ chat, thiếu phối đồ, consent chi tiết, kênh | Mất bàn giao, gửi sai người | Giữ F ở phần thiếu, chỉ fixture có bằng chứng |
| P1 · vận hành | Nhãn, phiếu, CSV, trả hàng thay khách, ngày báo cáo | Staff mất công cụ, sai báo cáo | Hồi quy đặc thù, so kỳ và per-order |
| P2 · ứng dụng | PWA, deep link và WebView riêng | Cache cũ hoặc điều hướng nhầm | Phiên bản cache và thử thiết bị |

Chỉ ngừng phần trùng đã qua nghiệm thu riêng. Giữ đường đọc đơn cũ, liên kết ảnh và thu hồi consent trong toàn bộ thời gian cần thiết. Kể cả khi chuyển sang N, không vô hiệu hóa các shop khác trong F.

<a id="c17"></a>

## Chương 17. Phân tích và đánh giá các phương án tích hợp

### Bốn lựa chọn

- **A · Giữ frontend F, dùng backend N**. Chuyển API và dữ liệu sang N, rút từng service cũ sau nghiệm thu. Tập trung mạnh. Nếu đổi cùng lúc, guest, giỏ, đơn, marketing và phân quyền đều nằm trên đường găng.
- **B · Adapter giữa hai backend**. F tiếp tục ghi, N đọc qua hợp đồng hẹp hoặc gửi lệnh cho F theo quyền. Dễ kiểm chứng và ngắt kết nối khi chỉ đọc. Giữ lâu sẽ cần hai hệ vận hành, đối soát và xử lý phiên.
- **C · Chuyển từng phân hệ**. Chọn chủ ghi theo phạm vi, đối chiếu song song phần đọc, chuyển theo đợt. Có thể giữ UI và các ngoại lệ. Tốn công thiết kế khóa chuyển quyền và phục hồi delta.
- **D · Template riêng của N**. Chuyển bề mặt React Router vào Next và chuẩn WEBSITE_TEMPLATES. Cần chuyển Context, cách điều hướng, CSS, cache và hợp đồng native. Dễ mất đặc thù, chỉ xét nếu sau này chủ shop muốn chuẩn hóa lại trải nghiệm.

Thang 1 bất lợi rõ, 2 nhiều điểm phải xử lý, 3 cân bằng, 4 thuận lợi có điều kiện, 5 phù hợp nhất trên tiêu chí đó. Trọng số bằng nhau để minh bạch, điểm là nhận định kỹ thuật dựa trên các chênh lệch đã nêu. Chi phí phản ánh khối lượng tương đối, hiệu suất là giả thuyết. Không dùng tổng để bỏ qua cổng P0.

| Tiêu chí | A | B | C | D | Lý do chênh lệch |
| --- | --- | --- | --- | --- | --- |
| Bảo toàn giao diện | 4 | 5 | 5 | 2 | A thay dữ liệu một lần, D phải chuyển Router và style |
| Bảo toàn dữ liệu | 2 | 5 | 4 | 2 | B giữ gốc, C đi theo đợt, A/D đòi đủ map sớm |
| Bảo toàn chức năng | 2 | 5 | 5 | 2 | F đang có guest, marketing, mobile và in |
| Tập trung quản lý | 5 | 2 | 4 | 5 | B vẫn phụ thuộc nghiệp vụ F, C thu hẹp dần |
| Ít thay đổi | 2 | 4 | 3 | 1 | D cần chuyển cả bề mặt, B thêm lớp nối |
| Dễ triển khai | 2 | 3 | 2 | 2 | C có nhiều trạng thái chuyển quyền, B cần vận hành cầu nối |
| Chi phí tương đối thấp | 3 | 3 | 2 | 2 | C chịu vận hành kép theo đợt, D tốn chuyển UI |
| Ít rủi ro gián đoạn | 2 | 4 | 4 | 2 | B và C cho dừng theo phạm vi |
| Bảo mật dễ kiểm soát | 4 | 2 | 3 | 4 | Hai hệ xác thực làm tăng số biên tin cậy |
| Nhất quán dữ liệu | 5 | 2 | 4 | 5 | C chỉ đạt khi chuyển nguyên cụm và khóa nguồn |
| Hiệu suất kỳ vọng | 4 | 2 | 3 | 4 | Adapter thêm lần gọi, cần đo thực tế |
| Dễ bảo trì dài hạn | 4 | 2 | 4 | 4 | B giữ hai backend lâu nhất |
| Mở rộng tải | 4 | 2 | 4 | 4 | SQLite và worker theo shop cần đo khi giữ F |
| Khả năng rollback | 2 | 5 | 4 | 2 | B đọc dễ ngắt, C cần delta, A/D đổi đồng loạt |
| Tiếp nhận site khác | 3 | 5 | 5 | 2 | Registry và hợp đồng B/C dùng lại được |
| Tổng / 75 | 48 | 51 | 56 | 43 | Không tính điểm riêng cho phương án kết hợp |

Chọn B ở bước kiểm chứng nhờ tính đảo ngược, C làm kế hoạch đích vì bảo toàn đặc thù và tăng tập trung. Dùng A ở miền đã chuyển hoàn toàn. Nếu ưu tiên tuyệt đối việc không đổi hệ thống vận hành F, dừng ở B chỉ đọc và chấp nhận chưa quản lý ghi từ N.

<a id="c18"></a>

## Chương 18. Phương án kiến trúc được đề xuất

**Đích đề xuất** — giữ hai repository và chu kỳ build độc lập. Bộ nối phía server của F có lớp tương thích route cũ. Phía N tách giao diện quản lý site và endpoint nội bộ có scope hẹp khỏi controller dành cho người dùng. Chỉ gọi dịch vụ nghiệp vụ trong transaction đã bind. Không chia sẻ kết nối DB. Một bản ghi liên kết gồm website, tenant, source shop, prefix, host, driver, version, quyền theo miền, epoch ghi và trạng thái.

### S07 · Kiến trúc sau tích hợp đề xuất

```mermaid
flowchart LR
 Customer[Khách] --> FWeb[SPA F và native]
 FWeb --> Facade[API F cùng origin]
 Facade --> Router[Phân luồng theo shop và miền]
 Router --> Old[Dịch vụ còn ở F]
 Old --> FDB[(SQLite F)]
 Router --> Bridge[Bộ nối server]
 Bridge --> Gate[Cổng tích hợp N]
 Owner[Owner và Staff] --> NWeb[Portal N]
 Admin[Platform Admin] --> NWeb
 NWeb --> Services[Nest services]
 Gate --> Services --> PG[(PG có RLS)]
 PG --> Worker[Worker và outbox]
 Worker --> In[Inbox F kiểm phiên bản]
 In --> Cache[Bản đọc F]
```

### S08 · Thành phần đề xuất và trách nhiệm

```mermaid
flowchart TB
 Registry[Registry và scope] --> Guard[Xác minh máy và người]
 Guard --> Map[ID và schema version]
 Map --> Command[Command theo chủ ghi]
 Command --> Tx[Transaction miền]
 Tx --> Outbox[Outbox cùng transaction]
 Outbox --> Deliver[Dispatcher]
 Deliver --> Inbox[Inbox chống lặp]
 Inbox --> Projection[Bản đọc và cache]
 Deliver --> Retry[Hẹn lại hoặc cách ly]
 Retry --> Review[Đối soát và thao tác có duyệt]
 Projection --> Review
```

**Các mốc** — M0 F độc lập. M1 N đối chiếu bản đọc F, không có lệnh ghi vào F. M2 N quản lý nội dung và catalog đã duyệt. Tách hẳn trường giá và tồn nếu checkout còn ở F, không để bản sao catalog ghi đè variants.stock. Chỉ công bố mẫu mới sau khi map variant ở cả hai phía và F xác nhận đủ điều kiện bán. M3 chuyển danh tính cần thiết, quyền và cụm mua hàng sau cổng đồng bộ. M4 AI và báo cáo, duy trì phần đặc thù. Mỗi đợt có nút dừng và biên bản. Dữ liệu lịch sử độc lập với chỉ số “đã kết nối”.

<a id="c19"></a>

## Chương 19. Thiết kế Existing Website Onboarding

**Platform Admin → Website → Tạo website mới / Tiếp nhận website đã tồn tại**. Giữ nguyên FN166 cho nhánh tạo. Nhánh tiếp nhận dùng hồ sơ đề xuất tách khỏi shops trước khi duyệt. Phiên bản đầu chỉ có driver Fashion. Hợp đồng lõi gồm discovery, đọc catalog, map, health và khả năng theo miền. Tránh trình cắm thực thi mã tùy ý.

### S09 · Website Onboarding đề xuất

```mermaid
flowchart TD
 Choose[Website] --> New[Tạo mới bằng provision]
 Choose --> Draft[Tiếp nhận và khai báo]
 Draft --> Verify[Quyền shop và hostname]
 Verify --> Discover[Hợp đồng và năng lực]
 Discover --> Scope[Phạm vi và map]
 Scope --> Dry[Dry-run cô lập]
 Dry --> Preview[Xem chênh lệch]
 Preview --> Decision{Phê duyệt}
 Decision -->|Chưa đạt| Scope
 Decision -->|Đúng bản xem trước| Bind[Tạo hoặc liên kết tenant]
 Bind --> Shadow[Kết nối chỉ đọc]
 Shadow --> Check[Kiểm chứng và theo dõi]
 Check --> Handover[Bàn giao theo phạm vi]
```

| Bước | Thao tác | Đầu ra hoặc điều kiện dừng |
| --- | --- | --- |
| ON01 | Khai báo website | ID hồ sơ, nguồn F, shop mặc định hay slug, người chịu trách nhiệm |
| ON02 | Xác minh quyền | Chủ nền tảng và chủ shop chứng minh quyền quản trị nguồn riêng |
| ON03 | Xác nhận hostname | Chuẩn hóa host và prefix, xác minh bằng chứng host, chặn trùng hoặc chồng lấn |
| ON04 | Loại website | F SPA, phiên bản schema, native và route cần giữ |
| ON05 | Phương thức kết nối | Driver Fashion, chỉ đọc, scope và giới hạn đã duyệt |
| ON06 | Kiểm API | Kiểm hợp đồng bằng fixture. Kết nối thật cần duyệt riêng |
| ON07 | Khảo sát | Khả năng đọc, ghi, lỗi, version, ảnh và guest |
| ON08 | Phạm vi | Danh sách cho phép và chủ ghi theo CF |
| ON09 | Ánh xạ | Liên kết kiểu, ID, SKU, trạng thái và tham chiếu |
| ON10 | Tương thích | Không bỏ qua P0, lưu cảnh báo |
| ON11 | Dry-run | Tenant giả và snapshot mẫu, không gắn DB gốc |
| ON12 | Xem trước | Tổng, chênh lệch, ngoại lệ và dấu băm |
| ON13 | Phê duyệt | Người có quyền khác người đề nghị, đúng hash và thời hạn |
| ON14 | Tạo hoặc liên kết tenant | Khóa chống tạo lặp, cấm tự gắn tenant demo, kiểm ràng buộc chủ |
| ON15 | Kết nối | Cấp quyền đọc hẹp và ghi audit |
| ON16 | Kiểm đồng bộ | So snapshot, chặn ghi khi gap |
| ON17 | Giám sát | Health, lag, quyền, hàng đợi và đối soát |
| ON18 | Bàn giao | Owner xác nhận URL, quyền, chức năng và cách dừng |

Đề xuất external_sites, site_links, integration_scopes, external_ids, integration_runs, integration_inbox và integration_deliveries là cấu trúc mới. Tách metadata quản trị khỏi staging tenant có RLS. Chống lặp theo request và hash. Hết hạn bằng chứng, đổi cấu hình, scope hay snapshot thì yêu cầu duyệt lại. Có trạng thái PAUSED, REVOKED và DETACHED độc lập với tình trạng gói SaaS.

<a id="c20"></a>

## Chương 20. Phân định quyền sở hữu dữ liệu

**Source of Truth đề xuất**. F là nơi ghi đến khi từng mốc được ký. N giữ dữ liệu SaaS độc lập từ đầu. Mọi quyền dưới đây vẫn phải qua RBAC, không cho người dùng ghi trực tiếp DB.

| Nhóm dữ liệu | Nguồn chính trước | Nguồn chính sau | Quyền ghi | Quyền đọc | Đồng bộ |
| --- | --- | --- | --- | --- | --- |
| Website | F | F mã và URL, N liên kết | Vận hành F giữ deploy, Admin N giữ registry | Owner xem trạng thái | Health và kiểm version |
| Tên miền | Chủ domain F | Chủ domain, N lưu xác minh | Chủ domain, Admin duyệt binding | Cổng định tuyến | Challenge và tái xác minh |
| Thương hiệu | F | N cho trường đã duyệt, F giữ CSS | Owner N, thiết kế F riêng | Công khai phần đã duyệt | Phát phiên bản và làm mới cache |
| Sản phẩm và danh mục | F | N từ M2 | Người có quyền catalog và người duyệt | F và staff, lọc trạng thái | Outbox theo version |
| SKU | F | N từ M2 | N sau đối chiếu map | F qua ID map | Xác nhận đã map trước bán |
| Giá | F | N từ M3 | N theo phê duyệt | F công khai theo phiên bản | Event và đọc lại khi báo giá |
| Kho | F | N từ M3 | N nhận, điều chỉnh, đặt, trả | F chỉ số có thể bán | Số dư tuyệt đối, kiểm lại đồng bộ |
| Nhà cung cấp và phiếu nhập | F | N cùng kho | Người có quyền mua và nhận | Kho và owner | Nhập mới một lần, lịch sử F |
| Khách hàng | F | N cho hồ sơ đã liên kết | Khách hoặc nhân sự có quyền | Chính chủ và staff được cấp | Đọc theo nhu cầu, không phát PII |
| Tài khoản | F | Một IdP mỗi subject, N sau kích hoạt | IdP đang sở hữu | BFF chỉ nhận claim tối thiểu | Đổi phiên và thu hồi cũ |
| Nhân viên | F | N cho việc đã chuyển | Owner cấp grant N | Chính chủ và quản lý | Không đồng bộ mật khẩu |
| Giỏ hàng | F trình duyệt và chat | F giữ nháp guest, N giỏ buyer | Khách theo loại giỏ | Chính chủ | Nhập có xác nhận, không ghép tự động |
| Đơn hàng | F | N đơn mới, F lịch sử | N tạo và xử lý đơn mới | Khách đúng đơn và staff | Tra theo key, event trạng thái |
| Thanh toán và COD | F | N cho đơn mới | Người có quyền sau đối soát | Finance, khách xem trạng thái | Chứng từ, tra cứu, không replay |
| Vận chuyển | F | N cho đơn mới | N theo lệnh hợp lệ | F chỉ tracking được cấp | Event theo vận đơn |
| Đổi trả | F | N với đơn N | Khách yêu cầu, người có quyền xử lý | Chính chủ và staff | Case và số lượng thực nhận |
| Hoàn tiền | F | N theo chứng từ mới | Người được duyệt hoàn | Finance và khách theo phạm vi | Sổ riêng, idempotency |
| CSKH | F | N cho chat mới sau M4 | Người nhận hoặc bot, lần lượt | Khách và người được phân | Chuyển giao có xác nhận |
| Marketing | F | F chứng cứ cũ, N bản Mock | Chỉ tạo nháp được duyệt | Owner | Không phát ra kênh thật |
| AI | F | N cho run mới M4 | N theo quota và grant | Theo audience | SSE, số đo đã khử nhận diện |
| Tài chính | F | N kỳ mới, F kỳ cũ | Finance theo kỳ và sổ | Owner đúng tenant | So tổng theo kỳ, loại trùng |
| Media | F | N quản lý asset mới, F giữ bản gốc | Một chủ cho mỗi key | Theo công bố và quyền | Hash, alias URL, cache |
| SaaS Billing | N, chưa có gói F được duyệt | N | Admin và Owner theo quy trình N | Theo tenant | Không đồng bộ sang sổ đơn |

**Khóa chuyển quyền** — Mỗi miền có epoch tăng dần, lệnh phải mang đúng epoch đang mở. Tạm ngưng nhận ghi, rút hết lệnh đang xử lý và công việc nền, khóa cả UI, API, tool, cron và callback ghi cũ. So lại phiên bản, mở duy nhất một bên khi cả hai xác nhận. Mất liên lạc thì giữ khóa, không tự bầu nguồn mới. Callback vẫn lưu bằng chứng chờ xử lý theo chủ đơn. Đơn F còn mở phải hoàn tất trước hoặc có phân bổ kho riêng đã kiểm. Trả muộn của đơn cũ chỉ được tác động tồn mới qua chứng từ điều chỉnh duy nhất do N duyệt. Không cho F sửa ngược tồn N.

<a id="c21"></a>

## Chương 21. Kế hoạch Data Migration

### Kế hoạch di chuyển có điều kiện

Các bước chỉ thực hiện trong giai đoạn được phê duyệt. Ưu tiên fixture, bản sao được phép và đã giảm thiểu dữ liệu. Khi nhập thử cần K/V nguồn ổn định, manifest checksum, batch_id, version mapping, watermark, nhật ký loại trừ và sổ liên kết, tách riêng theo tenant.

### S10 · Data Migration đề xuất

```mermaid
flowchart LR
 Snapshot[Snapshot nhất quán] --> Restore[Restore cô lập]
 Restore --> Verify[Schema và hash]
 Verify --> Stage[Staging tenant]
 Stage --> Map[Chuẩn hóa và map]
 Map --> Reject[Cách ly bất thường]
 Map --> Dry[Nhập thử theo phụ thuộc]
 Dry --> Compare[So số lượng, tiền, tồn và FK]
 Compare --> Isolation[RLS, chạy lại và rollback]
 Isolation --> Gate{Duyệt}
 Gate -->|Chưa| Stage
 Gate -->|Đạt| Plan[Đề nghị cửa sổ chuyển riêng]
```

| ID | Công việc | Tiêu chí hoàn tất |
| --- | --- | --- |
| DM01 | Kiểm kê | Mỗi DB, shop, tệp, bản ghi và luồng đang mở có chủ |
| DM02 | Sao lưu | Khôi phục được SQLite nhất quán cùng WAL liên quan, media, registry, N và cấu hình tách bí mật |
| DM03 | Đối chiếu cấu trúc | Xác nhận version thực tế từng DB, hash DDL, mã, hợp đồng và migration áp dụng |
| DM04 | Mapping | Chốt từng trường theo ch.15, ghi rõ trường cấm |
| DM05 | Validation | Kiểm JSON, kiểu, số âm, bắt buộc, enum và giới hạn |
| DM06 | Chuẩn hóa | Tên, case, Unicode, TZ, tiền và đơn vị theo quy tắc đã duyệt |
| DM07 | Trùng | Cách ly email, slug, ảnh, SKU, số chứng từ và khóa lệnh trùng |
| DM08 | Map ID | Dành ID bền, duy nhất theo nguồn, kiểm ánh xạ ngược |
| DM09 | Map tenant | Chỉ một shop vào tenant cô lập, không lấy tenant từ payload |
| DM10 | Map SKU | Map category, mẫu, variant, size và màu, giữ variant cũ trong snapshot |
| DM11 | Tài khoản | Map subject khi xác minh. Loại hash, phiên và quyền nền tảng |
| DM12 | Đơn | Map dòng, giao, trả, thu và hoàn theo đơn gốc. Đơn lịch sử chỉ đối chiếu |
| DM13 | Ảnh | Hash gốc, tập dẫn xuất, quyền, alt, URL cũ và tình trạng tệp thiếu |
| DM14 | Nhập thử | Nạp theo thứ tự dưới, transaction từng lô, lưu reject có lý do và số đếm |
| DM15 | Số lượng | Nguồn = nhận + loại theo chính sách + cách ly. Quan hệ 1:n so thêm số phần tử |
| DM16 | Tiền | Tổng từng đơn và từng kỳ, tách phí, COD đã thu và đã về, hoàn, COGS, SaaS |
| DM17 | Kho | Tồn đầu + biến động = tồn cuối. Khả dụng = vật lý − giữ, so từng SKU |
| DM18 | Quan hệ | Không orphan hoặc FK sai tenant. So cả tham chiếu trong JSON và ảnh |
| DM19 | RLS | Thử bằng role ứng dụng với bind và thiếu bind, không cấp bypass |
| DM20 | Chéo tenant | Cùng ID ngoài ở hai shop không đọc, ghi, tải ảnh hoặc nhận sự kiện chéo |
| DM21 | Lặp | Chạy lại cùng batch rồi ngắt giữa lô. Không tăng dòng, số tiền, tồn hay phát sự kiện trùng |
| DM22 | Rollback | Phục hồi bản sao, áp delta hợp lệ, so lại checksum, số dư, phiên và quyền |

**Thứ tự nạp** — sau khi chuẩn bị map, khởi tạo liên kết thử và tenant → danh tính quản trị mới, danh mục, thuộc tính, NCC, tài nguyên → mẫu và SKU → liên kết ảnh, kiểm kê mở đầu → hồ sơ khách được phép → lịch sử tách riêng theo đơn, dòng, vận đơn, trả, tiền → cấu hình đã duyệt và bản nháp tri thức. Lập lại FK trước khi công nhận lô. Không dùng migration N cũ làm nơi chèn logic. Khi snapshot biến đổi, bắt delta có thứ tự hoặc khóa ghi và trích lại, không chỉ dựa vào updated_at. Bất kỳ chênh lệch tiền, tồn hoặc quyền chưa giải thích đều dừng chuyển.

<a id="c22"></a>

## Chương 22. Thiết kế API Adapter và đồng bộ

### Hợp đồng đề xuất, chưa có trong FN

| Giao diện nội bộ gợi ý | Dữ liệu vào → ra | Kiểm soát |
| --- | --- | --- |
| GET /integration/v1/capabilities | site đã xác minh → phiên bản và scope | Không trả cấu hình bí mật, không tự dò URL |
| GET /integration/v1/catalog | cursor, snapshot, filter → mẫu và SKU có version | Chỉ đọc trường đã duyệt, lọc công khai theo vai trò |
| POST /integration/v1/quotes | subject, cart revision, dòng và địa chỉ → quoteId, tổng, hạn | Kiểm giá, phí và lượng ở chủ ghi |
| POST /integration/v1/orders | subject, quoteId, key → mã và trạng thái | Hợp đồng mới bọc checkout, xác nhận rõ ràng |
| GET /integration/v1/requests/{key} | actor và key → kết quả đã biết hoặc đang kiểm tra | Không tiết lộ đơn người khác |
| POST /integration/v1/events | event đã ký → biên nhận bền | Webhook nội bộ có inbox và kiểm lặp |
| GET /integration/v1/changes | watermark và miền → delta có thứ tự | Bù khoảng trống, không hồi sinh bản đã xóa |
| GET /integration/v1/health | scope giám sát → độ mới, lỗi tổng hợp | Phân biệt sẵn sàng phục vụ với tiến trình còn sống |

Lệnh dùng REST đồng bộ khi cần xác nhận. Tra mã nguồn qua site và subject do máy chủ xác thực. Gói có schemaVersion, siteId, epoch, source, kind, entityId, revision, eventId, causationId, correlationId, occurredAt và payload tối thiểu. Dùng phiên bản hợp đồng lớn cho thay đổi phá vỡ, từ chối version chưa hỗ trợ. Mỗi bản ghi miền và outbox cùng giao dịch. Kiểm tra domain_outbox từng loại sự kiện, bổ sung phần thiếu trước khi dựa vào nó. Hàng đợi bền PostgreSQL và worker, chưa cần mua dịch vụ. F cần inbox bền cho projection hoặc đọc trực tiếp.

- **Dữ liệu đọc** — catalog, giá, thông báo kho và trạng thái đơn qua sự kiện. Cache theo site, audience, projection version và variant. Xóa cả trang danh mục khi thay giá, ảnh hoặc trạng thái. Nội dung công khai cũ chỉ hiển thị nếu còn trong hạn đã thống nhất, không dùng để xác nhận đơn. Tài khoản, thanh toán và quyền đọc theo yêu cầu, không cache dùng chung.
- **Idempotency** — unique theo site, epoch, miền, actor và key cùng dấu băm nội dung chuẩn. Duy trì chỉ mục tra cứu xuyên epoch cho yêu cầu đang mở. Cùng key và cùng nội dung trả lại kết quả, khác nội dung báo 409. N checkout.ts có recoverOrder theo buyer/key và so quoteId. Cần bọc thêm cho guest, tra nguồn cũ khi đổi epoch. Không tạo key thay thế cho lần bấm lại.
- **Thứ tự** — inbox unique(site, source, eventId). Bản cũ bỏ qua có audit, cùng revision khác hash cách ly, nhảy số dừng theo entity và tải bù snapshot. Không phát lại event nhận được như thay đổi gốc. Biên nhận sau commit. Khi không có webhook dùng polling theo watermark và đối soát định kỳ. Retry có backoff tăng dần, jitter và trần chỉ cho đọc, chuyển event chống lặp hoặc lỗi chắc chắn trước xử lý. Hết lượt đưa dead letter để xem, phục hồi bằng cùng mã.
- **Lỗi** — trả code, correlationId, retryable, trạng thái kiểm tra và thông báo Việt. 400/422 sửa dữ liệu, 401 đăng nhập, 403 từ chối, 404 ẩn tài nguyên ngoài phạm vi, 409 tải bản mới, 423 tạm khóa, 429 tôn trọng thời gian chờ. Timeout hoặc 5xx sau gửi lệnh có thể đã commit. Chuyển UNKNOWN và chỉ tra cứu. Chưa rõ kết quả hoặc chưa có chứng từ thì cấm phát lại giao dịch. Không fallback sang backend còn lại.

### S11 · Product Synchronization và giá sau M3, đề xuất

```mermaid
sequenceDiagram
 participant O as Owner
 participant N as Catalog N
 participant W as Worker
 participant F as Adapter F
 participant C as Khách
 O->>N: Sửa giá với version và quyền duyệt
 N->>N: Khóa phiên bản, ghi giá và outbox
 N-->>O: Đã ghi, chờ storefront nhận
 W->>F: Version mới của mẫu và SKU
 F->>F: Kiểm inbox, cập nhật bản đọc, xóa cache
 F-->>W: Xác nhận version
 C->>F: Mở mẫu
 F-->>C: Giá cùng phiên bản hoặc báo đang cập nhật
```

### S12 · Inventory Synchronization đề xuất

```mermaid
sequenceDiagram
 participant S as Kho hoặc checkout
 participant N as Chủ kho N
 participant F as Store F
 S->>N: Chứng từ và key
 N->>N: Khóa variant, kiểm khả dụng và ghi move
 N-->>F: Số dư vật lý, giữ, khả dụng và revision
 alt Đúng thứ tự
 F->>F: Thay số dư công khai, không trừ thêm
 else Thiếu bản
 F->>N: Tải số dư mới theo ID
 N-->>F: Snapshot có watermark
 end
 F->>N: Kiểm lại khi khách mua
```

### S13 · Order Processing đề xuất

```mermaid
sequenceDiagram
 participant C as Khách
 participant F as Store F
 participant N as Checkout N
 participant S as Staff N
 C->>F: Giỏ và địa chỉ
 F->>N: Xác minh subject và lấy quote
 N-->>F: Báo giá còn hiệu lực
 F-->>C: Giá, phí và hạn
 C->>F: Xác nhận một lần
 F->>N: Quote và key bền
 N->>N: Khóa giỏ và SKU, ghi đơn, hold, outbox
 alt Nhận kết quả
 N-->>F: Mã đơn
 else Đứt phản hồi
 F->>N: Tra cứu cùng buyer và key
 N-->>F: Mã đơn hoặc trạng thái đang kiểm
 end
 S->>N: Xử lý bước hợp lệ có grant
 N-->>F: Trạng thái mới theo revision
 F-->>C: MyOrders theo đúng chủ đơn
```

### S14 · Payment, COD và hoàn thử đề xuất

```mermaid
sequenceDiagram
 participant F as Store F
 participant N as Sổ đơn N
 participant M as Fixture
 participant R as Finance
 F->>N: Tra đơn đúng actor
 M->>N: Sự kiện thu thử có ID
 N->>N: Inbox, so mã đơn, tiền, trạng thái
 R->>N: Chứng từ COD và ngày chuyển
 N->>N: Kiểm đã giao, captured và tham chiếu
 alt Khớp
 N-->>F: Trạng thái thu đã đối soát
 R->>N: Duyệt hoàn theo case và số tối đa
 N->>N: Ghi đúng một lần sau xác nhận
 else Chưa rõ
 N-->>R: Tạm giữ, chỉ tra chứng từ
 end
```

### S15 · Shipping đề xuất

```mermaid
sequenceDiagram
 participant S as Staff
 participant N as Orders N
 participant G as Vận chuyển giả lập
 participant F as MyOrders F
 S->>N: Xác nhận, chuẩn bị, đóng gói
 S->>N: Bàn giao có tracking
 N->>N: Kiểm bước, ghi vận đơn và biến động kho
 G->>N: Sự kiện theo mã vận đơn
 N->>N: So thứ tự, mã sự kiện và trạng thái
 N-->>F: Chiếu trạng thái và thông tin cho phép
 F->>N: Tra riêng nếu thiếu bước
 N-->>S: Đã giao hoặc phải xử lý giao thất bại
```

### S16 · Error Recovery đề xuất

```mermaid
sequenceDiagram
 participant F as Nguồn lệnh
 participant N as Chủ giao dịch
 participant R as Người đối soát
 F->>N: Lệnh có key
 Note over F,N: Không nhận được kết quả
 F->>F: Lưu UNKNOWN, ngăn gửi lại
 F->>N: Chỉ tra cứu với cùng key
 alt Đã ghi
 N-->>F: Kết quả gốc
 else Thiếu bằng chứng
 F->>R: Cách ly và chuyển hồ sơ
 R->>N: So sổ, chứng từ và watermark
 R-->>F: Kết luận có duyệt hoặc tiếp tục khóa
 end
```

<a id="c23"></a>

## Chương 23. Thiết kế tích hợp tám AI Agent

**Đề xuất M4** — dùng profile của N, giữ giao diện chat F. Groq Free Plan, openai/gpt-oss-20b, ngân sách API 0 VNĐ/tháng, không paid fallback. Facebook Mock, ATELIER_AI_EGRESS=disabled, fixture cho toàn bộ giai đoạn thử được đề xuất. Không dùng khóa từng xuất hiện trong chat. Không chuyển provider cũ. Không tự gọi live kể cả khi tìm thấy cấu hình.

| Agent / mã N | Bề mặt | Nguồn và công cụ cho phép đề xuất | Hạn chế và ca cần chứng minh |
| --- | --- | --- | --- |
| AI Sales · SHOPPING | Storefront F | Catalog công khai, giá và tồn theo variant, gợi ý phối đồ, giỏ của chủ thể | Không tự đặt, luôn báo lại khi giá thay đổi |
| AI Customer Service · SUPPORT | Storefront và Staff Inbox | Đơn thuộc khách, chính sách đã duyệt, yêu cầu hỗ trợ | Không lộ đơn người khác, bàn giao có xác nhận |
| AI Product · PRODUCT | Staff có grant và Owner | Mẫu, ảnh, size, tri thức, tạo nháp | Cấm xuất bản khi thiếu duyệt hoặc sai version |
| AI Marketing · MARKETING | Owner, staff được cấp | Sản phẩm công khai, chiến dịch nháp và lịch Mock | Không gửi, tôn trọng opt-out |
| AI Operations · OPERATIONS | Staff và Owner | Đọc tồn, đơn và ngoại lệ theo quyền | Đề xuất xử lý, không tự giao, hủy, điều kho |
| AI Supplier Assistant · SUPPLIER | Mua hàng và Owner | NCC, SKU nhà cung cấp, đề nghị nhập | Không tự tạo đơn mua hoặc xác nhận nhận hàng |
| AI Analytics · ANALYTICS | Owner và người có quyền báo cáo | Số tổng hợp đúng kỳ, cảnh báo thiếu vốn | Không bịa lợi nhuận, không gửi số liệu thật ra ngoài |
| AI Owner Assistant · OWNER | Shop Owner Dashboard | Tổng hợp riêng shop, dẫn chứng nguồn và tác vụ chờ | Không mở cho staff mặc định, không tự duyệt |

Cổng N dựng tenant từ link đã xác thực, xác minh actor, conversation và channel trong cùng transaction. Guest chưa có danh tính hỗ trợ thì chỉ cho tư vấn công khai qua fixture, không tra đơn. Tìm sản phẩm có filter tenant và trạng thái công bố. Trước khi trả giá, đọc lại SKU và version, công cụ chỉ nhận schema định trước. Không cho mô hình tự chỉ định tenant, URL, SQL hoặc cấp quyền. Lệnh quan trọng tạo đề nghị gồm snapshot, người đề nghị, thời hạn, hash và người duyệt độc lập. Đổi nguồn thì hủy hiệu lực duyệt.

Dùng FN035–043 cùng ai-platform/dialogues.ts, tools.ts, orchestrator.ts, ledger.ts, usage-limits.ts và registry.ts làm điểm khảo sát. Thêm map phiên chat và thứ tự thẻ. Ghi một reservation cho mỗi attempt, đo usage theo tenant, agent, mục đích và kỳ, giải phóng hoặc đối soát phần chưa rõ. Kiểm trần tổ chức, shop, Agent và entitlement. Khi hết quota, trả thông báo hoặc chuyển người. Không đổi sang dịch vụ trả tiền. Hết 30 ngày dọn nội dung, bản chiếu, tệp tạm và ngữ cảnh liên quan, kiểm dọn lại sau restore. Audit giữ mã hành động và kết quả tối thiểu, không lưu prompt thô.

### S17 · AI Conversation đề xuất

```mermaid
sequenceDiagram
 participant C as Khách F
 participant F as Adapter
 participant N as Gateway N
 participant T as Tool theo tenant
 participant H as Staff
 C->>F: Câu hỏi và conversation
 F->>N: Xác thực site và subject, key tin
 N->>N: Kiểm quota, quyền và conversation
 N->>T: Tra SKU hoặc chính sách đã duyệt
 T-->>N: Dữ kiện và phiên bản
 N-->>F: SSE từ fixture, thẻ và sequence
 F-->>C: Hiển thị đúng phiên
 opt Khách cần người hoặc vượt quyền
 N->>H: Bàn giao ngữ cảnh tối thiểu
 H-->>N: Nhận xử lý, dừng bot
 N-->>F: Trạng thái bàn giao
 F-->>C: Hiển thị người tiếp nhận
 end
```

<a id="c24"></a>

## Chương 24. Thiết kế xác thực và phân quyền

### Hai danh tính bắt buộc

Máy chủ F chứng minh site bằng client riêng. Người dùng chứng minh quyền trên từng tài nguyên. Quyền hiệu lực là giao của scope site, realm, quyền người dùng, tenant, chủ đối tượng, trạng thái và phê duyệt. Không chấp nhận tenant_id hoặc role tự khai từ trình duyệt. N cần cơ chế ủy quyền giới hạn, chưa thấy sẵn trong FN. Không truyền cookie đăng nhập giữa hai ứng dụng.

F server/services/password-service.mjs dùng scryptSync với salt dạng chuỗi hex và lưu hai phần. N apps/api/src/auth.ts dùng định dạng scrypt-v1, salt bytes, N=32768, r=8, p=1. Tránh sao chuyển hash, mật khẩu hoặc phiên. Đề xuất khách đăng nhập lại ở F, xác minh kênh sở hữu rồi kích hoạt hoặc đặt lại ở N bằng mã ngắn hạn một lần ràng buộc site và mục đích. Gặp tài khoản N có sẵn cần chứng minh cả hai. Không có kênh an toàn thì chuyển hỗ trợ có duyệt, không cấp qua email trùng. Thu hồi mã sau dùng, đổi session ID và hủy phiên cũ khi cắt. Giữ F làm IdP cho phần chưa chuyển. Luồng FN194 chỉ dành cho Owner.

| F | Đích đề xuất N | Quyền cần hạn chế |
| --- | --- | --- |
| Guest | Subject tạm theo site có bằng chứng hoặc giữ F | Chỉ giỏ và đơn của phiên, không gắn theo số điện thoại |
| customer | CUSTOMER sau xác minh | Chỉ hồ sơ, địa chỉ, đơn và hội thoại sở hữu |
| warehouse | STAFF theo đề nghị có duyệt | INVENTORY, PURCHASE, SHIPPING theo việc. Không tự có FINANCE hoặc REFUNDS |
| support | STAFF xử lý khách | HANDOFF, ORDERS, RETURNS hoặc CUSTOMERS khi cần, thu hẹp theo phân công |
| owner | Owner được mời và xác minh | Giới hạn tenant, phê duyệt quan trọng riêng |
| platform_admin | Không map tự động | Quản trị N cấp riêng, không thừa kế từ F |
| Tài khoản khóa | Giữ chặn | Không kích hoạt lại thông qua liên kết |

### S18 · Authentication sau liên kết, đề xuất

```mermaid
sequenceDiagram
 participant U as Người dùng
 participant F as BFF F
 participant G as Cổng N
 participant A as Auth và quyền N
 participant D as PG
 U->>F: Cookie cùng origin và yêu cầu
 F->>F: Xác minh phiên, CSRF và shop
 F->>G: Chứng minh client và ủy quyền ngắn hạn
 G->>A: So site, epoch, scope và subject
 A->>D: Bind tenant và tra liên kết
 alt Được phép và đúng chủ
 A-->>G: Quyền tối thiểu
 G->>D: Lệnh miền trong giao dịch đã bind
 G-->>F: DTO đã lọc
 else Thiếu điều kiện
 G-->>F: Từ chối, lưu mã audit
 end
 F-->>U: Phản hồi cùng origin
```

<a id="c25"></a>

## Chương 25. Phân tích bảo mật

**Kiểm tra thiết kế và biện pháp phòng ngừa**. Đọc tĩnh server/middleware/access.mjs, server/runtime/worker-context.mjs, server/routes/channel-routes.mjs, apps/web/src/app/api/[...parts]/route.ts, apps/api/src/auth.ts, db.ts và schema. Chưa có kiểm định an toàn kết nối hoặc kiểm thử động. Các kiểm soát sau là điều kiện đề xuất.

| Mã | Ranh giới | Yêu cầu và cách nghiệm thu |
| --- | --- | --- |
| SEC01 | Định danh site | Đối chiếu host chuẩn, prefix, shop, phiên bản chứng minh và tenant đích. Sai một thành phần thì dừng |
| SEC02 | Credential | Cấp client server riêng mỗi site và môi trường sau duyệt, chỉ scope cần thiết. Bí mật nằm ở kho bí mật, cấu hình chỉ giữ tham chiếu. Xoay có thời hạn giao nhau, audit theo key ID. Thu hồi ngay, hủy phiên máy và kiểm lệnh đang chờ |
| SEC03 | Tenant và RLS | Mọi giao dịch tenant bind qua db.ts, dùng role ứng dụng, áp FORCE cho bảng tenant mới. Kiểm các bảng global riêng. Không cấp truy cập DB cho F |
| SEC04 | RBAC và API | Kiểm lại grant, trạng thái shop, quyền trên ID, giới hạn đọc trường và điều kiện phê duyệt tại service |
| SEC05 | Cookie và session | Giữ host-only, HttpOnly, Secure trên TLS, SameSite phù hợp, giới hạn thời gian, đổi khi nâng quyền. Path chỉ hỗ trợ định tuyến |
| SEC06 | CORS và CSRF | Dùng cùng origin, không wildcard có credential. So Origin, anti-CSRF và method cho thao tác ghi. Không chỉ dựa vào header client F |
| SEC07 | XSS | Mã hóa theo ngữ cảnh, kiểm URL và nội dung HTML/Markdown trong chat, album, marketing. Chính sách tài nguyên phù hợp |
| SEC08 | SSRF | Danh sách host đích được phê duyệt, chặn redirect ngoài phạm vi, không nhận URL tùy ý từ giao diện. Local fixture chỉ cho đúng đích nội bộ thử |
| SEC09 | Webhook và replay | Ký thân thô, method, path, thời điểm, nonce, site, audience và eventId. Xác thực trước phân tích, từ chối hết hạn và sai chữ ký. Lặp cùng sự kiện hợp lệ chỉ trả biên nhận cũ |
| SEC10 | Giới hạn tải | Hạn mức theo site, actor và loại lệnh. Hạn chế kích thước, số stream, thời gian chờ và lượng tác vụ tồn |
| SEC11 | Dữ liệu cá nhân | Giảm thiểu trường, che log, tách bản sao, mã hóa truyền và lưu, hạn truy cập. Chưa xác định quyền xử lý thì không nhập |
| SEC12 | Media | Kiểm byte thật, kích thước sau giải mã, loại tệp, xóa metadata không cần thiết ở bản công khai, kiểm quyền phục vụ theo tenant |
| SEC13 | Audit | Mã liên hệ, actor kỹ thuật, người duyệt, phiên bản, loại việc, kết quả và thời gian. Không ghi cookie, body hoặc dữ liệu nhận dạng |
| SEC14 | AI | Giới hạn công cụ, lọc tri thức theo audience và shop. Không đưa dữ liệu tenant khác, nội dung riêng hoặc credential vào prompt |
| SEC15 | Chuỗi phụ thuộc | Xác minh lại các phát hiện B/13,32–33, rà lockfile và giấy phép trước đóng gói, ghi ngoại lệ có người chịu trách nhiệm |

Đề xuất kênh TLS xác thực hai đầu hoặc định danh máy có chữ ký do hệ thống tin cậy cấp, khóa riêng theo chiều. Khi nghi lộ, pause site, thu hồi, đối soát lệnh chưa rõ, cấp mới sau phê duyệt. Không để frontend giữ bí mật. Kiểm tra trên fixture cô lập, không dò hệ thống đang vận hành.

<a id="c26"></a>

## Chương 26. Thiết kế giao diện quản lý website đã tiếp nhận

### Màn hình dự kiến

| Vai trò / vị trí | Nội dung | Thao tác và phản hồi |
| --- | --- | --- |
| Platform Admin · /admin → Website | Loại mới hoặc đã tiếp nhận, tenant, source shop, host/prefix, driver, trạng thái, lần khớp cuối | Tạo mới, tiếp nhận, mở chi tiết. Tránh dùng nhãn “hoạt động” khi chỉ đọc |
| Wizard | Nhận diện → quyền → tương thích → phạm vi → dữ liệu → xem trước → duyệt | Lưu nháp, quay lại, liệt kê trường loại và lý do chặn. Khi đổi scope đánh dấu cần duyệt lại |
| Chi tiết liên kết | Nguồn ghi từng miền, revision đã nhận, backlog, lag, lỗi, credential hết hạn và lịch sử | Pause, đối soát, làm mới bản đọc, xoay hoặc thu hồi có duyệt. Không có nút gửi lại tiền |
| Owner · /owner | Xem storefront, catalog, tình trạng công bố, kho, đơn, tiền, quota | Phân biệt đã lưu N, F đã nhận, chờ đồng bộ và lỗi. Ghi bị khóa phải nêu nơi còn sở hữu |
| Staff · /staff | Công việc theo grant, nguồn đơn, bước kế, vận đơn và handoff | Khóa thao tác khi stale, không hiện chức năng ngoài phạm vi |
| Khách F | Giữ Store, Cart, MyOrders và SalesChat | Giữ dữ liệu nhập khi lỗi, thông báo giá thay đổi, kiểm tra đơn đang xử lý qua mã, chuyển người |

Dùng nhãn văn bản ngoài màu, điều hướng bàn phím, focus rõ, vùng thông báo trạng thái và mô tả lỗi gắn với trường. Hộp xác nhận hành động quan trọng nêu shop, phạm vi, phiên bản và tác động. Bảng dài có lọc, phân trang, xem trên màn hình nhỏ. Thông tin tư vấn kỹ thuật chỉ dùng mã tham chiếu đã lọc. Giữ URL và thương hiệu cả trong trang lỗi, kiểm focus sau trở về từ xác thực.

<a id="c27"></a>

## Chương 27. Kế hoạch kiểm thử tích hợp

**32 kịch bản đề xuất, tất cả CHƯA CHẠY**. Không tính kiểm thử lịch sử vào kết quả tích hợp. Dùng bộ mẫu có shop mặc định và slug khác, hai actor khác quyền, bộ biến thể trùng mã giữa tenant, ảnh nhỏ/lớn, tồn cuối, đơn đã thu và đơn chưa rõ. Chạy trên cụm cô lập, không dùng trial hoặc tài khoản thật. Dùng đồng hồ fixture cho hạn, hạn mức và retention.

| ID | Kịch bản | Thao tác | Kỳ vọng bắt buộc | Bằng chứng cần lưu |
| --- | --- | --- | --- | --- |
| IT01 | Onboarding | Admin tiếp nhận một slug, lặp lại cùng request và thử host trùng | Một liên kết, không tạo shop lần hai, host trùng bị chặn | Registry và audit |
| IT02 | Thương hiệu | So ảnh 375 và 1440 px cùng mẫu trước và sau | Tên, màu, gallery, URL, back và focus giữ đúng, mọi sai khác có duyệt | Ảnh fixture và route |
| IT03 | Danh sách site | Lọc website ngoài, mở chi tiết, pause và xem lại | Đúng tenant, hostname, nguồn ghi và trạng thái | Ảnh Admin, audit |
| IT04 | Owner | Owner A sửa nội dung A và thử xem B | Chỉ A thay đổi, B giữ nguyên | Grant và hash shop |
| IT05 | Staff | Dùng tài khoản kho, support, người bị thu hồi | Chỉ hành động đã cấp, không lộ báo cáo, quyền cũ hết hiệu lực | Ma trận quyền |
| IT06 | Sản phẩm | Tạo mẫu, SKU, ảnh, duyệt và công bố ở N | F chỉ thấy mẫu đã duyệt, đúng ảnh màu và mã biến thể | ID map và version |
| IT07 | Giá và tồn | Thay giá và số khả dụng khi F đang mở giỏ | F cập nhật revision, quote cũ phải xác nhận lại | Bản chiếu và quote |
| IT08 | Tài khoản | Đăng ký hợp lệ, thử trùng, kích hoạt và dùng lại mã | Đúng shop, không gộp ngầm, mã một lần, phiên bị thu hồi hết hiệu lực | Kết quả đã che |
| IT09 | Giỏ | Guest thêm, đổi cỡ, đăng nhập, đồng thời mở chat | Không mất dòng, không gộp ngầm, tách giỏ chat | Cart revision |
| IT10 | Đặt hàng | Thử buyer và guest, đổi phí, quá hạn, 40/41/50 dòng | Đúng quote và tiền, từ chối rõ khi chưa hỗ trợ, không cắt dòng | Mã thử và snapshot |
| IT11 | Đúng một lần | Bấm đôi, gửi đồng thời cùng khóa và thay payload | Một đơn, một tập hold, cùng kết quả hoặc 409 khi thay nội dung | Đếm theo key |
| IT12 | Tồn kho | Hai khách tranh SKU cuối, hủy, hết hold, giao thất bại và nhận lại | Không âm, không giải phóng hoặc nhập lại hai lần | Sổ move và số dư |
| IT13 | Staff xử lý | Thử bước sai rồi xác nhận, chuẩn bị và đóng gói | Sai bước bị chặn, lịch sử có actor và trình tự | order_history |
| IT14 | Khách theo dõi | Chuyển giao, giao thành công hoặc thất bại, làm mới MyOrders | Chỉ đúng khách thấy tracking và tình trạng mới | Ảnh và chuỗi event |
| IT15 | Đổi trả và hoàn | Yêu cầu một phần, nhận hàng lỗi, hoàn lặp và vượt mức | Không vượt lượng bán hoặc tiền thu, hàng lỗi không tự nhập | Case, move và refunds |
| IT16 | AI tư vấn | Hỏi mẫu trùng tên hai shop, màu hết, giá mới và phối đồ | Thẻ và câu trả lời chỉ từ F, có nguồn, không gọi live | Fixture và trace lọc |
| IT17 | AI bàn giao | Khách yêu cầu người, staff nhận rồi chat tiếp | Một người nhận, bot ngừng, giữ đúng context | Handoff và sequence |
| IT18 | Doanh thu | So đơn hoàn, chênh COD, đơn thiếu giá vốn và ngày giáp kỳ | Khớp quy tắc được duyệt, thiếu dữ kiện có cảnh báo | Bảng tổng theo kỳ |
| IT19 | Quota và dịch vụ | Gần hết quota, hai run, thay entitlement Mock | Không vượt trần, không phát sinh phí, Admin thấy đúng tenant | Usage và ledger SaaS |
| IT20 | Cách ly | Hai tenant cùng external ID, kiểm API, ảnh, worker, SSE và giao dịch thiếu bind | Không đọc hoặc ghi chéo, không lộ metadata | Kết quả role ứng dụng |
| IT21 | Đứt kết nối | Ngắt sau commit trước ACK, khởi động lại consumer | Tra được cùng đơn, không mất hoặc gửi lại tiền, gap được bù | Inbox, outbox, audit |
| IT22 | Khôi phục | Thử tách trước và sau ghi mới, restore bản lưu và delta | F độc lập, thu hồi client, tiền và kho khớp, giữ mọi giao dịch mới | Biên bản restore |
| IT23 | Hồi quy F | Chạy node:test, Chrome, PWA, CSV, nhãn, consent và native trên bản sao | Luồng cũ cần giữ qua kiểm thử, mục chưa chạy ghi riêng | So từng ca cũ và mới |
| IT24 | Ba shop demo N | Dùng bản sao bep, nep, moc, so trước và sau tiếp nhận shop thứ tư | Host, owner, giá, kho, dữ liệu, quota từng shop giữ nguyên | Hash nghiệp vụ và Edge |
| IT25 | Hợp đồng | Kiểm 152 dòng A, 204 FN theo phạm vi, mã lỗi, trang cuối, sort và SSE | Mỗi tuyến có kết quả hoặc lý do loại, trang không trùng hoặc thiếu | Bảng kết quả theo ID |
| IT26 | Di chuyển | Chạy hai lần và ngắt giữa lô có SKU trùng, FK thiếu, ảnh hỏng | Cách ly đúng, không nhân bản, tổng kiểm khớp | Manifest và biên bản DM |
| IT27 | Đồng bộ | Đảo thứ tự, lặp event, cùng version khác hash, dừng worker | Không ghi đè mới hơn, không vòng lặp, có dead letter và khôi phục | Watermark và lag |
| IT28 | Tiền | Sự kiện COD trùng, sai số, callback fixture muộn, UNKNOWN | Không ghi thu lặp, không cấn trừ SaaS, tra chứng từ trước đóng | Sổ đơn và đối soát |
| IT29 | Bảo mật | Kiểm cookie, CSRF, scope máy, chữ ký, nonce, hết hạn và thu hồi trên fixture | Từ chối sai phạm vi, nhật ký không có bí mật | Biên bản SEC |
| IT30 | Hiệu năng | So baseline độc lập và qua adapter cùng bộ mẫu, tải và cấu hình | Ghi độ trễ p50/p95/p99, lỗi, queue, bộ nhớ, SSE. Ngưỡng cần duyệt trước nghiệm thu | Kết quả đo lặp |
| IT31 | Tám Agent | Kiểm từng vai trò và công cụ, lỗi provider, quá quota, hết 30 ngày | Đúng grant, không tự duyệt, dọn đủ bản sao, không paid fallback | Trace và TTL fixture |
| IT32 | Accessibility | Dùng bàn phím, đọc màn hình, zoom, focus modal và báo lỗi | Đi hết mua, xác nhận, bàn giao và dừng bằng bàn phím, không mất focus | Biên bản thủ công |

Chạy unit cho map, validation và state trước contract rồi integration trên DB riêng, sau đó E2E, tải, hồi quy và diễn tập phục hồi. Ghi commit hai bên, version adapter và mapping, môi trường, fixture hash, trình duyệt, múi giờ, thời gian, kết quả thực tế và lỗi. Giữ bằng chứng đã lọc gắn ID. Không ghi PASS khi chỉ có HTTP 2xx. Điều kiện dừng gồm mọi truy cập sai tenant, lệch tiền hoặc tồn, trùng giao dịch, mất chức năng bắt buộc, restore lỗi, chạm dịch vụ thật hay chưa có chấp thuận.

<a id="c28"></a>

## Chương 28. Rủi ro, giới hạn, chi phí và rollback

### Triển khai thử biệt lập

Kiểm tra metadata cục bộ ngày 14/12/2026. Ở lần kiểm tra khoảng 11:34 thấy hai node.exe không khớp dấu hiệu dự án trong tham số tiến trình, chưa thấy postgres.exe hoặc java.exe trong truy vấn. Không thấy listener tại 3001, 5173, 3700, 4370, 55470 và nhóm cổng ví dụ bên dưới khi kiểm tra. Ảnh chụp tức thời không xác nhận trạng thái máy khác, container hay quyền sử dụng cổng về sau.

| Thành phần | Bằng chứng cấu hình cũ | Đề xuất thử sau duyệt |
| --- | --- | --- |
| F | vite.config.ts 127.0.0.1:5173 → 3001 cho API thường và /s. server/index.mjs đọc PORT, HOST và DB_PATH | Bản build riêng qua Express 3801 và dữ liệu mẫu tách biệt. Nếu cần Vite dùng 5381 và proxy thử riêng |
| N | Trial 3700, API 4370, PostgreSQL 55470 và .atelier/trial do chủ nền tảng tự chạy | Web 3800, API 4380, DB 55480, role và worker chỉ cho cụm mới |
| Proxy | deploy/Caddyfile.production.example trỏ 3000, giới hạn body 1.570.000 byte | Proxy thử TLS 8443 loopback, CA thử riêng, tách host và giới hạn upload theo route |
| Host | F dùng prefix, N theo host | fashion-lab.localhost, shop-lab.localhost, admin-lab.localhost. Kiểm allowlist, không dùng hostname thật |
| Media và queue | Thư mục uploads F, PostgreSQL N, worker | Volume mới, cache scope site, không trỏ đường dẫn dùng chung |
| Giám sát | A005, FN134, FN187–188 | Kiểm health nội bộ, chặn egress, đo heartbeat, lag, độ mới, pending, lỗi và UNKNOWN theo site |

### S19 · Deployment thử đề xuất, port minh họa

```mermaid
flowchart TB
 Client[Trình duyệt thử] --> Edge[TLS loopback 8443]
 subgraph Lab[Cụm thử tách biệt, không egress]
 Edge -->|fashion-lab| F[Express và SPA 3801]
 Edge -->|shop-lab và admin-lab| Web[Next 3800]
 F --> FS[(SQLite và uploads mẫu)]
 F -->|API máy nội bộ| API[Nest 4380]
 Web --> API
 API --> PG[(PostgreSQL 55480)]
 Worker[Worker thử] --> PG
 Worker --> F
 Worker --> Mock[Fixture nội bộ]
 end
```

Giữ /api của F ở origin F và /api N đi qua BFF N. Không proxy chung theo prefix duy nhất. Lọc header do client cấp, đặt lại host đã xác minh và tách kênh máy. Giữ kết nối SSE qua proxy, đo buffering và timeout. Không khởi tạo dịch vụ với biến môi trường thật. Kiểm port lần nữa trước khi chạy, tránh dùng script mặc định trỏ trial. Chi phí chưa định lượng gồm phát triển adapter, làm sạch dữ liệu, lưu trữ song song, vận hành và kiểm native/TLS. Thiếu số giao dịch, dung lượng thực, lưu lượng và giá hạ tầng nên chưa ước tính tiền hay lịch. Không phát sinh chi phí trong phiên phân tích.

### Dừng và rollback

- **Trước ghi mới** — ngừng consumer, thu hồi client, bỏ định tuyến thử, giữ bằng chứng. Xác minh F hoạt động với DB và media gốc. Giữ tenant N bị cô lập, không xóa dữ liệu để “hoàn tác”.
- **Sau ghi mới** — ngừng nhận lệnh, giữ callback trong inbox, chốt watermark từng miền, bảo toàn hai snapshot và toàn bộ delta. Kiểm đơn, thanh toán, giao, hoàn và tồn đang dở. Chuyển ngược trên bản sao bằng map đã thử, bao gồm đơn mới và số dư. Không dùng restore cũ để phủ lên giao dịch mới. Với dữ liệu F không biểu diễn được, giữ N xử lý đến khi hoàn tất và cung cấp lịch sử chỉ đọc hoặc tiếp tục đóng ghi. Không tự bật hai nguồn cùng lúc.
- **Điều kiện mở lại** — chứng minh F nhận đủ delta, kiểm số lượng, tổng tiền, ảnh, quyền, tồn, liên kết đơn, cache và phiên. Chủ nền tảng duyệt đổi epoch, khóa N rồi mở F, thu hồi quyền, kiểm độc lập và giám sát. Nếu chưa có đường phục hồi tài khoản sau chuyển, giữ IdP cũ đến khi diễn tập xong. RPO, RTO và cửa sổ dừng cần đo và phê duyệt. Không bảo đảm rollback toàn phần trước diễn tập.

### S20 · Rollback đề xuất

```mermaid
flowchart TD
 Pause[Đóng ghi, giữ bằng chứng và callback] --> Delta{Đã có ghi mới tại N}
 Delta -->|Chưa| Check[Kiểm F độc lập]
 Delta -->|Có| Snapshot[Chốt hai snapshot và delta]
 Snapshot --> Translate[Ánh xạ ngược trên bản sao]
 Translate --> Match{Khớp tiền, kho, quyền và lịch sử}
 Match -->|Chưa| Hold[Cách ly, tra cứu, chưa mở ghi]
 Hold --> Translate
 Match -->|Đạt| Check
 Check --> Approve{Duyệt chuyển lại}
 Approve -->|Có| Switch[Khóa N, đổi epoch, mở F]
 Switch --> Revoke[Thu hồi client và theo dõi]
 Approve -->|Chưa| Stop[Giữ dừng]
```

<a id="c29"></a>

## Chương 29. Kế hoạch triển khai chi tiết

**71 công việc đề xuất**. Tất cả đang chờ phê duyệt, chưa tạo migration, chưa cài bộ nối. Mỗi nhóm có thể tách nhỏ sau khi biết quy mô dữ liệu. Mã phụ thuộc T chỉ điều kiện kỹ thuật tối thiểu. Kiểm thử cục bộ sau từng thay đổi, nhóm 7 là kiểm tổng hợp. Mọi mốc chuyển trong danh sách chỉ trên cụm thử. Cho phép trải nghiệm riêng không cấp phép vận hành thực hoặc phát hành.

### Nhóm 1. Bảo toàn hai dự án

| ID | Phụ thuộc | Việc và đầu ra cần chứng minh |
| --- | --- | --- |
| T01 | DUYỆT | Đọc lại báo cáo, lập biên bản phạm vi, shop, người duyệt và ngoại lệ |
| T02 | T01 | So Git hai kho, bảo toàn untracked và checkpoint riêng sau khi được phép |
| T03 | T02 | Sao lưu mã và ref, kiểm hash bản giải nén độc lập |
| T04 | T02 | Sao lưu SQLite nhất quán, PG, media, registry và cấu hình tách bí mật |
| T05 | T03, T04 | Tạo cụm cô lập, role, host, port và fixture không egress |
| T06 | T05 | Diễn tập restore, so manifest, xác nhận đường về độc lập |
| T07 | T06 | Chụp baseline UI, API, luồng đặc thù và ba shop mẫu |

### Nhóm 2. Mở rộng Atelier-Next

| ID | Phụ thuộc | Việc và đầu ra cần chứng minh |
| --- | --- | --- |
| T08 | T07 | Thiết kế schema mới cho registry ngoài, khóa duy nhất, RLS và audit |
| T09 | T08 | Xác minh quyền nguồn, hostname, prefix và tạo map tenant thử |
| T10 | T08 | Quản lý cấu hình driver, phiên bản, scope, epoch và client server |
| T11 | T09, T10 | Bổ sung wizard ON01–18, tách provision và phê duyệt hash |
| T12 | T10 | Xây inbox, outbox delivery, kiểm lặp, gap và checkpoint sự kiện |
| T13 | T12 | Bảng theo dõi lag, health, lỗi, cách ly, pause và thu hồi |
| T14 | T11, T13 | Kiểm chuyển quyền, chặn ghi cả hai phía khi mất kết nối, thử detach |

### Nhóm 3. Chuẩn bị dữ liệu

| ID | Phụ thuộc | Việc và đầu ra cần chứng minh |
| --- | --- | --- |
| T15 | T14 | Chốt từng cột DM, phân loại bí mật, chứng từ và các trường phải giữ |
| T16 | T15 | Bộ kiểm tra nguồn, JSON, slug, trùng, tiền, ngày và quan hệ |
| T17 | T16 | Tạo external_ids và tra cứu ngược theo site, tenant, loại và ID |
| T18 | T17 | Map ảnh màu, thumbnail, hash, alt, định dạng và URL |
| T19 | T17 | Map subject, guest, SKU, đơn, trạng thái và receipt |
| T20 | T18, T19 | Viết công cụ nhập thử theo lô, manifest và reject, không phát tác dụng ngoài |
| T21 | T20 | Dry-run hai lượt, ngắt giữa lô, kiểm RLS, số lượng và FK |
| T22 | T21 | Đối chiếu từng SKU, tổng đơn, COD, phí, hoàn và giá vốn |
| T23 | T22 | Kiểm reverse delta, phục hồi và ký biên bản DM01–22 |

### Nhóm 4. Kết nối Atelier-Fashion

| ID | Phụ thuộc | Việc và đầu ra cần chứng minh |
| --- | --- | --- |
| T24 | T23 | Dựng adapter đọc ở F và endpoint N, schema lỗi, scope, health |
| T25 | T24 | Thử M1 đối chiếu snapshot có version. Không ghi nguồn |
| T26 | T25 | Thiết kế phiên máy và người, khách kích hoạt, liên kết và reset fixture |
| T27 | T26 | Thử guest, chặn trùng tài khoản, map staff và khóa tài khoản |
| T28 | T25 | Đồng bộ mẫu, danh mục, SKU, thuộc tính, album và trạng thái công bố |
| T29 | T28 | Kiểm cache, phân trang, tìm kiếm và tương đương UI trước M2 |
| T30 | T27, T29 | Xây hồ sơ khách, địa chỉ và hai giỏ có kiểm phiên bản |
| T31 | T29 | Map NCC, nhập, điều chỉnh và giữ kho, đối chiếu số dư |
| T32 | T30, T31 | Tích hợp quote, giá, xác nhận đơn và recover theo key |
| T33 | T32 | Thanh toán thử, COD, đối soát và hàng đợi UNKNOWN |
| T34 | T32 | Vận chuyển thử, trạng thái, nhãn và phiếu, tra đơn cũ |
| T35 | T33, T34 | Hủy, kiểm nhận trả, nhập lại và hoàn thử có duyệt |
| T36 | T35 | Diễn tập chuyển nguyên cụm M3, khóa nguồn cũ và thử rollback |
| T37 | T29 | Bảo toàn marketing, opt-out, lịch và CSV. Cấm phát thật |

### Nhóm 5. Tích hợp AI

| ID | Phụ thuộc | Việc và đầu ra cần chứng minh |
| --- | --- | --- |
| T38 | T36 | Hợp đồng chat, SSE, usage, quota, phê duyệt, TTL và audit fixture |
| T39 | T38 | Sales tra SKU, phối đồ, giá và giỏ đúng shop |
| T40 | T38 | Customer Service kiểm chủ đơn, chuyển người và ngừng bot |
| T41 | T38 | Product tạo nháp và kiểm version trước khi duyệt |
| T42 | T37, T38 | Marketing dùng nội dung đã duyệt với Facebook Mock |
| T43 | T38 | Operations đọc đúng số tồn và báo bất thường |
| T44 | T38 | Supplier Assistant so chứng từ nhập và đề nghị mua |
| T45 | T38 | Analytics phân tích kỳ có đủ dữ kiện và cảnh báo thiếu vốn |
| T46 | T38 | Owner Assistant khóa theo role, trình việc cần duyệt |

### Nhóm 6. Hoàn thiện quản trị

| ID | Phụ thuộc | Việc và đầu ra cần chứng minh |
| --- | --- | --- |
| T47 | T14, T25 | Admin liệt kê site, trạng thái đồng bộ và xem chi tiết lỗi |
| T48 | T29, T47 | Owner quản lý thương hiệu, công bố và truy vết storefront |
| T49 | T36, T47 | Staff Portal bám quyền từng bước và nguồn đơn |
| T50 | T36, T45 | Bảng doanh thu, chi phí và lợi nhuận theo định nghĩa đã duyệt |
| T51 | T38, T47 | Gói SaaS thử, quota, trạng thái dịch vụ và đối chiếu usage riêng |
| T52 | T48, T49, T50, T51 | Rà audit, thông báo, accessibility và màn hình dừng kết nối |

### Nhóm 7. Kiểm thử

| ID | Phụ thuộc | Việc và đầu ra cần chứng minh |
| --- | --- | --- |
| T53 | T16, T24 | Unit test quy đổi, trạng thái, hash và khóa |
| T54 | T29, T53 | Contract test API, SSE, upload, lỗi và phân trang |
| T55 | T23, T53 | Migration test DM, chạy lặp, kiểm bản lưu và FK |
| T56 | T36, T54, T55 | Integration test mua, COD, giao, trả, hoàn trên cụm riêng |
| T57 | T52, T56 | Tenant isolation test shop thứ tư, worker và các route riêng tư |
| T58 | T57 | Security test phòng vệ, thu hồi credential và tách realm |
| T59 | T56 | Synchronization test mất kết nối, lặp, sai thứ tự, khôi phục queue |
| T60 | T39, T40, T41, T42, T43, T44, T45, T46, T51 | Kiểm định tám Agent bằng fixture, quota, retention và bàn giao |
| T61 | T58, T59, T60 | E2E Chrome và Edge, UI di động, native theo điều kiện và accessibility |
| T62 | T37, T61 | Regression test hai kho, ba shop mẫu, marketing, URL và báo cáo |
| T63 | T62 | Đo tải, độ trễ, queue và tiêu chí vận hành đã thống nhất |
| T64 | T63 | Rollback test trước và sau ghi, chốt sai lệch và điều kiện dừng |

### Nhóm 8. Bàn giao chạy thử

| ID | Phụ thuộc | Việc và đầu ra cần chứng minh |
| --- | --- | --- |
| T65 | T64 | Kiểm tra hồ sơ IT, xử lý lỗi và duyệt cho chạy thử riêng |
| T66 | T65 | Chuẩn bị cách start/stop hai dự án thử, xác nhận chủ nền tảng tự khởi động |
| T67 | T66 | Xác nhận F hiện trong Admin và map đúng một tenant |
| T68 | T67 | Thử quản lý từ N và đối chiếu từng thay đổi trên F |
| T69 | T68 | Chủ shop kiểm giao diện, URL, giỏ, đơn, trạng thái và chat |
| T70 | T69 | Hướng dẫn trải nghiệm, thu phản hồi, ghi yêu cầu chỉnh sửa |
| T71 | T70 | Cập nhật báo cáo tích hợp và hồ sơ tổng hợp sau triển khai, dừng chờ ý kiến |

Khi đủ điều kiện thử, trình tự vận hành trên cụm mới là kiểm manifest và egress → DB fixture → API và worker → web N → F và proxy → health → kiểm liên kết và tenant âm → kiểm catalog, giá, giỏ, đơn, trạng thái, chat và quota. Khi dừng, ngắt nhận lệnh, lưu watermark, thoát worker sau đối soát, đóng proxy và ứng dụng thử rồi dừng DB riêng. Không chạy lệnh trial thay cho cụm này.

<a id="c30"></a>

## Chương 30. Checklist, quyết định cần phê duyệt và kết luận

**Chưa triển khai.** Danh sách này độc lập với 62 ID của MASTER_CHECKLIST.csv. Lựa chọn ở cột đề nghị là cơ sở thảo luận. Chưa có lựa chọn nào được tự áp dụng.

| Quyết định | Cần chủ nền tảng chọn | Đề nghị | Nếu chọn khác |
| --- | --- | --- | --- |
| D01 | Kiến trúc | B chỉ đọc rồi C chuyển từng miền | A cần đạt ngang chức năng ngay. D cần chấp nhận chuyển UI. B dài hạn giữ hai backend |
| D02 | Phạm vi quản lý | M1 danh mục chỉ đọc rồi M2 nội dung, M3 cụm giao dịch, M4 AI và báo cáo | Có thể dừng sau M1 hoặc M2, công bố rõ phạm vi chưa chuyển |
| D03 | Giữ nguyên | Brand, SPA, URL, ảnh, guest, giỏ, PWA, native, CSV, in và opt-out | Chỉ bỏ tính năng khi xác nhận cụ thể và có phương án cho liên kết cũ |
| D04 | Chuyển giao | Chốt giá, SKU, trạng thái, guest, nhập, COD, hủy, trả, hoàn và ngày báo cáo trước khi đổi chủ ghi | Giữ nghiệp vụ chưa đạt tại F, hoãn cả cụm khi có phụ thuộc tồn |
| D05 | Tài khoản | Giữ F tạm thời, kích hoạt lại sau xác minh, cấp lại quyền | Có thể giữ IdP F lâu hơn nếu duyệt phương thức ủy quyền. Không nhập mật khẩu |
| D06 | Dữ liệu cũ | F giữ lịch sử có hạn theo chính sách, N chỉ nhận dữ liệu cần thiết và số mở đã khớp | Nhập thêm lịch sử cần schema riêng, quyền xử lý và đối soát, không replay |
| D07 | Backend F | Giữ làm cổng, phục vụ chức năng còn thiếu và rollback | Rút từng module khi hết giao dịch mở, đã restore thử và có phê duyệt |
| D08 | AI | Dùng 8 Agent fixture, giữ thẻ tư vấn và bàn giao | Có thể hoãn chuyển AI, không tự mở Groq Live hoặc kênh thật |
| D09 | Tiếp nhận website ngoài | Chỉ một shop F. Xác nhận mặc định hay slug, hostname, chủ shop và tenant đích riêng | Shop khác hoặc driver khác cần hồ sơ và cho phép riêng |

### Cổng phê duyệt

- [ ] D01–D09 được chủ nền tảng xác nhận, ghi mốc và phạm vi cho phép triển khai thử.
- [ ] Xác nhận quyền dữ liệu, thời hạn lưu, phân công người duyệt, ngưỡng tải, gián đoạn và mục tiêu phục hồi.
- [ ] Trước thay đổi, kiểm lại Git, checkpoint, bản sao và restore độc lập. Không lấy kết quả tĩnh thay cho biên bản.
- [ ] Trước chuyển quyền, hoàn tất DM, SEC và IT áp dụng, không có sai lệch chưa giải quyết, không ảnh hưởng ba shop demo.
- [ ] Trước bàn giao, chủ nền tảng xác nhận cụm và phạm vi chạy thử, nhận hướng dẫn dừng và phục hồi.

**BLOCKED** — chưa xác định shop nguồn, quyền kiểm soát, mapping và chính sách chuyển. Chưa xác minh dữ liệu hàng, hash từng tệp media, backup khôi phục được, schema DB N đang chạy, môi trường thật, parity UI/native, credential, tải, hợp đồng đầu cuối và rollback có delta. Việc đọc tĩnh không thay thế kiểm chứng hành vi từng hàm. Mọi dịch vụ thật, egress, chi phí, migration và triển khai ngoài phạm vi. Không có yêu cầu cung cấp bí mật qua chat.

Kết luận khả thi có điều kiện. Có thể kiểm chứng kết nối đọc trước bằng driver Fashion giới hạn và số liệu mẫu sau duyệt. Việc tiếp nhận toàn bộ đòi hỏi giải quyết các cổng P0, giữ các tính năng riêng và chứng minh chỉ một nguồn ghi. Không sửa hồ sơ gốc, checklist, Git, mã nghiệp vụ hoặc DB trong giai đoạn này. Chưa bắt đầu quy trình phát hành.

**ĐÃ HOÀN THÀNH PHÂN TÍCH HOẶC GHI RÕ PHẠM VI CHƯA XÁC MINH — CHỜ CHỦ NỀN TẢNG PHÊ DUYỆT PHƯƠNG ÁN KẾT NỐI.**


---

# Phần triển khai trên dữ liệu mẫu · 14/12/2026

**Phạm vi bàn giao kỹ thuật**. Chủ nền tảng đã duyệt phát triển B+C trong lab. Fashion vẫn giữ giá, kho, toàn bộ giao dịch, phiên khách và AI trên website. Next có thể đọc danh mục và nhận quyền sửa một tập trường nội dung có giới hạn. Bản giao được giữ ở READ_ONLY. Chưa đủ điều kiện nghiệm thu toàn chuỗi M0–M4. Những câu “chưa triển khai” trong chương 01–30 là lịch sử trước khi được duyệt. Bảng dưới đây dẫn đến phần cập nhật.

- [31. Quyết định D01–D09](#lab31)
- [32. Baseline trước triển khai](#lab32)
- [33. Quá trình triển khai T01–T71](#lab33)
- [34. Môi trường tích hợp cô lập](#lab34)
- [35. Database và Data Migration](#lab35)
- [36. API Adapter và đồng bộ](#lab36)
- [37. Existing Website Onboarding](#lab37)
- [38. Tích hợp tám AI Agent](#lab38)
- [39. Giao diện quản lý](#lab39)
- [40. Kết quả IT01–IT32](#lab40)
- [41. Kết quả DM01–DM22 và SEC01–SEC15](#lab41)
- [42. Hiệu năng và rollback](#lab42)
- [43. Hướng dẫn chạy thử](#lab43)
- [44. Công việc còn lại](#lab44)
- [45. Nhật ký triển khai và chỉnh sửa](#lab45)

<a id="lab31"></a>

## Chương 31. Quyết định D01–D09

| Quyết định | Phạm vi áp dụng |
|---|---|
| D01 | B+C. Giữ Express, SPA và hai kho Git. Dùng adapter phía máy chủ và chuyển theo miền. |
| D02 | Duyệt thử synthetic M0 đến M4 theo cổng. Không cho phép chuyển quyền thật. |
| D03 | Giữ URL, hình ảnh, giỏ web và chat, guest, PWA, native, CSV, in chứng từ, opt-out và các luồng riêng tại F. Chưa nghiệm thu thiết bị. |
| D04 | Giá, kho, giữ, checkout, đơn, thanh toán, COD, giao, hủy, trả, hoàn cùng một nguồn ghi. Chưa mở quyền đó cho N. |
| D05 | F xác thực. Khi đủ điều kiện, xác minh và kích hoạt lại, cấp lại quyền. Cấm nhập mật khẩu, session, cookie, reset token, tự gộp email hoặc nâng thành quản trị nền tảng. |
| D06 | F giữ lịch sử. Chỉ đối chiếu số dư được duyệt, không phát lại sự kiện, chuyển hội thoại, consent hay dữ liệu cá nhân. |
| D07 | Giữ backend cũ, giao diện, API tương thích, lịch sử và khả năng hoạt động độc lập. |
| D08 | Tám Agent chỉ Mock và fixture. Groq Free Plan, openai/gpt-oss-20b, 0 VNĐ/tháng, không paid fallback, Facebook Mock, 30 ngày, chuyển người và duyệt hành động quan trọng. |
| D09 | **BLOCKED**. Chưa chọn nguồn, đích, chủ thể, quyền, hostname hay phạm vi thật. |

### Phiếu D09

Kiểm kê chỉ đọc metadata registry và trạng thái tại data/shop.sqlite. Có một mục mặc định hoạt động và không thấy slug bổ sung trong registry đã kiểm. Đây là ứng viên nên xác minh đầu tiên vì là mục duy nhất quan sát được. Không suy rộng sang máy chủ khác. Không truy vấn nội dung kinh doanh. Định danh fashion-fixture là do lab tạo trên SQLite mới.

| Nội dung | Giá trị xác minh được | Cần chủ nền tảng xác nhận |
|---|---|---|
| Shop nguồn | 1 mục active trong registry cục bộ | Đây có phải nguồn muốn tiếp nhận hay còn nguồn khác |
| Shop mặc định hoặc slug | default đang active | Chọn rõ shop và prefix được phép |
| Hostname | Chưa xác minh hostname thật | Tên miền và chứng minh kiểm soát |
| Chủ shop | Chưa xác định | Xác nhận qua kênh bảo mật |
| Quyền quản lý | Chưa có bằng chứng ủy quyền | Thẩm quyền và người duyệt |
| Tenant đích | Chưa chỉ định. Loại cả ba demo | Tenant riêng được phép |
| Phạm vi dữ liệu | Chỉ synthetic | Danh sách trường và mục đích xử lý |
| Điều kiện kết nối | Chưa duyệt thật | Backup, phục hồi, ngưỡng, chính sách, lệnh riêng |

Không mở đường DNS, API bên ngoài, sandbox, egress AI, gửi tin, thu tiền, mua tài nguyên, push hoặc phát hành.

<a id="lab32"></a>

## Chương 32. Baseline trước triển khai

| Kho | Đầu phiên, nhánh main | Kiểm kê và phạm vi |
|---|---|---|
| F | d480e1fd053387ec567cde4cd56376bfc50f0a93, origin | 970 tệp tracked. React, Vite, Express, SQLite. Kiểm fixture 470 cột. 232 tệp, 44.141 dòng, 152 API và 67 bảng thuộc kiểm kê chương 02–06. |
| N | 155dbf556b5a0e3e2f7ad238086df25b6286debe, mã e5b29aa | 672 tracked. 0.6.0-rc.3, Node 24.19, npm 11.17, Next.js, NestJS, Worker. B0 xác nhận 98 bảng, 81 FORCE RLS, 021. 204 thao tác thuộc danh mục cũ. |

Git đã kiểm branch, refs, trạng thái và log hai kho. Không kéo remote, sửa ref lưu trữ hoặc đưa tệp prompt và tệp lạ của Fashion vào commit. Bản phân tích ở ngoài index ban đầu được sao lưu nguyên tệp và đưa vào hồ sơ với phần bổ sung. SHA-256 của 442.184 byte đầu là 344c09f3428f140e379983b88f50c7b4e6da0a4c8eb9aba5b9d803f6e6bcdc67. Không đổi lockfile hay thay phiên bản dependency. Chưa kiểm định lại nguồn advisories trực tuyến.

Trong .atelier/integration-lab/backup có next.bundle (9AE796B5EB1D09741976BE76C4EC78BAFDB4B8FE0B6091B1015A8E8DDCA52329), fashion.bundle (6FBF696359ECDFF97BEC34CAE27E9B600638DDFBD796E4C2BF24ADC1F1791A5C), hash.json và bản clone kiểm tra. Bundle lấy toàn bộ ref ban đầu. Khi cần, kiểm SHA và git bundle verify rồi clone sang thư mục mới, chạy git fsck và so HEAD. Không khôi phục chồng lên mã hiện tại.

Thực thi lại trước adapter trên bản sao với dữ liệu tái tạo. F chạy 164/164 Node và 79/79 Chrome sau khi sửa đường dẫn SPA trong thư mục ẩn. N đạt 227/227 Vitest và 35/35 Edge. Bằng chứng lần lượt ở fashion.test, fashion2.ui, next.test và next.ui. Số liệu checklist 62 ID tiếp tục thuộc CSV, không cộng T vào tiến độ RC.3.

<a id="lab33"></a>

## Chương 33. Quá trình triển khai T01–T71

Giữ ID, công việc và phụ thuộc chương 29. Mỗi kết quả dưới đây chỉ áp dụng cho lát cắt có bằng chứng. Các dòng sau phụ thuộc chưa hoàn tất là phần phát triển độc lập. Không dùng kết quả kỹ thuật đó để duyệt cổng trước hoặc chuyển miền. T09 chỉ xét định danh cố định, T21 chỉ xét staging, T24–25 chỉ xét danh mục, T66–67 chỉ xét khả năng khởi động và quan sát. Nghiệm thu chính thức mọi miền thật còn chờ. D09 là điều kiện ngoài danh sách 71 ID.

**Kết quả theo dòng** gồm 19 PASS FIXTURE, 47 IN PROGRESS, 4 BLOCKED, 1 NOT TESTED, 0 FAIL chưa xử lý và 0 PASS toàn phạm vi. Lỗi của các lượt trước được giữ tại chương 45. Không tính IN PROGRESS thành đạt. Các ký hiệu bằng chứng dẫn tới mã và hiện vật trong bảng sau. Đường dẫn tương đối của hiện vật bắt đầu từ .atelier/integration-lab.

| Ký hiệu | Tệp và phép kiểm |
|---|---|
| B0 | scripts/integration/baseline.mjs, baseline-1797243349685/baseline.json và ảnh. Hai hệ thống độc lập. |
| L | package.json, scripts/integration-lab.mjs, scripts/integration/{cluster,environment}.mjs. Manifest build.json và log start. |
| DB | db/integration/022_fashion_fixture.sql và 023_staging.sql. Không thuộc chuỗi db/migrations thông thường. |
| F | Fashion server/index.mjs, server/integration-lab.mjs, server/database/initialize.mjs, tests/integration-lab.test.mjs. |
| G | apps/api/src/main.ts và integration/{controller,driver}.ts cùng cấp. DTO, quyền và chữ ký. |
| W | apps/api/src/worker.ts, apps/api/src/integration/service.ts. Lệnh có thứ tự và đối soát. |
| U | apps/web/src/components/fashion-bridge.tsx, fashion-bridge.module.css, saas/wizard.tsx, apps/web/src/lib/portal.tsx. |
| A | tests/integration/bridge.mjs, checks-1797243799735/checks.json. Lần đầu có duyệt, các lần sau dùng liên kết đã tồn tại. |
| B | Cùng script, checks-1797244868783/checks.json trên Edge. Bản tách trên Chrome tại withdraw/.atelier/integration-lab/checks-1797245176261/checks.json. |
| D | scripts/integration/batch.mjs, next/.atelier/bridge/import-179724489*.json và import-179724490*.json. |
| R | tests/integration/rehearsal.mjs. Hai giao dịch hoàn tác ở withdraw/.atelier/integration-lab/rehearsal-1797245166274.json và rehearsal-1797245174432.json. |
| H | tests/integration/measure.mjs, perf-1797245356449.json. |
| RN, RF | Hồi quy Next, Fashion tại chương 40. Dữ liệu tổng hợp đã lọc tại docs/completion/evidence/integration-lab.json. |

| ID | Công việc | Phụ thuộc | Trạng thái triển khai | Kết quả fixture | Nghiệm thu | Blocker | Bằng chứng và phạm vi | Bước tiếp theo |
|---|---|---|---|---|---|---|---|---|
| T01 | Đọc lại báo cáo, lập biên bản phạm vi, shop, người duyệt và ngoại lệ | DUYỆT | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | D01–08 ghi tại ch.31, registry đọc tối thiểu | Chờ hồ sơ D09 cho nguồn thật |
| T02 | So Git hai kho, bảo toàn untracked và checkpoint riêng sau khi được phép | T01 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | Git ch.32, bảo toàn tệp ngoài index | So lại trước lần tiếp nhận mới |
| T03 | Sao lưu mã và ref, kiểm hash bản giải nén độc lập | T02 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | Bản sao bundle và clone ch.32 | Tạo bản mới khi đổi phạm vi |
| T04 | Sao lưu SQLite nhất quán, PG, media, registry và cấu hình tách bí mật | T02 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | B0, bản sao có khóa tách rời và ảnh mẫu | Chưa cấp phép sao lưu shop thật |
| T05 | Tạo cụm cô lập, role, host, port và fixture không egress | T03, T04 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | L, bốn port riêng và cấu hình riêng | Giữ nguyên thư mục lab |
| T06 | Diễn tập restore, so manifest, xác nhận đường về độc lập | T05 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | B0, kiểm mã băm ảnh và khởi động F sau restore | Kiểm thêm cụm có chứng từ sau tích hợp |
| T07 | Chụp baseline UI, API, luồng đặc thù và ba shop mẫu | T06 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | B0, RF, RN gồm giao diện và nghiệp vụ cũ | Thiết bị thật chưa thử |
| T08 | Thiết kế schema mới cho registry ngoài, khóa duy nhất, RLS và audit | T07 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | DB, 9 bảng mới, RLS và FK trong R | Kiểm lại trước đề xuất đưa vào schema chính |
| T09 | Xác minh quyền nguồn, hostname, prefix và tạo map tenant thử | T08 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | A, đúng một nguồn cố định, tenant thứ tư | D09 khóa xác minh ngoài lab |
| T10 | Quản lý cấu hình driver, phiên bản, scope, epoch và client server | T08 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | G, driver v1 cố định, HMAC từng phiên | Kho khóa và vòng đời nhiều client chưa có |
| T11 | Bổ sung wizard ON01–18, tách provision và phê duyệt hash | T09, T10 | IN PROGRESS | IN PROGRESS | NOT TESTED | T09, T10 và phần còn thiếu | A, U, ch.37 duyệt chéo và replay | Thiếu khám phá động, bàn giao và ký nhận |
| T12 | Xây inbox, outbox delivery, kiểm lặp, gap và checkpoint sự kiện | T10 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | F, W, B kiểm lặp, thứ tự và biên nhận nội dung | Không áp dụng event này cho tiền |
| T13 | Bảng theo dõi lag, health, lỗi, cách ly, pause và thu hồi | T12 | IN PROGRESS | IN PROGRESS | NOT TESTED | T12 và phần còn thiếu | U, W có lag, lỗi, pause, revoke, detach | Thiếu probe định kỳ, cảnh báo và xử lý DEAD |
| T14 | Kiểm chuyển quyền, chặn ghi cả hai phía khi mất kết nối, thử detach | T11, T13 | IN PROGRESS | IN PROGRESS | NOT TESTED | T11, T13 và phần còn thiếu | F, B khóa nội dung và trả quyền | Cần diễn tập ngắt cứng và mọi kênh ghi |
| T15 | Chốt từng cột DM, phân loại bí mật, chứng từ và các trường phải giữ | T14 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | R phân loại đủ 470 trường theo ch.15 | Rà lại giá trị khi có nguồn được phép |
| T16 | Bộ kiểm tra nguồn, JSON, slug, trùng, tiền, ngày và quan hệ | T15 | IN PROGRESS | IN PROGRESS | NOT TESTED | T15 và phần còn thiếu | R từ chối 10 mẫu sai | Thiếu trục thời gian và chứng từ |
| T17 | Tạo external_ids và tra cứu ngược theo site, tenant, loại và ID | T16 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | R, DB kiểm map lại và ID đích ổn định | Bổ sung các loại ngoài catalog khi duyệt |
| T18 | Map ảnh màu, thumbnail, hash, alt, định dạng và URL | T17 | IN PROGRESS | IN PROGRESS | NOT TESTED | T17 và phần còn thiếu | B, G kiểm hash ảnh và thumbnail, sửa alt | Thiếu ảnh riêng và đổi album theo màu |
| T19 | Map subject, guest, SKU, đơn, trạng thái và receipt | T17 | IN PROGRESS | IN PROGRESS | NOT TESTED | T17 và phần còn thiếu | Ch.15 và R cho mẫu, đơn Next tạm | Thiếu subject, guest và đồ thị chứng từ nguồn |
| T20 | Viết công cụ nhập thử theo lô, manifest và reject, không phát tác dụng ngoài | T18, T19 | IN PROGRESS | IN PROGRESS | NOT TESTED | T18, T19 và phần còn thiếu | D, nạp vào vùng chờ có checkpoint | Chưa nạp bảng giao dịch |
| T21 | Dry-run hai lượt, ngắt giữa lô, kiểm RLS, số lượng và FK | T20 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | D và R kiểm ngắt lô, replay, FK, RLS | Phạm vi staging danh mục |
| T22 | Đối chiếu từng SKU, tổng đơn, COD, phí, hoàn và giá vốn | T21 | IN PROGRESS | IN PROGRESS | NOT TESTED | T21 và phần còn thiếu | D so từng mẫu, R kiểm tiền một đơn | Chưa so mọi SKU với sổ tài chính và vốn |
| T23 | Kiểm reverse delta, phục hồi và ký biên bản DM01–22 | T22 | IN PROGRESS | IN PROGRESS | NOT TESTED | T22 và phần còn thiếu | B0, B, D hoàn tác danh mục | Thiếu reverse delta giao dịch và ký DM |
| T24 | Dựng adapter đọc ở F và endpoint N, schema lỗi, scope, health | T23 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | G, F, B adapter hai chiều giới hạn | Chỉ giao thức fixture, không mở quyền ngoài |
| T25 | Thử M1 đối chiếu snapshot có version. Không ghi nguồn | T24 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | A, B so 6 mẫu và 18 biến thể | Chưa nghiệm thu nguồn thật |
| T26 | Thiết kế phiên máy và người, khách kích hoạt, liên kết và reset fixture | T25 | IN PROGRESS | IN PROGRESS | NOT TESTED | T25 và phần còn thiếu | F, G cấp khóa máy mỗi phiên và thu hồi | Cần kích hoạt lại và thu hồi phiên người dùng |
| T27 | Thử guest, chặn trùng tài khoản, map staff và khóa tài khoản | T26 | IN PROGRESS | IN PROGRESS | NOT TESTED | T26 và phần còn thiếu | RF, B giữ guest F, Staff chỉ xem | Chưa ánh xạ quyền và tài khoản liên hệ thống |
| T28 | Đồng bộ mẫu, danh mục, SKU, thuộc tính, album và trạng thái công bố | T25 | IN PROGRESS | IN PROGRESS | NOT TESTED | T25 và phần còn thiếu | B sửa tên, nhóm, mã mẫu, mô tả, alt và nhãn hàng | Thiếu tạo mới, thuộc tính, album và duyệt công bố |
| T29 | Kiểm cache, phân trang, tìm kiếm và tương đương UI trước M2 | T28 | IN PROGRESS | IN PROGRESS | NOT TESTED | T28 và phần còn thiếu | B, RF kiểm phân trang và tìm kiếm | Chưa so mọi URL, cache, ảnh và focus sau sửa |
| T30 | Xây hồ sơ khách, địa chỉ và hai giỏ có kiểm phiên bản | T27, T29 | IN PROGRESS | IN PROGRESS | NOT TESTED | T27, T29 và phần còn thiếu | RF giỏ gốc, R địa chỉ và giỏ Next riêng | Thiếu hợp đồng chuyển giỏ có xác nhận |
| T31 | Map NCC, nhập, điều chỉnh và giữ kho, đối chiếu số dư | T29 | IN PROGRESS | IN PROGRESS | NOT TESTED | T29 và phần còn thiếu | R nhà cung cấp, phiếu, giữ và hoàn tồn | Chưa nối sổ kho F |
| T32 | Tích hợp quote, giá, xác nhận đơn và recover theo key | T30, T31 | IN PROGRESS | IN PROGRESS | NOT TESTED | T30, T31 và phần còn thiếu | R quote và recover theo key nội bộ | Thiếu guest và API đặt từ F |
| T33 | Thanh toán thử, COD, đối soát và hàng đợi UNKNOWN | T32 | IN PROGRESS | IN PROGRESS | NOT TESTED | T32 và phần còn thiếu | R COD và chứng từ lặp | Thiếu đối soát UNKNOWN xuyên hệ |
| T34 | Vận chuyển thử, trạng thái, nhãn và phiếu, tra đơn cũ | T32 | IN PROGRESS | IN PROGRESS | NOT TESTED | T32 và phần còn thiếu | R giao thủ công, RF in tại nguồn | Thiếu tracking hai chiều |
| T35 | Hủy, kiểm nhận trả, nhập lại và hoàn thử có duyệt | T33, T34 | IN PROGRESS | IN PROGRESS | NOT TESTED | T33, T34 và phần còn thiếu | R hủy, trả, giới hạn hoàn | Chưa nối quản lý chứng từ muộn |
| T36 | Diễn tập chuyển nguyên cụm M3, khóa nguồn cũ và thử rollback | T35 | BLOCKED | BLOCKED | BLOCKED | T30–35 và rollback sau ghi chưa đủ | DB chặn chuyển commerce khỏi Fashion | Kiểm lại sau khi gỡ phụ thuộc |
| T37 | Bảo toàn marketing, opt-out, lịch và CSV. Cấm phát thật | T29 | IN PROGRESS | IN PROGRESS | NOT TESTED | T29 và phần còn thiếu | RF, nguồn vẫn giữ toàn bộ consent, CSV và lịch | Cần đối chiếu lại sau khi nối giao dịch |
| T38 | Hợp đồng chat, SSE, usage, quota, phê duyệt, TTL và audit fixture | T36 | IN PROGRESS | IN PROGRESS | NOT TESTED | T36 và phần còn thiếu | R, H hai hợp đồng chat riêng | T36, chưa có SSE chuyển tiếp |
| T39 | Sales tra SKU, phối đồ, giá và giỏ đúng shop | T38 | IN PROGRESS | IN PROGRESS | NOT TESTED | T38 và phần còn thiếu | R SHOPPING đọc giá, RF chat giỏ | Cần thẻ và phối đồ trong cùng phiên F |
| T40 | Customer Service kiểm chủ đơn, chuyển người và ngừng bot | T38 | IN PROGRESS | IN PROGRESS | NOT TESTED | T38 và phần còn thiếu | R SUPPORT tra đơn và yêu cầu người | Cần nhận cuộc và dừng bot xuyên hệ |
| T41 | Product tạo nháp và kiểm version trước khi duyệt | T38 | IN PROGRESS | IN PROGRESS | NOT TESTED | T38 và phần còn thiếu | R PRODUCT chờ phê duyệt | Cần đồng bộ bản nháp và version |
| T42 | Marketing dùng nội dung đã duyệt với Facebook Mock | T37, T38 | IN PROGRESS | IN PROGRESS | NOT TESTED | T37, T38 và phần còn thiếu | R MARKETING kiểm entitlement và chờ duyệt | Cần lịch chiến dịch F, không gửi thật |
| T43 | Operations đọc đúng số tồn và báo bất thường | T38 | IN PROGRESS | IN PROGRESS | NOT TESTED | T38 và phần còn thiếu | R OPERATIONS kiểm tồn | Cần cảnh báo theo sự kiện F |
| T44 | Supplier Assistant so chứng từ nhập và đề nghị mua | T38 | IN PROGRESS | IN PROGRESS | NOT TESTED | T38 và phần còn thiếu | R SUPPLIER tra phiếu nhập | Cần đề xuất liên kết nhà cung cấp |
| T45 | Analytics phân tích kỳ có đủ dữ kiện và cảnh báo thiếu vốn | T38 | IN PROGRESS | IN PROGRESS | NOT TESTED | T38 và phần còn thiếu | R ANALYTICS chạy báo cáo | Chờ kiểm dữ kiện thiếu vốn và đối chiếu kỳ |
| T46 | Owner Assistant khóa theo role, trình việc cần duyệt | T38 | IN PROGRESS | IN PROGRESS | NOT TESTED | T38 và phần còn thiếu | R OWNER đọc hoạt động | Cần tổng hợp nhiệm vụ tại portal kết nối |
| T47 | Admin liệt kê site, trạng thái đồng bộ và xem chi tiết lỗi | T14, T25 | IN PROGRESS | IN PROGRESS | NOT TESTED | T14, T25 và phần còn thiếu | U, B site, trạng thái, quyền và nhật ký | Bổ sung chi tiết sự cố và lọc nhiều site |
| T48 | Owner quản lý thương hiệu, công bố và truy vết storefront | T29, T47 | IN PROGRESS | IN PROGRESS | NOT TESTED | T29, T47 và phần còn thiếu | U, B Owner sửa nội dung đã khóa | Chưa công bố mẫu mới |
| T49 | Staff Portal bám quyền từng bước và nguồn đơn | T36, T47 | IN PROGRESS | IN PROGRESS | NOT TESTED | T36, T47 và phần còn thiếu | U, B Staff xem danh mục, bị từ chối sửa | Chưa có xử lý đơn F |
| T50 | Bảng doanh thu, chi phí và lợi nhuận theo định nghĩa đã duyệt | T36, T45 | BLOCKED | BLOCKED | BLOCKED | T36, T45 và định nghĩa tài chính chưa duyệt | R chỉ báo cáo thử trong giao dịch | Kiểm lại sau khi gỡ phụ thuộc |
| T51 | Gói SaaS thử, quota, trạng thái dịch vụ và đối chiếu usage riêng | T38, T47 | IN PROGRESS | IN PROGRESS | NOT TESTED | T38, T47 và phần còn thiếu | R hạn mức, hai loại quyền gói thử | Cần hóa đơn Mock và đối chiếu quota tới trần |
| T52 | Rà audit, thông báo, accessibility và màn hình dừng kết nối | T48, T49, T50, T51 | IN PROGRESS | IN PROGRESS | NOT TESTED | T48, T49, T50, T51 và phần còn thiếu | U thông báo lỗi, xác nhận và nhật ký | Thiếu kiểm bàn phím, AT và bàn giao |
| T53 | Unit test quy đổi, trạng thái, hash và khóa | T16, T24 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | F và R kiểm hash, kiểu, trạng thái và epoch | Duy trì bộ kiểm khi mở thêm miền |
| T54 | Contract test API, SSE, upload, lỗi và phân trang | T29, T53 | IN PROGRESS | IN PROGRESS | NOT TESTED | T29, T53 và phần còn thiếu | B, F, H hợp đồng danh mục, lỗi và SSE gốc | Thiếu upload, download và SSE tích hợp |
| T55 | Migration test DM, chạy lặp, kiểm bản lưu và FK | T23, T53 | IN PROGRESS | IN PROGRESS | NOT TESTED | T23, T53 và phần còn thiếu | D, B0, R | Chưa khép DM22 với giao dịch |
| T56 | Integration test mua, COD, giao, trả, hoàn trên cụm riêng | T36, T54, T55 | BLOCKED | BLOCKED | BLOCKED | T36, T54 và T55 chưa đạt xuyên hệ | R mô phỏng dịch vụ nghiệp vụ trong Next | Kiểm lại sau khi gỡ phụ thuộc |
| T57 | Tenant isolation test shop thứ tư, worker và các route riêng tư | T52, T56 | IN PROGRESS | IN PROGRESS | NOT TESTED | T52, T56 và phần còn thiếu | B, R quyền API và external_ids | Cần cùng ID ở site khác, SSE, media và worker |
| T58 | Security test phòng vệ, thu hồi credential và tách realm | T57 | IN PROGRESS | IN PROGRESS | NOT TESTED | T57 và phần còn thiếu | Ch.41 kiểm chữ ký, nonce, scope và RLS | Cần đóng các SEC còn lại |
| T59 | Synchronization test mất kết nối, lặp, sai thứ tự, khôi phục queue | T56 | IN PROGRESS | IN PROGRESS | NOT TESTED | T56 và phần còn thiếu | F và B xử lý lặp, gap, epoch và lệnh chưa rõ | Cần crash worker giữa commit và ACK, khôi phục DEAD |
| T60 | Kiểm định tám Agent bằng fixture, quota, retention và bàn giao | T39, T40, T41, T42, T43, T44, T45, T46, T51 | IN PROGRESS | IN PROGRESS | NOT TESTED | T39, T40, T41, T42, T43, T44, T45, T46, T51 và phần còn thiếu | R cả tám workflow với hai cấu hình | Đã thử hết hạn, còn thiếu quota đồng thời và lỗi provider |
| T61 | E2E Chrome và Edge, UI di động, native theo điều kiện và accessibility | T58, T59, T60 | IN PROGRESS | IN PROGRESS | NOT TESTED | T58, T59, T60 và phần còn thiếu | RN, RF, B màn hình và viewport | Thiếu kiểm native, công nghệ hỗ trợ và keyboard toàn luồng |
| T62 | Regression test hai kho, ba shop mẫu, marketing, URL và báo cáo | T37, T61 | IN PROGRESS | IN PROGRESS | NOT TESTED | T37, T61 và phần còn thiếu | RN, RF xem kết quả ch.40 | Còn hồi quy sau khi hoàn tất M2–4 |
| T63 | Đo tải, độ trễ, queue và tiêu chí vận hành đã thống nhất | T62 | IN PROGRESS | IN PROGRESS | NOT TESTED | T62 và phần còn thiếu | H mẫu cục bộ và tài nguyên | Chờ tải đồng thời, queue và ngưỡng |
| T64 | Rollback test trước và sau ghi, chốt sai lệch và điều kiện dừng | T63 | IN PROGRESS | IN PROGRESS | NOT TESTED | T63 và phần còn thiếu | B, B0, R phục hồi nội dung và transaction | Cần delta đơn đã cam kết và kiểm mất ACK khi tách |
| T65 | Kiểm tra hồ sơ IT, xử lý lỗi và duyệt cho chạy thử riêng | T64 | IN PROGRESS | IN PROGRESS | NOT TESTED | T64 và phần còn thiếu | Ch.40–42 ghi mức bằng chứng | Chưa đủ điều kiện duyệt tổng thể |
| T66 | Chuẩn bị cách start/stop hai dự án thử, xác nhận chủ nền tảng tự khởi động | T65 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | L build, start, health và stop riêng | Chỉ dùng cho thử kỹ thuật |
| T67 | Xác nhận F hiện trong Admin và map đúng một tenant | T66 | IMPLEMENTED | PASS FIXTURE | NOT TESTED | Không có trong phép thử đã nêu | B, U hiển thị đúng nguồn và tenant | Kiểm lại cùng chủ nền tảng |
| T68 | Thử quản lý từ N và đối chiếu từng thay đổi trên F | T67 | IN PROGRESS | IN PROGRESS | NOT TESTED | T67 và phần còn thiếu | B đã so giá trị từ N trên F | Không mở quyền giá, kho hoặc nhận đơn |
| T69 | Chủ shop kiểm giao diện, URL, giỏ, đơn, trạng thái và chat | T68 | BLOCKED | BLOCKED | BLOCKED | Chờ chủ nền tảng trải nghiệm | Kịch bản ở ch.43 | Kiểm lại sau khi gỡ phụ thuộc |
| T70 | Hướng dẫn trải nghiệm, thu phản hồi, ghi yêu cầu chỉnh sửa | T69 | NOT STARTED | NOT TESTED | NOT TESTED | T69 và phần còn thiếu | Mẫu phản hồi ch.44 | Chưa có phản hồi để xử lý |
| T71 | Cập nhật báo cáo tích hợp và hồ sơ tổng hợp sau triển khai, dừng chờ ý kiến | T70 | IN PROGRESS | IN PROGRESS | NOT TESTED | T70 và phần còn thiếu | Ch.31–45 và hồ sơ tổng hợp | Cập nhật tiếp khi T69–70 có kết quả |

<a id="lab34"></a>

## Chương 34. Môi trường tích hợp cô lập

L dùng hai bản sao riêng tại next và fashion. Node chỉ nhận danh sách biến môi trường hệ thống cần thiết, tắt telemetry, DNS ứng dụng, AI egress, xuất bản và gửi tin. Không nạp .env, không cấu hình khóa nhà cung cấp. Đây là cách ly ở cấp cấu hình ứng dụng và loopback, chưa chứng minh bằng tường lửa hệ điều hành. Đối chiếu SHA-256 các tệp thuộc danh sách build trước khi khởi động. Cổng đã có tiến trình sẽ khiến lệnh start dừng. Không tự chiếm cổng.

| Thành phần | Địa chỉ và dữ liệu riêng |
|---|---|
| N Web | 127.0.0.1 cổng 3800. Host admin-lab.localhost hoặc shop-lab.localhost. Cache tại bản sao. |
| N API, worker | 4380, worker Mock riêng không mở thêm listener. Khóa máy ngẫu nhiên trong bộ nhớ, đổi mỗi lần start. |
| PostgreSQL | 55480, next/.atelier/bridge/pgdata, role ứng dụng atelier_app trong cụm mới, tách migrator. |
| F | fashion-lab.localhost cổng 3801. fashion/work/bridge/shop.sqlite và uploads cùng thư mục. SPA dùng dist của bản sao. |
| Đối chứng | 3802 chỉ lúc đo H. Không dùng Vite hoặc proxy TLS cho luồng chính. |
| Diễn tập tách | withdraw/.atelier/integration-lab, bản sao riêng của fixture gồm dữ liệu thử và cấu hình lab riêng tư. Chạy luân phiên, không dùng làm backup phân phối. |

Thứ tự là kiểm đường dẫn và cổng, tạo DB, nạp fixture, API, worker, Web, Express, kiểm health. Lệnh stop báo hiệu đúng phiên, ngừng Web và API, cho worker thời gian dừng, đóng Express rồi PG. Watermark chốt theo từng ACK. Không bảo đảm mọi tác vụ đang mở đã xong khi dừng cưỡng bức. Chờ số lệnh chờ và chưa rõ về 0 hoặc đối soát trước. Không xóa dữ liệu khi stop.

<a id="lab35"></a>

## Chương 35. Database và Data Migration

022 thêm external_sites, site_links, integration_scopes, external_ids, integration_runs, integration_inbox, integration_deliveries. 023 thêm integration_batches, integration_items. Tổng 107 bảng và 90 FORCE RLS ở lab. Giữ 021 ở hệ thống thông thường. Tất cả bảng mới dùng tenant_id và policy current_tenant(). Khóa ghép site có tenant, UNIQUE trên host và prefix, cặp driver và nguồn, mỗi tenant một site trong phiên bản này. Khóa ngoài sai trả 23503, ghi sai tenant bị chặn 42501. SQLite fixture bổ sung lab_writer, lab_received, lab_revocation và trigger chặn cập nhật trái quyền.

R đọc 470 dòng của 67 bảng chương 15 và kiểm tên đích cho các quy tắc có đích xác định. Các mã A, E, U, X được loại khỏi phép tra cột tự động, giữ nguyên ý nghĩa tại chương 15. Phép kiểm không xác nhận giá trị thực hoặc chuyển được 470 trường. Mỗi site dùng 36 ID dành riêng cho sản phẩm, biến thể và tài sản theo loại. Khóa ảnh là hash nội dung. Không gán ID này cho tài khoản hay đơn. Bộ kiểm từ chối ID trùng hoặc sai định dạng, số tồn âm, URL riêng, SKU trống, giá lẻ, trường bí mật, màu ảnh sai, sai nguồn và variant dùng lại ID.

D khóa theo lô, nhận snapshot READ_ONLY không đổi, so vùng chờ từng đối tượng gồm giá, tồn và ảnh. Chạy dry rồi interrupt, stage, stage, undo. Tiến độ 0→1, 1→6, 6→6, sau đó ROLLED_BACK. Lô hoàn tác giữ dấu vết, không tự kích hoạt lại. Không tạo đơn, phát webhook hay gọi dịch vụ từ bộ nhập. Trở về bản trước khi có nghiệp vụ mới cần đối soát riêng. Chưa có công cụ reverse delta cho đơn đã cam kết.

<a id="lab36"></a>

## Chương 36. API Adapter và đồng bộ

Gateway N dùng /v1/integration phía Nest và /api/integration qua Web. Client không truyền tenant. Controller chỉ đăng ký trong cấu hình lab và driver kiểm mode, egress, cổng, hostname, DB cùng slug. Trình duyệt không nhận khóa máy.

| Route tương đối | Quyền và hợp đồng |
|---|---|
| GET admin | Platform Admin xem phiên, snapshot, scope, queue, audit và preview còn hạn |
| POST preview | Platform Admin gửi đúng source, host, prefix và driver v1. Trả ID và hash bản đọc |
| POST approve | Quản trị viên khác gửi id và digest. Đọc lại, kiểm hạn, khóa advisory và liên kết idempotent |
| POST control | Admin gửi action, epoch và digest. sync, lock, release, pause, resume, recover, revoke, detach theo trạng thái |
| GET shop | Owner và Staff đúng shop xem trạng thái. Khi tạm dừng hoặc đã tách chỉ trả trạng thái |
| POST brand | Owner gửi brand, epoch, digest trong ACTIVE |
| POST content | Owner gửi product, name, category, description, tùy chọn sku, alt cùng epoch và digest. Từ chối giá, tồn hoặc trường lạ |

F nhận POST /internal/fashion-v1 chỉ từ đích cố định 127.0.0.1:3801, không cho Origin trình duyệt. Ký HMAC-SHA256 trên method, path, thời gian, nonce và thân thô. Chênh thời gian tối đa 30 giây, nhớ nonce 61 giây trong tiến trình, ký cả phản hồi. Giới hạn đầu vào 16 KB. Đích cố định, không theo redirect. Các lệnh snapshot, receipt, deliver và revoke đều dùng kết nối này.

LOCK và RELEASE tăng epoch, đóng băng quyền nội dung đến khi xác minh ACK và snapshot. EDIT và BRAND giữ epoch. Chỉ một lệnh chưa ACK. SQLite ghi thay đổi, seq và biên nhận trong cùng transaction. Bản lặp cùng hash trả seq cũ. Sai hash, gap hoặc sai epoch không được áp dụng. Worker kiểm lại trường đã thay đổi rồi chốt inbox và watermark. Lỗi kết nối lùi theo cấp số nhân có jitter, tối đa năm lần cho lệnh nội dung idempotent rồi UNKNOWN. Admin phải tra receipt trước khi khôi phục cùng event. Sai phiên hoặc thứ tự giữ khóa. DEAD cần điều tra, không có nút bỏ qua. Không có lệnh thanh toán trong hàng đợi này. Đồng bộ từ F dùng snapshot chủ động, chưa có webhook đẩy liên tục.

<a id="lab37"></a>

## Chương 37. Existing Website Onboarding

Lựa chọn “Tạo website mới” tiếp tục theo quy trình cung cấp cũ. “Tiếp nhận website đã tồn tại” là luồng riêng. ON01–18 là các bước kiểm soát, giao diện gộp bước, không yêu cầu nhập 18 màn hình. Phạm vi này chỉ nhận một hồ sơ thử có sẵn.

| ID | Mục tiêu | Hiện thực và giới hạn |
|---|---|---|
| ON01 | Khai báo website | Chọn fixture cố định trên WebsiteCenter |
| ON02 | Xác minh quyền | Chữ ký hai chiều xác nhận tiến trình, chưa chứng minh chủ shop thật |
| ON03 | Xác nhận hostname | Đúng host và prefix /, kiểm unique |
| ON04 | Loại website | Chỉ kiểu Fashion v1 |
| ON05 | Phương thức kết nối | Loopback server với server |
| ON06 | Kiểm API | Snapshot có xác minh, timeout 2,8 giây |
| ON07 | Khảo sát | Schema cố định cho sản phẩm công khai, chưa tự khám phá |
| ON08 | Phạm vi | Chỉ đọc trước, hiển thị giới hạn quyền |
| ON09 | Ánh xạ | Xem trước ID, lưu map khi duyệt |
| ON10 | Tương thích | Zod strict, số lượng, màu, ảnh và SKU |
| ON11 | Dry-run | Đọc thử và kiểm hợp đồng, staging chi tiết chạy riêng sau liên kết |
| ON12 | Xem trước | Xem ảnh, nhãn, giá tham khảo và SHA-256 |
| ON13 | Phê duyệt | Hai tài khoản quản trị, cùng digest, tối đa 15 phút, đọc lại cấu hình v1 và nội dung |
| ON14 | Tạo hoặc liên kết tenant | Liên kết tenant thứ tư đã tạo trước |
| ON15 | Kết nối | Một site READ_ONLY, cấm thêm site thứ hai |
| ON16 | Kiểm đồng bộ | Đối chiếu lại qua sync, kiểm watermark |
| ON17 | Giám sát | Màn hình hàng đợi, độ trễ, audit và quyền |
| ON18 | Bàn giao | Hướng dẫn chương 43, chờ xác nhận của chủ nền tảng |

<a id="lab38"></a>

## Chương 38. Tích hợp tám AI Agent

Kiểm R dùng dữ liệu từ snapshot của F làm đầu vào các service hiện hữu trong N. Không đưa khóa hay dữ liệu người dùng vào prompt. Cả hai thử nghiệm dùng atelier_app cho nghiệp vụ, cùng một giao dịch có tenant binding. Kịch bản Professional tạm đổi phiên bản gói TRIAL ở bước chuẩn bị bằng role tạo fixture rồi hạ về atelier_app. ROLLBACK hủy toàn bộ sau mỗi lần. Kịch bản Business sau đó xác nhận Marketing vẫn bị chặn. Không thay gói shop bàn giao.

| Vai trò | Công cụ đã thử | Workflow Professional | Giới hạn |
|---|---|---|---|
| Sales | catalog.price | COMPLETED | Chưa chuyển thẻ và giỏ từ chat F |
| CSKH | order.status | COMPLETED | Đơn giả lập của buyer N |
| Product | product.draft | WAITING_APPROVAL | Không tự đăng |
| Marketing | product.draft | WAITING_APPROVAL | Business trả FORBIDDEN, không gửi |
| Operations | stock.sku | COMPLETED | Một SKU trong giao dịch |
| Supplier Assistant | purchases.read | COMPLETED | Phiếu thử |
| Analytics | finance.report | COMPLETED | Chưa phê duyệt chính sách tài chính |
| Owner Assistant | owner.activity | COMPLETED | Tác vụ nội bộ |

Kiểm profile và công cụ tách khỏi lượt chạy workflow. Dùng enqueueRun, claimAutomation, workClaimed qua lớp truy cập ràng buộc cùng transaction. Khi khách yêu cầu người, WAITING chuyển HUMAN do Owner tiếp quản. Nhận lần hai bị từ chối, tin tiếp theo không tạo run. Kiểm ngày hết hạn 30 ngày, mô phỏng quá hạn, gọi retentionTick và xác nhận không còn hội thoại và tin nhắn đó. Chưa chứng minh xóa mọi bản sao ở các hệ thống khác. Sổ usage của R ghi Professional 235 đơn vị, Business 175, chi phí ước tính 0, tổng bằng các dòng usage, không giữ dư, từ chối thêm một đơn vị khi trần bằng số đã dùng. Chưa đo tranh chấp quota từ hai client. Chưa chuyển chat F sang N.

<a id="lab39"></a>

## Chương 39. Giao diện quản lý

Admin xem đúng một site, nguồn, host, prefix, driver, site ID, tenant, quyền, trạng thái, thời điểm đọc, pending, failed, UNKNOWN, lag và nhật ký. Owner chỉ có thể sửa khi ACTIVE và không còn lệnh mở. Staff xem danh mục, khách không được xem API quản trị. Web dùng panel riêng cho shop-lab, không mở portal bán hàng Next cho shop này. Ba shop mẫu giữ portal gốc.

F vẫn hiển thị React SPA từ API cùng origin. Đã đổi rồi hoàn nguyên shopName, tên, mô tả, SKU mẫu và alt ảnh bìa. Trường nhóm được gửi trong DTO, chưa chứng minh đổi giữa tất cả nhóm. Ảnh gốc, vị trí trong album, biến thể, công bố, giá, kho và đơn vẫn do F nắm. Khi đang khóa, thao tác quản lý gộp nhiều trường trên F có thể bị chặn cả biểu mẫu. Chỉ sửa ở đúng hệ thống đang nắm quyền. Kiểm giao diện tại 375, 768, 1024 và 1440 px qua ảnh cục bộ, chưa có phê duyệt so ảnh thủ công.

<a id="lab40"></a>

## Chương 40. Kết quả IT01–IT32

**Cách đọc hồ sơ kiểm thử**. Mỗi dòng dùng điều kiện và phiên bản chung dưới đây cộng với mã lệnh và bằng chứng ở chương 33. Mục tiêu, thao tác và kỳ vọng lấy nguyên từ chương 27. IN PROGRESS có kiểm một phần, BLOCKED thiếu điều kiện thực thi xuyên hệ, PASS FIXTURE chỉ đạt ở cấu hình nêu tại dòng. Mọi ca vẫn chờ nghiệm thu thật. Lỗi và hồi quy của từng mã lệnh ở bảng dưới và chương 45, không có kết quả tự đánh giá của chủ shop.

- Mã giao F 2d2ad18, N cd26e0a gồm mã 5720df5. Driver fashion-v1, mapping 1. Manifest build cuối decd890ae4d6598fff090e6d2fd7fa073904a34a04ea2e6bda6202373c6ec016. Windows, Node 24, local loopback, không cấu hình nhà cung cấp thật. Bản kiểm cũ và bản mới phân biệt bằng build trong JSON. Không gán toàn bộ các suite cũ cho commit mới.
- B cuối trên Edge ở checks-1797245331691/checks.json. SHA-256 JSON danh mục trước B là 63c3425d10c26ab44e03043d4cd468622a68f68900c24faf042eddf75529ffe4. Sau thử có tăng revision, digest bản staging d801717247436e724e639ca2f1f264a8d478a667d70753f7b986480cdd5182db. R và D dùng digest f89139a566f1f0de0fd3e924bde8f81c39930dd35acfe78c6c9d8fa002e86d8a. Mỗi lần tạo mới dùng UUID riêng. Tệp JSON tổng hợp giữ mã băm từng phiên và đường dẫn. Các bộ cũ tạo dữ liệu riêng, không có cùng một fixture hash.
- RN thực hiện npm.cmd run test:core trong bản sao N đạt 227/227 tại regression-next.log. npm.cmd run test:e2e đạt 35/35 Edge tại regression-edge.log. node --test tests/ops/preflight.test.mjs đạt 2/2 tại preflight4.log. Hai suite đầy đủ chạy trước lần bổ sung tra biên nhận, B kiểm lại luồng chịu tác động sau đó.
- RF chạy node --test tests/*.test.mjs trong bản sao F đạt 166/166 tại fashion-166.log sau sửa bootstrap. node node_modules/@playwright/test/cli.js test --output=work/test-results-4 đạt 79/79 Chrome tại regression-final-chrome.log sau sửa fixture phân trang. Phiên Chrome này đã mở server trước sửa bootstrap. Bản Chrome tích hợp sau sửa có kiểm tách độc lập.
- A chạy node tests/integration/bridge.mjs khi chưa có site. B chạy node tests/integration/bridge.mjs content recovery ở READ_ONLY. Biến thể Chrome thêm withdraw, có bảo vệ thư mục, chỉ dùng trên bản sao tách. R chạy node tests/integration/rehearsal.mjs professional rồi bỏ đối số để kiểm Business. D chạy lệnh chương 43. H chạy node tests/integration/measure.mjs. B0 chạy node scripts/integration/baseline.mjs từ bản sao N khi cụm chính đã dừng.

Kết quả 3 PASS FIXTURE, 23 IN PROGRESS và 6 BLOCKED. Chưa có nghiệm thu tổng hợp.

| ID | Mục tiêu | Thao tác yêu cầu | Kỳ vọng | Bằng chứng | Đã quan sát | Giới hạn | Kết quả |
|---|---|---|---|---|---|---|---|
| IT01 | Onboarding | Admin tiếp nhận một slug, lặp lại cùng request và thử host trùng | Một liên kết, không tạo shop lần hai, host trùng bị chặn | A | Sai nguồn, host, prefix, driver, digest và tự duyệt bị từ chối. Duyệt lặp cùng site, preview khi trùng bị chặn | Chỉ shop mẫu prefix gốc, chưa có slug thật | PASS FIXTURE |
| IT02 | Thương hiệu | So ảnh 375 và 1440 px cùng mẫu trước và sau | Tên, màu, gallery, URL, back và focus giữ đúng, mọi sai khác có duyệt | B0+B | Có ảnh trước và sau, tên và nội dung đã trả lại | Chưa duyệt khác biệt và kiểm focus từng trạng thái | IN PROGRESS |
| IT03 | Danh sách site | Lọc website ngoài, mở chi tiết, pause và xem lại | Đúng tenant, hostname, nguồn ghi và trạng thái | B | Admin xem đúng site, pause ẩn snapshot phía shop, resume khôi phục | Chưa có bộ lọc nhiều site | IN PROGRESS |
| IT04 | Owner | Owner A sửa nội dung A và thử xem B | Chỉ A thay đổi, B giữ nguyên | B | Owner sửa đúng mẫu, owner demo nhận 404 và băm dữ liệu demo không đổi | Chỉ nhóm trường được chuyển | PASS FIXTURE |
| IT05 | Staff | Dùng tài khoản kho, support, người bị thu hồi | Chỉ hành động đã cấp, không lộ báo cáo, quyền cũ hết hiệu lực | B | Staff xem được và sửa bị 403 | Thiếu phân tách kho, hỗ trợ và thu hồi phiên | IN PROGRESS |
| IT06 | Sản phẩm | Tạo mẫu, SKU, ảnh, duyệt và công bố ở N | F chỉ thấy mẫu đã duyệt, đúng ảnh màu và mã biến thể | B | SKU cũ cập nhật và khôi phục, trùng bị 409 | Chưa tạo mẫu, duyệt và công bố | IN PROGRESS |
| IT07 | Giá và tồn | Thay giá và số khả dụng khi F đang mở giỏ | F cập nhật revision, quote cũ phải xác nhận lại | B | Chặn trường giá 400, xác nhận tồn và giá không đổi | Quyền giao dịch thuộc F | BLOCKED |
| IT08 | Tài khoản | Đăng ký hợp lệ, thử trùng, kích hoạt và dùng lại mã | Đúng shop, không gộp ngầm, mã một lần, phiên bị thu hồi hết hiệu lực | RF | Đăng ký và phiên gốc chạy độc lập | Chưa triển khai liên kết danh tính | BLOCKED |
| IT09 | Giỏ | Guest thêm, đổi cỡ, đăng nhập, đồng thời mở chat | Không mất dòng, không gộp ngầm, tách giỏ chat | RF | Giỏ cũ và chat chạy trong suite gốc | Chưa kiểm chuyển giỏ xuyên hệ | IN PROGRESS |
| IT10 | Đặt hàng | Thử buyer và guest, đổi phí, quá hạn, 40/41/50 dòng | Đúng quote và tiền, từ chối rõ khi chưa hỗ trợ, không cắt dòng | R | Buyer Next với một dòng và COD | Thiếu guest và ranh giới số dòng | BLOCKED |
| IT11 | Đúng một lần | Bấm đôi, gửi đồng thời cùng khóa và thay payload | Một đơn, một tập hold, cùng kết quả hoặc 409 khi thay nội dung | R | Phát lại cùng key, recover đúng ID | Chưa bấm đồng thời qua cầu nối | IN PROGRESS |
| IT12 | Tồn kho | Hai khách tranh SKU cuối, hủy, hết hold, giao thất bại và nhận lại | Không âm, không giải phóng hoặc nhập lại hai lần | R | Giữ 1, hủy nhả 1, nhập lại sau trả | Thiếu tranh SKU cuối và hết hạn | IN PROGRESS |
| IT13 | Staff xử lý | Thử bước sai rồi xác nhận, chuẩn bị và đóng gói | Sai bước bị chặn, lịch sử có actor và trình tự | R | Chuỗi trạng thái nội bộ do Owner thực hiện | Chưa chuyển luồng Staff | BLOCKED |
| IT14 | Khách theo dõi | Chuyển giao, giao thành công hoặc thất bại, làm mới MyOrders | Chỉ đúng khách thấy tracking và tình trạng mới | RF+R | Theo dõi ở từng hệ thống riêng | Chưa đẩy trạng thái về MyOrders | BLOCKED |
| IT15 | Đổi trả và hoàn | Yêu cầu một phần, nhận hàng lỗi, hoàn lặp và vượt mức | Không vượt lượng bán hoặc tiền thu, hàng lỗi không tự nhập | R | Chặn vượt tiền, hai lệnh hoàn cùng khóa có một chứng từ | Chưa đủ hàng lỗi và hoàn từng phần | IN PROGRESS |
| IT16 | AI tư vấn | Hỏi mẫu trùng tên hai shop, màu hết, giá mới và phối đồ | Thẻ và câu trả lời chỉ từ F, có nguồn, không gọi live | R | SHOPPING chạy Mock và kiểm giá | Thiếu thẻ trong SPA và mẫu trùng tên | IN PROGRESS |
| IT17 | AI bàn giao | Khách yêu cầu người, staff nhận rồi chat tiếp | Một người nhận, bot ngừng, giữ đúng context | R+H | HUMAN một người, bot không chạy tiếp, F có SSE riêng | Chưa chuyển ngữ cảnh giữa hai hệ thống | IN PROGRESS |
| IT18 | Doanh thu | So đơn hoàn, chênh COD, đơn thiếu giá vốn và ngày giáp kỳ | Khớp quy tắc được duyệt, thiếu dữ kiện có cảnh báo | R | Có báo cáo nội bộ cho fixture | Chưa có chính sách kỳ và dữ liệu giáp kỳ | BLOCKED |
| IT19 | Quota và dịch vụ | Gần hết quota, hai run, thay entitlement Mock | Không vượt trần, không phát sinh phí, Admin thấy đúng tenant | R | Chặn quota, kiểm đúng entitlement, 0 chi phí | Chưa kiểm 2 run tranh trần và giao diện theo kỳ | IN PROGRESS |
| IT20 | Cách ly | Hai tenant cùng external ID, kiểm API, ảnh, worker, SSE và giao dịch thiếu bind | Không đọc hoặc ghi chéo, không lộ metadata | B+R | Cách ly 3 demo, mất bind không thấy ID, chặn FK và sai tenant | Thiếu hai site trùng ID, SSE và media riêng tư | IN PROGRESS |
| IT21 | Đứt kết nối | Ngắt sau commit trước ACK, khởi động lại consumer | Tra được cùng đơn, không mất hoặc gửi lại tiền, gap được bù | B+F | Khôi phục UNKNOWN trước commit và replay sau mở lại SQLite | Chưa ngắt cứng giữa commit và ACK của đơn | IN PROGRESS |
| IT22 | Khôi phục | Thử tách trước và sau ghi mới, restore bản lưu và delta | F độc lập, thu hồi client, tiền và kho khớp, giữ mọi giao dịch mới | B0+B | Restore độc lập, trả nội dung, thu hồi và detach bản sao | Thiếu delta sau đơn đã ghi | IN PROGRESS |
| IT23 | Hồi quy F | Chạy node:test, Chrome, PWA, CSV, nhãn, consent và native trên bản sao | Luồng cũ cần giữ qua kiểm thử, mục chưa chạy ghi riêng | RF | 166 Node, 79 Chrome, kiểm PWA, marketing và nghiệp vụ cũ | Thiếu native | IN PROGRESS |
| IT24 | Ba shop demo N | Dùng bản sao bep, nep, moc, so trước và sau tiếp nhận shop thứ tư | Host, owner, giá, kho, dữ liệu, quota từng shop giữ nguyên | B0+B | Ba demo đúng số sản phẩm và đơn, hash host, owner, giá, tồn, ai_limit giữ nguyên qua thao tác | Giới hạn trên fixture, chưa so mọi sổ usage | PASS FIXTURE |
| IT25 | Hợp đồng | Kiểm 152 dòng A, 204 FN theo phạm vi, mã lỗi, trang cuối, sort và SSE | Mỗi tuyến có kết quả hoặc lý do loại, trang không trùng hoặc thiếu | A+B+H | Kiểm lỗi, snapshot, bộ lọc, hai trang và SSE gốc | Chưa phân loại kết quả chạy từng tuyến ngoài phạm vi | IN PROGRESS |
| IT26 | Di chuyển | Chạy hai lần và ngắt giữa lô có SKU trùng, FK thiếu, ảnh hỏng | Cách ly đúng, không nhân bản, tổng kiểm khớp | D+R | Ngắt, tiếp tục, replay và phát hiện dữ liệu sai trong kiểm DTO/FK | Chưa cách ly lô hỗn hợp ở mức bản ghi | IN PROGRESS |
| IT27 | Đồng bộ | Đảo thứ tự, lặp event, cùng version khác hash, dừng worker | Không ghi đè mới hơn, không vòng lặp, có dead letter và khôi phục | F+B | Chặn gap, xung đột hash, epoch và lặp | Chưa kiểm crash worker và kích hoạt lại dead-letter | IN PROGRESS |
| IT28 | Tiền | Sự kiện COD trùng, sai số, callback fixture muộn, UNKNOWN | Không ghi thu lặp, không cấn trừ SaaS, tra chứng từ trước đóng | R | Đối soát COD hai lần trong transaction | Thiếu callback muộn và UNKNOWN tiền | IN PROGRESS |
| IT29 | Bảo mật | Kiểm cookie, CSRF, scope máy, chữ ký, nonce, hết hạn và thu hồi trên fixture | Từ chối sai phạm vi, nhật ký không có bí mật | F+A+B | Chữ ký, hết hạn, nonce, sai quyền, thu hồi | Chưa kiểm TLS và tất cả biến thể CSRF | IN PROGRESS |
| IT30 | Hiệu năng | So baseline độc lập và qua adapter cùng bộ mẫu, tải và cấu hình | Ghi độ trễ p50/p95/p99, lỗi, queue, bộ nhớ, SSE. Ngưỡng cần duyệt trước nghiệm thu | H | Đã đo hai tiến trình F và SSE, xem ch.42 | Chưa có phân vị lag và ngưỡng | IN PROGRESS |
| IT31 | Tám Agent | Kiểm từng vai trò và công cụ, lỗi provider, quá quota, hết 30 ngày | Đúng grant, không tự duyệt, dọn đủ bản sao, không paid fallback | R | 8 workflow Mock, chi phí, trần và dọn hội thoại | Thiếu lỗi provider và toàn chuỗi AI F | IN PROGRESS |
| IT32 | Accessibility | Dùng bàn phím, đọc màn hình, zoom, focus modal và báo lỗi | Đi hết mua, xác nhận, bàn giao và dừng bằng bàn phím, không mất focus | RF+RN+B | Bộ cũ kiểm bàn phím, tương phản, viewport. Panel mới có ảnh | Chưa kiểm trình đọc màn hình và zoom toàn hành trình | IN PROGRESS |

<a id="lab41"></a>

## Chương 41. Kết quả DM01–DM22 và SEC01–SEC15

DM có 10 PASS FIXTURE, 9 IN PROGRESS, 3 BLOCKED. SEC có 3 PASS FIXTURE, 9 IN PROGRESS, 1 BLOCKED, 2 NOT TESTED. Chỉ kiểm phòng vệ trong cụm mẫu. Các yêu cầu của từng dòng vẫn được giữ nguyên để lần kiểm sau thấy rõ phần chưa đóng.

| ID | Mục tiêu | Tiêu chí gốc | Bằng chứng | Quan sát và phần thiếu | Trạng thái |
|---|---|---|---|---|---|
| DM01 | Kiểm kê | Mỗi DB, shop, tệp, bản ghi và luồng đang mở có chủ | B0 | Kiểm kê mẫu F và ba demo N. Chưa kiểm chứng từ đang mở | IN PROGRESS |
| DM02 | Sao lưu | Khôi phục được SQLite nhất quán cùng WAL liên quan, media, registry, N và cấu hình tách bí mật | B0 | SQLite, ảnh và PG trước liên kết phục hồi được. Khóa PG riêng | PASS FIXTURE |
| DM03 | Đối chiếu cấu trúc | Xác nhận version thực tế từng DB, hash DDL, mã, hợp đồng và migration áp dụng | B0+R+L | 470 cột, 021 và hai DDL lab kiểm checksum, 107 bảng | PASS FIXTURE |
| DM04 | Mapping | Chốt từng trường theo ch.15, ghi rõ trường cấm | R | 470 dòng phân loại ch.15. Đối chiếu cấu trúc, chưa duyệt chuyển thực | PASS FIXTURE |
| DM05 | Validation | Kiểm JSON, kiểu, số âm, bắt buộc, enum và giới hạn | R | 10 mẫu sai bị chặn. Chưa bao phủ toàn bộ JSON cũ | IN PROGRESS |
| DM06 | Chuẩn hóa | Tên, case, Unicode, TZ, tiền và đơn vị theo quy tắc đã duyệt | G | Chỉ VND nguyên và enum fixture. Thiếu quy ước TZ nghiệp vụ | BLOCKED |
| DM07 | Trùng | Cách ly email, slug, ảnh, SKU, số chứng từ và khóa lệnh trùng | R+B | Chặn SKU và ID trùng. Chưa nhập email, số chứng từ | IN PROGRESS |
| DM08 | Map ID | Dành ID bền, duy nhất theo nguồn, kiểm ánh xạ ngược | D+R | 36 cặp ID ổn định, tìm ngược target khi so từng item | PASS FIXTURE |
| DM09 | Map tenant | Chỉ một shop vào tenant cô lập, không lấy tenant từ payload | A+B | Tenant cố định và từ chối demo | PASS FIXTURE |
| DM10 | Map SKU | Map category, mẫu, variant, size và màu, giữ variant cũ trong snapshot | B+D | 6 mẫu, 18 biến thể, giữ size, màu và ID | PASS FIXTURE |
| DM11 | Tài khoản | Map subject khi xác minh. Loại hash, phiên và quyền nền tảng | G | Không có dữ liệu xác minh, loại trường bí mật | BLOCKED |
| DM12 | Đơn | Map dòng, giao, trả, thu và hoàn theo đơn gốc. Đơn lịch sử chỉ đối chiếu | R | Chỉ sinh đơn mới tạm trong Next. Không phát lại lịch sử | BLOCKED |
| DM13 | Ảnh | Hash gốc, tập dẫn xuất, quyền, alt, URL cũ và tình trạng tệp thiếu | G+B | So byte ảnh demo, alt và thumbnail, chưa thử mất tệp | IN PROGRESS |
| DM14 | Nhập thử | Nạp theo thứ tự dưới, transaction từng lô, lưu reject có lý do và số đếm | D | Theo từng sản phẩm và tiến độ, có đường reject | PASS FIXTURE |
| DM15 | Số lượng | Nguồn = nhận + loại theo chính sách + cách ly. Quan hệ 1:n so thêm số phần tử | D | 6 nhận, 0 loại và 0 cách ly trong lô hợp lệ. 18 biến thể | PASS FIXTURE |
| DM16 | Tiền | Tổng từng đơn và từng kỳ, tách phí, COD đã thu và đã về, hoàn, COGS, SaaS | R | COD, phí và hoàn một mẫu. Chưa đối soát theo kỳ | IN PROGRESS |
| DM17 | Kho | Tồn đầu + biến động = tồn cuối. Khả dụng = vật lý − giữ, so từng SKU | D+R | So snapshot 18 biến thể, chỉ diễn tập biến động một SKU | IN PROGRESS |
| DM18 | Quan hệ | Không orphan hoặc FK sai tenant. So cả tham chiếu trong JSON và ảnh | R | Chặn FK và quan hệ màu sai. Chưa phủ chứng từ | IN PROGRESS |
| DM19 | RLS | Thử bằng role ứng dụng với bind và thiếu bind, không cấp bypass | R+B | Role ứng dụng có bind, thiếu bind và bind khác | PASS FIXTURE |
| DM20 | Chéo tenant | Cùng ID ngoài ở hai shop không đọc, ghi, tải ảnh hoặc nhận sự kiện chéo | B | Ba demo không thấy mapping. Chưa có site thứ hai cùng ID | IN PROGRESS |
| DM21 | Lặp | Chạy lại cùng batch rồi ngắt giữa lô. Không tăng dòng, số tiền, tồn hay phát sự kiện trùng | D | Lặp sau khi ngắt, không nhân bản, không ghi vào sổ bán hàng | PASS FIXTURE |
| DM22 | Rollback | Phục hồi bản sao, áp delta hợp lệ, so lại checksum, số dư, phiên và quyền | B0+B+D | Phục hồi, hoàn tác staging và nội dung. Thiếu delta sau giao dịch | IN PROGRESS |

| ID | Mục tiêu | Tiêu chí gốc | Bằng chứng | Quan sát và phần thiếu | Trạng thái |
|---|---|---|---|---|---|
| SEC01 | Định danh site | Đối chiếu host chuẩn, prefix, shop, phiên bản chứng minh và tenant đích. Sai một thành phần thì dừng | A | Host, prefix, source và driver cố định, proof phiên lab | PASS FIXTURE |
| SEC02 | Credential | Cấp client server riêng mỗi site và môi trường sau duyệt, chỉ scope cần thiết. Bí mật nằm ở kho bí mật, cấu hình chỉ giữ tham chiếu. Xoay có thời hạn giao nhau, audit theo key ID. Thu hồi ngay, hủy phiên máy và kiểm lệnh đang chờ | B+F | Khóa phiên mới, thu hồi bền. Chưa có overlap rotation và vault | IN PROGRESS |
| SEC03 | Tenant và RLS | Mọi giao dịch tenant bind qua db.ts, dùng role ứng dụng, áp FORCE cho bảng tenant mới. Kiểm các bảng global riêng. Không cấp truy cập DB cho F | R+DB | 9 bảng mới FORCE, role ứng dụng, chặn mất hoặc sai bind | PASS FIXTURE |
| SEC04 | RBAC và API | Kiểm lại grant, trạng thái shop, quyền trên ID, giới hạn đọc trường và điều kiện phê duyệt tại service | B | Kiểm admin, owner, staff, customer. Thiếu phiên bị thu hồi giữa lệnh | IN PROGRESS |
| SEC05 | Cookie và session | Giữ host-only, HttpOnly, Secure trên TLS, SameSite phù hợp, giới hạn thời gian, đổi khi nâng quyền. Path chỉ hỗ trợ định tuyến | L | HTTP loopback, chưa kiểm Secure trên TLS | NOT TESTED |
| SEC06 | CORS và CSRF | Dùng cùng origin, không wildcard có credential. So Origin, anti-CSRF và method cho thao tác ghi. Không chỉ dựa vào header client F | F+G | Cấm Origin tại cổng máy, trình duyệt qua cùng origin. Thiếu bộ CSRF liên tuyến | IN PROGRESS |
| SEC07 | XSS | Mã hóa theo ngữ cảnh, kiểm URL và nội dung HTML/Markdown trong chat, album, marketing. Chính sách tài nguyên phù hợp | U | Chưa kiểm toàn diện các ngữ cảnh kết xuất | NOT TESTED |
| SEC08 | SSRF | Danh sách host đích được phê duyệt, chặn redirect ngoài phạm vi, không nhận URL tùy ý từ giao diện. Local fixture chỉ cho đúng đích nội bộ thử | A+G | Đích cố định, không redirect, không lấy URL từ UI | PASS FIXTURE |
| SEC09 | Webhook và replay | Ký thân thô, method, path, thời điểm, nonce, site, audience và eventId. Xác thực trước phân tích, từ chối hết hạn và sai chữ ký. Lặp cùng sự kiện hợp lệ chỉ trả biên nhận cũ | F | Kiểm chữ ký, nonce, hết hạn và replay. Chưa có audience đa site hoặc webhook thật | IN PROGRESS |
| SEC10 | Giới hạn tải | Hạn mức theo site, actor và loại lệnh. Hạn chế kích thước, số stream, thời gian chờ và lượng tác vụ tồn | G+W | Giới hạn kích thước, timeout, một lệnh mở. Thiếu tải theo actor | IN PROGRESS |
| SEC11 | Dữ liệu cá nhân | Giảm thiểu trường, che log, tách bản sao, mã hóa truyền và lưu, hạn truy cập. Chưa xác định quyền xử lý thì không nhập | G+R | DTO whitelist và dữ liệu mẫu. Chưa đánh giá mã hóa lưu trữ, phân loại và xóa toàn bộ | IN PROGRESS |
| SEC12 | Media | Kiểm byte thật, kích thước sau giải mã, loại tệp, xóa metadata không cần thiết ở bản công khai, kiểm quyền phục vụ theo tenant | B+F | Giới hạn đường dẫn và WebP, kiểm hash. Chưa có kiểm metadata và kích thước sau giải mã | IN PROGRESS |
| SEC13 | Audit | Mã liên hệ, actor kỹ thuật, người duyệt, phiên bản, loại việc, kết quả và thời gian. Không ghi cookie, body hoặc dữ liệu nhận dạng | G+W | Audit preview, duyệt, điều khiển, ACK. Cần rà chuỗi đối chiếu từng event | IN PROGRESS |
| SEC14 | AI | Giới hạn công cụ, lọc tri thức theo audience và shop. Không đưa dữ liệu tenant khác, nội dung riêng hoặc credential vào prompt | R | Từ chối công cụ ngoài allowlist, tenant bound. Thiếu test rò giữa hai chat | IN PROGRESS |
| SEC15 | Chuỗi phụ thuộc | Xác minh lại các phát hiện B/13,32–33, rà lockfile và giấy phép trước đóng gói, ghi ngoại lệ có người chịu trách nhiệm | Ch.32 | Chưa có nguồn cảnh báo đã cập nhật ngoại tuyến và rà giấy phép. Không truy cập dịch vụ ngoài | BLOCKED |

<a id="lab42"></a>

## Chương 42. Hiệu năng và rollback

Đo H cuối ở perf-1797245356449.json trên cùng máy. Hai Express cùng mã, một bên độc lập với SQLite mới và một bên đăng ký ở READ_ONLY. So tên, giá, tồn trước khi đo, khởi động nóng 12 lượt mỗi bên, sau đó đo tuần tự. Mỗi phép SSE gồm tạo hội thoại và yêu cầu gặp người, kiểm sự kiện kết thúc của F. Không gọi Groq. Số mẫu SSE nhỏ, p95 và p99 trùng cực đại.

| Đường đọc | n | p50 ms | p95 ms | p99 ms | lượt/s | lỗi |
|---|---:|---:|---:|---:|---:|---:|
| Danh mục trực tiếp | 150 | 15,32 | 17,25 | 18,57 | 74,47 | 0 |
| Danh mục F đã liên kết | 150 | 15,32 | 17,33 | 18,74 | 74,70 | 0 |
| SSE trực tiếp | 5 | 31,56 | 56,99 | 56,99 | 30,91 | 0 |
| SSE F đã liên kết | 5 | 31,15 | 55,02 | 55,02 | 31,39 | 0 |

RAM working set cuối của F trực tiếp 82.718.720 byte và F liên kết 84.140.032 byte. CPU tích lũy tăng tương ứng 0,094 và 0,172 giây trong cửa sổ đo. Lượt trước perf-1797244976987.json có p95 danh mục 6,31 so với 19,09 ms. Dao động lớn giữa các lượt, chưa kết luận tương đương. Đây là chi phí đường đọc storefront khi có đăng ký, chưa đo tải đồng thời, phân vị qua adapter, CPU worker, backlog hay trễ đồng bộ dưới tải. Không đặt ngưỡng nghiệm thu.

**Phục hồi đã thực hiện**. B0 sao lưu SQLite theo thư viện F và phục hồi sang đích mới, so hash tệp WebP, mở lại F độc lập và kiểm catalog. PG trước tích hợp phục hồi 94 bảng trong phạm vi backup và 10 tài sản, kiểm 2/4/4 sản phẩm cùng mỗi shop 1 đơn ở bep/moc/nep. Không suy rộng thành phục hồi đủ 107 bảng. B đã xác minh ghi nội dung, sửa ngược, trả quyền, đối chiếu mọi trường trừ revision. Bản sao riêng sau đó pause, revoke và detach. N chặn lệnh cũ và F vẫn đọc đúng sản phẩm. R dùng rollback transaction cho giao dịch chưa commit. Chưa có diễn tập chuyển giao đơn đã commit, chưa có RPO, RTO hay reverse delta tiền và tồn. Vì vậy giữ M3 đóng.

<a id="lab43"></a>

## Chương 43. Hướng dẫn chạy thử

### Khởi động và dừng

Dùng PowerShell trên máy hiện tại, Node 24 và npm 11. Bản sao đã có dependency và đã build. Bắt đầu với start. Nếu thay mã hoặc khởi tạo lại bản sao riêng, khi đang dừng chạy `npm.cmd run integration:build` từ N. Launcher clone cục bộ nếu chưa có thư mục, khi thiếu node_modules dùng npm ci offline từ cache. Nếu cache thiếu, dừng để chuẩn bị gói cục bộ, không tự tải ngoài. Giữ cả hai repository đúng vị trí.

```powershell
Set-Location D:\Atelier-Next
npm.cmd run integration:start
```

Chờ LAB READY, giữ cửa sổ này. Trong PowerShell khác tại cùng thư mục, kiểm tra bằng `npm.cmd run integration:health`. Khi dùng xong chạy `npm.cmd run integration:stop` rồi chờ cửa sổ đầu xác nhận đã dừng. Nếu cần lưu log phiên, chuyển hướng stdout và stderr vào tệp mới riêng trong .atelier/integration-lab. Không chia sẻ file cấu hình hoặc log thô. Không dùng launcher trial để thử kết nối.

| Vai trò | Địa chỉ | Cách dùng |
|---|---|---|
| Khách F | http://fashion-lab.localhost:3801/shop | Xem ảnh, tìm mẫu, thử giỏ và chat F |
| Platform | http://admin-lab.localhost:3800/admin | Đăng nhập admin, chọn Website, tìm Atelier-Fashion |
| Duyệt độc lập | http://admin-lab.localhost:3800/admin | Dùng reviewer trong hồ sơ trình duyệt khác nếu chưa liên kết |
| Chủ shop | http://shop-lab.localhost:3800/owner | Đăng nhập owner, làm mới panel sau khi quyền đổi |
| Nhân viên | http://shop-lab.localhost:3800/staff | Đăng nhập staff trong hồ sơ khác, kiểm chỉ đọc |

Mở tệp riêng `.atelier\integration-lab\next\.atelier\bridge\lab-accounts.json` bằng trình soạn thảo cục bộ, chọn mục tương ứng để lấy thông tin đăng nhập. Không dán vào chat, ảnh hoặc Git. fashion dành cho trang quản trị gốc của bản sao F. Chủ động dùng tài khoản khác nhau giữa các trình duyệt.

1. M0 mở trang Fashion và ghi lại tên thương hiệu, mã mẫu, giá và ảnh bìa. Không cần tạo đơn.
2. M1 khi đã READ_ONLY, bấm Đối chiếu lại. Đếm 6 sản phẩm, 18 biến thể. Với một cụm hoàn toàn mới, chọn Tiếp nhận website đã tồn tại, Kiểm tra và xem trước. Reviewer so nguồn, hash, ảnh, tích xác nhận và duyệt trong 15 phút. Không làm lại trên cụm đã có liên kết.
3. Thử M2 giới hạn. Admin chọn Chuyển nội dung sang Next, xác nhận và chờ ACTIVE. Owner làm mới, sửa tên hoặc mô tả, ghi lại giá trị ban đầu. Chờ ACK, tải lại F, kiểm tên, SKU, ảnh, giá và tồn. Staff không có nút sửa. Nếu có UNKNOWN, dùng Tra biên nhận và khôi phục lệnh nội dung. Nếu DEAD hoặc chưa khớp, dừng ghi, giữ nguyên cả hai DB và log.
4. Trả lại nội dung ban đầu ở Owner rồi chọn Trả nội dung về Fashion ở Admin. Kiểm READ_ONLY trước khi thử Tạm dừng và Tiếp tục. **Thu hồi và Tách có hiệu lực bền, chỉ thử trên bản sao dùng riêng cho tách**. Khởi động lại không xóa thu hồi.
5. M3 và M4 chưa có nút chuyển quyền. Khi lab ở READ_ONLY, người kiểm kỹ thuật có thể dùng lệnh R ở chương 40 trên dữ liệu mẫu trống của Next. Không chạy nếu đã có dữ liệu nghiệp vụ khác. Công cụ D chạy từ .atelier/integration-lab/next bằng `node scripts/integration/batch.mjs dry`. Đối số stage nạp vùng chờ, interrupt chỉ thử trên lô mới, undo chỉ đánh dấu lô đã xác minh là hoàn tác. Không can thiệp lô đã hoàn tác.

Kiểm tra sau khôi phục bằng cách mở lại URL F, so giá trị ban đầu, kiểm phiên quyền, ID site, số lệnh mở, số lượng và chứng từ. Nếu cần phục hồi vật lý, dừng cụm, bảo quản bản lỗi, khôi phục vào đích trống riêng, kiểm SHA và delta, không thay thư mục đang dùng.

<a id="lab44"></a>

## Chương 44. Công việc còn lại

| Mốc | Bằng chứng hiện có | Điều kiện còn thiếu |
|---|---|---|
| M0 | Hai bản sao, backup, hồi quy web, kiểm độc lập | Chưa kiểm native và thiết bị hỗ trợ |
| M1 | Kết nối đọc, so snapshot, tạm dừng và tách đã kiểm trên fixture | D09 và phê duyệt riêng cho nguồn thật |
| M2 | Diễn tập giới hạn trường nội dung và trả quyền, không mở toàn miền | Vòng đời tạo mẫu, duyệt, công bố, ảnh màu, biến thể, kiểm mọi writer và cache |
| M3 | Chỉ thử service N trong transaction hủy | Cổng M2, giỏ guest, quote, trọn cụm tiền, xử lý đơn mở cũ và trả muộn, đối soát và reverse delta |
| M4 | Tám workflow Mock kiểm độc lập | Cổng M3, thẻ và SSE từ SPA, Staff, quota cạnh tranh và hợp nhất báo cáo theo kỳ |

T36, T50 và T56 chờ phụ thuộc kỹ thuật và nghiệp vụ. T69 chờ người dùng. D09 giữ ngoài T, không ngăn phát triển độc lập. Duyệt riêng quyền nguồn, phạm vi dữ liệu, chứng cứ backup, người phê duyệt, tiêu chí vận hành, mục tiêu phục hồi và chuyển quyền từng miền trước bất kỳ kết nối thật nào. Chưa cấp phép cho dịch vụ ngoài, DNS, dữ liệu cá nhân, chi phí, sandbox, live, phát hành hoặc triển khai công khai.

Khi phản hồi T70, gửi vai trò, URL không có token, mốc, bước thực hiện, mong đợi, thực tế, mức ảnh hưởng và ảnh đã che dữ liệu. Phân loại lỗi, bổ sung, giao diện, nghiệp vụ, giữ, loại bỏ hoặc cải thiện AI. Không cần gửi mật khẩu. Chưa có kết quả nghiệm thu của người dùng.

<a id="lab45"></a>

## Chương 45. Nhật ký triển khai và chỉnh sửa

**14/12/2026**. F từ d480e1f qua 6534811 tới 2d2ad18. N từ 155dbf5 qua 5720df5 tới cd26e0a. Commit hồ sơ xem git log -1 khi bàn giao. Các ID kiểm thử và kết quả theo phiên trong JSON bằng chứng. Không thay đổi version sản phẩm.

- B0 gặp ràng buộc đường dẫn PG thử. Đã dùng thư mục test-restore riêng. SPA ở thư mục ẩn từng không trả index cho deep link, đã cố định root của sendFile và kiểm lại Chrome.
- Trong RF, lần regression-chrome.log đạt 75/79. SQLite bị khóa khi dọn dữ liệu phân trang. Các mẫu BROWSERPAGE còn trong lần chạy có lỗi giỏ AI, checkout và tenancy. Đặt timeout SQLite và dọn fixture trong một transaction BEGIN IMMEDIATE tại tests/pagination-ui.spec.ts. Không hạ assertion. Lượt mới trên DB trống 79/79.
- Khi khởi động lại bản sao sau thay đổi trigger, SQLite chưa biết lab_applying. Đã đăng ký mặc định đóng trước DDL trên DB có lab_writer, không thử chèn shopName khi đã có. Kiểm khởi động khi khóa, kiểm lại 166 Node, mở lại bản sao, trả quyền và tách thành công. Bản sao có cả cấu hình riêng nằm trong vùng runtime bị bỏ qua bởi Git. Không phân phối thư mục này.
- Workflow Marketing bị từ chối đúng theo Business. Đã kiểm thêm Professional tạm trong transaction rồi rollback và chạy lại Business. Không nới quyền mặc định.
- Đã kiểm lại A từ đầu trên clean/withdraw/.atelier/integration-lab/checks-1797245409877/checks.json với SHA danh mục 3a4d741a1243ae15456a751d3165fad15db155626436dfdea4e3aa5310e4518f và B tại checks-1797245418008. Chạy lại lab chính sau sửa, kiểm READ_ONLY, staging, health và dừng. Ba cụm đều đã dừng. Chưa nhận phản hồi của chủ nền tảng. Bước tiếp theo là kiểm trải nghiệm chương 43 và đóng các khoảng trống M2 trước mọi chuyển giao cụm giao dịch.

**Chưa tiếp nhận shop thật khi D09 chưa được xác nhận. Chưa chuyển dữ liệu thật. Không tự phát hành.**


## Chương 46. Kiểm chứng vòng đời sản phẩm và giới hạn chuyển quyền ngày 14/12/2026

[Kết quả](#kq46) · [Thay đổi](#ma46) · [Đối soát](#dl46) · [Hiệu suất](#hs46) · [71 công việc](#t46) · [69 ca kiểm](#kt46) · [Chạy thử](#lab46)

<a id="kq46"></a>
### Phạm vi hiện hành

Chương 01–45 lưu nguyên lịch sử. Bảng dưới đây cập nhật trạng thái theo từng ID. Giữ D01–D08 và kiến trúc B+C. D09 BLOCKED. Shop default chưa được chọn. Mọi phép thử chỉ dùng fashion-fixture và shop-lab. Không kết nối shop thật, không thay DNS, chuyển dữ liệu thật hay phát hành. Duy trì Mock, không gọi nhà cung cấp, không bật sandbox, không đổi chính sách tài chính.

Fashion 2d2ad18 → dad1f07. Next 4ae3d2f (mã cd26e0a) → 651d1f2. Các commit de38acd và 12bf1d2 bổ sung kiểm thử trên cùng mã ứng dụng. Hồi quy đầy đủ dùng bản dựng 651d1f2. Đã chạy thêm ca biểu mẫu ở 12bf1d2. Build 90ad21f56a9b0dcd054c5f1c001997f55c3c2539d21fa1325608ae2bb4c3fb9b.

M0 giữ kết quả bảo toàn trước đó. M1 kiểm lại thành công trên fixture. M2 đã kiểm chứng luồng công bố mới, còn hở các trường hợp nêu dưới đây. M3 và M4 chưa mở quyền.

20 PASS FIXTURE, 46 IN PROGRESS, 4 BLOCKED, 1 NOT TESTED, 0 FAIL tồn đọng trong danh sách T và 0 PASS toàn phạm vi. Theo thứ tự PASS FIXTURE / IN PROGRESS / BLOCKED, IT đạt 4/22/6 trên 32 ca, DM 10/9/3 trên 22 ca và SEC 3/11/1 trên 15 ca. Không có ca NOT TESTED trong ba bộ, vẫn còn bước con chưa chạy.

Fashion Node 166/166, Chrome 79/79. Next preflight 2/2, Edge 35/35, Vitest lần đầu 226/227 do S5-08 vượt 35 giây khi chạy đồng thời. Chạy lại toàn bộ riêng biệt đạt 227/227, giữ nguyên thời hạn và assertion. Staging HTTPS loopback Next đạt trên chứng thư thử.

Đối chiếu ban đầu phát hiện launcher cũ vẫn báo chạy nhưng chỉ còn PostgreSQL lab. Đã xác minh data_directory, PID và kết nối, dừng mềm tiến trình lab, lưu m2/previous-session.json rồi chụp bản sao lạnh và Git bundle. Kiểm lại 1518 checksum của bản sao. Giữ hai tệp untracked cũ và toàn bộ dữ liệu thử. Hai bản dựng đều khớp 380 tệp. Cả 24 checksum SQL khớp nội dung chuẩn hóa LF. Không thay đổi trial hoặc firewall. Chưa kiểm chứng chặn mạng ở cấp hệ điều hành.

<a id="ma46"></a>
### Thay đổi và đường ghi

**Next** — `apps/api/src/integration/controller.ts`, `apps/api/src/integration/driver.ts`, `apps/api/src/integration/service.ts`, `apps/web/src/app/api/[...parts]/route.ts`, `apps/web/src/components/fashion-bridge.module.css`, `apps/web/src/components/fashion-bridge.tsx`, `apps/web/src/components/fashion-studio.tsx`, `db/integration/024_delivery_authority.sql`, `scripts/integration-lab.mjs`, `scripts/integration/cluster.mjs`, `tests/integration/adapter-load.mjs`, `tests/integration/bridge.mjs`, `tests/integration/committed-delta.mjs`, `tests/integration/mixed-import.mjs`, `tests/integration/studio.mjs`.

**Fashion** — `server/index.mjs`, `server/integration-lab.mjs`, `server/lab-studio.mjs`, `server/routes/auth-routes.mjs`, `server/routes/catalog-routes.mjs`, `server/services/media-service.mjs`, `src/features/settings/LabOffers.tsx`, `src/features/settings/SettingsPage.tsx`, `src/pages/Products.tsx`, `src/pages/Store.tsx`, `src/types.ts`, `tests/integration-lab.test.mjs`.

| Thành phần | Thay đổi đã kiểm | Phạm vi còn thiếu |
|---|---|---|
| PostgreSQL | 21 migration chuẩn và 022–024 riêng lab, 107 bảng, 90 FORCE RLS. 024 thêm principal, session_proof, acknowledged_at, ràng buộc và chỉ mục trên integration_deliveries. | Không cài 024 lên trial. Không hồi tố bằng chứng phiên cho sự kiện cũ. |
| SQLite | 74 bảng ứng dụng, quick_check ok. lab_studio lưu hồ sơ, nhóm và nháp. lab_assets lưu ảnh. lab_skus giữ mã. lab_nonces kiểm phát lại qua khởi động lại. | Chưa chứng minh khôi phục từng asset sau sự cố đĩa. |
| Owner → API Next | Ba POST /v1/integration/studio, /v1/integration/asset và /v1/integration/reconfirm dùng phiên, tenant, quyền và trạng thái. Lệnh mang epoch và digest, thêm kiểm tra revision khi công bố. | Chưa có chuyển quyền giao dịch. |
| Worker → Fashion | fashion-v1, mapping 1. Kiểm phiên và chủ thể trước gửi. Chữ ký bảo vệ /internal/fashion-v1, mở rộng check và upload. Thiếu quyền và không có receipt phù hợp thì DEAD. Owner duyệt lại đúng event, Admin tra receipt trước recover. | Cần đo lúc thu hồi đồng thời với yêu cầu đã rời worker. |
| Fashion | GET và POST /api/manage/lab-offers bằng phiên chủ shop Fashion, GET /api/lab-images/:file cho ảnh đã công bố. Tổng cộng sáu tổ hợp method và route mới của hai bên. | Ảnh từng công bố có thể còn truy cập qua URL cũ. Không hỗ trợ chuyển ảnh riêng tư. |
| SQLite và Express | Khi khóa, trigger bảo vệ sản phẩm, cấu trúc biến thể, tên thương hiệu và ảnh. Dữ liệu tồn do Fashion quản lý. Thay đổi nội dung đi qua adapter và biên nhận. | Chưa kiểm hết đường ghi bằng cron, webhook, import, AI tool, thao tác admin và tiến trình ngoài ứng dụng. |
| Media | Nhận PNG, JPEG, WebP đến 750 KiB, giải mã giới hạn 12 triệu điểm ảnh, chuẩn hóa WebP trong 1600 × 2000 và thumbnail trong 256 × 320. Kiểm byte và SHA. Ảnh đầu là bìa. | Cần thêm thử nghiệm album dùng chung, lịch sử đơn, ảnh lỗi và khôi phục cache PWA. |

Ban đầu build gặp lỗi kiểu màu. Lần chạy trình duyệt đầu thiếu URL chi tiết và lần sau định vị trùng với lựa chọn ẩn. Đã sửa kiểu, cập nhật ?product= theo lịch sử trình duyệt và kiểm đúng heading hiển thị. Ca S xác minh sau sửa.

<a id="dl46"></a>
### Dữ liệu, giao dịch và AI

1. S chạy từ bản sao m2. Owner tạo nháp có hai màu × hai cỡ, hai ảnh. Từ chối trùng SKU, ảnh thiếu, danh mục còn dùng, công bố thiếu giá và thao tác Staff. Fashion cấp giá 420.000 VNĐ và tồn 1/2/3/4. Owner duyệt trên giao diện. Đã so năm ID đích, ảnh, alt, thumbnail, giỏ, Back/Forward, tải lại, đổi nhóm và bìa, lưu trữ, khôi phục, trả quyền và từ chối epoch cũ. Các chiều rộng 360, 375, 390, 768, 1024, 1280, 1440, 1920 px đã kiểm tràn ngang và phím Tab. Chưa kiểm người dùng đọc màn hình, Android và iOS. Không thấy Java hoặc adb trong PATH.

2. R và V kiểm lệnh UNKNOWN được dựng trong nhật ký. V thu hồi phiên Owner trên bản sao trước xử lý. Worker chặn ở DEAD/AUTHORITY, watermark đứng yên, Staff bị từ chối, Owner mới phải xác nhận đúng digest. Sau đối soát chỉ tiến một số thứ tự. Đây là mô phỏng trạng thái lỗi. Chưa kiểm tắt cưỡng bức worker đúng thời điểm commit hoặc mất ACK thật.

3. Batch dry → interrupt → stage → stage → undo kiểm tiếp tục từ 1/6 và phát lại 6/6. D dùng driver với lô kiểm thử độc lập. Nhận dòng 1 và 13. Từ chối 2, 8, 9 do JSON và schema. Cách ly 3, 4, 5, 6, 7, 10, 11, 12 do trùng mã, media, thiếu quan hệ hoặc quy ước định dạng. Kết quả lặp lại giống nhau. Chưa áp dụng chính sách đơn vị, múi giờ hoặc tài chính thật.

4. C tạo riêng một PostgreSQL atelier_restore_* trên bản sao. Dùng vai trò atelier_app sau khởi tạo. Nhận hàng có lặp yêu cầu, hủy một đơn, commit đơn thứ hai, mở kết nối mới, giao thủ công và đối soát COD rồi commit, xử lý trả và hoàn rồi commit, đọc lại. Thu 615.000 VNĐ gồm hàng 590.000 và phí 25.000. Hoàn 590.000. Tồn cuối 13, giữ 0. Hai đơn, một khoản hoàn và một số dư đã vào reverse_stage SQLite riêng. Mở lại và phát lại thêm 0 dòng. Lô xung đột bị hoàn tác. Chưa ghi reverse delta vào schema nghiệp vụ Fashion, chưa chạy Guest Checkout xuyên hai hệ thống hay trả quyền sau commit. T36, T56 vẫn BLOCKED. T50 thiếu chính sách.

5. B và A chạy dịch vụ Next trong transaction được hoàn tác. Business từ chối Marketing, Professional giả lập có sáu Agent hoàn tất, Product và Marketing chờ duyệt. Đã kiểm công cụ, giới hạn quota, tiếp quản, dừng bot và dọn hội thoại hết hạn. Chưa nối tám Agent qua SPA Fashion, chưa có bằng chứng SSE xuyên Next, báo cáo hợp nhất hoặc đối soát phí SaaS. Giữ Groq Free Plan, openai/gpt-oss-20b, 0 VNĐ, không paid fallback, Facebook Mock, retention 30 ngày.

6. SEC05 chỉ có TLS loopback Next với cookie __Host-, HttpOnly, Secure, SameSite Strict, sai Origin 403, host lệch 421. SEC07 kiểm văn bản mô tả và alt có dấu HTML vô hại, chưa phủ các nơi kết xuất khác. SEC15 chỉ kiểm lockfile cục bộ. Next có 269 mục có version, 6 thiếu nhãn giấy phép. Fashion có 334 mục, 1 thiếu nhãn. Chưa có cơ sở kết luận về advisory hiện hành. Không truy vấn registry.

<a id="hs46"></a>
### Đo hiệu suất trên cùng máy

Đơn vị thời gian là ms. H dùng Fashion riêng và Fashion có liên kết. L đo thao tác đối chiếu qua Next và adapter, kiểm cả digest, hàng đợi và số sản phẩm. Các lượt H và L khác loại yêu cầu. Máy dùng chung với các bộ kiểm thử khác. Không suy ra chi phí chênh lệch của adapter từ hai GET.

| Đường đo | Client | Mẫu | P50 | P95 | P99 | Yêu cầu/s | Lỗi |
|---|---:|---:|---:|---:|---:|---:|---:|
| direct | — | 150 | 1.87 | 3.08 | 5.43 | 492.37 | 0 |
| linked | — | 150 | 15.44 | 16.50 | 19.55 | 71.48 | 0 |
| directHandoff | — | 5 | 33.82 | 39.05 | 39.05 | 29.32 | 0 |
| linkedHandoff | — | 5 | 31.21 | 56.19 | 56.19 | 27.02 | 0 |
| sql.ping | 1 | 50 | 0.14 | 0.33 | 0.79 | 5960.47 | 0 |
| adapter.READ_ONLY | 1 | 25 | 61.17 | 91.95 | 110.25 | 15.45 | 0 |
| adapter.READ_ONLY | 5 | 30 | 160.12 | 260.36 | 271.77 | 29.48 | 0 |
| adapter.READ_ONLY | 10 | 60 | 324.38 | 340.32 | 377.46 | 29.99 | 0 |
| adapter.ACTIVE | 1 | 25 | 58.44 | 64.96 | 76.88 | 17.68 | 0 |
| adapter.ACTIVE | 5 | 30 | 158.01 | 280.04 | 300.04 | 28.81 | 0 |
| adapter.ACTIVE | 10 | 60 | 361.13 | 434.49 | 448.88 | 26.95 | 0 |

Khi đo L, cả 42 lệnh tích lũy trên bản sao đã ACK, P95 từ tạo lệnh đến inbox là 537.887000 ms. Tệp L có số đo CPU tích lũy và working set từng tiến trình, heap của trình chạy thử và RAM trống. Giới hạn 10 client do áp lực RAM. Chưa đo tải giao dịch và AI qua Next, tốc độ worker khi dồn hàng hay thời gian khôi phục sự cố thật. Chưa có ngưỡng nghiệm thu.

### Đối chiếu bằng chứng

Tệp docs/completion/evidence/integration-lab.json chứa history, reports, currentEvidence, regression và SHA-256. Đường dẫn tương đối tính từ .atelier/integration-lab. Đã đọc lại 123 tệp khớp checksum, gồm 68 bằng chứng cũ. Không lưu thông tin đăng nhập vào hồ sơ.

- **S** — `m2/.atelier/integration-lab/checks-1797262239773/checks.json`
- **R** — `m2/.atelier/integration-lab/checks-1797262301274/checks.json`
- **L** — `m2/.atelier/integration-lab/checks-1797262400091/checks.json`
- **V** — `m2/.atelier/integration-lab/checks-1797262490875/checks.json`
- **P** — `checks-1797262646690/checks.json`
- **B** — `m2/.atelier/integration-lab/rehearsal-1797262378904.json`
- **A** — `m2/.atelier/integration-lab/rehearsal-1797262382533.json`
- **C** — `m2/.atelier/integration-lab/atelier_restore_20fd54e2da42.json`
- **H** — `m2/.atelier/integration-lab/perf-1797262436919.json`
- **D** — `m2/.atelier/integration-lab/mixed-1797262606347.json`
- **M** — `m2/main-state.json`

- **U** — `m2/.atelier/integration-lab/checks-1797263055523/checks.json` chạy bridge.mjs studio forms trên bản sao khởi động lại. Đã tạo và bỏ một nháp qua giao diện Owner, kiểm SKU, album và quyền hiển thị. Sau đó dùng biểu mẫu Fashion cấp giá cùng tồn cho bốn biến thể rồi kiểm lại toàn bộ luồng S, kể cả trả quyền và ba shop mẫu.

S, R, V, L dùng tests/integration/bridge.mjs lần lượt với studio, content recovery, content recovery expire và load. P dùng read ở lab chính. B và A dùng rehearsal.mjs business và professional. C dùng committed-delta.mjs, D dùng mixed-import.mjs, H dùng measure.mjs. Các ca ngoài P chạy từ .atelier/integration-lab/m2 bằng đường dẫn tuyệt đối tới mã kiểm thử ở kho Next. M là truy vấn chỉ đọc ở lab chính. Chỉ chạy các ca tạo lệnh trên bản sao riêng.

<a id="t46"></a>
### Bảng công việc hiện hành

Giữ phụ thuộc chương 29. Cột kết quả cập nhật phạm vi fixture, nghiệm thu shop thật vẫn chưa cấp. Dòng giữ nguyên kế thừa bằng chứng chương 33. Các thay đổi ứng dụng dùng danh sách tệp phía trên, 024 chỉ áp dụng cho quyền xử lý lệnh nội dung.

| ID | Công việc | Phụ thuộc | Trước | Hiện tại | Thay đổi và bằng chứng | Thiếu hoặc bước kế |
|---|---|---|---|---|---|---|
| T01 | Đọc lại báo cáo, lập biên bản phạm vi, shop, người duyệt và ngoại lệ | DUYỆT | PASS FIXTURE | PASS FIXTURE | D09 giữ nguyên | Chờ lựa chọn và quyền quản lý shop thật |
| T02 | So Git hai kho, bảo toàn untracked và checkpoint riêng sau khi được phép | T01 | PASS FIXTURE | PASS FIXTURE | Git hai kho đã kiểm | Giữ các tệp untracked |
| T03 | Sao lưu mã và ref, kiểm hash bản giải nén độc lập | T02 | PASS FIXTURE | PASS FIXTURE | Git bundle và bản sao lạnh khớp checksum | Giữ bản sao trong lab |
| T04 | Sao lưu SQLite nhất quán, PG, media, registry và cấu hình tách bí mật | T02 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | Chưa cấp phép sao lưu shop thật |
| T05 | Tạo cụm cô lập, role, host, port và fixture không egress | T03, T04 | PASS FIXTURE | PASS FIXTURE | Bản sao m2, build khớp lab chính | Xác minh thêm egress cấp máy |
| T06 | Diễn tập restore, so manifest, xác nhận đường về độc lập | T05 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | Kiểm thêm cụm có chứng từ sau tích hợp |
| T07 | Chụp baseline UI, API, luồng đặc thù và ba shop mẫu | T06 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | Thiết bị thật chưa thử |
| T08 | Thiết kế schema mới cho registry ngoài, khóa duy nhất, RLS và audit | T07 | PASS FIXTURE | PASS FIXTURE | M, 024 bổ sung chứng cứ phiên worker | Chỉ áp dụng lab |
| T09 | Xác minh quyền nguồn, hostname, prefix và tạo map tenant thử | T08 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | D09 khóa xác minh ngoài lab |
| T10 | Quản lý cấu hình driver, phiên bản, scope, epoch và client server | T08 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | Kho khóa và vòng đời nhiều client chưa có |
| T11 | Bổ sung wizard ON01–18, tách provision và phê duyệt hash | T09, T10 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Thiếu khám phá động, bàn giao và ký nhận |
| T12 | Xây inbox, outbox delivery, kiểm lặp, gap và checkpoint sự kiện | T10 | PASS FIXTURE | PASS FIXTURE | R, V kiểm recovery và quyền | Kiểm thêm dừng cưỡng bức |
| T13 | Bảng theo dõi lag, health, lỗi, cách ly, pause và thu hồi | T12 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Thiếu probe định kỳ và cảnh báo. V chỉ xử lý DEAD do mất quyền |
| T14 | Kiểm chuyển quyền, chặn ghi cả hai phía khi mất kết nối, thử detach | T11, T13 | IN PROGRESS | IN PROGRESS | S, V kiểm epoch và quyền cũ | Kiểm toàn bộ tác nhân ghi |
| T15 | Chốt từng cột DM, phân loại bí mật, chứng từ và các trường phải giữ | T14 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | Rà lại giá trị khi có nguồn được phép |
| T16 | Bộ kiểm tra nguồn, JSON, slug, trùng, tiền, ngày và quan hệ | T15 | IN PROGRESS | IN PROGRESS | D phân loại 13 dòng | Phủ JSON ngoài danh mục |
| T17 | Tạo external_ids và tra cứu ngược theo site, tenant, loại và ID | T16 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | Bổ sung các loại ngoài catalog khi duyệt |
| T18 | Map ảnh màu, thumbnail, hash, alt, định dạng và URL | T17 | IN PROGRESS | IN PROGRESS | S ảnh mới và thumbnail | Khôi phục và media dùng chung |
| T19 | Map subject, guest, SKU, đơn, trạng thái và receipt | T17 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Thiếu subject, guest và đồ thị chứng từ nguồn |
| T20 | Viết công cụ nhập thử theo lô, manifest và reject, không phát tác dụng ngoài | T18, T19 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Chưa nạp bảng giao dịch |
| T21 | Dry-run hai lượt, ngắt giữa lô, kiểm RLS, số lượng và FK | T20 | PASS FIXTURE | PASS FIXTURE | Import có ngắt, tiếp tục, phát lại và undo | Bảo toàn staging thử |
| T22 | Đối chiếu từng SKU, tổng đơn, COD, phí, hoàn và giá vốn | T21 | IN PROGRESS | IN PROGRESS | C đối chiếu theo đơn và SKU | Đối soát theo kỳ hai hệ thống |
| T23 | Kiểm reverse delta, phục hồi và ký biên bản DM01–22 | T22 | IN PROGRESS | IN PROGRESS | C lưu delta riêng sau commit | Chưa áp vào Fashion |
| T24 | Dựng adapter đọc ở F và endpoint N, schema lỗi, scope, health | T23 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | Chỉ giao thức fixture, không mở quyền ngoài |
| T25 | Thử M1 đối chiếu snapshot có version. Không ghi nguồn | T24 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | Chưa nghiệm thu nguồn thật |
| T26 | Thiết kế phiên máy và người, khách kích hoạt, liên kết và reset fixture | T25 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Cần kích hoạt lại và thu hồi phiên người dùng |
| T27 | Thử guest, chặn trùng tài khoản, map staff và khóa tài khoản | T26 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Chưa ánh xạ quyền và tài khoản liên hệ thống |
| T28 | Đồng bộ mẫu, danh mục, SKU, thuộc tính, album và trạng thái công bố | T25 | IN PROGRESS | PASS FIXTURE | S, R, U tạo, duyệt, sửa nhóm, SKU, album và lưu trữ | Chỉ phạm vi mẫu T28. M2 vẫn chờ các cổng khác |
| T29 | Kiểm cache, phân trang, tìm kiếm và tương đương UI trước M2 | T28 | IN PROGRESS | IN PROGRESS | S, R kiểm lọc, phân trang, URL và giỏ | Cache PWA, giỏ cũ và mọi URL |
| T30 | Xây hồ sơ khách, địa chỉ và hai giỏ có kiểm phiên bản | T27, T29 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Thiếu hợp đồng chuyển giỏ có xác nhận |
| T31 | Map NCC, nhập, điều chỉnh và giữ kho, đối chiếu số dư | T29 | IN PROGRESS | IN PROGRESS | C chỉ kiểm dịch vụ độc lập | Chưa nối sổ kho F |
| T32 | Tích hợp quote, giá, xác nhận đơn và recover theo key | T30, T31 | IN PROGRESS | IN PROGRESS | C chỉ kiểm dịch vụ độc lập | Thiếu guest và API đặt từ F |
| T33 | Thanh toán thử, COD, đối soát và hàng đợi UNKNOWN | T32 | IN PROGRESS | IN PROGRESS | C chỉ kiểm dịch vụ độc lập | Thiếu đối soát UNKNOWN xuyên hệ |
| T34 | Vận chuyển thử, trạng thái, nhãn và phiếu, tra đơn cũ | T32 | IN PROGRESS | IN PROGRESS | C chỉ kiểm dịch vụ độc lập | Thiếu tracking hai chiều |
| T35 | Hủy, kiểm nhận trả, nhập lại và hoàn thử có duyệt | T33, T34 | IN PROGRESS | IN PROGRESS | C chỉ kiểm dịch vụ độc lập | Chưa nối quản lý chứng từ muộn |
| T36 | Diễn tập chuyển nguyên cụm M3, khóa nguồn cũ và thử rollback | T35 | BLOCKED | BLOCKED | C giữ nguyên nguồn ghi | BLOCKED đến khi M2 đạt và đối soát được delta |
| T37 | Bảo toàn marketing, opt-out, lịch và CSV. Cấm phát thật | T29 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Cần đối chiếu lại sau khi nối giao dịch |
| T38 | Hợp đồng chat, SSE, usage, quota, phê duyệt, TTL và audit fixture | T36 | IN PROGRESS | IN PROGRESS | B và A kiểm dịch vụ Agent | T36, chưa có SSE chuyển tiếp |
| T39 | Sales tra SKU, phối đồ, giá và giỏ đúng shop | T38 | IN PROGRESS | IN PROGRESS | B và A kiểm dịch vụ Agent | Cần thẻ và phối đồ trong cùng phiên F |
| T40 | Customer Service kiểm chủ đơn, chuyển người và ngừng bot | T38 | IN PROGRESS | IN PROGRESS | B và A kiểm dịch vụ Agent | Cần nhận cuộc và dừng bot xuyên hệ |
| T41 | Product tạo nháp và kiểm version trước khi duyệt | T38 | IN PROGRESS | IN PROGRESS | B và A kiểm dịch vụ Agent | Cần đồng bộ bản nháp và version |
| T42 | Marketing dùng nội dung đã duyệt với Facebook Mock | T37, T38 | IN PROGRESS | IN PROGRESS | B và A kiểm dịch vụ Agent | Cần lịch chiến dịch F, không gửi thật |
| T43 | Operations đọc đúng số tồn và báo bất thường | T38 | IN PROGRESS | IN PROGRESS | B và A kiểm dịch vụ Agent | Cần cảnh báo theo sự kiện F |
| T44 | Supplier Assistant so chứng từ nhập và đề nghị mua | T38 | IN PROGRESS | IN PROGRESS | B và A kiểm dịch vụ Agent | Cần đề xuất liên kết nhà cung cấp |
| T45 | Analytics phân tích kỳ có đủ dữ kiện và cảnh báo thiếu vốn | T38 | IN PROGRESS | IN PROGRESS | B và A kiểm dịch vụ Agent | Chờ kiểm dữ kiện thiếu vốn và đối chiếu kỳ |
| T46 | Owner Assistant khóa theo role, trình việc cần duyệt | T38 | IN PROGRESS | IN PROGRESS | B và A kiểm dịch vụ Agent | Cần tổng hợp nhiệm vụ tại portal kết nối |
| T47 | Admin liệt kê site, trạng thái đồng bộ và xem chi tiết lỗi | T14, T25 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Bổ sung chi tiết sự cố và lọc nhiều site |
| T48 | Owner quản lý thương hiệu, công bố và truy vết storefront | T29, T47 | IN PROGRESS | IN PROGRESS | S, U nhập nháp và duyệt công bố bằng Owner | Kiểm quản trị đầy đủ sau chuyển quyền |
| T49 | Staff Portal bám quyền từng bước và nguồn đơn | T36, T47 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Chưa có xử lý đơn F |
| T50 | Bảng doanh thu, chi phí và lợi nhuận theo định nghĩa đã duyệt | T36, T45 | BLOCKED | BLOCKED | C tách hàng, phí, hoàn và COD | BLOCKED chính sách giá vốn và kỳ báo cáo |
| T51 | Gói SaaS thử, quota, trạng thái dịch vụ và đối chiếu usage riêng | T38, T47 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Cần hóa đơn Mock và đối chiếu quota tới trần |
| T52 | Rà audit, thông báo, accessibility và màn hình dừng kết nối | T48, T49, T50, T51 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Thiếu kiểm bàn phím, AT và bàn giao |
| T53 | Unit test quy đổi, trạng thái, hash và khóa | T16, T24 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | Duy trì bộ kiểm khi mở thêm miền |
| T54 | Contract test API, SSE, upload, lỗi và phân trang | T29, T53 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Thiếu upload, download và SSE tích hợp |
| T55 | Migration test DM, chạy lặp, kiểm bản lưu và FK | T23, T53 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Chưa khép DM22 với giao dịch |
| T56 | Integration test mua, COD, giao, trả, hoàn trên cụm riêng | T36, T54, T55 | BLOCKED | BLOCKED | C chỉ dùng service Next | BLOCKED đến khi có đường mua xuyên hệ thống |
| T57 | Tenant isolation test shop thứ tư, worker và các route riêng tư | T52, T56 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Cần cùng ID ở site khác, SSE, media và worker |
| T58 | Security test phòng vệ, thu hồi credential và tách realm | T57 | IN PROGRESS | IN PROGRESS | V, S và HTTPS cục bộ | Còn SEC02–15 theo bảng dưới |
| T59 | Synchronization test mất kết nối, lặp, sai thứ tự, khôi phục queue | T56 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Cần crash worker giữa commit và ACK, khôi phục DEAD |
| T60 | Kiểm định tám Agent bằng fixture, quota, retention và bàn giao | T39, T40, T41, T42, T43, T44, T45, T46, T51 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Đã thử hết hạn, còn thiếu quota đồng thời và lỗi provider |
| T61 | E2E Chrome và Edge, UI di động, native theo điều kiện và accessibility | T58, T59, T60 | IN PROGRESS | IN PROGRESS | S kiểm 8 chiều rộng và tương tác | Thiết bị thật, screen reader và PWA |
| T62 | Regression test hai kho, ba shop mẫu, marketing, URL và báo cáo | T37, T61 | IN PROGRESS | IN PROGRESS | Hai bộ hồi quy có kết quả mới | Chờ T37 và T61 đầy đủ |
| T63 | Đo tải, độ trễ, queue và tiêu chí vận hành đã thống nhất | T62 | IN PROGRESS | IN PROGRESS | H và L đo cả đường qua adapter | Tải M3, M4 và ngưỡng duyệt |
| T64 | Rollback test trước và sau ghi, chốt sai lệch và điều kiện dừng | T63 | IN PROGRESS | IN PROGRESS | S trả quyền nội dung, C chuẩn bị delta | Chưa trả quyền giao dịch sau commit |
| T65 | Kiểm tra hồ sơ IT, xử lý lỗi và duyệt cho chạy thử riêng | T64 | IN PROGRESS | IN PROGRESS | Giữ kết quả chương 33 | Chưa đủ điều kiện duyệt tổng thể |
| T66 | Chuẩn bị cách start/stop hai dự án thử, xác nhận chủ nền tảng tự khởi động | T65 | PASS FIXTURE | PASS FIXTURE | P build, start, health, stop và kiểm cổng | Khởi động thủ công khi cần |
| T67 | Xác nhận F hiện trong Admin và map đúng một tenant | T66 | PASS FIXTURE | PASS FIXTURE | Giữ kết quả chương 33 | Kiểm lại cùng chủ nền tảng |
| T68 | Thử quản lý từ N và đối chiếu từng thay đổi trên F | T67 | IN PROGRESS | IN PROGRESS | S thao tác Owner và kiểm giao diện Fashion | Thiếu đường thương mại và AI |
| T69 | Chủ shop kiểm giao diện, URL, giỏ, đơn, trạng thái và chat | T68 | BLOCKED | BLOCKED | Chưa có phản hồi | BLOCKED chờ chủ nền tảng trải nghiệm |
| T70 | Hướng dẫn trải nghiệm, thu phản hồi, ghi yêu cầu chỉnh sửa | T69 | NOT TESTED | NOT TESTED | Giữ quy trình cũ | Chờ yêu cầu thật |
| T71 | Cập nhật báo cáo tích hợp và hồ sơ tổng hợp sau triển khai, dừng chờ ý kiến | T70 | IN PROGRESS | IN PROGRESS | Hai hồ sơ, evidence và checkpoint | Tiếp tục cập nhật khi đủ điều kiện |

<a id="kt46"></a>
### Ma trận kiểm thử hiện hành

Giữ mục tiêu, điều kiện, các bước và kỳ vọng của chương 27, 40 và 41. Dòng ghi kế thừa chưa kiểm lại toàn bộ. Áp dụng cùng checkpoint, build, driver fashion-v1 và mapping 1 ở trên cho bằng chứng mới. Mỗi tệp kiểm có hash riêng trong manifest.

| ID | Mục tiêu | Trước | Hiện tại | Quan sát mới và giới hạn |
|---|---|---|---|---|
| IT01 | Onboarding | PASS FIXTURE | PASS FIXTURE | P dùng liên kết có sẵn. Không đăng ký lại. |
| IT02 | Thương hiệu | IN PROGRESS | IN PROGRESS | S kiểm nội dung, R đổi thương hiệu. Chưa kiểm toàn bộ giao diện. |
| IT03 | Danh sách site | IN PROGRESS | IN PROGRESS | P, S thấy site trong Admin. Chưa kiểm nhiều site. |
| IT04 | Owner | PASS FIXTURE | PASS FIXTURE | S quyền Owner, V duyệt lại sự kiện. |
| IT05 | Staff | IN PROGRESS | IN PROGRESS | S và V từ chối Staff. Thiếu xử lý đơn. |
| IT06 | Sản phẩm | IN PROGRESS | PASS FIXTURE | S và U đủ ID, biến thể, ảnh, chặn trước khi duyệt và hiển thị sau công bố. |
| IT07 | Giá và tồn | BLOCKED | BLOCKED | Kế thừa kết quả và giới hạn chương 40. |
| IT08 | Tài khoản | BLOCKED | BLOCKED | Kế thừa kết quả và giới hạn chương 40. |
| IT09 | Giỏ | IN PROGRESS | IN PROGRESS | S một biến thể vào giỏ. Chưa chuyển giỏ hay thử hết phiên. |
| IT10 | Đặt hàng | BLOCKED | BLOCKED | Kế thừa kết quả và giới hạn chương 40. |
| IT11 | Đúng một lần | IN PROGRESS | IN PROGRESS | C phát lại cùng key, thiếu Guest xuyên hệ thống. |
| IT12 | Tồn kho | IN PROGRESS | IN PROGRESS | C tồn giữ về 0, thiếu cạnh tranh hai người mua. |
| IT13 | Staff xử lý | BLOCKED | BLOCKED | Kế thừa kết quả và giới hạn chương 40. |
| IT14 | Khách theo dõi | BLOCKED | BLOCKED | Kế thừa kết quả và giới hạn chương 40. |
| IT15 | Đổi trả và hoàn | IN PROGRESS | IN PROGRESS | C kiểm số tiền hoàn và chống lặp, chưa đồng bộ Fashion. |
| IT16 | AI tư vấn | IN PROGRESS | IN PROGRESS | Kế thừa kết quả và giới hạn chương 40. |
| IT17 | AI bàn giao | IN PROGRESS | IN PROGRESS | Kế thừa kết quả và giới hạn chương 40. |
| IT18 | Doanh thu | BLOCKED | BLOCKED | Kế thừa kết quả và giới hạn chương 40. |
| IT19 | Quota và dịch vụ | IN PROGRESS | IN PROGRESS | Kế thừa kết quả và giới hạn chương 40. |
| IT20 | Cách ly | IN PROGRESS | IN PROGRESS | P, S kiểm tenant, quyền và hash, chưa đủ media và SSE. |
| IT21 | Đứt kết nối | IN PROGRESS | IN PROGRESS | R và V phục hồi trạng thái dựng sẵn. Chưa có sự cố mạng thật. |
| IT22 | Khôi phục | IN PROGRESS | IN PROGRESS | S trả quyền nội dung, C kiểm vùng chờ. Thiếu rollback đầy đủ. |
| IT23 | Hồi quy F | IN PROGRESS | IN PROGRESS | Node và Chrome đủ bộ hiện có. Thiếu native. |
| IT24 | Ba shop demo N | PASS FIXTURE | PASS FIXTURE | P, S, R, V, L kiểm hash ba shop, Edge hồi quy. |
| IT25 | Hợp đồng | IN PROGRESS | IN PROGRESS | S kiểm schema, media, quyền. Chưa đủ contract SSE. |
| IT26 | Di chuyển | IN PROGRESS | IN PROGRESS | D, C và batch. Chưa migration toàn bộ. |
| IT27 | Đồng bộ | IN PROGRESS | IN PROGRESS | R, V kiểm lệnh có kết quả chưa rõ. Thiếu kill worker. |
| IT28 | Tiền | IN PROGRESS | IN PROGRESS | C thử COD độc lập, thiếu callback xuyên hệ thống. |
| IT29 | Bảo mật | IN PROGRESS | IN PROGRESS | S, V, TLS. Còn phạm vi SEC chưa kiểm. |
| IT30 | Hiệu năng | IN PROGRESS | IN PROGRESS | L có số đo, chưa đủ M3 và M4. |
| IT31 | Tám Agent | IN PROGRESS | IN PROGRESS | A và B thử dịch vụ. Chưa đi qua SPA. |
| IT32 | Accessibility | IN PROGRESS | IN PROGRESS | S kiểm tương tác và 8 chiều rộng, thiếu screen reader. |
| DM01 | Kiểm kê | IN PROGRESS | IN PROGRESS | Kế thừa kết quả và giới hạn chương 41. |
| DM02 | Sao lưu | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| DM03 | Đối chiếu cấu trúc | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| DM04 | Mapping | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| DM05 | Validation | IN PROGRESS | IN PROGRESS | D từ chối JSON lỗi, chưa phủ tất cả dạng dữ liệu. |
| DM06 | Chuẩn hóa | BLOCKED | BLOCKED | Kế thừa kết quả và giới hạn chương 41. |
| DM07 | Trùng | IN PROGRESS | IN PROGRESS | D cách ly mã trùng. Thiếu trùng chủ thể. |
| DM08 | Map ID | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| DM09 | Map tenant | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| DM10 | Map SKU | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| DM11 | Tài khoản | BLOCKED | BLOCKED | Kế thừa kết quả và giới hạn chương 41. |
| DM12 | Đơn | BLOCKED | BLOCKED | Kế thừa kết quả và giới hạn chương 41. |
| DM13 | Ảnh | IN PROGRESS | IN PROGRESS | S và D kiểm ảnh thiếu, checksum, thumbnail. Thiếu phục hồi đầy đủ. |
| DM14 | Nhập thử | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| DM15 | Số lượng | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| DM16 | Tiền | IN PROGRESS | IN PROGRESS | C đối chiếu từng đơn, chưa theo kỳ. |
| DM17 | Kho | IN PROGRESS | IN PROGRESS | C đối soát một biến thể, chưa có hai sổ. |
| DM18 | Quan hệ | IN PROGRESS | IN PROGRESS | B, A kiểm FK và RLS. C kiểm liên hệ khoản hoàn. |
| DM19 | RLS | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| DM20 | Chéo tenant | IN PROGRESS | IN PROGRESS | Kế thừa kết quả và giới hạn chương 41. |
| DM21 | Lặp | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| DM22 | Rollback | IN PROGRESS | IN PROGRESS | C thử staging và phát lại. Chưa ghi vào Fashion. |
| SEC01 | Định danh site | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| SEC02 | Credential | IN PROGRESS | IN PROGRESS | Kế thừa kết quả và giới hạn chương 41. |
| SEC03 | Tenant và RLS | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| SEC04 | RBAC và API | IN PROGRESS | IN PROGRESS | V chặn phiên bị thu hồi. Thiếu tranh chấp trong lúc gửi. |
| SEC05 | Cookie và session | NOT TESTED | IN PROGRESS | HTTPS và cookie Next đạt riêng, chưa TLS liên ứng dụng. |
| SEC06 | CORS và CSRF | IN PROGRESS | IN PROGRESS | Kế thừa kết quả và giới hạn chương 41. |
| SEC07 | XSS | NOT TESTED | IN PROGRESS | S hiển thị chuỗi có ký hiệu HTML và alt. Chưa phủ chat, markdown và báo cáo. |
| SEC08 | SSRF | PASS FIXTURE | PASS FIXTURE | Kế thừa kết quả và giới hạn chương 41. |
| SEC09 | Webhook và replay | IN PROGRESS | IN PROGRESS | Nonce bền SQLite và kiểm Node. Còn xoay khóa nhiều site. |
| SEC10 | Giới hạn tải | IN PROGRESS | IN PROGRESS | Kế thừa kết quả và giới hạn chương 41. |
| SEC11 | Dữ liệu cá nhân | IN PROGRESS | IN PROGRESS | Kế thừa kết quả và giới hạn chương 41. |
| SEC12 | Media | IN PROGRESS | IN PROGRESS | S kiểm checksum và thumbnail, thiếu media đa tenant. |
| SEC13 | Audit | IN PROGRESS | IN PROGRESS | V theo dõi lệnh đến ACK, thiếu đối chiếu toàn bộ chuỗi audit. |
| SEC14 | AI | IN PROGRESS | IN PROGRESS | A và B kiểm công cụ, chưa chạy qua Fashion. |
| SEC15 | Chuỗi phụ thuộc | BLOCKED | BLOCKED | M thống kê license cục bộ, thiếu advisory hiện hành. |

<a id="lab46"></a>
### Bàn giao và giới hạn trải nghiệm

Tại D:\Atelier-Next dùng npm.cmd run integration:build khi cần dựng lại, npm.cmd run integration:start, npm.cmd run integration:health và npm.cmd run integration:stop ở cửa sổ thứ hai. Đợi launcher xác nhận dừng. Chỉ dùng tài khoản thử trong .atelier\integration-lab\next\.atelier\bridge\lab-accounts.json.

1. Dùng hồ sơ trình duyệt riêng cho từng vai trò. http://admin-lab.localhost:3800/admin → Website hiển thị site đã kết nối. Lab chính ở READ_ONLY, epoch 10, watermark 30 và 30 ACK. Cả content, commerce và ai thuộc Fashion. Cụm đã dừng. Khi site đã tồn tại không tạo lại, không tách để thử lại wizard. Ở lab trống, Admin xem trước và Reviewer duyệt hash bằng phiên riêng.
2. Để trải nghiệm bản sao đã thử, thêm -- --rehearse vào cuối cả bốn lệnh. Chỉ chạy một cụm một lúc vì dùng cùng cổng. Tài khoản tương ứng nằm dưới .atelier/integration-lab/m2/.atelier/integration-lab/next/.atelier/bridge/lab-accounts.json. Đây là bản sao giữ cả dữ liệu thử trước đó. Không lấy tài khoản của lab chính.
3. Trong Admin chọn **Chuyển nội dung sang Next**, xác nhận và đợi ACTIVE. Tại http://shop-lab.localhost:3800/owner chọn **Làm mới**, tạo danh mục mới khi cần. Chọn **Tạo sản phẩm**, nhập SKU riêng, tên, nhóm, mô tả, màu và cỡ, ảnh phù hợp từng màu. Lưu nháp. Bản nháp chưa bán được.
4. Với tài khoản fashion vào http://fashion-lab.localhost:3801/app/settings, tải lại nháp, nhập giá và số lượng từng biến thể, chọn **Xác nhận giá và tồn mẫu**. Ca U đã kiểm thao tác trên biểu mẫu và đối chiếu dữ liệu qua API. Tại Admin chọn **Đối chiếu lại**, Owner làm mới và **Duyệt và công bố**.
5. Mở http://fashion-lab.localhost:3801/shop, lọc nhóm, kiểm màu, kích cỡ, ảnh, giỏ và URL chi tiết. Đổi thứ tự ảnh bằng nháp mới rồi duyệt lại. http://shop-lab.localhost:3800/staff chỉ xem trong phạm vi được cấp. Không thử thu tiền, tạo vận đơn hoặc gửi marketing ra ngoài.
6. Nếu có lệnh DEAD do phiên đã hết, kiểm bản xem trước, đúng Owner duyệt lại rồi Admin tra biên nhận. Không phát lại khi chưa rõ kết quả. Kiểm mọi lệnh đã ACK, bỏ nháp không cần, lưu trữ sản phẩm thử nếu muốn rồi chọn **Trả nội dung về Fashion**. Thao tác này đổi quyền ghi, không tự hoàn nguyên thay đổi đã công bố. Kiểm READ_ONLY và storefront trước khi dừng.
7. Kịch bản 35 bước chưa đạt xuyên suốt. Chỉ dùng phần nội dung trên. Bước AI Product qua Fashion, bước chuyển M3, nhập kho từ Next, Guest Checkout qua Next, xử lý đơn, vận chuyển, hoàn tiền, AI, Marketing, báo cáo và quota tích hợp chưa bàn giao. Không nhập tài khoản thật hoặc dùng dữ liệu cá nhân.

### Thứ tự tiếp tục

Đóng các khoảng trống M2 về đường ghi, SKU đã tham chiếu, giỏ đã lưu, cache, phục hồi worker và đồng thời. Tiếp theo kiểm toàn cụm giao dịch, Guest Checkout, chống ghi trùng, đối soát hai sổ và trả quyền sau commit trên bản sao. Chỉ sau cổng M3 mới mở AI xuyên giao diện. Cần duyệt riêng D09, phạm vi dữ liệu, chính sách giá vốn và ngưỡng vận hành trước các bước tương ứng. T69 chờ chủ nền tảng. T70 chưa có phản hồi thực tế. Không có phê duyệt phát hành.

<a id="kq47"></a>

## Chương 47. Kiểm định khóa nội dung, đơn COD và khôi phục trên bản sao ngày 15/12/2026

**M0 và M1 đạt trên fixture. M2 còn mở. M3 và M4 khóa chuyển quyền.** Lab chính đã dừng, READ_ONLY, nội dung, giao dịch và AI đều do Fashion ghi. Chỉ dùng shop mẫu. D01–D08 giữ nguyên. D09 vẫn BLOCKED. Không dùng shop default, trial, dịch vụ thật hoặc thay đổi DNS. Không phát hành.

[Kết quả](#kq47) · [Bằng chứng](#ev47) · [Giao dịch](#cod47) · [Đo tải](#load47) · [71 công việc](#tasks47) · [69 ca kiểm](#checks47) · [Chạy thử](#lab47)

| Nhóm | Tổng | PASS FIXTURE | IN PROGRESS | BLOCKED | NOT TESTED | FAIL hiện tại | PASS toàn phạm vi |
|---|---|---|---|---|---|---|---|
| T | 71 | 21 | 45 | 4 | 1 | 0 | 0 |
| IT | 32 | 6 | 22 | 4 | 0 | 0 | 0 |
| DM | 22 | 10 | 10 | 2 | 0 | 0 | 0 |
| SEC | 15 | 3 | 11 | 1 | 0 | 0 | 0 |

T29 đã có thêm bằng chứng cache, giỏ cũ và hiển thị. IT11 và IT27 đạt trong phạm vi thử dưới đây. IT10, IT14 và DM12 chuyển sang đang kiểm. Còn 50 công việc chưa đạt trên fixture. T36 và T56 chưa đủ phụ thuộc. T50 chờ chính sách tài chính. T69 đợi trải nghiệm, T70 chưa có phản hồi. Không thay đổi 62 ID của MASTER_CHECKLIST.csv.

### Nhật ký mã nguồn và cách ly

Fashion từ dad1f07 qua 854ebd3, 4b5cafb tới ba182ef. Next từ hồ sơ dd1ce65 qua 584649d, f7419d9, 7f3d989 tới ba3e6c6. Sau hồi quy chỉ bổ sung kiểm thử 464cac8, aca795c và edb8495. Hai bộ mã ứng dụng giữ nguyên. Dùng git log -1 cho commit hồ sơ. Đã kiểm git bundle verify hai kho, giữ nguyên hai tệp ngoài Git có từ trước và refs cục bộ.

Bản sao trước thay đổi trong gate47/cold. Dữ liệu diễn tập trong m2/.atelier/integration-lab tách khỏi lab chính. Mỗi cụm có PG, SQLite, tài khoản, media và tiến trình riêng, dùng luân phiên cùng cổng. Giai đoạn gián đoạn có bản ghi phiên cũ, đã giữ bản ghi, kiểm tiến trình và cổng trước khi cho bản diễn tập phục hồi. Không xóa SQLite, WAL hay DB phục hồi. AI egress disabled, dữ liệu và dịch vụ mô phỏng. Chưa xác nhận cách ly egress ở cấp hệ điều hành. Không sửa firewall.

Next sửa apps/api/src/integration/controller.ts, service.ts và scripts/integration/cluster.mjs. db/integration/025_peer_identity.sql chỉ cho phép thêm bộ định danh cố định của peer, không cấp hostname thật hay tạo tenant tự động. I thử hai site chung ID sản phẩm và event, hai đích khác nhau, sai tenant bị từ chối 42501, thiếu binding đọc 0 dòng, peer được rollback. M kiểm 25 checksum SQL theo LF, gồm 21 migration nền và 022–025 riêng lab. PostgreSQL 107 bảng public, 90 FORCE RLS. SQLite lab chính 74 bảng người dùng, quick_check ok. M ghi epoch nội dung 10, watermark 30, 30 ACK. Không có API công khai mới.

Fashion sửa server/integration-lab.mjs, lab-studio.mjs, index.mjs, thêm commerce-lab.mjs và mở rộng tests/integration-lab.test.mjs. Next dùng tests/integration/bridge.mjs, studio.mjs, worker-crash.mjs, adapter-load.mjs, checkout-browser.mjs, committed-delta.mjs, restore-fashion.mjs, site-isolation.mjs, quota-race.mjs, content-fence.mjs và verify-record.mjs.

<a id="ev47"></a>
### Đối chiếu bằng chứng

Gốc đường dẫn là .atelier/integration-lab. docs/completion/evidence/integration-lab.json giữ dữ liệu chương trước trong history, ánh xạ bản build cũ vào gate47/build46.json. Đã đọc lại 192 tệp đối chiếu SHA-256, gồm các bằng chứng cũ, hai bundle, log hồi quy và ảnh. Hai bản dựng đều khớp 382 tệp với mã nguồn. Hash nguồn 49b4f468215070e09c7d08d5bccc34cabeb82632982d681e5063bf04feac9527. Hash fixture theo lần kiểm, không giả định một snapshot cho cả phiên. Tệp runtime và tài khoản chỉ ở máy cục bộ.

| Mã | Đường dẫn | SHA-256 tệp |
|---|---|---|
| S | m2/.atelier/integration-lab/checks-1797295074558/checks.json | 05639bf66390a044f9732eaaddde543283dc07aeba8c8c47421f3846d392cf12 |
| R | m2/.atelier/integration-lab/checks-1797295105325/checks.json | 6176329b8c9c2adb6e6f78a1e5900dde4e85270aa5fe5e2411b68d93d66b4c0a |
| V | m2/.atelier/integration-lab/checks-1797295118215/checks.json | f83ad11c538d35a7e5948af5b8cb7c6a3103de37b9d8af769b5d08beacdb7b40 |
| L | m2/.atelier/integration-lab/checks-1797295134234/checks.json | 769d96f22a25da81abfccd1f5225b7926f0b44a5ce9b4b43ae5c7af7a1c44d72 |
| G | m2/.atelier/integration-lab/checks-1797295260038/checks.json | 35e8b417af2d4ab7d03fdff35a0d26619892edc8702aab8e3d5196bafd266e25 |
| U | m2/.atelier/integration-lab/checks-1797295225161/checks.json | 09004869d8704d1ed3ca70b91ddc4410662162d4f7318b27e10059b7cfa7ae11 |
| C | m2/.atelier/integration-lab/atelier_restore_cbac3a39ec67.json | 5d379cc47f5f3d3db01edbd873f11dd659a0e80292452f2028abcd109abeac77 |
| I | m2/.atelier/integration-lab/peer-1797294988566.json | 4d987adb73a62dfb938c933469b37190e809d6786319541dfc5b8f528df8d8bb |
| B | m2/.atelier/integration-lab/rehearsal-1797295043701.json | 6f35d23771014d9aa09eca332cd1c982f16186fb61f534b4c8eca7d99200347f |
| A | m2/.atelier/integration-lab/rehearsal-1797295047578.json | a9df1d8f18593c3510b7a2fa86861f261e0bde490f4773e02e8162f3516b6125 |
| H | m2/.atelier/integration-lab/perf-1797295278516.json | 339f39d6cc9906844fab85e047ef862b97f29a99740f0e4f5a68c1fa873bee8d |
| P | checks-1797297869878/checks.json | 7a7336e1c4ca47ef9aad21bae85dfeb036ea9642cc1b0ea1018d22241088dcee |
| M | gate47/main-state.json | ed1ce9229752bf5edf87770206c17b402ce81c7b42e502688c560d1c1d31ce37 |
| W | gate47/write-paths.json | f36bbb3129a0d7680912b0c9c428bf6caaf051a3ba849c717a334564b044b39f |
| F | fence-WNVxRS/evidence.json | baf50d6999d079026daa0d0aef18c9f84cac1f91aa53c8ba988b1ce03f37065a |
| X | history-czN5TE/evidence.json | a1be25bd962c18f36ffe099aa3be44743ad16b63429d88252d9baf2d5b70cda5 |
| Y | m2/.atelier/integration-lab/checks-1797322728586/checks.json | 388ae1f5b894db944ed7aeaf0fb0b4dd249abc818ec5fdcd23f5f3f41643f7ce |

P kiểm lab chính bằng bridge.mjs read. Trong thư mục .atelier/integration-lab/m2, gọi node D:/Atelier-Next/tests/integration/bridge.mjs với các đối số studio forms (S), crash (R), content recovery expire (V) hoặc load (L). Đây là thử nghiệm có thay đổi trạng thái trên bản diễn tập, không chạy trong phiên người dùng. G là kiểm trả quyền sau khôi phục profile. U chỉ ghi nhận nhóm đang được dùng, không tính là lần chạy đầy đủ. H dùng measure.mjs. I dùng site-isolation.mjs. A và B dùng rehearsal.mjs theo gói. F chạy node tests/integration/content-fence.mjs tại gốc khi hai cụm dừng.

### M2 và giới hạn của khóa ghi

W đối chiếu 83 tệp máy chủ Fashion và 61 tệp API Next. Có 10 và 12 tệp chứa lệnh ghi theo mẫu tìm kiếm. Các vị trí cần rà soát tiếp gồm khởi tạo, service kho, media, operations, tenant, AI, duyệt, catalog, provisioning và hàng đợi. Kiểm kê SQL tĩnh không chứng minh đã chạy từng nhánh.

S chặn sáu đường ghi sản phẩm, album, thương hiệu, tải và gỡ media. F thử trên snapshot SQLite bổ sung khi hai launcher đã dừng. 25 lệnh bị chặn gồm trường nội dung, thêm và xóa, cấu trúc biến thể, khóa shopName và ảnh. Thay giá, đổi tồn của Fashion và sửa tên sau khi trả quyền đều thực hiện được. Phép thử hoàn tác và kiểm hash, FK, integrity_check. Đây là kiểm chính sách ghi, riêng biệt với rollback sau commit.

S kiểm nháp, cấp giá 420.000 từ Fashion, tồn 1/2/3/4 theo bốn biến thể, duyệt, công bố, xem theo màu, liên kết sâu, điều hướng, lưu trữ, khôi phục và ngừng biến thể L/Xanh. Bảo toàn mã cũ, từ chối đổi màu và cỡ dưới cùng định danh, từ chối revision cũ. Giỏ đã lưu còn dòng hàng, chặn đặt khi ngừng bán, quote bị từ chối khi lưu trữ. Ảnh nối lại giữ hash. Service worker kiểm soát trang, không cache API và uploads trong ca thử. Kiểm chiều rộng 360, 375, 390, 768, 1024, 1280, 1440 và 1920 px cho trang khách và Owner. Chưa kết luận offline toàn diện, native, trình đọc màn hình hoặc tương đương mọi URL.

R ngắt đúng worker lab sau commit SQLite, trước khi ghi ACK. Launcher khởi động lại một lần, lệnh 153 chỉ có một receipt và tăng revision một lần, phục hồi sau 1.474 ms. V kiểm thu hồi phiên, DEAD, xác nhận lại, UNKNOWN và tra receipt trước ACK. Kiểm trả quyền, epoch cũ, hash ba shop demo. Khi trả quyền với phiên bản cũ, nhận 409, phải đọc lại trạng thái. G đã kiểm trả về READ_ONLY. U chặn bỏ nhóm Vải 3cb25f còn liên hệ với hai mẫu lưu trữ, giữ nguyên liên kết. X và Y dưới đây bổ sung hai ca lịch sử và tranh chấp. Còn đường ghi gián tiếp và tải khi DB gián đoạn.

X chạy node tests/integration/history-fence.mjs atelier_restore_cbac3a39ec67 trên bản sao C khi cả hai cụm dừng. Đưa tồn về 0 trong giao dịch thử để loại trừ điều kiện tồn dương. Service studio từ chối bỏ biến thể đã bán với IN_USE, cho phép bản nháp bỏ biến thể đối chứng chưa có đơn và chặn công bố ở epoch khác. Đã đối chiếu nội dung đơn, hoàn tác phép thử và kiểm dấu vân tay dữ liệu.

Y chạy bridge.mjs race trong bản diễn tập. Gửi hai yêu cầu cùng phiên bản ở từng bước khóa, sửa thương hiệu và trả quyền. Mỗi cặp có đúng một 201 và một 409. Từ chối dùng lại lệnh cũ sau khi trả quyền. Chỉ tăng 4 số thứ tự gồm khóa, sửa, khôi phục thương hiệu và trả quyền. Đã so toàn bộ danh mục, thương hiệu và hash ba shop demo. Kết thúc READ_ONLY, epoch 38, watermark 171. API, worker, web và Fashion hoạt động khi kiểm health, đã dừng sau kiểm và không còn cổng lab lắng nghe. Chưa bao phủ toàn bộ lịch xen kẽ của worker, thao tác ngoài cổng và SKU nhận thêm giao dịch trong lúc chờ duyệt.

<a id="cod47"></a>
### M3 trên bản sao có commit

C dùng một khách, một SKU và hai cơ sở dữ liệu tạm. Không chuyển quyền liên kết đang hoạt động. Máy chủ con chỉ nhận cấu hình test, loopback, tiến trình cha và đường dẫn gate47 dành cho lần kiểm. Khóa ba loại lệnh trên 10 bảng nguồn trước khi phục vụ. SPA đi từ /shop tới sản phẩm, giỏ và COD. Express giữ các đường GET /api/products/page, /api/sales/catalog/:id, POST /api/checkout/quote, /api/orders, GET /api/checkout/requests/:key và /api/guest/orders. Cổng POST /internal/fixture/v1 chỉ sống trong tiến trình kiểm thử, ký yêu cầu và phản hồi, ràng buộc scope, thời gian, nonce và guest. Cổng gọi dịch vụ Next đã biên dịch, PostgreSQL theo tenant với atelier_app. Chưa phải tuyến NestJS được bật trong launcher.

Một lần gián đoạn trước commit được tra lại 404 trước khi thử lại. Mất phản hồi sau commit được phục hồi bằng cùng khóa. Hai yêu cầu lặp song song cùng ID đơn, thay số lượng bị 409 do điều kiện kiểm tra của gateway, khách khác bị 403. Dòng ERR_ASSERTION trong cod6.log ứng với ca cố ý gửi sai số lượng. Cần kiểm thêm cạnh tranh ngay lần tạo đầu tiên, nhiều khách, người đăng nhập, nhiều SKU, hết hạn quote, khởi động lại gateway và quy trình Staff. Quyền xác thực cũ giữ ở Fashion.

| Chứng từ | Kết quả đã đối chiếu |
|---|---|
| Phiếu nhập | Tồn đầu 12, nhận 1 hợp lệ, từ chối 1, phát lại không cộng lần hai |
| Đơn hủy | CANCELLED, thu 0, hoàn 0 |
| Đơn guest | 590.000 tiền hàng và 25.000 giao hàng. Tồn khả dụng 13 → 12 |
| COD | Thu 615.000, giao DELIVERED, tra lại tại Fashion qua API khách |
| Trả hàng | Một khoản hoàn 590.000. Tồn cuối 13, giữ 0. Chênh lệch thu và hoàn 25.000 khớp phí mẫu |

Xử lý phiếu, hủy, giao, thu, trả và hoàn bằng dịch vụ Next với vai trò Owner trên DB thử. Phần đặt hàng đã đi qua trình duyệt. Chưa kiểm xử lý nghiệp vụ bằng Staff Portal, MyOrders với mọi trạng thái hoặc thanh toán Mock online qua cùng tuyến. Không suy ra doanh thu, giá vốn hay lợi nhuận chính thức từ số tiền còn lại.

### Khôi phục sau commit

Bản sao SQLite mới dùng API backup để lấy cả trạng thái WAL. Áp delta từ chứng từ đã commit vào bảng nghiệp vụ Fashion trên bản sao độc lập, giữ ID sản phẩm và biến thể. Bao gồm phiếu nhập, hai đơn, metadata, vận chuyển, trả hàng, tài chính, ba dòng sổ kho và nhật ký ánh xạ. Kiểm quan hệ, tiền từng đơn, tồn cuối và khả năng đọc sau mở lại. Phát lại thêm 0 dòng. Xung đột bị từ chối. Fashion khởi động độc lập, đọc đúng giá, tồn và /shop, sau đó kiểm lại dữ liệu.

**Chưa hoàn tất trả quyền sau commit.** Đơn còn giao và yêu cầu trả muộn mô phỏng đều chặn mở ghi. Không ghi đè snapshot cũ. Không mở nguồn ghi trên bản bị khóa. Cần phân tuyến theo chủ chứng từ, xử lý delta ngoại lệ, khóa Next, kiểm số dư và epoch trên chính cặp đã chuyển, sau đó mới trả quyền. T36, T56 và DM22 chưa đạt.

### M4 và quản trị

A và B dùng dịch vụ Next trong transaction thử. Professional hoàn tất Sales, Customer Service, Operations, Supplier, Analytics và Owner. Product cùng Marketing đợi duyệt, Business từ chối Marketing theo quyền gói. Kiểm bàn giao và retention ở Next. C chạy hai yêu cầu tranh một đơn vị quota, một được cấp, một bị chặn, hai lần quyết toán cho một dòng usage, giữ cuối 0, chi phí 0. H đo SSE bàn giao Fashion riêng. Chưa nghiệm thu tám Agent qua SPA, Express, Gateway và SSE hoặc đủ tám màn hình Owner/Staff. Chưa chuyển Marketing, quản trị đơn, báo cáo tích hợp và SaaS Billing. Giữ Groq Free, openai/gpt-oss-20b, ngân sách 0 VNĐ, không fallback trả phí, Facebook Mock và lưu hội thoại 30 ngày.

<a id="load47"></a>
### Tải loopback và hồi quy

| Sync qua adapter | Client | Mẫu | P50 ms | P95 ms | P99 ms | Lệnh/s | Lỗi |
|---|---|---|---|---|---|---|---|
| READ_ONLY | 1 | 25 | 57.76 | 73.18 | 73.63 | 17.77 | 0 |
| READ_ONLY | 5 | 30 | 83.62 | 223.39 | 255.15 | 44.36 | 0 |
| READ_ONLY | 10 | 60 | 211.07 | 250.32 | 289.86 | 44.95 | 0 |
| ACTIVE | 1 | 25 | 59.55 | 70.11 | 70.46 | 17.26 | 0 |
| ACTIVE | 5 | 30 | 89.49 | 102.59 | 116.47 | 54.21 | 0 |
| ACTIVE | 10 | 60 | 162.48 | 243.52 | 251.6 | 54.8 | 0 |

P95 ACTIVE ở 10 client giảm từ 434,49 ms trong chương 46 xuống 243,52 ms. Đọc snapshot đã ký trước khi khóa hàng, kiểm lại phiên bản khi ghi và tránh ghi lại ánh xạ khi digest không đổi. Mã cũ giữ khóa qua thời gian chờ Fashion và lặp ghi. Đây là nguyên nhân khả dĩ. Tải nền khác nhau giữa các lần. P95 từng đoạn mới gồm đọc 128,59 ms, khóa 1,52 ms, ghi và dựng trạng thái 15,87 ms. Không cộng các phân vị. Ping SQL 50 lần P95 0,30 ms. Queue tại lúc đo có 164 lệnh, pending 0, lag P95 562,23 ms. Chưa đo thông lượng worker khi hàng đợi lớn.

L lấy mẫu CPU tích lũy và working set trước và sau loạt lệnh. API 3,28 → 3,63 giây CPU và 118 → 151 MB, worker 1,19 → 1,30 giây và 118 → 130 MB. Heap trình đo 62 → 107 MB. RAM trống sau đo khoảng 703 MB, dừng ở 10 client. H đo 150 lần đọc mỗi chế độ, P95 độc lập 5,21 ms, liên kết 16,55 ms. Năm lần SSE bàn giao mỗi bên P95 35,00 và 39,69 ms. Không có lỗi trong các mẫu L và H. Chưa đặt ngưỡng thương mại hoặc đo tải M3, M4 qua gateway.

| Bộ kiểm | Kết quả | Log trong gate47 |
|---|---|---|
| Fashion Node và Chrome | 166/166 và 79/79 | f-node.log, f-chrome.log |
| Next Vitest | 226/227, S5-08 quá 35 giây. Nhóm hạ tầng chạy lại 3/3, chạy lại toàn bộ 227/227 | n-core.log, n-infra.log, n-core2.log |
| Next Edge | 34/35, UX4-02 quá hạn khi máy ngủ 07:47–08:21. Chạy lại toàn bộ 35/35 | n-edge.log, n-edge2.log |
| Next preflight | 2/2 | n-preflight.log |
| HTTPS staging Next riêng | 200 đúng storefront, 421 sai host, 404 truy cập vòng, 403 sai origin, cookie Secure | n-tls.log |

Giữ nguyên thời hạn và assertion. Chưa kiểm HTTPS đồng thời cho hai site, chu kỳ khóa máy, media riêng, native và trợ năng bằng thiết bị. Chưa đủ nguồn advisory hiện hành. Chạy node tests/integration/verify-record.mjs khi đã dừng hai cụm để so lại SHA-256, 140 dòng, phụ thuộc chương 29, CSV và hai bản dựng. npm.cmd run verify:docs kiểm hồ sơ tổng hợp. npm.cmd run verify:secrets kiểm theo phạm vi trình quét.

<a id="tasks47"></a>
### Trạng thái hiện hành của 71 công việc

Giữ phụ thuộc gốc. Dòng có tiền tố Ch.46 dùng bằng chứng và mã tham chiếu chương 46. Trạng thái fixture chỉ áp dụng ca đã nêu. Các bước liên quan dữ liệu thật vẫn chịu D09 và phê duyệt riêng.

| ID | Phạm vi | Phụ thuộc T | Trước | Hiện tại | Quan sát | Giới hạn hoặc việc kế tiếp |
|---|---|---|---|---|---|---|
| T01 | Đọc lại báo cáo, lập biên bản phạm vi, shop, người duyệt và ngoại lệ | DUYỆT | PASS FIXTURE | PASS FIXTURE | Ch.46 • D09 giữ nguyên | Chờ lựa chọn và quyền quản lý shop thật |
| T02 | So Git hai kho, bảo toàn untracked và checkpoint riêng sau khi được phép | T01 | PASS FIXTURE | PASS FIXTURE | Hai HEAD và bundle trong gate47. Tệp ngoài Git được giữ | Chỉ bản sao kỹ thuật trong lab |
| T03 | Sao lưu mã và ref, kiểm hash bản giải nén độc lập | T02 | PASS FIXTURE | PASS FIXTURE | Hai HEAD và bundle trong gate47. Tệp ngoài Git được giữ | Chỉ bản sao kỹ thuật trong lab |
| T04 | Sao lưu SQLite nhất quán, PG, media, registry và cấu hình tách bí mật | T02 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Giữ kết quả chương 33 | Chưa cấp phép sao lưu shop thật |
| T05 | Tạo cụm cô lập, role, host, port và fixture không egress | T03, T04 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Bản sao m2, build khớp lab chính | Xác minh thêm egress cấp máy |
| T06 | Diễn tập restore, so manifest, xác nhận đường về độc lập | T05 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Giữ kết quả chương 33 | Kiểm thêm cụm có chứng từ sau tích hợp |
| T07 | Chụp baseline UI, API, luồng đặc thù và ba shop mẫu | T06 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Giữ kết quả chương 33 | Thiết bị thật chưa thử |
| T08 | Thiết kế schema mới cho registry ngoài, khóa duy nhất, RLS và audit | T07 | PASS FIXTURE | PASS FIXTURE | M, I • 025 giới hạn thêm danh tính peer, RLS từ chối sai tenant | Chỉ binding cố định thử nghiệm |
| T09 | Xác minh quyền nguồn, hostname, prefix và tạo map tenant thử | T08 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Giữ kết quả chương 33 | D09 khóa xác minh ngoài lab |
| T10 | Quản lý cấu hình driver, phiên bản, scope, epoch và client server | T08 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Giữ kết quả chương 33 | Kho khóa và vòng đời nhiều client chưa có |
| T11 | Bổ sung wizard ON01–18, tách provision và phê duyệt hash | T09, T10 | IN PROGRESS | IN PROGRESS | Ch.46 • Giữ kết quả chương 33 | Thiếu khám phá động, bàn giao và ký nhận |
| T12 | Xây inbox, outbox delivery, kiểm lặp, gap và checkpoint sự kiện | T10 | PASS FIXTURE | PASS FIXTURE | Node Fashion, R, V • gap, epoch, lặp, conflict hash, crash và DEAD | Đồng bộ nội dung fixture |
| T13 | Bảng theo dõi lag, health, lỗi, cách ly, pause và thu hồi | T12 | IN PROGRESS | IN PROGRESS | L, V • hàng đợi, lag, UNKNOWN và DEAD | Thử revoke và detach đồng thời |
| T14 | Kiểm chuyển quyền, chặn ghi cả hai phía khi mất kết nối, thử detach | T11, T13 | IN PROGRESS | IN PROGRESS | W, S, F, R, V, X, Y • 25 chặn tại SQLite, API và epoch | Thiếu kiểm động từng job, service, import và AI |
| T15 | Chốt từng cột DM, phân loại bí mật, chứng từ và các trường phải giữ | T14 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Giữ kết quả chương 33 | Rà lại giá trị khi có nguồn được phép |
| T16 | Bộ kiểm tra nguồn, JSON, slug, trùng, tiền, ngày và quan hệ | T15 | IN PROGRESS | IN PROGRESS | Ch.46 • D phân loại 13 dòng | Phủ JSON ngoài danh mục |
| T17 | Tạo external_ids và tra cứu ngược theo site, tenant, loại và ID | T16 | PASS FIXTURE | PASS FIXTURE | I • hai tenant cùng mã có hai đích | Chưa mở site thứ hai thật |
| T18 | Map ảnh màu, thumbnail, hash, alt, định dạng và URL | T17 | IN PROGRESS | IN PROGRESS | S • gỡ, nối lại media và giữ hash | Thiếu đầy đủ media riêng tư và ảnh hỏng |
| T19 | Map subject, guest, SKU, đơn, trạng thái và receipt | T17 | IN PROGRESS | IN PROGRESS | C • dòng đơn, giao, phiếu nhận và hoàn trên bản sao | Thiếu nhiều dòng, tài khoản và đơn mở |
| T20 | Viết công cụ nhập thử theo lô, manifest và reject, không phát tác dụng ngoài | T18, T19 | IN PROGRESS | IN PROGRESS | Ch.46 • Giữ kết quả chương 33 | Chưa nạp bảng giao dịch |
| T21 | Dry-run hai lượt, ngắt giữa lô, kiểm RLS, số lượng và FK | T20 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Import có ngắt, tiếp tục, phát lại và undo | Bảo toàn staging thử |
| T22 | Đối chiếu từng SKU, tổng đơn, COD, phí, hoàn và giá vốn | T21 | IN PROGRESS | IN PROGRESS | C • 615.000 thu, 590.000 hoàn, phí 25.000 | Cần nhiều SKU và kỳ, thử sai lệch tiền |
| T23 | Kiểm reverse delta, phục hồi và ký biên bản DM01–22 | T22 | IN PROGRESS | IN PROGRESS | C • nhập delta vào schema nghiệp vụ và chạy độc lập | Đơn mở, hàng trả muộn và trả quyền trên nguồn đóng băng |
| T24 | Dựng adapter đọc ở F và endpoint N, schema lỗi, scope, health | T23 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Giữ kết quả chương 33 | Chỉ giao thức fixture, không mở quyền ngoài |
| T25 | Thử M1 đối chiếu snapshot có version. Không ghi nguồn | T24 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Giữ kết quả chương 33 | Chưa nghiệm thu nguồn thật |
| T26 | Thiết kế phiên máy và người, khách kích hoạt, liên kết và reset fixture | T25 | IN PROGRESS | IN PROGRESS | Ch.46 • Giữ kết quả chương 33 | Cần kích hoạt lại và thu hồi phiên người dùng |
| T27 | Thử guest, chặn trùng tài khoản, map staff và khóa tài khoản | T26 | IN PROGRESS | IN PROGRESS | Ch.46 • Giữ kết quả chương 33 | Chưa ánh xạ quyền và tài khoản liên hệ thống |
| T28 | Đồng bộ mẫu, danh mục, SKU, thuộc tính, album và trạng thái công bố | T25 | PASS FIXTURE | PASS FIXTURE | S, V, U • bản nháp, 4 biến thể, ảnh, lưu trữ, nhóm đang dùng | Giữ giới hạn catalog mẫu |
| T29 | Kiểm cache, phân trang, tìm kiếm và tương đương UI trước M2 | T28 | IN PROGRESS | PASS FIXTURE | S và hồi quy Fashion • giỏ lưu, cache PWA, lọc, URL, album, phân trang | Chỉ luồng mẫu, chưa chứng nhận native hay mọi URL cũ |
| T30 | Xây hồ sơ khách, địa chỉ và hai giỏ có kiểm phiên bản | T27, T29 | IN PROGRESS | IN PROGRESS | S, C • giỏ cũ, SKU ngừng và checkout khách | Chưa chuyển giỏ đăng nhập và giỏ AI |
| T31 | Map NCC, nhập, điều chỉnh và giữ kho, đối chiếu số dư | T29 | IN PROGRESS | IN PROGRESS | C • xác nhận lặp một phiếu nhập, sổ kho | Thiếu nhập và điều chỉnh từ Owner qua cầu nối |
| T32 | Tích hợp quote, giá, xác nhận đơn và recover theo key | T30, T31 | IN PROGRESS | IN PROGRESS | C • guest từ SPA, lỗi hai phía commit, lặp cùng key | Chưa kiểm buyer xuyên SPA, thay phí, hết hạn và 40/41/50 dòng |
| T33 | Thanh toán thử, COD, đối soát và hàng đợi UNKNOWN | T32 | IN PROGRESS | IN PROGRESS | C • một COD đã thu và đối soát | Cần callback thanh toán Mock, sai tiền và đến muộn |
| T34 | Vận chuyển thử, trạng thái, nhãn và phiếu, tra đơn cũ | T32 | IN PROGRESS | IN PROGRESS | C • giao thủ công, đọc lại DELIVERED qua Fashion | Thiếu luồng lỗi, in và Staff |
| T35 | Hủy, kiểm nhận trả, nhập lại và hoàn thử có duyệt | T33, T34 | IN PROGRESS | IN PROGRESS | C • hủy, trả, hoàn và so sổ | Chưa xử lý đầy đủ hàng lỗi và hoàn từng phần |
| T36 | Diễn tập chuyển nguyên cụm M3, khóa nguồn cũ và thử rollback | T35 | BLOCKED | BLOCKED | C • 30 trigger trên bản riêng, writerTransferred=false | Chờ M2, khóa toàn cụm và bàn giao ngược |
| T37 | Bảo toàn marketing, opt-out, lịch và CSV. Cấm phát thật | T29 | IN PROGRESS | IN PROGRESS | Ch.46 • Giữ kết quả chương 33 | Cần đối chiếu lại sau khi nối giao dịch |
| T38 | Hợp đồng chat, SSE, usage, quota, phê duyệt, TTL và audit fixture | T36 | IN PROGRESS | IN PROGRESS | A, B, H • Agent Next và SSE Fashion riêng | Chưa có SSE xuyên hai hệ thống |
| T39 | Sales tra SKU, phối đồ, giá và giỏ đúng shop | T38 | IN PROGRESS | IN PROGRESS | Ch.46 • B và A kiểm dịch vụ Agent | Cần thẻ và phối đồ trong cùng phiên F |
| T40 | Customer Service kiểm chủ đơn, chuyển người và ngừng bot | T38 | IN PROGRESS | IN PROGRESS | Ch.46 • B và A kiểm dịch vụ Agent | Cần nhận cuộc và dừng bot xuyên hệ |
| T41 | Product tạo nháp và kiểm version trước khi duyệt | T38 | IN PROGRESS | IN PROGRESS | Ch.46 • B và A kiểm dịch vụ Agent | Cần đồng bộ bản nháp và version |
| T42 | Marketing dùng nội dung đã duyệt với Facebook Mock | T37, T38 | IN PROGRESS | IN PROGRESS | Ch.46 • B và A kiểm dịch vụ Agent | Cần lịch chiến dịch F, không gửi thật |
| T43 | Operations đọc đúng số tồn và báo bất thường | T38 | IN PROGRESS | IN PROGRESS | Ch.46 • B và A kiểm dịch vụ Agent | Cần cảnh báo theo sự kiện F |
| T44 | Supplier Assistant so chứng từ nhập và đề nghị mua | T38 | IN PROGRESS | IN PROGRESS | Ch.46 • B và A kiểm dịch vụ Agent | Cần đề xuất liên kết nhà cung cấp |
| T45 | Analytics phân tích kỳ có đủ dữ kiện và cảnh báo thiếu vốn | T38 | IN PROGRESS | IN PROGRESS | Ch.46 • B và A kiểm dịch vụ Agent | Chờ kiểm dữ kiện thiếu vốn và đối chiếu kỳ |
| T46 | Owner Assistant khóa theo role, trình việc cần duyệt | T38 | IN PROGRESS | IN PROGRESS | Ch.46 • B và A kiểm dịch vụ Agent | Cần tổng hợp nhiệm vụ tại portal kết nối |
| T47 | Admin liệt kê site, trạng thái đồng bộ và xem chi tiết lỗi | T14, T25 | IN PROGRESS | IN PROGRESS | Ch.46 • Giữ kết quả chương 33 | Bổ sung chi tiết sự cố và lọc nhiều site |
| T48 | Owner quản lý thương hiệu, công bố và truy vết storefront | T29, T47 | IN PROGRESS | IN PROGRESS | Ch.46 • S, U nhập nháp và duyệt công bố bằng Owner | Kiểm quản trị đầy đủ sau chuyển quyền |
| T49 | Staff Portal bám quyền từng bước và nguồn đơn | T36, T47 | IN PROGRESS | IN PROGRESS | Ch.46 • Giữ kết quả chương 33 | Chưa có xử lý đơn F |
| T50 | Bảng doanh thu, chi phí và lợi nhuận theo định nghĩa đã duyệt | T36, T45 | BLOCKED | BLOCKED | C • so tiền từng đơn, phí tách riêng | Chờ chính sách giá vốn, kỳ và phân bổ |
| T51 | Gói SaaS thử, quota, trạng thái dịch vụ và đối chiếu usage riêng | T38, T47 | IN PROGRESS | IN PROGRESS | C • tranh quota và quyết toán lặp không thu phí | Thiếu tích hợp thuê bao và hóa đơn trong portal |
| T52 | Rà audit, thông báo, accessibility và màn hình dừng kết nối | T48, T49, T50, T51 | IN PROGRESS | IN PROGRESS | Ch.46 • Giữ kết quả chương 33 | Thiếu kiểm bàn phím, AT và bàn giao |
| T53 | Unit test quy đổi, trạng thái, hash và khóa | T16, T24 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Giữ kết quả chương 33 | Duy trì bộ kiểm khi mở thêm miền |
| T54 | Contract test API, SSE, upload, lỗi và phân trang | T29, T53 | IN PROGRESS | IN PROGRESS | C, S • DTO một SKU, ký hai chiều, lỗi HTTP và media | Cần ma trận hợp đồng đầy đủ và SSE |
| T55 | Migration test DM, chạy lặp, kiểm bản lưu và FK | T23, T53 | IN PROGRESS | IN PROGRESS | I, C • peer và áp ngược chứng từ | Thiếu lô hỗn hợp và dữ liệu lịch sử |
| T56 | Integration test mua, COD, giao, trả, hoàn trên cụm riêng | T36, T54, T55 | BLOCKED | BLOCKED | C • SPA → Express → dịch vụ Next → commit → Fashion | Chờ T36, T54, T55, Staff và worker xuyên cụm |
| T57 | Tenant isolation test shop thứ tư, worker và các route riêng tư | T52, T56 | IN PROGRESS | IN PROGRESS | I, P, S • peer trùng ID, chặn sai tenant, ba shop demo | Cần cách ly media, worker và SSE đồng thời |
| T58 | Security test phòng vệ, thu hồi credential và tách realm | T57 | IN PROGRESS | IN PROGRESS | I, V, S, C và hồi quy | Xem giới hạn từng SEC |
| T59 | Synchronization test mất kết nối, lặp, sai thứ tự, khôi phục queue | T56 | IN PROGRESS | IN PROGRESS | R, V • crash sau commit, một biên nhận, DEAD và UNKNOWN | T56 chưa đạt, thiếu đứt DB và backlog lớn |
| T60 | Kiểm định tám Agent bằng fixture, quota, retention và bàn giao | T39, T40, T41, T42, T43, T44, T45, T46, T51 | IN PROGRESS | IN PROGRESS | B, A, C • hai gói, tám workflow và tranh quota | Thiếu tám Agent qua giao diện tương ứng |
| T61 | E2E Chrome và Edge, UI di động, native theo điều kiện và accessibility | T58, T59, T60 | IN PROGRESS | IN PROGRESS | S • hai màn hình ở tám kích thước và service worker | Thiếu native, screen reader và toàn bộ portal |
| T62 | Regression test hai kho, ba shop mẫu, marketing, URL và báo cáo | T37, T61 | IN PROGRESS | IN PROGRESS | Hồi quy hai kho trong chương này | Chờ T37, T61 và hồi quy sau chuyển quyền |
| T63 | Đo tải, độ trễ, queue và tiêu chí vận hành đã thống nhất | T62 | IN PROGRESS | IN PROGRESS | L, H • đồng bộ thật, đọc trực tiếp và SSE Fashion | Thiếu tải M3, M4 qua adapter và ngưỡng được duyệt |
| T64 | Rollback test trước và sau ghi, chốt sai lệch và điều kiện dừng | T63 | IN PROGRESS | IN PROGRESS | C • nhập delta vào schema nghiệp vụ và chạy độc lập | Đơn mở, hàng trả muộn và trả quyền trên nguồn đóng băng |
| T65 | Kiểm tra hồ sơ IT, xử lý lỗi và duyệt cho chạy thử riêng | T64 | IN PROGRESS | IN PROGRESS | 140 ID, hai hồ sơ, manifest và kiểm tệp | Tiếp tục theo checkpoint và cổng |
| T66 | Chuẩn bị cách start/stop hai dự án thử, xác nhận chủ nền tảng tự khởi động | T65 | PASS FIXTURE | PASS FIXTURE | M, P • build, start, health, stop cục bộ | Giữ một cụm trên cùng bộ cổng |
| T67 | Xác nhận F hiện trong Admin và map đúng một tenant | T66 | PASS FIXTURE | PASS FIXTURE | Ch.46 • Giữ kết quả chương 33 | Kiểm lại cùng chủ nền tảng |
| T68 | Thử quản lý từ N và đối chiếu từng thay đổi trên F | T67 | IN PROGRESS | IN PROGRESS | S, C • sửa từ Owner và đặt đơn trên bản riêng | Chưa quản lý giao dịch từ portal |
| T69 | Chủ shop kiểm giao diện, URL, giỏ, đơn, trạng thái và chat | T68 | BLOCKED | BLOCKED | Kịch bản thử ở cuối chương | Chờ chủ nền tảng trực tiếp trải nghiệm |
| T70 | Hướng dẫn trải nghiệm, thu phản hồi, ghi yêu cầu chỉnh sửa | T69 | NOT TESTED | NOT TESTED | Không tạo phản hồi thay người dùng | Chờ yêu cầu và kiểm chứng sau sửa |
| T71 | Cập nhật báo cáo tích hợp và hồ sơ tổng hợp sau triển khai, dừng chờ ý kiến | T70 | IN PROGRESS | IN PROGRESS | 140 ID, hai hồ sơ, manifest và kiểm tệp | Tiếp tục theo checkpoint và cổng |

<a id="checks47"></a>
### Đối chiếu 69 ca kiểm

#### Tích hợp

| ID | Phạm vi | Phụ thuộc T | Trước | Hiện tại | Quan sát | Giới hạn hoặc việc kế tiếp |
|---|---|---|---|---|---|---|
| IT01 | Onboarding | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • P dùng liên kết có sẵn. Không đăng ký lại. | Giữ giới hạn của lần kiểm trước |
| IT02 | Thương hiệu | — | IN PROGRESS | IN PROGRESS | S, V • giữ thương hiệu, đổi và hoàn nguyên, kiểm ảnh trên web | Chưa thử native |
| IT03 | Danh sách site | — | IN PROGRESS | IN PROGRESS | Ch.46 • P, S thấy site trong Admin. Chưa kiểm nhiều site. | Giữ giới hạn của lần kiểm trước |
| IT04 | Owner | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • S quyền Owner, V duyệt lại sự kiện. | Giữ giới hạn của lần kiểm trước |
| IT05 | Staff | — | IN PROGRESS | IN PROGRESS | Ch.46 • S và V từ chối Staff. Thiếu xử lý đơn. | Giữ giới hạn của lần kiểm trước |
| IT06 | Sản phẩm | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • S và U đủ ID, biến thể, ảnh, chặn trước khi duyệt và hiển thị sau công bố. | Giữ giới hạn của lần kiểm trước |
| IT07 | Giá và tồn | — | BLOCKED | BLOCKED | Ch.46 • Kế thừa kết quả và giới hạn chương 40. | Giữ giới hạn của lần kiểm trước |
| IT08 | Tài khoản | — | BLOCKED | BLOCKED | Ch.46 • Kế thừa kết quả và giới hạn chương 40. | Giữ giới hạn của lần kiểm trước |
| IT09 | Giỏ | — | IN PROGRESS | IN PROGRESS | S, C • giỏ cũ, SKU ngừng và checkout khách | Chưa chuyển giỏ đăng nhập và giỏ AI |
| IT10 | Đặt hàng | — | BLOCKED | IN PROGRESS | C • guest từ SPA, lỗi hai phía commit, lặp cùng key | Chưa kiểm buyer xuyên SPA, thay phí, hết hạn và 40/41/50 dòng |
| IT11 | Đúng một lần | — | IN PROGRESS | PASS FIXTURE | C • hai lần lặp song song cùng key về một đơn, giữ một lần, đổi số lượng bị 409 | Một SKU, gửi đồng thời sau mất phản hồi |
| IT12 | Tồn kho | — | IN PROGRESS | IN PROGRESS | C • SKU từ 12 đến 13, giữ cuối bằng 0 | Chưa đua mua SKU cuối qua Fashion |
| IT13 | Staff xử lý | — | BLOCKED | BLOCKED | Ch.46 • Kế thừa kết quả và giới hạn chương 40. | Giữ giới hạn của lần kiểm trước |
| IT14 | Khách theo dõi | — | BLOCKED | IN PROGRESS | C • đọc trạng thái khách và chặn khách khác | Chưa kiểm đủ MyOrders và giao thất bại |
| IT15 | Đổi trả và hoàn | — | IN PROGRESS | IN PROGRESS | C • hủy, trả, hoàn và so sổ | Chưa xử lý đầy đủ hàng lỗi và hoàn từng phần |
| IT16 | AI tư vấn | — | IN PROGRESS | IN PROGRESS | Ch.46 • Kế thừa kết quả và giới hạn chương 40. | Giữ giới hạn của lần kiểm trước |
| IT17 | AI bàn giao | — | IN PROGRESS | IN PROGRESS | Ch.46 • Kế thừa kết quả và giới hạn chương 40. | Giữ giới hạn của lần kiểm trước |
| IT18 | Doanh thu | — | BLOCKED | BLOCKED | Ch.46 • Kế thừa kết quả và giới hạn chương 40. | Giữ giới hạn của lần kiểm trước |
| IT19 | Quota và dịch vụ | — | IN PROGRESS | IN PROGRESS | C • tranh quota và quyết toán lặp không thu phí | Thiếu tích hợp thuê bao và hóa đơn trong portal |
| IT20 | Cách ly | — | IN PROGRESS | IN PROGRESS | I, P, S • peer trùng ID, chặn sai tenant, ba shop demo | Cần cách ly media, worker và SSE đồng thời |
| IT21 | Đứt kết nối | — | IN PROGRESS | IN PROGRESS | C, R, V • mất phản hồi và khôi phục worker | Thiếu mất DB và restart gateway giữa lệnh |
| IT22 | Khôi phục | — | IN PROGRESS | IN PROGRESS | C • nhập delta vào schema nghiệp vụ và chạy độc lập | Đơn mở, hàng trả muộn và trả quyền trên nguồn đóng băng |
| IT23 | Hồi quy F | — | IN PROGRESS | IN PROGRESS | Hồi quy hai kho trong chương này | Chờ T37, T61 và hồi quy sau chuyển quyền |
| IT24 | Ba shop demo N | — | PASS FIXTURE | PASS FIXTURE | P, S, R, V • hash ba shop trước và sau | Giới hạn fixture |
| IT25 | Hợp đồng | — | IN PROGRESS | IN PROGRESS | C, S • DTO một SKU, ký hai chiều, lỗi HTTP và media | Cần ma trận hợp đồng đầy đủ và SSE |
| IT26 | Di chuyển | — | IN PROGRESS | IN PROGRESS | I, C • peer và áp ngược chứng từ | Thiếu lô hỗn hợp và dữ liệu lịch sử |
| IT27 | Đồng bộ | — | IN PROGRESS | PASS FIXTURE | Node Fashion, R, V • gap, epoch, lặp, conflict hash, crash và DEAD | Đồng bộ nội dung fixture |
| IT28 | Tiền | — | IN PROGRESS | IN PROGRESS | C • một COD đã thu và đối soát | Cần callback thanh toán Mock, sai tiền và đến muộn |
| IT29 | Bảo mật | — | IN PROGRESS | IN PROGRESS | I, V, S, C và hồi quy | Xem giới hạn từng SEC |
| IT30 | Hiệu năng | — | IN PROGRESS | IN PROGRESS | L, H • đồng bộ thật, đọc trực tiếp và SSE Fashion | Thiếu tải M3, M4 qua adapter và ngưỡng được duyệt |
| IT31 | Tám Agent | — | IN PROGRESS | IN PROGRESS | B, A, C • hai gói, tám workflow và tranh quota | Thiếu tám Agent qua giao diện tương ứng |
| IT32 | Accessibility | — | IN PROGRESS | IN PROGRESS | S • hai màn hình ở tám kích thước và service worker | Thiếu native, screen reader và toàn bộ portal |

#### Dữ liệu

| ID | Phạm vi | Phụ thuộc T | Trước | Hiện tại | Quan sát | Giới hạn hoặc việc kế tiếp |
|---|---|---|---|---|---|---|
| DM01 | Kiểm kê | — | IN PROGRESS | IN PROGRESS | C • phát hiện và chặn đơn mở và trả muộn mô phỏng | Chưa kiểm đủ chứng từ mở |
| DM02 | Sao lưu | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM03 | Đối chiếu cấu trúc | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM04 | Mapping | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM05 | Validation | — | IN PROGRESS | IN PROGRESS | Ch.46 • D từ chối JSON lỗi, chưa phủ tất cả dạng dữ liệu. | Giữ giới hạn của lần kiểm trước |
| DM06 | Chuẩn hóa | — | BLOCKED | BLOCKED | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM07 | Trùng | — | IN PROGRESS | IN PROGRESS | Ch.46 • D cách ly mã trùng. Thiếu trùng chủ thể. | Giữ giới hạn của lần kiểm trước |
| DM08 | Map ID | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM09 | Map tenant | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM10 | Map SKU | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM11 | Tài khoản | — | BLOCKED | BLOCKED | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM12 | Đơn | — | BLOCKED | IN PROGRESS | C • dòng đơn, giao, phiếu nhận và hoàn trên bản sao | Thiếu nhiều dòng, tài khoản và đơn mở |
| DM13 | Ảnh | — | IN PROGRESS | IN PROGRESS | S • gỡ, nối lại media và giữ hash | Thiếu đầy đủ media riêng tư và ảnh hỏng |
| DM14 | Nhập thử | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM15 | Số lượng | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM16 | Tiền | — | IN PROGRESS | IN PROGRESS | C • 615.000 thu, 590.000 hoàn, phí 25.000 | Cần nhiều SKU và kỳ, thử sai lệch tiền |
| DM17 | Kho | — | IN PROGRESS | IN PROGRESS | C • SKU từ 12 đến 13, giữ cuối bằng 0 | Chưa đua mua SKU cuối qua Fashion |
| DM18 | Quan hệ | — | IN PROGRESS | IN PROGRESS | C • kiểm FK, liên kết chứng từ và số dư | Chưa đủ lô hỗn hợp |
| DM19 | RLS | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM20 | Chéo tenant | — | IN PROGRESS | IN PROGRESS | I, P, S • peer trùng ID, chặn sai tenant, ba shop demo | Cần cách ly media, worker và SSE đồng thời |
| DM21 | Lặp | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| DM22 | Rollback | — | IN PROGRESS | IN PROGRESS | C • nhập delta vào schema nghiệp vụ và chạy độc lập | Đơn mở, hàng trả muộn và trả quyền trên nguồn đóng băng |

#### Bảo mật

| ID | Phạm vi | Phụ thuộc T | Trước | Hiện tại | Quan sát | Giới hạn hoặc việc kế tiếp |
|---|---|---|---|---|---|---|
| SEC01 | Định danh site | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| SEC02 | Credential | — | IN PROGRESS | IN PROGRESS | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| SEC03 | Tenant và RLS | — | PASS FIXTURE | PASS FIXTURE | M, I • 025 giới hạn thêm danh tính peer, RLS từ chối sai tenant | Chỉ binding cố định thử nghiệm |
| SEC04 | RBAC và API | — | IN PROGRESS | IN PROGRESS | Ch.46 • V chặn phiên bị thu hồi. Thiếu tranh chấp trong lúc gửi. | Giữ giới hạn của lần kiểm trước |
| SEC05 | Cookie và session | — | IN PROGRESS | IN PROGRESS | TLS Next riêng và cookie trong Edge | Chưa HTTPS đồng bộ cả hai host lab, đổi và thu hồi session |
| SEC06 | CORS và CSRF | — | IN PROGRESS | IN PROGRESS | C, S và Edge • Origin, quyền ghi, cookie | Cần kiểm CSRF đủ tuyến |
| SEC07 | XSS | — | IN PROGRESS | IN PROGRESS | S • mô tả chứa thẻ được hiển thị như chữ | Cần kiểm chat và báo cáo |
| SEC08 | SSRF | — | PASS FIXTURE | PASS FIXTURE | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| SEC09 | Webhook và replay | — | IN PROGRESS | IN PROGRESS | Node Fashion • nonce cũ sau mở lại, lặp và thu hồi | Gateway tạm của C chỉ lưu nonce trong tiến trình |
| SEC10 | Giới hạn tải | — | IN PROGRESS | IN PROGRESS | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| SEC11 | Dữ liệu cá nhân | — | IN PROGRESS | IN PROGRESS | Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Giữ giới hạn của lần kiểm trước |
| SEC12 | Media | — | IN PROGRESS | IN PROGRESS | S • gỡ, nối lại media và giữ hash | Thiếu đầy đủ media riêng tư và ảnh hỏng |
| SEC13 | Audit | — | IN PROGRESS | IN PROGRESS | V, R, C • receipt, ACK và chứng từ | Thiếu chuỗi audit chung xuyên portal và worker |
| SEC14 | AI | — | IN PROGRESS | IN PROGRESS | A, B • thử quyền theo gói và handoff | Chưa kiểm rò rỉ hai hội thoại qua Fashion |
| SEC15 | Chuỗi phụ thuộc | — | BLOCKED | BLOCKED | Chưa cập nhật advisory trực tuyến | Chờ nguồn advisory được phép, chưa kết luận sạch |

<a id="lab47"></a>
### Chạy thử và bàn giao

Đã dựng cả hai cụm. Chỉ chạy một cụm mỗi lần. Khuyến nghị bản diễn tập. Trong PowerShell tại D:\Atelier-Next, chạy lệnh đầu ở cửa sổ riêng và chờ LAB READY. Dùng cửa sổ thứ hai cùng thư mục để kiểm tra, sau trải nghiệm mới dừng.

~~~powershell
npm.cmd run integration:start -- --rehearse
npm.cmd run integration:health -- --rehearse
npm.cmd run integration:stop -- --rehearse
~~~

Nếu đổi mã nguồn, dừng trước rồi dùng npm.cmd run integration:build -- --rehearse. Với lab chính bỏ phần -- --rehearse trong cả bốn lệnh. Dữ liệu giữ lại khi dừng. Chờ launcher xác nhận dừng. Cổng API 4380, PostgreSQL 55480. Không dùng trial. Tài khoản riêng theo cụm trong next/.atelier/bridge/lab-accounts.json dưới .atelier/integration-lab/m2/.atelier/integration-lab cho bản diễn tập hoặc .atelier/integration-lab cho lab chính. Dùng hồ sơ trình duyệt riêng cho từng vai trò.

1. Vào http://admin-lab.localhost:3800/admin → Website. Site đã liên kết, không tạo lại. Kiểm READ_ONLY, không còn lệnh đang chờ. Nếu đang ACTIVE sau phiên trước, kiểm chủ ghi và biên nhận trước khi tiếp tục.
2. Chọn **Chuyển nội dung sang Next**, chờ ACTIVE. Tại http://shop-lab.localhost:3800/owner chọn **Làm mới**, tạo nhóm và bản nháp sản phẩm, dùng mã SKU mới, nhập màu, kích cỡ, ảnh cho từng màu.
3. Vào http://fashion-lab.localhost:3801/app/settings bằng tài khoản fashion, tải nháp, cấp giá và tồn mẫu. Admin chọn **Đối chiếu lại**, Owner tải lại và **Duyệt và công bố**.
4. Ở http://fashion-lab.localhost:3801/shop tìm sản phẩm, mở ảnh, đổi biến thể, thêm giỏ. Thử lưu trữ từ Owner rồi tải lại giỏ. Không đặt bằng SKU ngừng. Tại http://shop-lab.localhost:3800/staff kiểm quyền, chưa giao xử lý đơn liên kết.
5. Đối chiếu lệnh và trạng thái. Nếu UNKNOWN, tra biên nhận trước khi gửi tiếp. Khi 409 tải lại phiên bản. Khi tất cả đã ACK và đã xử lý nháp, chọn **Trả nội dung về Fashion** và kiểm READ_ONLY. Trả quyền không tự xóa nội dung đã công bố.

Để xem lại kịch bản COD tự động C, chỉ dùng khi bản diễn tập đang chạy READ_ONLY và chưa đổi SKU nền. Chạy trong cửa sổ thứ hai. Mỗi lần tạo một DB và bản sao riêng. Không dùng lệnh này để mở chuyển quyền.

~~~powershell
Push-Location D:\Atelier-Next\.atelier\integration-lab\m2
try { node D:\Atelier-Next\tests\integration\committed-delta.mjs --apply-copy --browser --quota } finally { Pop-Location }
~~~

Chỉ bàn giao M1 và các bước M2 đã kiểm. Chưa có phiên người dùng 35 bước, chuyển quyền M3, AI xuyên storefront hay tài chính đầy đủ. Để tiếp tục cần chốt đường ghi gián tiếp M2, kiểm lệnh đã xếp hàng khi có giao dịch mới, sau đó mới thử khóa cả cụm, chuyển và phục hồi trên cùng nguồn. D09 cần shop, hostname, chủ shop, quyền, tenant đích, phạm vi dữ liệu và chấp thuận riêng. T69 đợi chủ nền tảng. Khi có phản hồi T70 ghi vai trò, bước tái hiện, mong đợi, thực tế và thời điểm, bỏ dữ liệu cá nhân. Không tự phát hành.

<a id="kq48"></a>
## Chương 48. Điều kiện nghiệm thu trên cụm cô lập ngày 15/12/2026

**M0 và M1 đạt trên fixture. M2 đang kiểm. M3 và M4 khóa chuyển quyền. D09 chưa xác nhận. Không tiếp nhận shop thật, không chuyển dữ liệu thật, không phát hành.**

71 việc gồm 22 PASS FIXTURE, 44 IN PROGRESS, 4 BLOCKED, 1 NOT TESTED. 69 ca kiểm gồm 22 PASS FIXTURE, 40 IN PROGRESS và 7 BLOCKED. Không có FAIL hiện hành hoặc PASS toàn phạm vi. Mới đạt T13, IT17, DM07, DM17 trong phạm vi fixture.

[Đường ghi](#writes48) · [Chứng từ](#money48) · [AI](#ai48) · [Hồi quy và tải](#perf48) · [Bằng chứng](#ev48) · [71 việc](#tasks48) · [69 kiểm thử](#checks48) · [Thử nghiệm](#lab48)

| Nhóm | Tổng | Đạt fixture trước | Đạt fixture sau | Đang làm | Bị chặn | Chưa thử |
|---|---:|---:|---:|---:|---:|---:|
| T | 71 | 21 | 22 | 44 | 4 | 1 |
| IT | 32 | 6 | 7 | 21 | 4 | 0 |
| DM | 22 | 10 | 12 | 8 | 2 | 0 |
| SEC | 15 | 3 | 3 | 11 | 1 | 0 |

### Phiên bản và dữ liệu

Giữ D01–D08, hai repository và kiến trúc B+C. Fashion ba182ef → 1b80de8. Next từ 6bc7b8c, mã 140ddc7 và afe51b4, kiểm thử 429e50c, 44f8e24 và 121358d. Hai bundle tại gate48 được kiểm bằng git bundle verify, không thêm tệp ngoài Git có từ trước. Checkpoint hồ sơ xem git log -1. Bản dựng 570e12e34aa86a52f7e3a0bc191771bb615b335793cf6c18aa8d994103e644ae khớp từng tệp của hai manifest, 383 tệp mỗi bản. Không dùng .atelier/trial. Bằng chứng dưới .atelier/integration-lab chỉ lưu cục bộ.

M • Cụm diễn tập có 107 bảng PostgreSQL, 90 FORCE RLS và 26 migration đã đối chiếu checksum. SQLite lab 74 bảng theo kiểm kê, bảng phụ của ca thử chỉ ở bản sao. db/integration/026_delivery_session.sql được scripts/integration/cluster.mjs nạp khi khởi động lab. Bốn trigger đồng bộ việc đổi tài khoản và phiên với worker, không cấp quyền sửa phiên. Không sửa 001–025. Lab chính chỉ build, chưa kiểm DB chính sau 025 trong đợt này. Cả hai launcher dừng. Bản diễn tập READ_ONLY, epoch 52, watermark 215 và 215 ACK. Fashion giữ nội dung, giao dịch và AI. Không mở endpoint công khai mới. Điểm vào bổ sung chỉ tồn tại khi chạy test loopback.

<a id="writes48"></a>
### M2 và các đường ghi

W kiểm tĩnh 162 tệp F và 171 tệp N theo Git trong thư mục mã, script và schema. Dưới đây là các vị trí có câu lệnh ghi trực tiếp vào bảng được theo dõi. W lưu số dòng, bảng, phép ghi và trường nhận diện được. SQL sinh động và ràng buộc liên bảng vẫn cần kiểm thực thi. Gốc F là D:\Atelier\fashion, N là D:\Atelier-Next. Các tên rút gọn bên dưới dùng cùng gốc.

| Kho và tệp | Bảng ghi trực tiếp | Dòng |
|---|---|---|
| F scripts/migrate-demo-images.mjs | products, product_images | 71, 76, 80 |
| F server/database/initialize.mjs | settings | 20 |
| F server/database/migrations.mjs | inventory_ledger | 101 |
| F server/index.mjs | products, inventory_ledger, settings | 121, 134, 147 |
| F server/integration-lab.mjs | lab_writer, settings, products, product_images, lab_received | 33, 89, 94, 95, 100, 102, 103 |
| F server/lab-studio.mjs | lab_studio, lab_assets, products, lab_skus, inventory_ledger, product_images | 33, 35, 38, 79, 80, 127, 145, 147, 148, 149, 153, 156 |
| F server/routes/catalog-routes.mjs | products, inventory_ledger | 53, 67, 117, 139 |
| F server/routes/shop-management-routes.mjs | settings | 53 |
| F server/services/inventory-service.mjs | products, inventory_ledger | 61, 66 |
| F server/services/media-service.mjs | product_images, media_assets, products | 76, 190, 268, 271, 281, 363 |
| F server/services/operations-service.mjs | settings | 333 |
| F server/services/tenant-service.mjs | settings | 130, 133 |
| N apps/api/src/ai-platform/approvals.ts | products | 116 |
| N apps/api/src/ai.ts | products | 225 |
| N apps/api/src/catalog.ts | brands, products, variants | 28, 32, 63, 78, 85 |
| N apps/api/src/commerce/controller.ts | categories | 279 |
| N apps/api/src/commerce/inventory.ts | variants | 42 |
| N apps/api/src/commerce/media.ts | tenant_assets | 24, 45 |
| N apps/api/src/commerce/store-catalog.ts | variants, products, product_images | 97, 101, 105, 111, 113, 115, 122 |
| N apps/api/src/controllers.ts | categories | 237 |
| N apps/api/src/integration/controller.ts | integration_deliveries, site_links | 86, 88, 99, 102, 105, 107, 140 |
| N apps/api/src/integration/driver.ts | external_ids | 88 |
| N apps/api/src/integration/service.ts | site_links, integration_scopes, integration_deliveries, integration_inbox | 28, 33, 52, 53, 63, 64, 67, 85, 101, 128, 135, 136, 137, 138 |
| N apps/api/src/saas/provisioning.ts | categories | 89 |
| N db/migrations/003_commerce_catalog_inventory.sql | variants | 199, 208 |
| N db/migrations/017_release_boundaries.sql | tenant_assets | 3 |
| N scripts/fixtures.mjs | tenant_assets, brands, categories, products, variants | 68, 71, 85, 91, 100, 101, 107 |
| N scripts/integration/cluster.mjs | brands | 70 |

| Đường gọi và trường | Chủ ghi, epoch và chặn | Bằng chứng hoặc thiếu |
|---|---|---|
| F Admin → catalog-routes và shop-management-routes → products, settings.shopName | F thường, N khi khóa. Guard 423, trigger chặn tên, SKU, mô tả, nhóm, ảnh, active, đổi key, thêm và xóa | S chặn 6 API. F chặn 25 phép SQL và cho phép giá, kho, đổi tên sau trả quyền |
| F media-service → media_assets, product_images, products.image | Kiểm lại quyền sau giải mã. Trigger chặn cả thao tác bắt đầu trước LOCK. Album kiểm revision | U chặn saveAlbum, ensureCover, remove, upload bị thu hồi và tệp riêng. Z dừng giữa đồng bộ ảnh |
| F inventory-service, operations-service, nhập kho, đơn, hủy, trả → variants.stock, revision, inventory_ledger, shippingPolicy | F xuyên M2. Trigger so JSON bỏ riêng stock, kiểm idempotency từng dòng | U, K, J2 và C2. Giá và kho không chuyển riêng |
| F script ảnh mẫu, khởi tạo, migration, tenant-service | Dữ liệu demo thuộc F. Script chạy ngoại tuyến, trigger từ chối khi khóa. Khởi tạo shop khác không có epoch site này | U chặn script khi khóa, rollback khi SVG và WebP mâu thuẫn, sau trả quyền chạy và lặp an toàn. Chưa chạy khởi tạo nhiều shop lúc chuyển |
| F integration-lab và lab-studio → lab_writer, lab_received, lab_assets, lab_skus, lab_studio.body, settings, album | Adapter xác minh sự kiện và seq. LOCK/RELEASE tăng epoch. STUDIO kiểm digest, epoch, nháp và offer do F cấp. Biến applying chỉ trong lần áp dụng | S V Z X2. Chặn bỏ biến thể vừa có đơn sau khi đã tạo nháp, kể cả tồn bằng 0 |
| N Owner, Admin → integration/controller.ts, service.ts → site_links, integration_scopes, integration_deliveries, external_ids | Khóa bản ghi, so epoch và digest, chỉ một lệnh mở. FROZEN khi chuyển. Đọc trạng thái FOR SHARE | Y S O2. Hai phiên cùng Owner. Chưa thử hai danh tính Owner khác nhau |
| N worker → tick, recover → inbox, ACK, snapshot, watermark | Khóa actor chung với trigger 026. Kiểm site, event ID, seq, epoch và trạng thái trước transport. Không còn quyền thì chỉ tra receipt | D V R. Kết nối đứt hoặc sai quyền không tự mở bên kia |
| N AI Tool, approval, cron, provision, script fixture và controller catalog gốc → products, categories, variants, brands, tenant_assets | Dữ liệu N tách khỏi snapshot F. Không tìm thấy đường tự chuyển các bảng này thành lệnh F. Không có epoch cầu nối trên bảng bản địa | B2 P2 kiểm duyệt Product trong transaction. Chưa kiểm động từng job và import cùng lúc chuyển epoch |
| Webhook, callback, queue | Không tìm thấy tuyến webhook riêng phát lệnh nội dung sang F. Queue hiện chỉ nhận LOCK, RELEASE, BRAND, EDIT, STUDIO | Chưa cấp quyền thanh toán hay phát sự kiện ngoài. Không coi kiểm tĩnh là đạt kiểm webhook |

S • Hai phiên sửa ảnh và biến thể trên cùng phiên bản nhận 201/409. Công bố cạnh tranh với lưu trữ nhận 201/409. Lưu trữ cạnh tranh với trả quyền nhận 409/201. Đã kiểm lại dữ liệu thắng, giá, tồn, URL, màu, ảnh, bốn biến thể, giỏ cũ, PWA và ba shop mẫu. U kiểm 16 chặn, 5 cho phép. F kiểm riêng 25 chặn, 3 cho phép. Các nhóm có giao nhau.

D • Sai epoch thành DEAD trước lần gửi đầu. Năm lần không nhận được phản hồi dẫn tới UNKNOWN, quyền FROZEN. Đóng kết nối trước commit không lưu sự kiện. Phiên thu hồi phải đợi khóa theo pg_blocking_pids. V kiểm tra biên nhận, xác nhận lại với Owner hợp lệ và trả quyền. Z dừng tiến trình trước commit còn 0 receipt, sau commit và phát lại còn đúng 1. Tài sản 2 → 4, lặp vẫn 4. R giết worker sau commit trước ACK, phục hồi trong 1.494 ms với một receipt và tăng một revision.

O2 • PENDING, DEAD và UNKNOWN hiển thị đúng bộ đếm và độ trễ 9 giây. Cả 12 tổ hợp với release, pause, revoke và detach trả 409. Khi hết việc, pause → revoke → detach có audit. Yêu cầu detach thứ hai đợi giao dịch đầu và bị từ chối sau khi giao dịch đầu rollback. Đã kiểm bằng controller thật, hai kết nối PostgreSQL và phản hồi Fashion ký bằng khóa tạm. T13 đạt theo phạm vi giám sát. Việc thu hồi thực tế ở hai máy khi mất ACK chưa được chứng minh. Đây cùng với đường ghi gián tiếp còn thiếu và T11 là lý do giữ T14 và cổng M2 mở.

<a id="money48"></a>
### M3, lịch sử và khôi phục sau commit

K • Cùng một kho Fashion trên bản sao. Mỗi đơn có chủ FASHION. Trước điểm cắt có pending, held, paid, packed, shipping, cod_due, return_requested và unknown. Dòng paid là đánh dấu fixture 790.000 đồng. Giữ hàng mô phỏng bằng giảm tồn mở kỳ. Sáu đơn hoàn tất, một hủy có hoàn kho, một UNKNOWN giữ riêng và yêu cầu tra cứu. Một phiếu muộn sau điểm cắt nhập lại 1, một phiếu hàng lỗi nhập lại 0. Chặn người không có quyền, hoàn vượt số thu và lặp sai nội dung. Hai sự kiện được chuyển sang sổ SQLite đối chiếu, phát lại chèn 0. Tồn SKU 12 → 6, COD ghi nhận 3.950.000 đồng và hoàn 1.580.000 đồng. Chưa chuyển kho nhận hàng sang N.

C2 • atelier_restore_ae2baadc6bcb là DB thử độc lập. SPA Fashion → Express commerce-lab → gateway nội bộ → dịch vụ Next → commit PostgreSQL. Bản nguồn dùng trong bài thử bị đóng băng. Ngắt trước commit, tra key chưa tồn tại, xác nhận lại rồi mất phản hồi sau commit. Truy vấn lại được đúng một đơn. Hai lần phát lại cùng nội dung nhận cùng ID, đổi số lượng nhận 409. Thu COD 615.000 đồng gồm 25.000 phí, giao thành công, hoàn hàng 590.000, tồn cuối 13. Fashion thấy trạng thái và tiền. Khóa nonce lưu SQLite riêng theo scope, nonce từ tiến trình đã thoát bị từ chối. Cặp đồng thời chỉ có một 200, một 403. Chưa khởi động lại toàn gateway khi có đơn đang mở.

Reverse delta ghi vào schema nghiệp vụ Fashion trên bản sao khác. Hai đơn gồm một đơn hủy và một đơn hoàn tất. Đối chiếu phiếu nhập, vận đơn, COD, trả hàng, hoàn tiền và tồn. Lặp chèn 0, chặn delta khác nội dung, đơn chưa đóng và yêu cầu trả muộn chưa xử lý. Server F độc lập khởi động được. J2 so 63 biến động trên 50 khóa SKU lịch sử gồm 3 đã ngừng, 37 biến động trên 34 khóa bản khôi phục. Tổng 10 đơn khớp dòng, giá, phí, chứng từ và FK. Thay đổi tồn, biến động hoặc lặp khóa đều bị phát hiện. Next giữ 1 từ 13 còn 12 khả dụng, sau nhận trả là 13.

**T36 và T56 vẫn BLOCKED.** Bản sao reverse và lịch sử riêng biệt. writerTransferred=false. Chưa đóng băng, xử lý hàng trả muộn, chuyển và trả quyền trên cùng bộ sổ. Không cộng các lần diễn tập. T50 chưa có căn cứ tính lợi nhuận. Cần chủ nền tảng chọn phương pháp tính giá vốn theo SKU, ngày ghi nhận doanh thu và COD đã về, cách phân bổ phí hai chiều, hàng lỗi, hoàn khác kỳ và cách khóa kỳ. Không gộp SaaS với tiền bán hàng. Không tính giá vốn thiếu là 0.

N • 23 dòng đầu vào danh mục gồm 2 chấp nhận, 8 loại, 13 cách ly có lý do. Kiểm ngày không tồn tại, múi giờ, VND, đơn vị, JSON, số, tham chiếu và hash thumbnail. Lô riêng 13 dòng tìm 6 cặp trùng email, slug, hash ảnh, SKU, số chứng từ và khóa lệnh. Cách ly cả 12 dòng, 1 hợp lệ. Đảo thứ tự không đổi phân loại. Đây là dry-run, chưa ghi dữ liệu thật hay quyết định gộp tài khoản.

<a id="ai48"></a>
### M4 và quyền của tám Agent

A2 dùng ứng dụng Fashion đã build, adapter Express chỉ trong bài thử và dịch vụ Next cùng tiến trình. Sự kiện tool, delta, cards và done trên SSE mang kết quả backend về SPA. Phiên khách thử ánh xạ tới buyer synthetic. B2 và P2 dựng component WorkForm, ApprovalPanel, BusinessTasks và StaffAiInbox từ mã Next, gọi AiCenterController qua Express loopback với actor fixture. Truy vấn theo tenant, worker chạy qua claimAutomation và workClaimed. Bộ kiểm có thể hiện trạng trong DB, ảnh và tương tác. Đây chưa phải phiên đăng nhập liên hệ thống hoặc giao diện portal đầy đủ. Trạng thái Business và Professional dựng trong các giao dịch riêng rồi rollback. Không đổi gói đang dùng.

| Agent | Giao diện và ca | Số lần gọi công cụ mỗi lượt đã kiểm | Kết quả |
|---|---|---:|---|
| Sales | A2, Fashion SPA | 3 | Tra giá và tồn, hiện 1 thẻ, chọn biến thể, thêm 1 vào giỏ web |
| Customer Service | A2, SPA và StaffAiInbox | 2 | Khách yêu cầu chuyển, Staff nhận, lần nhận lặp trả 409. Khách thấy phản hồi và gửi tiếp. Vẫn đúng 2 ai_runs cả hội thoại |
| Product | B2, P2, Owner | 1 | Chờ duyệt, xác nhận đúng thẻ, EXECUTED trong DB thử |
| Marketing | B2, P2, Owner | 0 hoặc 2 | Business từ chối trước tạo run. Professional chờ duyệt rồi REJECTED |
| Operations | B2, P2, Owner và Staff | 1 | Hoàn thành với quyền thử AI_RUN, AI_VIEW, INVENTORY và ORDERS |
| Supplier Assistant | B2, P2, Owner | 2 | Hoàn thành phân tích, không phát đơn mua |
| Analytics | B2, P2, Owner | 2 | REPORT hoàn tất, chưa xác nhận lợi nhuận |
| Owner Assistant | B2, P2, Owner | 3 | OWNER hoàn tất với câu hỏi về cửa hàng |

A2 dùng 119 đơn vị, B2 dùng 112 và P2 dùng 172. Từng lần khớp tổng usage, reserved=0, chi phí 0. C2 có hai đối thủ tranh 1 đơn vị, một bị từ chối, settle hai lần chỉ một dòng sử dụng. TTL 30 ngày kiểm tại thời điểm chuyển người. Chưa chứng minh xóa mọi bản sao sau hạn. Chưa có giỏ AI bền, xác minh danh tính khách liên hệ thống, checkout từ chat, khôi phục SSE, chặn rò rỉ đồng thời hoặc M4 qua launcher. Không gửi Marketing, không gọi Groq, GHN hoặc VNPAY.

<a id="perf48"></a>
### Hồi quy và hiệu suất

Hai bản sao chạy Fashion Node 166/166, Chrome 79/79, Next Vitest 227/227, Edge 35/35, preflight 2/2 và TLS staging cục bộ. HTTPS kiểm cookie Secure, host sai 421, origin sai 403 và bypass 404. Chưa đủ SEC05, SEC06. Regression ứng dụng gắn 1b80de8 và afe51b4. Các commit tiếp theo chỉ sửa test. Sau 121358d chạy lại toàn chuỗi --suite và đối soát J2, X2. Không dùng kết quả cũ để công nhận tính năng mới.

Nhật ký lỗi giữ trong gate48. Trên Windows, tên fashion-lab.localhost không được Node phân giải. Chỉ ghim tên này về loopback trong tiến trình test. Thử khóa FOR SHARE trên phiên bị từ chối do role thiếu quyền. Thay bằng khóa advisory và trigger 026, xử lý tiếp lệnh đang khóa sau restart. Chạy tải lần đầu dừng theo giới hạn RAM. Đóng context không dùng và trả quyền trong finally, giữ nguyên bảo vệ. Bài chat ban đầu gặp 404 do thư mục ẩn, chuyển sang root tường minh. Component dùng biến môi trường build, nay đặt NODE_ENV cho bundle. Tách actor và cấp quyền Staff chỉ trong giao dịch fixture. Kiểm bản sao thumbnail phải tách đối tượng để một dòng bị sửa không làm đổi hash kỳ vọng dòng khác.

Timeout ở qa-final.log tại bước chọn quyết định Professional. approvals.ts sắp theo created_at, nhiều bản ghi trong một transaction có thể cùng thời điểm. Chọn dòng đầu có thể mở Product đã xử lý, không có select. Chuyển sang kiểm đúng một thẻ đang chờ theo loại, tên dialog và loại quyết định đã ghi. Không tăng timeout. qa-final2.log hoàn tất. DRILL order ERR_ASSERTION trong log là nhánh kiểm đổi số lượng yêu cầu 409, đối chiếu C2. Lịch sử UX4-02 trùng khoảng máy ngủ. S5-08 từng vượt 35 giây, chưa có trace đủ quy nguyên nhân. Lần này không tái hiện. Không suy ra thời gian khởi động TLS là nguyên nhân S5-08.

| Đường đo | Client | Mẫu | P50 ms | P95 ms | P99 ms | Lượt/s | Lỗi |
|---|---:|---:|---:|---:|---:|---:|---:|
| sql.ping | 1 | 50 | 0,11 | 0,23 | 0,49 | 7066,04 | 0 |
| adapter.READ_ONLY | 1 | 25 | 61,75 | 89,42 | 109,91 | 16,08 | 0 |
| adapter.READ_ONLY | 5 | 30 | 73,24 | 211,14 | 246,21 | 48,33 | 0 |
| adapter.READ_ONLY | 10 | 60 | 151,39 | 171,28 | 178,68 | 64,41 | 0 |
| adapter.ACTIVE | 1 | 25 | 59,39 | 86,62 | 92,95 | 16,69 | 0 |
| adapter.ACTIVE | 5 | 30 | 71,47 | 86,46 | 99,03 | 67,00 | 0 |
| adapter.ACTIVE | 10 | 60 | 150,74 | 172,48 | 206,47 | 64,00 | 0 |
| direct | — | 150 | 15,47 | 17,93 | 20,51 | 72,98 | 0 |
| linked | — | 150 | 15,54 | 16,74 | 17,96 | 74,55 | 0 |
| directHandoff | — | 5 | 33,61 | 58,50 | 58,50 | 27,62 | 0 |
| linkedHandoff | — | 5 | 32,04 | 37,31 | 37,31 | 29,76 | 0 |

L đo control.sync qua adapter, cùng snapshot f454f13d… giữa các mức tải. ACTIVE 10 client P95 lần này 172,48 ms, trước 243,52 và 434,49 ms. P95 đọc nguồn 81,08 ms, lấy khóa 0,98 ms và ghi kèm hiển thị 11,86 ms. Các phân vị không cộng được. Đọc nguồn tốn nhiều hơn chờ khóa trong mẫu này. Khác trạng thái máy, vòng đời context và số liệu lịch sử chưa tách đủ thành phần nên chưa quy kết thay đổi cho một bản sửa. P95 từ tạo lệnh tới inbox là 579,919 ms trên lịch sử 215 bản ghi, pending 0. H đo đọc Fashion và SSE bàn giao riêng, không phải AI qua Next. A2 ghi 92 và 55 ms cho hai lượt SSE Mock. Chưa đo tải ghi, giao dịch, media, đồng thời đa tenant hoặc throughput worker riêng. Chưa có ngưỡng thương mại.

| Thành phần | CPU tăng trong lượt L (giây) | Working set đầu / cuối (MiB) |
|---|---:|---:|
| api | 0,33 | 130,42 / 145,79 |
| worker | 0,05 | 136,64 / 148,09 |
| fashion | 0,53 | 84,56 / 86,32 |
| web | 0,38 | 185,04 / 192,47 |

Heap trình đo 55,58 → 67,47 MiB. RAM khả dụng 717,43 → 700,51 MiB. Không đổi firewall. Chưa xác nhận cách ly egress ở cấp hệ điều hành, native, screen reader hay dữ liệu advisory mới. Giữ SEC15 chờ nguồn offline đủ mới hoặc phê duyệt riêng.

<a id="ev48"></a>
### Mã bằng chứng và cách đọc

docs/completion/evidence/integration-lab.json bảo toàn dữ liệu trước trong history. 328 tệp có checksum SHA-256 kiểm từ byte thực. Tiền tố đường dẫn dưới đây tính từ .atelier/integration-lab. Số 2 ở cuối mã là lượt xác minh cuối. Ảnh, log và DB bản sao kỹ thuật giữ ở máy này. Không đưa thông tin đăng nhập vào báo cáo.

| Mã | Phạm vi | Tệp |
|---|---|---|
| S | Vòng đời và UI | m2/.atelier/integration-lab/checks-1797328179478/checks.json |
| V | Biên nhận, duyệt lại | m2/.atelier/integration-lab/checks-1797328226602/checks.json |
| R | Dừng worker | m2/.atelier/integration-lab/checks-1797328241370/checks.json |
| Y | Đua lệnh | m2/.atelier/integration-lab/checks-1797328253693/checks.json |
| L | Đồng bộ có tải | m2/.atelier/integration-lab/checks-1797328302429/checks.json |
| H | Danh mục và SSE | m2/.atelier/integration-lab/perf-1797328338722.json |
| I | Cách ly ID | m2/.atelier/integration-lab/peer-1797328318602.json |
| C | COD và khôi phục | m2/.atelier/integration-lab/atelier_restore_7c1b9d569af6.json |
| D | Mất DB, sai epoch | m2/.atelier/integration-lab/faults-1797328218899.json |
| M | DB diễn tập | gate48/state.json |
| W | Kiểm kê SQL | gate48/write-paths.json |
| K | Đơn lịch sử | legacy-bW4muw/evidence.json |
| Z | Dừng tiến trình SQLite | interruption-yJBp5i/evidence.json |
| A | SPA và hộp thư | m2/.atelier/integration-lab/rehearsal-1797343551663.json |
| B | Business | m2/.atelier/integration-lab/rehearsal-1797343560789.json |
| P | Professional | m2/.atelier/integration-lab/rehearsal-1797343565948.json |
| X | Lịch sử biến thể | history-BYDrO1/evidence.json |
| F | Hàng rào SQL | fence-4Bh8rF/evidence.json |
| U | Ghi gián tiếp | indirect-KOSbMq/evidence.json |
| J | Đối soát sổ kho | ledger-hwZEWT/evidence.json |
| O | Thu hồi và tách | m2/.atelier/integration-lab/controls-1797343679904.json |
| N | Lô hỗn hợp | m2/.atelier/integration-lab/mixed-1797343852916.json |
| C2 | COD và khôi phục | m2/.atelier/integration-lab/atelier_restore_ae2baadc6bcb.json |
| O2 | Thu hồi và tách | m2/.atelier/integration-lab/controls-1797343979653.json |
| A2 | SPA và hộp thư | m2/.atelier/integration-lab/rehearsal-1797343988899.json |
| B2 | Business | m2/.atelier/integration-lab/rehearsal-1797343997190.json |
| P2 | Professional | m2/.atelier/integration-lab/rehearsal-1797344002125.json |
| J2 | Đối soát sổ kho | ledger-8Q8RXW/evidence.json |
| X2 | Lịch sử biến thể | history-gzJtnH/evidence.json |

Bản đồ mã nguồn áp dụng cho bảng dưới. Mỗi dòng dùng tiêu chí và phụ thuộc gốc. Đọc cột bằng chứng cùng mã tệp, phần còn thiếu và điều kiện kiểm lại. Dòng kế thừa giữ kết quả trước theo chương được nêu. Mã F trong cột bằng chứng là bài content-fence. Trong đường dẫn F là Fashion. Giữ nguyên 62 ID ở CSV, không nhập chung.

| Mã nguồn | Tệp chính và nơi kiểm |
|---|---|
| LK | N apps/api/src/integration/controller.ts, service.ts, driver.ts, apps/web/src/components/fashion-bridge.tsx, db/integration/026_delivery_session.sql, scripts/integration/cluster.mjs. Test bridge.mjs, control-race.mjs, delivery-faults.mjs, worker-crash.mjs |
| ND | F server/integration-lab.mjs, server/lab-studio.mjs, server/services/media-service.mjs. Test studio.mjs, content-fence.mjs, indirect-writes.mjs, history-fence.mjs, sqlite-recovery.mjs |
| DL | N apps/api/src/integration/driver.ts, tests/integration/mixed-import.mjs, site-isolation.mjs, rehearsal.mjs, reconcile-copies.mjs |
| GD | F server/commerce-lab.mjs và server/services, N apps/api/src/commerce. Test checkout-browser.mjs, nonce-writer.mjs, committed-delta.mjs, restore-fashion.mjs, legacy-orders.mjs |
| AI | F src/pages/SalesChat.tsx, N apps/api/src/ai-platform, apps/web/src/components/ai-platform. Test fashion-chat.mjs, portal.mjs, chat-demo.mjs, quota-race.mjs |
| VH | scripts/integration, tests/integration/adapter-load.mjs, measure.mjs, verify-record.mjs, log hồi quy gate48, hai báo cáo hiện hành |

Các test tên rút gọn nằm trong N tests/integration. Điều kiện chuyển trạng thái là thỏa đủ tiêu chí gốc sau khi các phụ thuộc đã đạt, lưu trace hoặc biên nhận tương ứng và kiểm hồi quy. Chỉ dùng PASS FIXTURE cho phạm vi synthetic. Loại F thử độc lập, K chờ kỹ thuật, Q chờ chính sách hoặc phê duyệt, E chờ môi trường, U chờ người dùng, Đ đã đạt fixture.

<a id="tasks48"></a>
### Ma trận 71 công việc


#### Triển khai

| ID | Tiêu chí gốc | Phụ thuộc | Trước | Sau | Đã làm và bằng chứng | Loại | Mã nguồn | Thiếu, bước kiểm tiếp và điều kiện |
|---|---|---|---|---|---|---|---|---|
| T01 | Đọc lại báo cáo, lập biên bản phạm vi, shop, người duyệt và ngoại lệ | DUYỆT | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • D09 giữ nguyên | Đ | VH | Chờ lựa chọn và quyền quản lý shop thật |
| T02 | So Git hai kho, bảo toàn untracked và checkpoint riêng sau khi được phép | T01 | PASS FIXTURE | PASS FIXTURE | gate48 • bundle hai kho đã kiểm bằng git bundle verify | Đ | VH | Giữ các tệp ngoài Git, không kèm trong bundle |
| T03 | Sao lưu mã và ref, kiểm hash bản giải nén độc lập | T02 | PASS FIXTURE | PASS FIXTURE | gate48 • bundle hai kho đã kiểm bằng git bundle verify | Đ | VH | Giữ các tệp ngoài Git, không kèm trong bundle |
| T04 | Sao lưu SQLite nhất quán, PG, media, registry và cấu hình tách bí mật | T02 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Chưa cấp phép sao lưu shop thật |
| T05 | Tạo cụm cô lập, role, host, port và fixture không egress | T03, T04 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Bản sao m2, build khớp lab chính | Đ | VH | Xác minh thêm egress cấp máy |
| T06 | Diễn tập restore, so manifest, xác nhận đường về độc lập | T05 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Kiểm thêm cụm có chứng từ sau tích hợp |
| T07 | Chụp baseline UI, API, luồng đặc thù và ba shop mẫu | T06 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Thiết bị thật chưa thử |
| T08 | Thiết kế schema mới cho registry ngoài, khóa duy nhất, RLS và audit | T07 | PASS FIXTURE | PASS FIXTURE | M, I • migration 026 không cấp thêm quyền, 90 FORCE, thiếu binding trả 0 | Đ | LK VH | Phạm vi DB diễn tập |
| T09 | Xác minh quyền nguồn, hostname, prefix và tạo map tenant thử | T08 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | D09 khóa xác minh ngoài lab |
| T10 | Quản lý cấu hình driver, phiên bản, scope, epoch và client server | T08 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Kho khóa và vòng đời nhiều client chưa có |
| T11 | Bổ sung wizard ON01–18, tách provision và phê duyệt hash | T09, T10 | IN PROGRESS | IN PROGRESS | S • hiển thị liên kết đã duyệt | F | LK VH | Khám phá năng lực từ nguồn, ký nhận ON18, kiểm hash mới và hết hạn |
| T12 | Xây inbox, outbox delivery, kiểm lặp, gap và checkpoint sự kiện | T10 | PASS FIXTURE | PASS FIXTURE | D R V Z • chặn epoch cũ, 5 lần không có biên nhận, replay, DEAD và phục hồi | Đ | LK VH | Giới hạn nội dung |
| T13 | Bảng theo dõi lag, health, lỗi, cách ly, pause và thu hồi | T12 | IN PROGRESS | PASS FIXTURE | O2 L V • số liệu và trạng thái, cách ly, tạm dừng, thu hồi và tranh chấp detach | Đ | LK VH | Fixture, kiểm thêm mất phản hồi thu hồi ở máy thật trước liên kết ngoài |
| T14 | Kiểm chuyển quyền, chặn ghi cả hai phía khi mất kết nối, thử detach | T11, T13 | IN PROGRESS | IN PROGRESS | F U S X Y D Z O2 • đường SQL, API, media, nhập ảnh, lệnh cũ và hai phiên | K | ND LK | Phụ thuộc T11. Cần chạy đồng thời job AI, provision và import khi chủ ghi đổi, kiểm mất phản hồi revoke ở cả hai máy |
| T15 | Chốt từng cột DM, phân loại bí mật, chứng từ và các trường phải giữ | T14 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | DL GD | Rà lại giá trị khi có nguồn được phép |
| T16 | Bộ kiểm tra nguồn, JSON, slug, trùng, tiền, ngày và quan hệ | T15 | IN PROGRESS | IN PROGRESS | N A2 • JSON sai, giới hạn, enum, URL, trường lạ, loại có lý do | F | DL GD | Thêm JSON chứng từ, tài khoản và đơn nhiều dòng vào lô kiểm |
| T17 | Tạo external_ids và tra cứu ngược theo site, tenant, loại và ID | T16 | PASS FIXTURE | PASS FIXTURE | Ch.47 • I • hai tenant cùng mã có hai đích | Đ | DL GD | Chưa mở site thứ hai thật |
| T18 | Map ảnh màu, thumbnail, hash, alt, định dạng và URL | T17 | IN PROGRESS | IN PROGRESS | S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | DL GD | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| T19 | Map subject, guest, SKU, đơn, trạng thái và receipt | T17 | IN PROGRESS | IN PROGRESS | K C2 J • kiểm dòng đơn, COD, vận chuyển, nhận trả và hoàn từ chứng từ gốc | F | DL GD | Thử nhiều dòng nhiều đợt, gắn subject đã xác minh và chứng từ UNKNOWN |
| T20 | Viết công cụ nhập thử theo lô, manifest và reject, không phát tác dụng ngoài | T18, T19 | IN PROGRESS | IN PROGRESS | N K J • lô hỗn hợp và kiểm quan hệ trên bản sao | K | DL GD | Nhập lô gồm cả đơn, lỗi giữa lô, ghi điểm tiếp tục và cách ly chứng từ chưa rõ |
| T21 | Dry-run hai lượt, ngắt giữa lô, kiểm RLS, số lượng và FK | T20 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Import có ngắt, tiếp tục, phát lại và undo | Đ | DL GD | Bảo toàn staging thử |
| T22 | Đối chiếu từng SKU, tổng đơn, COD, phí, hoàn và giá vốn | T21 | IN PROGRESS | IN PROGRESS | J C2 K • tổng tiền theo đơn và sổ biến động. COD tách phí | F | DL GD | Khóa kỳ, tách COD đã thu với đã về, so COGS và phí SaaS theo chính sách |
| T23 | Kiểm reverse delta, phục hồi và ký biên bản DM01–22 | T22 | IN PROGRESS | IN PROGRESS | C2 J K • đơn commit được bảo toàn, phát lại không chèn thêm, trả muộn trên bản riêng | K | DL GD | Cần trả quyền trên cùng bản đã đóng băng sau khi xử lý hết đơn mở, trả muộn và UNKNOWN |
| T24 | Dựng adapter đọc ở F và endpoint N, schema lỗi, scope, health | T23 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Chỉ giao thức fixture, không mở quyền ngoài |
| T25 | Thử M1 đối chiếu snapshot có version. Không ghi nguồn | T24 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Chưa nghiệm thu nguồn thật |
| T26 | Thiết kế phiên máy và người, khách kích hoạt, liên kết và reset fixture | T25 | IN PROGRESS | IN PROGRESS | A2 C2 • phiên thử, subject hạn chế theo shop | F | GD LK | Chưa liên kết tài khoản. Xác minh, kích hoạt mới, email trùng, khóa phiên và cấp quyền lại, không dùng mật khẩu cũ |
| T27 | Thử guest, chặn trùng tài khoản, map staff và khóa tài khoản | T26 | IN PROGRESS | IN PROGRESS | A2 C2 • phiên thử, subject hạn chế theo shop | K | GD LK | Chưa liên kết tài khoản. Xác minh, kích hoạt mới, email trùng, khóa phiên và cấp quyền lại, không dùng mật khẩu cũ |
| T28 | Đồng bộ mẫu, danh mục, SKU, thuộc tính, album và trạng thái công bố | T25 | PASS FIXTURE | PASS FIXTURE | S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| T29 | Kiểm cache, phân trang, tìm kiếm và tương đương UI trước M2 | T28 | PASS FIXTURE | PASS FIXTURE | S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| T30 | Xây hồ sơ khách, địa chỉ và hai giỏ có kiểm phiên bản | T27, T29 | IN PROGRESS | IN PROGRESS | A2 S C2 • nút từ thẻ thêm vào giỏ web, checkout riêng | K | GD LK | Kiểm giỏ AI lưu bền, đổi phiên và đồng ý chuyển giỏ đăng nhập |
| T31 | Map NCC, nhập, điều chỉnh và giữ kho, đối chiếu số dư | T29 | IN PROGRESS | IN PROGRESS | C2 K U • nhận lặp, tồn và sổ chi tiết | F | GD LK | Tạo và duyệt phiếu từ Owner qua cầu nối, đối chiếu nhiều SKU |
| T32 | Tích hợp quote, giá, xác nhận đơn và recover theo key | T30, T31 | IN PROGRESS | IN PROGRESS | C2 • checkout guest từ SPA, lặp, ngắt trước và sau commit | K | GD LK | Đăng nhập, thay phí, hết hạn quote và 40/41/50 dòng qua adapter |
| T33 | Thanh toán thử, COD, đối soát và hàng đợi UNKNOWN | T32 | IN PROGRESS | IN PROGRESS | C2 K • COD, chặn khi UNKNOWN | K | GD LK | Thử callback Mock sai tiền, trễ và trùng với đối soát trước retry |
| T34 | Vận chuyển thử, trạng thái, nhãn và phiếu, tra đơn cũ | T32 | IN PROGRESS | IN PROGRESS | K C2 • giao thành công, chặn bỏ bước, lịch sử khách thử | K | GD LK | Kiểm giao thất bại, nhận hoàn, nhãn, in và tra đơn trên màn hình MyOrders |
| T35 | Hủy, kiểm nhận trả, nhập lại và hoàn thử có duyệt | T33, T34 | IN PROGRESS | IN PROGRESS | K C2 • hai loại hàng trả và từ chối vượt tiền | K | GD LK | Hoàn nhiều đợt qua Staff và fixture đồng bộ kho Next |
| T36 | Diễn tập chuyển nguyên cụm M3, khóa nguồn cũ và thử rollback | T35 | BLOCKED | BLOCKED | C2 J K • đóng băng bản riêng, chưa trả quyền | K | GD LK | Còn T35, M2, 1 UNKNOWN và thiếu chuyển quyền nguyên cụm có đối soát |
| T37 | Bảo toàn marketing, opt-out, lịch và CSV. Cấm phát thật | T29 | IN PROGRESS | IN PROGRESS | Ch.47 • Ch.46 • Giữ kết quả chương 33 | F | GD LK | Cần đối chiếu lại sau khi nối giao dịch |
| T38 | Hợp đồng chat, SSE, usage, quota, phê duyệt, TTL và audit fixture | T36 | IN PROGRESS | IN PROGRESS | A2 C2 U • SSE và hợp đồng lệnh có chữ ký | K | AI | Kiểm mất SSE giữa chừng, kết nối lại, phân trang và upload/download qua cùng gateway |
| T39 | Sales tra SKU, phối đồ, giá và giỏ đúng shop | T38 | IN PROGRESS | IN PROGRESS | A2 • Sales tra công cụ, hiện thẻ và chọn biến thể | K | AI | Kiểm trùng tên giữa tenant, phối đồ, màu hết, giá thay đổi, giỏ tư vấn |
| T40 | Customer Service kiểm chủ đơn, chuyển người và ngừng bot | T38 | IN PROGRESS | IN PROGRESS | A2 • Staff đã nhận và trả lời, bot dừng | K | AI | Cần T38 và kiểm chủ đơn, khách lạ trên đường CSKH |
| T41 | Product tạo nháp và kiểm version trước khi duyệt | T38 | IN PROGRESS | IN PROGRESS | B2 P2 • Product được duyệt và thực thi trong giao dịch thử | K | AI | Thử duyệt bản cũ sau khi thay đổi nội dung, đồng bộ qua M2 |
| T42 | Marketing dùng nội dung đã duyệt với Facebook Mock | T37, T38 | IN PROGRESS | IN PROGRESS | B2 P2 • Business chặn, Professional chờ và từ chối | K | AI | Kiểm nhánh duyệt, hủy và lịch Facebook Mock gắn opt-out Fashion |
| T43 | Operations đọc đúng số tồn và báo bất thường | T38 | IN PROGRESS | IN PROGRESS | B2 P2 • Owner và Staff gọi Operations | K | AI | Sinh sự kiện kho thấp, kiểm đúng số cảnh báo, người nhận và trạng thái xử lý |
| T44 | Supplier Assistant so chứng từ nhập và đề nghị mua | T38 | IN PROGRESS | IN PROGRESS | B2 P2 • Supplier chạy 2 lần gọi công cụ mỗi ca | K | AI | Kiểm đề xuất theo nhà cung cấp và phiếu chờ duyệt |
| T45 | Analytics phân tích kỳ có đủ dữ kiện và cảnh báo thiếu vốn | T38 | IN PROGRESS | IN PROGRESS | B2 P2 • REPORT và OWNER hoàn tất, dùng dịch vụ thật với provider Mock | K | AI | So từng kỳ, cảnh báo thiếu giá vốn và việc chờ xử lý theo shop |
| T46 | Owner Assistant khóa theo role, trình việc cần duyệt | T38 | IN PROGRESS | IN PROGRESS | B2 P2 • REPORT và OWNER hoàn tất, dùng dịch vụ thật với provider Mock | K | AI | So từng kỳ, cảnh báo thiếu giá vốn và việc chờ xử lý theo shop |
| T47 | Admin liệt kê site, trạng thái đồng bộ và xem chi tiết lỗi | T14, T25 | IN PROGRESS | IN PROGRESS | S V O2 • site, trạng thái và chi tiết hàng đợi | K | LK VH | Thêm lọc nhiều site, kiểm lỗi và quyền đọc sau khi pause trên UI |
| T48 | Owner quản lý thương hiệu, công bố và truy vết storefront | T29, T47 | IN PROGRESS | IN PROGRESS | S X P2 • nội dung trên Fashion, biểu mẫu Agent của Owner | K | ND LK | Chờ mở cụm rồi kiểm toàn bộ nghiệp vụ từ portal |
| T49 | Staff Portal bám quyền từng bước và nguồn đơn | T36, T47 | IN PROGRESS | IN PROGRESS | A2 P2 • Staff nhận cuộc và chạy Operations theo quyền thử | K | GD LK | Chờ M3, xử lý đơn Fashion đúng nguồn, chặn vượt quyền kho và giao nhận |
| T50 | Bảng doanh thu, chi phí và lợi nhuận theo định nghĩa đã duyệt | T36, T45 | BLOCKED | BLOCKED | K J C2 • tách chứng từ và kiểm tiền, lợi nhuận để trống | Q | GD LK | Chờ T36, T45 và duyệt giá vốn, ghi doanh thu, phí, thời điểm COD và hoàn |
| T51 | Gói SaaS thử, quota, trạng thái dịch vụ và đối chiếu usage riêng | T38, T47 | IN PROGRESS | IN PROGRESS | C2 A2 B2 P2 • cạnh tranh quota, ghi usage một lần, Mock không tốn phí | K | AI VH | Kiểm thuê bao, ân hạn và chứng từ tách tiền hàng trong portal |
| T52 | Rà audit, thông báo, accessibility và màn hình dừng kết nối | T48, T49, T50, T51 | IN PROGRESS | IN PROGRESS | Ch.47 • Ch.46 • Giữ kết quả chương 33 | E | AI VH | Thiếu kiểm bàn phím, AT và bàn giao |
| T53 | Unit test quy đổi, trạng thái, hash và khóa | T16, T24 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Duy trì bộ kiểm khi mở thêm miền |
| T54 | Contract test API, SSE, upload, lỗi và phân trang | T29, T53 | IN PROGRESS | IN PROGRESS | A2 C2 U • SSE và hợp đồng lệnh có chữ ký | F | LK VH | Kiểm mất SSE giữa chừng, kết nối lại, phân trang và upload/download qua cùng gateway |
| T55 | Migration test DM, chạy lặp, kiểm bản lưu và FK | T23, T53 | IN PROGRESS | IN PROGRESS | N K J • lô hỗn hợp và kiểm quan hệ trên bản sao | K | DL GD | Nhập lô gồm cả đơn, lỗi giữa lô, ghi điểm tiếp tục và cách ly chứng từ chưa rõ |
| T56 | Integration test mua, COD, giao, trả, hoàn trên cụm riêng | T36, T54, T55 | BLOCKED | BLOCKED | C2 • khách mua tới nhận trả, chưa qua Staff liên kết | K | GD LK | Chờ T36, T54, T55, kiểm Worker và Staff trên cùng cụm |
| T57 | Tenant isolation test shop thứ tư, worker và các route riêng tư | T52, T56 | IN PROGRESS | IN PROGRESS | I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | K | DL GD | Thử nhận event, media riêng và SSE đồng thời hai site |
| T58 | Security test phòng vệ, thu hồi credential và tách realm | T57 | IN PROGRESS | IN PROGRESS | Ch.47 • I, V, S, C và hồi quy | K | LK VH | Xem giới hạn từng SEC |
| T59 | Synchronization test mất kết nối, lặp, sai thứ tự, khôi phục queue | T56 | IN PROGRESS | IN PROGRESS | Z D R O2 • đứt DB trước commit, dừng trước ACK, khôi phục biên nhận | K | LK VH | Thử tồn đọng lớn và gateway restart giữa lệnh đang commit |
| T60 | Kiểm định tám Agent bằng fixture, quota, retention và bàn giao | T39, T40, T41, T42, T43, T44, T45, T46, T51 | IN PROGRESS | IN PROGRESS | A2 B2 P2 • tám vai trò qua SPA và component, hai plan, công cụ và quyết định | K | AI | Đủ portal gắn session, provider lỗi/timeout, hết hạn và xóa mọi bản sao |
| T61 | E2E Chrome và Edge, UI di động, native theo điều kiện và accessibility | T58, T59, T60 | IN PROGRESS | IN PROGRESS | S A2 • Edge nhiều kích thước và thao tác thật | E | VH | Cần thiết bị native, screen reader, zoom và kiểm bàn phím tất cả màn |
| T62 | Regression test hai kho, ba shop mẫu, marketing, URL và báo cáo | T37, T61 | IN PROGRESS | IN PROGRESS | Ch.47 • Hồi quy hai kho trong chương này | K | VH | Chờ T37, T61 và hồi quy sau chuyển quyền |
| T63 | Đo tải, độ trễ, queue và tiêu chí vận hành đã thống nhất | T62 | IN PROGRESS | IN PROGRESS | L H A2 • đo sync, HTTP và hai lượt SSE | K | VH | Cần cùng tải M3, M4, nhiều tenant, heap từng tiến trình và ngưỡng duyệt |
| T64 | Rollback test trước và sau ghi, chốt sai lệch và điều kiện dừng | T63 | IN PROGRESS | IN PROGRESS | C2 J K • đơn commit được bảo toàn, phát lại không chèn thêm, trả muộn trên bản riêng | K | GD LK | Cần trả quyền trên cùng bản đã đóng băng sau khi xử lý hết đơn mở, trả muộn và UNKNOWN |
| T65 | Kiểm tra hồ sơ IT, xử lý lỗi và duyệt cho chạy thử riêng | T64 | IN PROGRESS | IN PROGRESS | Chương 48, bảng 140 ID và SHA-256 | K | VH | Chờ các phụ thuộc chương 29 và người dùng |
| T66 | Chuẩn bị cách start/stop hai dự án thử, xác nhận chủ nền tảng tự khởi động | T65 | PASS FIXTURE | PASS FIXTURE | Ch.47 • M, P • build, start, health, stop cục bộ | Đ | VH | Giữ một cụm trên cùng bộ cổng |
| T67 | Xác nhận F hiện trong Admin và map đúng một tenant | T66 | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Kiểm lại cùng chủ nền tảng |
| T68 | Thử quản lý từ N và đối chiếu từng thay đổi trên F | T67 | IN PROGRESS | IN PROGRESS | S X P2 • nội dung trên Fashion, biểu mẫu Agent của Owner | F | VH | Chờ mở cụm rồi kiểm toàn bộ nghiệp vụ từ portal |
| T69 | Chủ shop kiểm giao diện, URL, giỏ, đơn, trạng thái và chat | T68 | BLOCKED | BLOCKED | Ch.47 • Kịch bản thử ở cuối chương | U | VH | Chờ chủ nền tảng trực tiếp trải nghiệm |
| T70 | Hướng dẫn trải nghiệm, thu phản hồi, ghi yêu cầu chỉnh sửa | T69 | NOT TESTED | NOT TESTED | Ch.47 • Không tạo phản hồi thay người dùng | U | VH | Chờ yêu cầu và kiểm chứng sau sửa |
| T71 | Cập nhật báo cáo tích hợp và hồ sơ tổng hợp sau triển khai, dừng chờ ý kiến | T70 | IN PROGRESS | IN PROGRESS | Chương 48, bảng 140 ID và SHA-256 | K | VH | Chờ các phụ thuộc chương 29 và người dùng |
<a id="checks48"></a>
### Ma trận 69 kiểm thử


#### Tích hợp

| ID | Tiêu chí gốc | Phụ thuộc | Trước | Sau | Đã làm và bằng chứng | Loại | Mã nguồn | Thiếu, bước kiểm tiếp và điều kiện |
|---|---|---|---|---|---|---|---|---|
| IT01 | Onboarding • Admin tiếp nhận một slug, lặp lại cùng request và thử host trùng • Một liên kết, không tạo shop lần hai, host trùng bị chặn • Registry và audit | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • P dùng liên kết có sẵn. Không đăng ký lại. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| IT02 | Thương hiệu • So ảnh 375 và 1440 px cùng mẫu trước và sau • Tên, màu, gallery, URL, back và focus giữ đúng, mọi sai khác có duyệt • Ảnh fixture và route | — | IN PROGRESS | IN PROGRESS | Ch.47 • S, V • giữ thương hiệu, đổi và hoàn nguyên, kiểm ảnh trên web | E | ND LK | Chưa thử native |
| IT03 | Danh sách site • Lọc website ngoài, mở chi tiết, pause và xem lại • Đúng tenant, hostname, nguồn ghi và trạng thái • Ảnh Admin, audit | — | IN PROGRESS | IN PROGRESS | S V O2 • site, trạng thái và chi tiết hàng đợi | F | LK VH | Thêm lọc nhiều site, kiểm lỗi và quyền đọc sau khi pause trên UI |
| IT04 | Owner • Owner A sửa nội dung A và thử xem B • Chỉ A thay đổi, B giữ nguyên • Grant và hash shop | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • S quyền Owner, V duyệt lại sự kiện. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| IT05 | Staff • Dùng tài khoản kho, support, người bị thu hồi • Chỉ hành động đã cấp, không lộ báo cáo, quyền cũ hết hiệu lực • Ma trận quyền | — | IN PROGRESS | IN PROGRESS | A2 P2 • Staff nhận cuộc và chạy Operations theo quyền thử | F | LK VH | Chờ M3, xử lý đơn Fashion đúng nguồn, chặn vượt quyền kho và giao nhận |
| IT06 | Sản phẩm • Tạo mẫu, SKU, ảnh, duyệt và công bố ở N • F chỉ thấy mẫu đã duyệt, đúng ảnh màu và mã biến thể • ID map và version | — | PASS FIXTURE | PASS FIXTURE | S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| IT07 | Giá và tồn • Thay giá và số khả dụng khi F đang mở giỏ • F cập nhật revision, quote cũ phải xác nhận lại • Bản chiếu và quote | — | BLOCKED | BLOCKED | S U • giá và kho thuộc F | K | GD LK | Thử thay giá giữa hai bước quote sau khi được mở M3 |
| IT08 | Tài khoản • Đăng ký hợp lệ, thử trùng, kích hoạt và dùng lại mã • Đúng shop, không gộp ngầm, mã một lần, phiên bị thu hồi hết hiệu lực • Kết quả đã che | — | BLOCKED | BLOCKED | A2 C2 • phiên thử, subject hạn chế theo shop | Q | GD LK | Chưa liên kết tài khoản. Xác minh, kích hoạt mới, email trùng, khóa phiên và cấp quyền lại, không dùng mật khẩu cũ |
| IT09 | Giỏ • Guest thêm, đổi cỡ, đăng nhập, đồng thời mở chat • Không mất dòng, không gộp ngầm, tách giỏ chat • Cart revision | — | IN PROGRESS | IN PROGRESS | A2 S C2 • nút từ thẻ thêm vào giỏ web, checkout riêng | F | ND LK | Kiểm giỏ AI lưu bền, đổi phiên và đồng ý chuyển giỏ đăng nhập |
| IT10 | Đặt hàng • Thử buyer và guest, đổi phí, quá hạn, 40/41/50 dòng • Đúng quote và tiền, từ chối rõ khi chưa hỗ trợ, không cắt dòng • Mã thử và snapshot | — | IN PROGRESS | IN PROGRESS | C2 • checkout guest từ SPA, lặp, ngắt trước và sau commit | F | GD LK | Đăng nhập, thay phí, hết hạn quote và 40/41/50 dòng qua adapter |
| IT11 | Đúng một lần • Bấm đôi, gửi đồng thời cùng khóa và thay payload • Một đơn, một tập hold, cùng kết quả hoặc 409 khi thay nội dung • Đếm theo key | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • C • hai lần lặp song song cùng key về một đơn, giữ một lần, đổi số lượng bị 409 | Đ | GD LK | Một SKU, gửi đồng thời sau mất phản hồi |
| IT12 | Tồn kho • Hai khách tranh SKU cuối, hủy, hết hold, giao thất bại và nhận lại • Không âm, không giải phóng hoặc nhập lại hai lần • Sổ move và số dư | — | IN PROGRESS | IN PROGRESS | C2 J • giữ 1, hủy, giao và hoàn | F | GD LK | Đua tranh SKU cuối từ hai khách Fashion |
| IT13 | Staff xử lý • Thử bước sai rồi xác nhận, chuẩn bị và đóng gói • Sai bước bị chặn, lịch sử có actor và trình tự • order_history | — | BLOCKED | BLOCKED | A2 P2 • Staff nhận cuộc và chạy Operations theo quyền thử | K | GD LK | Chờ M3, xử lý đơn Fashion đúng nguồn, chặn vượt quyền kho và giao nhận |
| IT14 | Khách theo dõi • Chuyển giao, giao thành công hoặc thất bại, làm mới MyOrders • Chỉ đúng khách thấy tracking và tình trạng mới • Ảnh và chuỗi event | — | IN PROGRESS | IN PROGRESS | K C2 • giao thành công, chặn bỏ bước, lịch sử khách thử | F | GD LK | Kiểm giao thất bại, nhận hoàn, nhãn, in và tra đơn trên màn hình MyOrders |
| IT15 | Đổi trả và hoàn • Yêu cầu một phần, nhận hàng lỗi, hoàn lặp và vượt mức • Không vượt lượng bán hoặc tiền thu, hàng lỗi không tự nhập • Case, move và refunds | — | IN PROGRESS | IN PROGRESS | K C2 • hai loại hàng trả và từ chối vượt tiền | F | GD LK | Hoàn nhiều đợt qua Staff và fixture đồng bộ kho Next |
| IT16 | AI tư vấn • Hỏi mẫu trùng tên hai shop, màu hết, giá mới và phối đồ • Thẻ và câu trả lời chỉ từ F, có nguồn, không gọi live • Fixture và trace lọc | — | IN PROGRESS | IN PROGRESS | A2 • Sales tra công cụ, hiện thẻ và chọn biến thể | F | AI | Kiểm trùng tên giữa tenant, phối đồ, màu hết, giá thay đổi, giỏ tư vấn |
| IT17 | AI bàn giao • Khách yêu cầu người, staff nhận rồi chat tiếp • Một người nhận, bot ngừng, giữ đúng context • Handoff và sequence | — | IN PROGRESS | PASS FIXTURE | A2 • khách yêu cầu, Staff nhận một lần, trả lời, khách gửi tiếp, bot ngừng | Đ | AI | Chỉ giao diện thử qua adapter trong tiến trình |
| IT18 | Doanh thu • So đơn hoàn, chênh COD, đơn thiếu giá vốn và ngày giáp kỳ • Khớp quy tắc được duyệt, thiếu dữ kiện có cảnh báo • Bảng tổng theo kỳ | — | BLOCKED | BLOCKED | K J C2 • tách chứng từ và kiểm tiền, lợi nhuận để trống | Q | GD LK | Chờ T36, T45 và duyệt giá vốn, ghi doanh thu, phí, thời điểm COD và hoàn |
| IT19 | Quota và dịch vụ • Gần hết quota, hai run, thay entitlement Mock • Không vượt trần, không phát sinh phí, Admin thấy đúng tenant • Usage và ledger SaaS | — | IN PROGRESS | IN PROGRESS | C2 A2 B2 P2 • cạnh tranh quota, ghi usage một lần, Mock không tốn phí | F | AI | Kiểm thuê bao, ân hạn và chứng từ tách tiền hàng trong portal |
| IT20 | Cách ly • Hai tenant cùng external ID, kiểm API, ảnh, worker, SSE và giao dịch thiếu bind • Không đọc hoặc ghi chéo, không lộ metadata • Kết quả role ứng dụng | — | IN PROGRESS | IN PROGRESS | I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | F | LK VH | Thử nhận event, media riêng và SSE đồng thời hai site |
| IT21 | Đứt kết nối • Ngắt sau commit trước ACK, khởi động lại consumer • Tra được cùng đơn, không mất hoặc gửi lại tiền, gap được bù • Inbox, outbox, audit | — | IN PROGRESS | IN PROGRESS | Z D R O2 • đứt DB trước commit, dừng trước ACK, khôi phục biên nhận | F | LK VH | Thử tồn đọng lớn và gateway restart giữa lệnh đang commit |
| IT22 | Khôi phục • Thử tách trước và sau ghi mới, restore bản lưu và delta • F độc lập, thu hồi client, tiền và kho khớp, giữ mọi giao dịch mới • Biên bản restore | — | IN PROGRESS | IN PROGRESS | C2 J K • đơn commit được bảo toàn, phát lại không chèn thêm, trả muộn trên bản riêng | F | GD LK | Cần trả quyền trên cùng bản đã đóng băng sau khi xử lý hết đơn mở, trả muộn và UNKNOWN |
| IT23 | Hồi quy F • Chạy node:test, Chrome, PWA, CSV, nhãn, consent và native trên bản sao • Luồng cũ cần giữ qua kiểm thử, mục chưa chạy ghi riêng • So từng ca cũ và mới | — | IN PROGRESS | IN PROGRESS | Ch.47 • Hồi quy hai kho trong chương này | F | VH | Chờ T37, T61 và hồi quy sau chuyển quyền |
| IT24 | Ba shop demo N • Dùng bản sao bep, nep, moc, so trước và sau tiếp nhận shop thứ tư • Host, owner, giá, kho, dữ liệu, quota từng shop giữ nguyên • Hash nghiệp vụ và Edge | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • P, S, R, V • hash ba shop trước và sau | Đ | VH | Giới hạn fixture |
| IT25 | Hợp đồng • Kiểm 152 dòng A, 204 FN theo phạm vi, mã lỗi, trang cuối, sort và SSE • Mỗi tuyến có kết quả hoặc lý do loại, trang không trùng hoặc thiếu • Bảng kết quả theo ID | — | IN PROGRESS | IN PROGRESS | A2 C2 U • SSE và hợp đồng lệnh có chữ ký | F | LK VH | Kiểm mất SSE giữa chừng, kết nối lại, phân trang và upload/download qua cùng gateway |
| IT26 | Di chuyển • Chạy hai lần và ngắt giữa lô có SKU trùng, FK thiếu, ảnh hỏng • Cách ly đúng, không nhân bản, tổng kiểm khớp • Manifest và biên bản DM | — | IN PROGRESS | IN PROGRESS | N K J • lô hỗn hợp và kiểm quan hệ trên bản sao | F | LK VH | Nhập lô gồm cả đơn, lỗi giữa lô, ghi điểm tiếp tục và cách ly chứng từ chưa rõ |
| IT27 | Đồng bộ • Đảo thứ tự, lặp event, cùng version khác hash, dừng worker • Không ghi đè mới hơn, không vòng lặp, có dead letter và khôi phục • Watermark và lag | — | PASS FIXTURE | PASS FIXTURE | D R V Z • chặn epoch cũ, 5 lần không có biên nhận, replay, DEAD và phục hồi | Đ | LK VH | Giới hạn nội dung |
| IT28 | Tiền • Sự kiện COD trùng, sai số, callback fixture muộn, UNKNOWN • Không ghi thu lặp, không cấn trừ SaaS, tra chứng từ trước đóng • Sổ đơn và đối soát | — | IN PROGRESS | IN PROGRESS | C2 K • COD, chặn khi UNKNOWN | F | GD LK | Thử callback Mock sai tiền, trễ và trùng với đối soát trước retry |
| IT29 | Bảo mật • Kiểm cookie, CSRF, scope máy, chữ ký, nonce, hết hạn và thu hồi trên fixture • Từ chối sai phạm vi, nhật ký không có bí mật • Biên bản SEC | — | IN PROGRESS | IN PROGRESS | Ch.47 • I, V, S, C và hồi quy | F | LK VH | Xem giới hạn từng SEC |
| IT30 | Hiệu năng • So baseline độc lập và qua adapter cùng bộ mẫu, tải và cấu hình • Ghi độ trễ p50/p95/p99, lỗi, queue, bộ nhớ, SSE. Ngưỡng cần duyệt trước nghiệm thu • Kết quả đo lặp | — | IN PROGRESS | IN PROGRESS | L H A2 • đo sync, HTTP và hai lượt SSE | F | VH | Cần cùng tải M3, M4, nhiều tenant, heap từng tiến trình và ngưỡng duyệt |
| IT31 | Tám Agent • Kiểm từng vai trò và công cụ, lỗi provider, quá quota, hết 30 ngày • Đúng grant, không tự duyệt, dọn đủ bản sao, không paid fallback • Trace và TTL fixture | — | IN PROGRESS | IN PROGRESS | A2 B2 P2 • tám vai trò qua SPA và component, hai plan, công cụ và quyết định | F | AI | Đủ portal gắn session, provider lỗi/timeout, hết hạn và xóa mọi bản sao |
| IT32 | Accessibility • Dùng bàn phím, đọc màn hình, zoom, focus modal và báo lỗi • Đi hết mua, xác nhận, bàn giao và dừng bằng bàn phím, không mất focus • Biên bản thủ công | — | IN PROGRESS | IN PROGRESS | S A2 • Edge nhiều kích thước và thao tác thật | E | VH | Cần thiết bị native, screen reader, zoom và kiểm bàn phím tất cả màn |

#### Dữ liệu

| ID | Tiêu chí gốc | Phụ thuộc | Trước | Sau | Đã làm và bằng chứng | Loại | Mã nguồn | Thiếu, bước kiểm tiếp và điều kiện |
|---|---|---|---|---|---|---|---|---|
| DM01 | Kiểm kê • Mỗi DB, shop, tệp, bản ghi và luồng đang mở có chủ | — | IN PROGRESS | IN PROGRESS | K J • 8 luồng cũ có chủ Fashion, tài liệu mới theo đích C2 | Q | DL GD | Kiểm kê toàn bộ DB, tệp và chứng từ đang mở theo phạm vi D09 |
| DM02 | Sao lưu • Khôi phục được SQLite nhất quán cùng WAL liên quan, media, registry, N và cấu hình tách bí mật | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM03 | Đối chiếu cấu trúc • Xác nhận version thực tế từng DB, hash DDL, mã, hợp đồng và migration áp dụng | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM04 | Mapping • Chốt từng trường theo ch.15, ghi rõ trường cấm | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM05 | Validation • Kiểm JSON, kiểu, số âm, bắt buộc, enum và giới hạn | — | IN PROGRESS | IN PROGRESS | N A2 • JSON sai, giới hạn, enum, URL, trường lạ, loại có lý do | F | DL GD | Thêm JSON chứng từ, tài khoản và đơn nhiều dòng vào lô kiểm |
| DM06 | Chuẩn hóa • Tên, case, Unicode, TZ, tiền và đơn vị theo quy tắc đã duyệt | — | BLOCKED | BLOCKED | N • NFC, VND, đơn vị piece, TZ và ngày lịch có kiểm tra | Q | DL GD | Chờ chính sách chuẩn hóa và xử lý sai khác đơn vị |
| DM07 | Trùng • Cách ly email, slug, ảnh, SKU, số chứng từ và khóa lệnh trùng | — | IN PROGRESS | PASS FIXTURE | N • 12/13 dòng cách ly cả hai phía của 6 cặp trùng, đảo thứ tự vẫn đúng | Đ | DL GD | Dry-run, không tự gộp |
| DM08 | Map ID • Dành ID bền, duy nhất theo nguồn, kiểm ánh xạ ngược | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM09 | Map tenant • Chỉ một shop vào tenant cô lập, không lấy tenant từ payload | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM10 | Map SKU • Map category, mẫu, variant, size và màu, giữ variant cũ trong snapshot | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM11 | Tài khoản • Map subject khi xác minh. Loại hash, phiên và quyền nền tảng | — | BLOCKED | BLOCKED | A2 C2 • phiên thử, subject hạn chế theo shop | Q | DL GD | Chưa liên kết tài khoản. Xác minh, kích hoạt mới, email trùng, khóa phiên và cấp quyền lại, không dùng mật khẩu cũ |
| DM12 | Đơn • Map dòng, giao, trả, thu và hoàn theo đơn gốc. Đơn lịch sử chỉ đối chiếu | — | IN PROGRESS | IN PROGRESS | K C2 J • kiểm dòng đơn, COD, vận chuyển, nhận trả và hoàn từ chứng từ gốc | F | DL GD | Thử nhiều dòng nhiều đợt, gắn subject đã xác minh và chứng từ UNKNOWN |
| DM13 | Ảnh • Hash gốc, tập dẫn xuất, quyền, alt, URL cũ và tình trạng tệp thiếu | — | IN PROGRESS | IN PROGRESS | S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | DL GD | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| DM14 | Nhập thử • Nạp theo thứ tự dưới, transaction từng lô, lưu reject có lý do và số đếm | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM15 | Số lượng • Nguồn = nhận + loại theo chính sách + cách ly. Quan hệ 1:n so thêm số phần tử | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM16 | Tiền • Tổng từng đơn và từng kỳ, tách phí, COD đã thu và đã về, hoàn, COGS, SaaS | — | IN PROGRESS | IN PROGRESS | J C2 K • tổng tiền theo đơn và sổ biến động. COD tách phí | F | DL GD | Khóa kỳ, tách COD đã thu với đã về, so COGS và phí SaaS theo chính sách |
| DM17 | Kho • Tồn đầu + biến động = tồn cuối. Khả dụng = vật lý − giữ, so từng SKU | — | IN PROGRESS | PASS FIXTURE | J C2 • 84 cặp sản phẩm/biến thể theo hai bản, 100 dòng kho, giữ và hoàn | Đ | DL GD | Theo SKU từng bản, không cộng hai nguồn |
| DM18 | Quan hệ • Không orphan hoặc FK sai tenant. So cả tham chiếu trong JSON và ảnh | — | IN PROGRESS | IN PROGRESS | J K • FK, dòng hàng, tiền đơn và quan hệ sản phẩm | F | DL GD | Kiểm mọi tham chiếu JSON, ảnh, quyền tenant và lô nhiều loại chứng từ |
| DM19 | RLS • Thử bằng role ứng dụng với bind và thiếu bind, không cấp bypass | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM20 | Chéo tenant • Cùng ID ngoài ở hai shop không đọc, ghi, tải ảnh hoặc nhận sự kiện chéo | — | IN PROGRESS | IN PROGRESS | I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | F | DL GD | Thử nhận event, media riêng và SSE đồng thời hai site |
| DM21 | Lặp • Chạy lại cùng batch rồi ngắt giữa lô. Không tăng dòng, số tiền, tồn hay phát sự kiện trùng | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM22 | Rollback • Phục hồi bản sao, áp delta hợp lệ, so lại checksum, số dư, phiên và quyền | — | IN PROGRESS | IN PROGRESS | C2 J K • đơn commit được bảo toàn, phát lại không chèn thêm, trả muộn trên bản riêng | F | DL GD | Cần trả quyền trên cùng bản đã đóng băng sau khi xử lý hết đơn mở, trả muộn và UNKNOWN |

#### Bảo mật

| ID | Tiêu chí gốc | Phụ thuộc | Trước | Sau | Đã làm và bằng chứng | Loại | Mã nguồn | Thiếu, bước kiểm tiếp và điều kiện |
|---|---|---|---|---|---|---|---|---|
| SEC01 | Định danh site • Đối chiếu host chuẩn, prefix, shop, phiên bản chứng minh và tenant đích. Sai một thành phần thì dừng | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| SEC02 | Credential • Cấp client server riêng mỗi site và môi trường sau duyệt, chỉ scope cần thiết. Bí mật nằm ở kho bí mật, cấu hình chỉ giữ tham chiếu. Xoay có thời hạn giao nhau, audit theo key ID. Thu hồi ngay, hủy phiên máy và kiểm lệnh đang chờ | — | IN PROGRESS | IN PROGRESS | V D • chặn lệnh mất quyền | F | LK VH | Xoay khóa từng site, kiểm key ID và giai đoạn chuyển tiếp |
| SEC03 | Tenant và RLS • Mọi giao dịch tenant bind qua db.ts, dùng role ứng dụng, áp FORCE cho bảng tenant mới. Kiểm các bảng global riêng. Không cấp truy cập DB cho F | — | PASS FIXTURE | PASS FIXTURE | M, I • migration 026 không cấp thêm quyền, 90 FORCE, thiếu binding trả 0 | Đ | LK VH | Phạm vi DB diễn tập |
| SEC04 | RBAC và API • Kiểm lại grant, trạng thái shop, quyền trên ID, giới hạn đọc trường và điều kiện phê duyệt tại service | — | IN PROGRESS | IN PROGRESS | O2 D A2 P2 • lệnh mất phiên, quyền workflow và Staff | F | LK VH | Kiểm toàn bộ phiên Reviewer, Customer, Staff bị thu hồi giữa lệnh |
| SEC05 | Cookie và session • Giữ host-only, HttpOnly, Secure trên TLS, SameSite phù hợp, giới hạn thời gian, đổi khi nâng quyền. Path chỉ hỗ trợ định tuyến | — | IN PROGRESS | IN PROGRESS | Ch.47 • TLS Next riêng và cookie trong Edge | F | LK VH | Chưa HTTPS đồng bộ cả hai host lab, đổi và thu hồi session |
| SEC06 | CORS và CSRF • Dùng cùng origin, không wildcard có credential. So Origin, anti-CSRF và method cho thao tác ghi. Không chỉ dựa vào header client F | — | IN PROGRESS | IN PROGRESS | Ch.47 • C, S và Edge • Origin, quyền ghi, cookie | F | LK VH | Cần kiểm CSRF đủ tuyến |
| SEC07 | XSS • Mã hóa theo ngữ cảnh, kiểm URL và nội dung HTML/Markdown trong chat, album, marketing. Chính sách tài nguyên phù hợp | — | IN PROGRESS | IN PROGRESS | Ch.47 • S • mô tả chứa thẻ được hiển thị như chữ | F | ND LK | Cần kiểm chat và báo cáo |
| SEC08 | SSRF • Danh sách host đích được phê duyệt, chặn redirect ngoài phạm vi, không nhận URL tùy ý từ giao diện. Local fixture chỉ cho đúng đích nội bộ thử | — | PASS FIXTURE | PASS FIXTURE | Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| SEC09 | Webhook và replay • Ký thân thô, method, path, thời điểm, nonce, site, audience và eventId. Xác thực trước phân tích, từ chối hết hạn và sai chữ ký. Lặp cùng sự kiện hợp lệ chỉ trả biên nhận cũ | — | IN PROGRESS | IN PROGRESS | C2 • nhận nonce từ tiến trình đã thoát, sai chữ ký/giờ/scope bị chặn | F | LK VH | Khởi động lại toàn gateway cùng khóa và kiểm chữ ký theo audience, event ID với tất cả kênh |
| SEC10 | Giới hạn tải • Hạn mức theo site, actor và loại lệnh. Hạn chế kích thước, số stream, thời gian chờ và lượng tác vụ tồn | — | IN PROGRESS | IN PROGRESS | L U • giới hạn bộ nhớ và byte | F | LK VH | Đo rate limit theo actor, site, SSE và queue |
| SEC11 | Dữ liệu cá nhân • Giảm thiểu trường, che log, tách bản sao, mã hóa truyền và lưu, hạn truy cập. Chưa xác định quyền xử lý thì không nhập | — | IN PROGRESS | IN PROGRESS | A2 • TTL 30 ngày, phiên tách | F | LK VH | Xác minh xóa mọi bản sao hội thoại, nhật ký, bản lưu và kiểm tối thiểu hóa |
| SEC12 | Media • Kiểm byte thật, kích thước sau giải mã, loại tệp, xóa metadata không cần thiết ở bản công khai, kiểm quyền phục vụ theo tenant | — | IN PROGRESS | IN PROGRESS | S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | ND LK | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| SEC13 | Audit • Mã liên hệ, actor kỹ thuật, người duyệt, phiên bản, loại việc, kết quả và thời gian. Không ghi cookie, body hoặc dữ liệu nhận dạng | — | IN PROGRESS | IN PROGRESS | Ch.47 • V, R, C • receipt, ACK và chứng từ | F | LK VH | Thiếu chuỗi audit chung xuyên portal và worker |
| SEC14 | AI • Giới hạn công cụ, lọc tri thức theo audience và shop. Không đưa dữ liệu tenant khác, nội dung riêng hoặc credential vào prompt | — | IN PROGRESS | IN PROGRESS | A2 P2 • bàn giao và duyệt theo vai trò | F | AI | Kiểm đồng thời hai hội thoại, hai tenant, lọc nội dung và công cụ ngoài quyền |
| SEC15 | Chuỗi phụ thuộc • Xác minh lại các phát hiện B/13,32–33, rà lockfile và giấy phép trước đóng gói, ghi ngoại lệ có người chịu trách nhiệm | — | BLOCKED | BLOCKED | Ch.47 • Chưa cập nhật advisory trực tuyến | E | VH | Chờ nguồn advisory được phép, chưa kết luận sạch |

<a id="lab48"></a>
### Chạy thử và bàn giao

Dùng PowerShell tại D:\Atelier-Next. Hai cụm dùng chung cổng nên chỉ chạy một cụm. Kiểm tra cổng trống, không dừng tiến trình lạ. Bản diễn tập đã build, nếu chưa đổi mã có thể bỏ bước build. Mở một cửa sổ khác để xem health và dừng.

~~~powershell
npm.cmd run integration:build -- --rehearse
npm.cmd run integration:start -- --rehearse
npm.cmd run integration:health -- --rehearse
npm.cmd run integration:stop -- --rehearse
~~~

Tài khoản thử trong .atelier\integration-lab\m2\.atelier\integration-lab\next\.atelier\bridge\lab-accounts.json. Chỉ xem cục bộ, dùng hồ sơ trình duyệt riêng. API 4380 và PostgreSQL 55480. Không dùng trial. Với lab chính, bỏ -- --rehearse, giữ dữ liệu sẵn có và kiểm tra migration khi khởi động. Tài khoản riêng dưới .atelier\integration-lab\next\.atelier\bridge\lab-accounts.json.

1. Xác minh shop mẫu ở http://admin-lab.localhost:3800/admin → Website. Không đăng ký lại. Kiểm READ_ONLY, đúng nguồn và không có lệnh đang chờ. Chọn chuyển nội dung và đợi ACTIVE.
2. Tại http://shop-lab.localhost:3800/owner làm mới, tạo danh mục rồi tạo sản phẩm nháp với mã mới, màu, cỡ, SKU và ảnh. Xem các phần giao dịch chưa chuyển quyền.
3. Đăng nhập Fashion tại http://fashion-lab.localhost:3801/app/settings để cấp giá và tồn thử cho nháp. Admin đối chiếu lại. Owner tải lại, duyệt và công bố.
4. Kiểm kết quả tại http://fashion-lab.localhost:3801/shop bằng tìm kiếm, đổi màu cỡ, chọn ảnh, thêm giỏ, lưu trữ và mở giỏ cũ. Kiểm http://shop-lab.localhost:3800/staff với quyền Staff. Không kỳ vọng quản trị đơn qua Next khi chưa mở M3.
5. Kiểm các biên nhận. Gặp 409 thì tải lại phiên bản. Nếu UNKNOWN, DEAD hoặc chưa rõ đồng bộ, giữ khóa và đối chiếu trước khi xử lý. Sau khi không còn nháp hoặc lệnh mở, trả quyền nội dung và chờ READ_ONLY. Trả quyền giữ lại nội dung đã công bố. Dừng bằng launcher, không xóa dữ liệu.

Chạy kịch bản tự động trước khi sửa dữ liệu nền. Yêu cầu cả hai launcher dừng, cổng 55480 trống, bản diễn tập đã khởi tạo và ở READ_ONLY. Dùng một lệnh trong các lệnh sau. Không chạy đồng thời.

~~~powershell
node tests/integration/chat-demo.mjs --controls
node tests/integration/chat-demo.mjs --checkout
node tests/integration/chat-demo.mjs
node tests/integration/chat-demo.mjs --portal
node tests/integration/chat-demo.mjs --portal --professional
node tests/integration/chat-demo.mjs --suite
~~~

Theo thứ tự là tranh chấp quyền, COD trên bản sao riêng, Fashion chat → Staff, Owner Business, Owner Professional trong giao dịch thử, hoặc toàn chuỗi. Mỗi lượt tự mở và đóng PostgreSQL diễn tập. Checkout cần SKU nền khớp bản sao. Mỗi lần tạo thêm DB và media thử, không xóa bản trước. Các lượt AI chỉ giữ bằng chứng sau rollback. Có thể xem ảnh bằng đường dẫn A2, B2, P2, các trường images trỏ tới thư mục chat dưới cụm diễn tập và portal dưới next. Không có đường truy cập M3, M4 thủ công đã chuyển quyền.

Để đối chiếu lại bản sao của lần kiểm này, giữ cả hai launcher dừng. Các lệnh sau tạo bằng chứng riêng, không thay đổi nguồn.

~~~powershell
node tests/integration/reconcile-copies.mjs legacy-bW4muw atelier_restore_ae2baadc6bcb
node tests/integration/history-fence.mjs atelier_restore_ae2baadc6bcb
node tests/integration/verify-record.mjs
~~~

Trình tự tiếp theo là kiểm khóa đường gián tiếp và mất phản hồi thu hồi ở M2, thử đóng băng cùng một sổ M3 có đơn mở và hàng trả muộn, rồi mới nối quản trị M4 vào launcher. D09 vẫn cần xác nhận shop, slug, hostname, chủ shop, quyền quản lý, tenant đích, phạm vi dữ liệu và chấp thuận riêng. T69 chờ chủ nền tảng kiểm tra. T70 ghi vai trò, thao tác, thời điểm, kết quả thực tế và mong đợi khi có phản hồi. Không ghi dữ liệu cá nhân.

### Xác nhận hồ sơ chương 48 ngày 17/12/2026

Đầu phiên, HEAD Next là 121358d. Git đã có ba tệp staged, không có mã sửa ngoài index. Đã đọc lại 328 tệp theo SHA-256, so 140 dòng với JSON, kiểm hai manifest 383 tệp và CSV. Lưu nguyên bản staged tại efd39f0. Fashion ở 1b80de8. Giữ nguyên hai tệp untracked từ trước. Hai phiên launcher đều dừng, không có postgres đang chạy. Không lấy hiệu lực từ hồ sơ Fashion ngày 03/12 cho phiên bản mới.

Bốn kết luận của chương này được giữ trong phạm vi fixture. T13 có bộ đếm, lag, cách ly và bước thu hồi. IT17 giữ đúng hội thoại khi Staff nhận một lần, khách gửi tiếp và số lượt AI không tăng. DM07 cách ly hai phía của sáu cặp trùng khi đảo thứ tự. DM17 khớp tồn đầu, biến động, giữ hàng và tồn cuối theo SKU từng bản. Xem O, L, V, A, N, G, J và C ở chương 49 để đối chiếu lại. Các kết quả này đã nằm trong số đầu kỳ của chương sau.

<a id="kq49"></a>
## Chương 49. Kiểm định và bàn giao fixture ngày 17/12/2026

**M0 và M1 đạt fixture. M2 đang kiểm. M3 và M4 vẫn khóa chuyển quyền trên liên kết.** D01–D08 giữ nguyên. D09 chờ xác nhận phạm vi và chủ shop. Chưa có dữ liệu thật, nghiệm thu thương mại, quyết định phát hành hoặc phản hồi người dùng.

[Ma trận 140 ID](#matrix49) · [Tệp kiểm định](#evidence49) · [Chạy thử](#lab49)

| Nhóm | ID | Đạt fixture trước | Đạt fixture sau | Đang làm | Bị chặn | Chưa thử |
|---|---:|---:|---:|---:|---:|---:|
| T | 71 | 22 | 23 | 43 | 4 | 1 |
| IT | 32 | 7 | 7 | 21 | 4 | 0 |
| DM | 22 | 12 | 13 | 7 | 2 | 0 |
| SEC | 15 | 3 | 3 | 11 | 1 | 0 |

T16 và DM05 đạt thêm ở hợp đồng mẫu. Tổng 69 kiểm thử có 23 PASS FIXTURE, 39 IN PROGRESS và 7 BLOCKED. Bảng 62 ID riêng của Next giữ 42 PASS, 16 BLOCKED, 3 NOT TESTED, 1 NOT APPLICABLE. Từng dòng kế thừa ghi rõ Ch.48. Không tính các dòng kế thừa thành số bài chạy mới.

### Phiên bản và môi trường

Next 7ef5451 sửa khởi động, fce45c1 bổ sung kiểm định và trình diễn. Fashion de4cc46 sửa khóa giao dịch và thu hồi, e96c5d1 sửa khởi tạo ngân sách, 4d1adf4 kiểm nhất quán bộ lọc. Commit hồ sơ tra bằng git log -1. Không sửa checksum migration cũ, không thêm migration hoặc API công khai. Chỉ bản diễn tập được dựng lại. SHA-256 danh sách 383 tệp nguồn diễn tập là 0984052282363abe97847cc9d401750726cf676e8ab9bbf3f2aaf0bf03b5413a. Bản chính giữ 570e12e34aa86a52f7e3a0bc191771bb615b335793cf6c18aa8d994103e644ae, chưa kiểm DB chính. Không chạy thử trên trial, dev hoặc pilot.

M kiểm trực tiếp 26 checksum SQL tại DB diễn tập, 107 bảng và 90 FORCE RLS. Sau chạy, READ_ONLY, epoch nội dung 64, watermark 257, 257 ACK, ba miền thuộc Fashion. DB thương mại dùng riêng 21 migration lõi và khóa thử một chiều trên 98 bảng, không sửa integration_scopes của liên kết. Bộ kiểm đối chiếu tenant bằng transaction đã bind. Không kết nối dịch vụ thật, không thay đổi firewall. Egress AI tắt, chưa xác minh cách ly mạng cấp hệ điều hành.

### M2 và thu hồi

S kiểm Admin, Owner và Staff qua BFF, API, worker, Express và SQLite. Sáu API bị chặn khi khóa. Kiểm nháp, màu, ảnh, bốn biến thể, cấp giá và kho từ Fashion, duyệt, phát hành, giỏ cũ, PWA, ngừng biến thể, liên kết lại ảnh, lưu trữ, khôi phục và trả quyền. Ba cuộc đua sửa ảnh với biến thể, công bố với lưu trữ và lưu trữ với trả quyền đều có một 201 và một 409. Hash ba shop demo không đổi. F kiểm 25 từ chối trực tiếp, U kiểm 16 từ chối gián tiếp. Không cộng hai nhóm để suy ra số đường ghi độc lập.

O dùng Express và SQLite riêng. Bản đầu lỗi do trùng tên start với biến trạng thái, đã tách startPeer. Cả 12 tổ hợp PENDING, UNKNOWN, DEAD với bốn lệnh chuyển trạng thái đều bị chặn. Cắt phản hồi sau khi Fashion ghi thu hồi, Next nhận 503 và chưa cho detach. Sau hai lần khởi động lại, từ chối nonce cũ, đọc sau thu hồi và khóa cũ. Xác nhận lại bằng khóa mới rồi mới cho detach. Giao dịch PostgreSQL điều khiển ở O được hủy để giữ liên kết diễn tập. D kiểm mất kết nối và phiên bị thu hồi phải đợi khóa. V yêu cầu Owner còn quyền xác nhận lại. R ngắt worker sau commit, phục hồi 2.985 ms, một biên nhận và tăng một revision. Z ngắt trước và sau commit SQLite, không nhân đôi tài sản.

M2 còn phụ thuộc T11 và T14. Cần hoàn tất phát hiện năng lực, xác nhận bàn giao ON18 và thử đồng thời cấp tenant, nhập dữ liệu và job AI khi epoch đổi. Chưa chứng minh mọi SQL động, cron và đường quản trị trên hai máy. Giữ các hạn chế của bảng đường ghi chương 48.

### M3 và tài chính

G và N kiểm 23 dòng danh mục, lô 13 dòng trùng và lô 8 dòng tài khoản, đơn hai SKU, thanh toán, hoàn tiền. Kiểm 25 thay đổi sai kiểu, ngày, thứ tự thời gian, giới hạn, chủ thể, ảnh, SKU, tiền, đơn vị và quan hệ, thêm năm ca xung đột. Lô 8 dòng có 5 chấp nhận vào sổ kiểm, 1 JSON hỏng, 1 UNKNOWN và 1 phiếu hoàn thiếu khoản thu hợp lệ. Lỗi sau ghi dòng 3 giữ cursor 2, mở lại xử lý 6 dòng, lặp thêm 0. Đã sửa phép thử xung đột dùng SQLite riêng để tránh BEGIN lồng nhau. document-import.mjs chỉ lưu hash, loại và kết quả kiểm. Chưa nhập tài khoản hoặc lệnh thanh toán.

C dùng atelier_restore_02ed36040543. prepareSource sao nhất quán trước chuyển, kiểm giá và tồn, khóa 67 bảng SQLite bằng 201 trigger trước khi cấp DB mới. Lần đầu gặp Commerce frozen do INSERT OR IGNORE ngân sách AI kích hoạt BEFORE INSERT dù đã có dữ liệu. Sửa bằng điều kiện WHERE NOT EXISTS. Giữ khóa và giới hạn ngân sách. Khách thử đi qua SPA và Express đến checkout Next. Kiểm nhận hàng, hủy, giữ, báo giá, mất kết nối trước commit, tra cứu trước gửi lại, mất ACK sau commit, khách khác, phát lại và đổi số lượng. Dòng DRILL order ERR_ASSERTION ứng với yêu cầu đổi số lượng phải nhận 409. Đơn được giao, thu COD, đối soát và hoàn sau trả.

Khóa ACCESS EXCLUSIVE đợi giao dịch cũ, gắn trigger từ chối ghi trên 98 bảng PostgreSQL của DB tạm rồi commit trước khi trích delta. Kiểm runtime bị từ chối qua kết nối mới. restore-fashion.mjs áp đơn, phiếu nhập, biến động, vận đơn, COD, trả và hoàn trên đúng tệp SQLite đã khóa. Cố ý sai số dư khiến giao dịch nhập thất bại, nguồn giữ FROZEN và không có đơn ghi dở. Lần đúng khớp FK, dòng đơn và kho mới công bố RETURNED cùng commit. Phát lại chèn 0, đổi hash bị từ chối. Fashion độc lập trả đúng giá và tồn. Next vẫn bị từ chối ghi sau khi trả. Không dùng snapshot để loại bỏ giao dịch đã commit.

| Sổ | Chủ phát sinh | Đơn | COD ghi nhận | Hoàn | Tồn SKU kiểm | Giới hạn |
|---|---|---:|---:|---:|---|---|
| K | Fashion | 8 | 3.950.000 | 1.580.000 | 12 → 6 | 6 hoàn tất, 1 hủy, 1 UNKNOWN. Một khoản trả trước mẫu 790.000 tách riêng |
| C | Next, trả về Fashion | 2 | 615.000 | 590.000 | 12 → 13 | 1 hủy, 1 hoàn tất. Phí giao 25.000 trong khoản thu |

J kiểm 100 dòng kho, 84 khóa theo từng bản và 10 đơn không trùng ID. K giữ riêng đơn mở, giữ hàng, trả trước, đóng gói, đang giao, COD chưa đối soát, chờ trả và UNKNOWN. Hai chứng từ muộn đã thử ở K, gồm nhập lại một sản phẩm và không nhập lại hàng lỗi. Tại C ca đơn mở và phiếu trả muộn chỉ kiểm điều kiện chặn. Chưa gộp hai sổ, chưa xử lý UNKNOWN, chưa diễn tập chuyển toàn cụm có nhiều SKU, nhiều khách, quyền Staff, các phiên, thanh toán Mock và giao thất bại. T36 và T56 vẫn BLOCKED. T50 không cộng các sổ mẫu hoặc gộp SaaS. Giá vốn, chi phí, lợi nhuận, kỳ và số dư tiền đầu kỳ chưa đủ dữ liệu. Cần quyết định về ngày ghi nhận, COD thực về, giá vốn SKU, phí, hàng lỗi, hoàn khác kỳ và khóa kỳ.

### M4 và kiểm định bổ sung

| Agent | Bằng chứng qua giao diện và backend Mock |
|---|---|
| Sales | A, SPA Fashion, 3 lần gọi công cụ, 1 thẻ, chọn biến thể và thêm vào giỏ |
| Customer Service | A, 2 lần gọi công cụ, Staff nhận và trả lời, khách gửi tiếp, bot dừng |
| Product | B và P, chờ duyệt rồi EXECUTED trong transaction thử |
| Marketing | B bị chặn trước run. P cho tạo và kết thúc REJECTED |
| Operations | B và P, Owner và Staff được cấp quyền thử, hoàn tất |
| Supplier Assistant | B và P, đề xuất theo SKU, không tạo đơn mua thật |
| Analytics | B và P, REPORT hoàn tất, chưa nghiệm thu chính sách kế toán |
| Owner Assistant | B và P, OWNER hoàn tất, 3 lần gọi công cụ |

A có hai lượt đầu 170 và 107 ms. Ngắt luồng sau tool ở hội thoại thứ hai, gọi lại cùng khóa chỉ ghi 1 run, 1 tin khách và 1 tin AI. Sai nội dung 409, sai Origin 403, vượt độ dài 400. Adapter giới hạn hai stream và 30 khóa trả lời trong phiên thử, chưa kiểm phân tán sau restart. Q kiểm 30 ngày và xóa bản ghi hết hạn. C có hai yêu cầu cạnh tranh, một được cấp, một bị từ chối, một dòng usage sau hai lần quyết toán, chi phí 0. Phân biệt kiểm Staff qua A với handler Owner ở Q. Các phiên diễn tập AI hủy giao dịch sau kiểm. Chưa có đăng nhập liên hệ thống, quản trị đủ nghiệp vụ, giỏ chat lưu bền, checkout chung, provider thật hay bằng chứng xóa mọi bản sao.

E kiểm trực tiếp lockfile, dependency cài và bốn tệp audit ngoại tuyến. Ba tệp còn khớp chuỗi dev @capacitor/cli 8.5.3 → rimraf 6.1.3 → glob 13.0.6 → minimatch 10.2.6. Hai gói đầu chịu ảnh hưởng gián tiếp, hai gói sau có cảnh báo trực tiếp trong final-npm-audit.json. Giấy phép lần lượt MIT, BlueOak-1.0.0, BlueOak-1.0.0 và ISC. Bản npm-audit.json không có kết quả khớp. Chưa có feed hiện hành hoặc bản thay thế tương thích đã xác minh. Không hạ CLI, đổi lockfile hoặc kết luận sạch. SEC15 vẫn BLOCKED.

### Hiệu suất và hồi quy

Đo S5-08 trong Vitest trước sửa tại 34.415 ms. Mốc 32.356 ms cũ thiếu log từng pha. Lần đo mới cho thấy pg_ctl mất 25.028,4 ms, trùng giới hạn chờ của execFile. Trên Windows dùng spawn không truyền pipe cho server sống lâu, đợi mã thoát, giữ pg_ctl -w, SCRAM, kiểm ACL, giới hạn tiến trình, timeout 35 giây và các assertion. Ba lần thử lại 8.543, 6.946 và 6.744 ms. Bảng dưới tính bằng ms. Số chi tiết cả bốn lần nằm trong timingS508.

| Pha | Trước | Sau, lần 3 |
|---|---:|---:|
| Môi trường và cổng | 12,5 | 11 |
| ACL | 1.324,2 | 1.055,8 |
| Cấu hình | 16,6 | 3,4 |
| initdb | 6.034,6 | 3.793,8 |
| pg_ctl start | 25.028,4 | 503,1 |
| Vai trò | 188 | 53,7 |
| Migration | 612,4 | 499,4 |
| Seed | 464,4 | 248,6 |
| Kiểm production | 40,6 | 34,6 |
| Dừng | 596,2 | 473,1 |
| Dọn riêng thư mục test | 94,4 | 65,6 |

| Đường đo | Mẫu | P50 ms | P95 ms | P99 ms | Yêu cầu/s | Lỗi |
|---|---:|---:|---:|---:|---:|---:|
| SQL ping | 50 | 0,18 | 0,67 | 2,42 | 3.948,32 | 0 |
| READ_ONLY, 10 client | 60 | 144,43 | 170,43 | 211,75 | 64,28 | 0 |
| ACTIVE, 10 client | 60 | 139,91 | 163,86 | 181,43 | 66,96 | 0 |
| Danh mục Fashion độc lập | 150 | 1,72 | 2,56 | 5,10 | 545,05 | 0 |
| Danh mục liên kết | 150 | 15,26 | 17,07 | 18,97 | 76,88 | 0 |
| SSE handoff Fashion liên kết | 5 | 39,51 | 42,82 | 42,82 | 26,84 | 0 |

L và H đo loopback. P95 ACTIVE lịch sử 434,49 → 243,52 → 172,48 ms, phiên này 163,86 ms. Không quy toàn bộ chênh lệch cho sửa mã. P95 đọc 81,02 ms, đợi khóa 1,66 ms, ghi và dựng kết quả 12,13 ms. Lag P95 toàn sổ 257 sự kiện là 580,901 ms, không phải chỉ lô 60 yêu cầu. RAM trống trước và sau 2,10 và 1,95 GB. L lưu CPU giây và working set từng tiến trình. Ba lần khởi động 13.813, 11.507, 7.991 ms. Không bỏ bảo vệ RAM. Còn thiếu phân vị tải hỗn hợp checkout, media, Agent và SSE nhiều site.

Fashion 4d1adf4 chạy Node 166/166 và Chrome 79/79 trên clone offline riêng. Lượt trước tại e96c5d1 đạt 78/79, uncheck đọc checkbox trước khi xác nhận route tại pagination-ui.spec.ts. Đã chuyển sang kiểm trạng thái đầu, nhấp một lần và xác minh stock=all, query cũ, bỏ page, checkbox bỏ chọn và trang 1/7. Lưu trace lỗi trong gate49/final-fashion/test-results. Bộ đầu ghi 98 đầu ra tại các đường dẫn được Git theo dõi. Lưu riêng tại gate49/fashion-first-run và kiểm lại nội dung Git lịch sử. Next fce45c1 chạy Vitest 227/227, Edge 35/35, preflight 2/2 và HTTPS staging loopback. Kiểm hợp đồng, migration, an toàn, hiệu năng và rollback theo các mã dưới đây. Chưa bao phủ toàn bộ 152 tuyến và 204 FN, thiết bị native, screen reader, TLS nhiều host hay bảo mật bên ngoài.

<a id="evidence49"></a>
### Chỉ mục bằng chứng

Gốc .atelier/integration-lab. Đọc trực tiếp 536 SHA-256 trong trường sha256, gồm cả lịch sử. Các mã chương này dùng currentEvidence. Chương trước xem history. Hai danh sách build và CSV được so riêng. Không đưa DB, ảnh thử, khóa hoặc log thô vào Git.

verify:docs đối chiếu đủ 62 ID với chương 22. verify:secrets không phát hiện bí mật trong phạm vi quét của Next. HTTPS staging sẵn sàng sau 8.394 ms, storefront 200, sai host 421, truy cập thẳng 404, sai Origin 403, cookie Secure theo host. Nhật ký trong gate49/docs-final.log, gate49/secrets-final.log và gate49/tls-final.log.

| Mã | Tệp | SHA-256 |
|---|---|---|
| M | m2/.atelier/integration-lab/state-1797474730340.json | 3f9611ca28fc78df14eb2dc401922e0dcd3c4f21fd0473fdf1c4694e1ef975dc |
| O | m2/.atelier/integration-lab/controls-1797474738246.json | 35eb4fc0510c3132e0b13f1008011e9cc7c4debf6fbb9ad57ca646b8bd74f3ac |
| C | m2/.atelier/integration-lab/atelier_restore_02ed36040543.json | eefc9c39762a496f1a1323d6a049c54ab257b58cf7b267800e8ea6042169df8a |
| A | m2/.atelier/integration-lab/rehearsal-1797474755458.json | 6f0c667d01b5a07d2eea7bd167fe47022b753a5cb2f5261521e67a95e55eba3e |
| B | m2/.atelier/integration-lab/rehearsal-1797474766396.json | 7cbbfe9ee305d3341abbea049e84b40850e5d1262065b04689130ea4dec307fd |
| P | m2/.atelier/integration-lab/rehearsal-1797474778006.json | 5d4dd5b7dc10a48040bcfc30d758cb4646806dfc36e9186cc90f833ca959231b |
| Q | m2/.atelier/integration-lab/rehearsal-1797474786670.json | cfe2c10c83f805a5d0e75eca5460f4371a19001cc4677b57d9e28ffe23f26805 |
| N | m2/.atelier/integration-lab/mixed-1797474080374.json | b2e54e7d1ae5b7be9ba412f09aaa232d2ae7cb1572fad6d77f0285a9996f81ea |
| I | m2/.atelier/integration-lab/peer-1797474294943.json | a91becc40d4a1d7461411afa493017b5678816948101d7aa102492379ed5eba5 |
| D | m2/.atelier/integration-lab/faults-1797474294730.json | 7a0d025baad56cda9b8de0823ba5e87d9ac041972468d11dd04d01d677e98657 |
| H | m2/.atelier/integration-lab/perf-1797474584194.json | f5dd6b7aecd72258e61c76e1a06f4eb2eff4adcadfe308211ea7c2a64b410127 |
| S | m2/.atelier/integration-lab/checks-1797474364371/checks.json | a5bd256231e40c615ad70d64bb244b010fdf1cb1136ff9ac656b633e05dc9baa |
| Y | m2/.atelier/integration-lab/checks-1797474295494/checks.json | 52e74f77c422d5e43a0ea7f75c08bec067ce34e5bdaa2ddd034194858bd37a15 |
| V | m2/.atelier/integration-lab/checks-1797474310200/checks.json | 0d210fe1ada9075242ee8cc8d96abb625e737520be6532e62483b2db77bc2804 |
| R | m2/.atelier/integration-lab/checks-1797474329817/checks.json | 8b9cdcf7e7b01be2817ca45495f2b78307a2fcfe6acd9035e5be5e9a3552185e |
| L | m2/.atelier/integration-lab/checks-1797474558548/checks.json | 2ce039ad58dc43fefcc4a009e17e1597885077ebd94906fe061d206cbb972505 |
| K | legacy-TXAQTT/evidence.json | b9b49b48bade6606cad14c6c5fa99874afe0b58665f6cf8be6f9f176bb6d4ab8 |
| J | ledger-jgYEdY/evidence.json | 2f8bfa708a4c9c8e29b20b20b0ea9ce32734dc691524283487039d2431f6993a |
| X | history-uYz3jH/evidence.json | fc20e8d09056da7b61b68d3ecafa28b42384c41b5c91de166dc3bb75fe77587d |
| U | indirect-ozyiUs/evidence.json | a07a5df8591baae55e92f0bc07b726c2496aa8f1705b3dd7f7867aacc96e6831 |
| F | fence-TXJaLA/evidence.json | 87ed82198d97ed6a7736e09d0009dc5666b5460c14a6ce643b48d4836d63a09d |
| Z | interruption-lEPdPn/evidence.json | af8cefb4a8c3df4ba86c912f3be33efa12a8009fb33b6c5f8bcf9c323d5cb992 |
| G | documents-UbYDO2/evidence.json | 3699cf92d68a21518e1453c839d58319abf73654b6f3b27f84d55a9539f21a72 |
| E | gate49/dependency.json | fdc1ca7fbb7e1dfdd8e12e55b658abae62d9bf02bf4c5361fd3ea0243f7aee0a |

<a id="matrix49"></a>
### Ma trận công việc và kiểm thử

Các cột loại và mã nguồn dùng chú giải chương 48. Mọi dòng PASS FIXTURE chỉ áp dụng cho hợp đồng dữ liệu mẫu đã nêu.

| ID | Tiêu chí gốc | Phụ thuộc | Trước | Sau | Đã làm và bằng chứng | Loại | Mã nguồn | Thiếu, bước kiểm tiếp và điều kiện |
|---|---|---|---|---|---|---|---|---|
| T01 | Đọc lại báo cáo, lập biên bản phạm vi, shop, người duyệt và ngoại lệ | DUYỆT | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • D09 giữ nguyên | Đ | VH | Chờ lựa chọn và quyền quản lý shop thật |
| T02 | So Git hai kho, bảo toàn untracked và checkpoint riêng sau khi được phép | T01 | PASS FIXTURE | PASS FIXTURE | Ch.48 • gate48 • bundle hai kho đã kiểm bằng git bundle verify | Đ | VH | Giữ các tệp ngoài Git, không kèm trong bundle |
| T03 | Sao lưu mã và ref, kiểm hash bản giải nén độc lập | T02 | PASS FIXTURE | PASS FIXTURE | Ch.48 • gate48 • bundle hai kho đã kiểm bằng git bundle verify | Đ | VH | Giữ các tệp ngoài Git, không kèm trong bundle |
| T04 | Sao lưu SQLite nhất quán, PG, media, registry và cấu hình tách bí mật | T02 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Chưa cấp phép sao lưu shop thật |
| T05 | Tạo cụm cô lập, role, host, port và fixture không egress | T03, T04 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Bản sao m2, build khớp lab chính | Đ | VH | Xác minh thêm egress cấp máy |
| T06 | Diễn tập restore, so manifest, xác nhận đường về độc lập | T05 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Kiểm thêm cụm có chứng từ sau tích hợp |
| T07 | Chụp baseline UI, API, luồng đặc thù và ba shop mẫu | T06 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Thiết bị thật chưa thử |
| T08 | Thiết kế schema mới cho registry ngoài, khóa duy nhất, RLS và audit | T07 | PASS FIXTURE | PASS FIXTURE | Ch.48 • M, I • migration 026 không cấp thêm quyền, 90 FORCE, thiếu binding trả 0 | Đ | LK VH | Phạm vi DB diễn tập |
| T09 | Xác minh quyền nguồn, hostname, prefix và tạo map tenant thử | T08 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | D09 khóa xác minh ngoài lab |
| T10 | Quản lý cấu hình driver, phiên bản, scope, epoch và client server | T08 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Kho khóa và vòng đời nhiều client chưa có |
| T11 | Bổ sung wizard ON01–18, tách provision và phê duyệt hash | T09, T10 | IN PROGRESS | IN PROGRESS | Ch.48 • S • hiển thị liên kết đã duyệt | F | LK VH | Khám phá năng lực từ nguồn, ký nhận ON18, kiểm hash mới và hết hạn |
| T12 | Xây inbox, outbox delivery, kiểm lặp, gap và checkpoint sự kiện | T10 | PASS FIXTURE | PASS FIXTURE | Ch.48 • D R V Z • chặn epoch cũ, 5 lần không có biên nhận, replay, DEAD và phục hồi | Đ | LK VH | Giới hạn nội dung |
| T13 | Bảng theo dõi lag, health, lỗi, cách ly, pause và thu hồi | T12 | PASS FIXTURE | PASS FIXTURE | O L V • lag, 12 chặn, mất ACK, thu hồi và detach | Đ | LK VH | Mới kiểm loopback. Cần môi trường hai máy trước kết nối ngoài |
| T14 | Kiểm chuyển quyền, chặn ghi cả hai phía khi mất kết nối, thử detach | T11, T13 | IN PROGRESS | IN PROGRESS | O V Y U S F D R X • mất phản hồi, đảo khóa, phiên cũ, job và lệnh cạnh tranh | K | ND LK | Còn T11, provision và import đồng thời với AI khi đổi epoch. Chưa kiểm hai máy |
| T15 | Chốt từng cột DM, phân loại bí mật, chứng từ và các trường phải giữ | T14 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | DL GD | Rà lại giá trị khi có nguồn được phép |
| T16 | Bộ kiểm tra nguồn, JSON, slug, trùng, tiền, ngày và quan hệ | T15 | IN PROGRESS | PASS FIXTURE | G N • lô danh mục, tài khoản, đơn nhiều dòng, thu và hoàn. Có JSON hỏng, 25 biến thể lỗi, 5 xung đột | Đ | DL GD | Đạt hợp đồng fixture. Xác minh lại khi thay nguồn hoặc phiên bản |
| T17 | Tạo external_ids và tra cứu ngược theo site, tenant, loại và ID | T16 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • I • hai tenant cùng mã có hai đích | Đ | DL GD | Chưa mở site thứ hai thật |
| T18 | Map ảnh màu, thumbnail, hash, alt, định dạng và URL | T17 | IN PROGRESS | IN PROGRESS | Ch.48 • S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | DL GD | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| T19 | Map subject, guest, SKU, đơn, trạng thái và receipt | T17 | IN PROGRESS | IN PROGRESS | Ch.48 • K C2 J • kiểm dòng đơn, COD, vận chuyển, nhận trả và hoàn từ chứng từ gốc | F | DL GD | Thử nhiều dòng nhiều đợt, gắn subject đã xác minh và chứng từ UNKNOWN |
| T20 | Viết công cụ nhập thử theo lô, manifest và reject, không phát tác dụng ngoài | T18, T19 | IN PROGRESS | IN PROGRESS | G N • sổ rà soát có digest, dừng dòng 3, phục hồi, cách ly UNKNOWN | K | DL GD | Chưa nạp nguyên lô vào schema đích, còn mapping ảnh, chủ thể và chứng từ |
| T21 | Dry-run hai lượt, ngắt giữa lô, kiểm RLS, số lượng và FK | T20 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Import có ngắt, tiếp tục, phát lại và undo | Đ | DL GD | Bảo toàn staging thử |
| T22 | Đối chiếu từng SKU, tổng đơn, COD, phí, hoàn và giá vốn | T21 | IN PROGRESS | IN PROGRESS | J K C • 10 đơn, COD và hoàn tách nguồn, không tính SaaS hay giá vốn thiếu | F | DL GD | Chờ chính sách kỳ, giá vốn, phí, ngày ghi nhận, COD thực về và số dư đầu kỳ |
| T23 | Kiểm reverse delta, phục hồi và ký biên bản DM01–22 | T22 | IN PROGRESS | IN PROGRESS | C J K • trả cùng SQLite sau commit, chặn Next, không phát lại | K | DL GD | Còn M2, T35, đơn cũ UNKNOWN, hàng trả muộn, nhiều SKU và phiên liên hệ thống trên cùng sổ |
| T24 | Dựng adapter đọc ở F và endpoint N, schema lỗi, scope, health | T23 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Chỉ giao thức fixture, không mở quyền ngoài |
| T25 | Thử M1 đối chiếu snapshot có version. Không ghi nguồn | T24 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Chưa nghiệm thu nguồn thật |
| T26 | Thiết kế phiên máy và người, khách kích hoạt, liên kết và reset fixture | T25 | IN PROGRESS | IN PROGRESS | Ch.48 • A2 C2 • phiên thử, subject hạn chế theo shop | F | GD LK | Chưa liên kết tài khoản. Xác minh, kích hoạt mới, email trùng, khóa phiên và cấp quyền lại, không dùng mật khẩu cũ |
| T27 | Thử guest, chặn trùng tài khoản, map staff và khóa tài khoản | T26 | IN PROGRESS | IN PROGRESS | Ch.48 • A2 C2 • phiên thử, subject hạn chế theo shop | K | GD LK | Chưa liên kết tài khoản. Xác minh, kích hoạt mới, email trùng, khóa phiên và cấp quyền lại, không dùng mật khẩu cũ |
| T28 | Đồng bộ mẫu, danh mục, SKU, thuộc tính, album và trạng thái công bố | T25 | PASS FIXTURE | PASS FIXTURE | Ch.48 • S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| T29 | Kiểm cache, phân trang, tìm kiếm và tương đương UI trước M2 | T28 | PASS FIXTURE | PASS FIXTURE | Ch.48 • S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| T30 | Xây hồ sơ khách, địa chỉ và hai giỏ có kiểm phiên bản | T27, T29 | IN PROGRESS | IN PROGRESS | Ch.48 • A2 S C2 • nút từ thẻ thêm vào giỏ web, checkout riêng | K | GD LK | Kiểm giỏ AI lưu bền, đổi phiên và đồng ý chuyển giỏ đăng nhập |
| T31 | Map NCC, nhập, điều chỉnh và giữ kho, đối chiếu số dư | T29 | IN PROGRESS | IN PROGRESS | Ch.48 • C2 K U • nhận lặp, tồn và sổ chi tiết | F | GD LK | Tạo và duyệt phiếu từ Owner qua cầu nối, đối chiếu nhiều SKU |
| T32 | Tích hợp quote, giá, xác nhận đơn và recover theo key | T30, T31 | IN PROGRESS | IN PROGRESS | Ch.48 • C2 • checkout guest từ SPA, lặp, ngắt trước và sau commit | K | GD LK | Đăng nhập, thay phí, hết hạn quote và 40/41/50 dòng qua adapter |
| T33 | Thanh toán thử, COD, đối soát và hàng đợi UNKNOWN | T32 | IN PROGRESS | IN PROGRESS | Ch.48 • C2 K • COD, chặn khi UNKNOWN | K | GD LK | Thử callback Mock sai tiền, trễ và trùng với đối soát trước retry |
| T34 | Vận chuyển thử, trạng thái, nhãn và phiếu, tra đơn cũ | T32 | IN PROGRESS | IN PROGRESS | Ch.48 • K C2 • giao thành công, chặn bỏ bước, lịch sử khách thử | K | GD LK | Kiểm giao thất bại, nhận hoàn, nhãn, in và tra đơn trên màn hình MyOrders |
| T35 | Hủy, kiểm nhận trả, nhập lại và hoàn thử có duyệt | T33, T34 | IN PROGRESS | IN PROGRESS | Ch.48 • K C2 • hai loại hàng trả và từ chối vượt tiền | K | GD LK | Hoàn nhiều đợt qua Staff và fixture đồng bộ kho Next |
| T36 | Diễn tập chuyển nguyên cụm M3, khóa nguồn cũ và thử rollback | T35 | BLOCKED | BLOCKED | C J K • trả cùng SQLite sau commit, chặn Next, không phát lại | K | GD LK | Còn M2, T35, đơn cũ UNKNOWN, hàng trả muộn, nhiều SKU và phiên liên hệ thống trên cùng sổ |
| T37 | Bảo toàn marketing, opt-out, lịch và CSV. Cấm phát thật | T29 | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | F | GD LK | Cần đối chiếu lại sau khi nối giao dịch |
| T38 | Hợp đồng chat, SSE, usage, quota, phê duyệt, TTL và audit fixture | T36 | IN PROGRESS | IN PROGRESS | A C S • ngắt SSE, tra lại cùng khóa, sản phẩm và checkout riêng | K | AI | Cần kiểm 152 tuyến, 204 FN, trang cuối, sort và truyền tệp qua cùng gateway |
| T39 | Sales tra SKU, phối đồ, giá và giỏ đúng shop | T38 | IN PROGRESS | IN PROGRESS | Ch.48 • A2 • Sales tra công cụ, hiện thẻ và chọn biến thể | K | AI | Kiểm trùng tên giữa tenant, phối đồ, màu hết, giá thay đổi, giỏ tư vấn |
| T40 | Customer Service kiểm chủ đơn, chuyển người và ngừng bot | T38 | IN PROGRESS | IN PROGRESS | Ch.48 • A2 • Staff đã nhận và trả lời, bot dừng | K | AI | Cần T38 và kiểm chủ đơn, khách lạ trên đường CSKH |
| T41 | Product tạo nháp và kiểm version trước khi duyệt | T38 | IN PROGRESS | IN PROGRESS | Ch.48 • B2 P2 • Product được duyệt và thực thi trong giao dịch thử | K | AI | Thử duyệt bản cũ sau khi thay đổi nội dung, đồng bộ qua M2 |
| T42 | Marketing dùng nội dung đã duyệt với Facebook Mock | T37, T38 | IN PROGRESS | IN PROGRESS | Ch.48 • B2 P2 • Business chặn, Professional chờ và từ chối | K | AI | Kiểm nhánh duyệt, hủy và lịch Facebook Mock gắn opt-out Fashion |
| T43 | Operations đọc đúng số tồn và báo bất thường | T38 | IN PROGRESS | IN PROGRESS | Ch.48 • B2 P2 • Owner và Staff gọi Operations | K | AI | Sinh sự kiện kho thấp, kiểm đúng số cảnh báo, người nhận và trạng thái xử lý |
| T44 | Supplier Assistant so chứng từ nhập và đề nghị mua | T38 | IN PROGRESS | IN PROGRESS | Ch.48 • B2 P2 • Supplier chạy 2 lần gọi công cụ mỗi ca | K | AI | Kiểm đề xuất theo nhà cung cấp và phiếu chờ duyệt |
| T45 | Analytics phân tích kỳ có đủ dữ kiện và cảnh báo thiếu vốn | T38 | IN PROGRESS | IN PROGRESS | Ch.48 • B2 P2 • REPORT và OWNER hoàn tất, dùng dịch vụ thật với provider Mock | K | AI | So từng kỳ, cảnh báo thiếu giá vốn và việc chờ xử lý theo shop |
| T46 | Owner Assistant khóa theo role, trình việc cần duyệt | T38 | IN PROGRESS | IN PROGRESS | Ch.48 • B2 P2 • REPORT và OWNER hoàn tất, dùng dịch vụ thật với provider Mock | K | AI | So từng kỳ, cảnh báo thiếu giá vốn và việc chờ xử lý theo shop |
| T47 | Admin liệt kê site, trạng thái đồng bộ và xem chi tiết lỗi | T14, T25 | IN PROGRESS | IN PROGRESS | Ch.48 • S V O2 • site, trạng thái và chi tiết hàng đợi | K | LK VH | Thêm lọc nhiều site, kiểm lỗi và quyền đọc sau khi pause trên UI |
| T48 | Owner quản lý thương hiệu, công bố và truy vết storefront | T29, T47 | IN PROGRESS | IN PROGRESS | Ch.48 • S X P2 • nội dung trên Fashion, biểu mẫu Agent của Owner | K | ND LK | Chờ mở cụm rồi kiểm toàn bộ nghiệp vụ từ portal |
| T49 | Staff Portal bám quyền từng bước và nguồn đơn | T36, T47 | IN PROGRESS | IN PROGRESS | Ch.48 • A2 P2 • Staff nhận cuộc và chạy Operations theo quyền thử | K | GD LK | Chờ M3, xử lý đơn Fashion đúng nguồn, chặn vượt quyền kho và giao nhận |
| T50 | Bảng doanh thu, chi phí và lợi nhuận theo định nghĩa đã duyệt | T36, T45 | BLOCKED | BLOCKED | J K C • 10 đơn, COD và hoàn tách nguồn, không tính SaaS hay giá vốn thiếu | Q | GD LK | Chờ chính sách kỳ, giá vốn, phí, ngày ghi nhận, COD thực về và số dư đầu kỳ |
| T51 | Gói SaaS thử, quota, trạng thái dịch vụ và đối chiếu usage riêng | T38, T47 | IN PROGRESS | IN PROGRESS | Ch.48 • C2 A2 B2 P2 • cạnh tranh quota, ghi usage một lần, Mock không tốn phí | K | AI VH | Kiểm thuê bao, ân hạn và chứng từ tách tiền hàng trong portal |
| T52 | Rà audit, thông báo, accessibility và màn hình dừng kết nối | T48, T49, T50, T51 | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | E | AI VH | Thiếu kiểm bàn phím, AT và bàn giao |
| T53 | Unit test quy đổi, trạng thái, hash và khóa | T16, T24 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Duy trì bộ kiểm khi mở thêm miền |
| T54 | Contract test API, SSE, upload, lỗi và phân trang | T29, T53 | IN PROGRESS | IN PROGRESS | A C S • ngắt SSE, tra lại cùng khóa, sản phẩm và checkout riêng | F | LK VH | Cần kiểm 152 tuyến, 204 FN, trang cuối, sort và truyền tệp qua cùng gateway |
| T55 | Migration test DM, chạy lặp, kiểm bản lưu và FK | T23, T53 | IN PROGRESS | IN PROGRESS | G N • sổ rà soát có digest, dừng dòng 3, phục hồi, cách ly UNKNOWN | K | DL GD | Chưa nạp nguyên lô vào schema đích, còn mapping ảnh, chủ thể và chứng từ |
| T56 | Integration test mua, COD, giao, trả, hoàn trên cụm riêng | T36, T54, T55 | BLOCKED | BLOCKED | C • guest COD qua SPA, reverse cùng nguồn và khởi động độc lập | K | GD LK | Chờ T36, T54, T55, kiểm Worker và Staff trên cùng cụm |
| T57 | Tenant isolation test shop thứ tư, worker và các route riêng tư | T52, T56 | IN PROGRESS | IN PROGRESS | Ch.48 • I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | K | DL GD | Thử nhận event, media riêng và SSE đồng thời hai site |
| T58 | Security test phòng vệ, thu hồi credential và tách realm | T57 | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • I, V, S, C và hồi quy | K | LK VH | Xem giới hạn từng SEC |
| T59 | Synchronization test mất kết nối, lặp, sai thứ tự, khôi phục queue | T56 | IN PROGRESS | IN PROGRESS | D R Z O • mất DB, mất phản hồi, khởi động lại, chặn nonce cũ | K | LK VH | Thử tồn đọng lớn và gateway restart giữa lệnh đang commit |
| T60 | Kiểm định tám Agent bằng fixture, quota, retention và bàn giao | T39, T40, T41, T42, T43, T44, T45, T46, T51 | IN PROGRESS | IN PROGRESS | A P B Q C • tám Agent, đối chiếu quota, TTL, handoff, CSKH, khôi phục SSE | K | AI | Đủ portal gắn session, provider lỗi/timeout, hết hạn và xóa mọi bản sao |
| T61 | E2E Chrome và Edge, UI di động, native theo điều kiện và accessibility | T58, T59, T60 | IN PROGRESS | IN PROGRESS | Ch.48 • S A2 • Edge nhiều kích thước và thao tác thật | E | VH | Cần thiết bị native, screen reader, zoom và kiểm bàn phím tất cả màn |
| T62 | Regression test hai kho, ba shop mẫu, marketing, URL và báo cáo | T37, T61 | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • Hồi quy hai kho trong chương này | K | VH | Chờ T37, T61 và hồi quy sau chuyển quyền |
| T63 | Đo tải, độ trễ, queue và tiêu chí vận hành đã thống nhất | T62 | IN PROGRESS | IN PROGRESS | L H • 60 mẫu ACTIVE 10 client, P95 163,86 ms, 0 lỗi, lag toàn sổ 580,901 ms | K | VH | Cần cùng tải M3, M4, nhiều tenant, heap từng tiến trình và ngưỡng duyệt |
| T64 | Rollback test trước và sau ghi, chốt sai lệch và điều kiện dừng | T63 | IN PROGRESS | IN PROGRESS | C J K • trả cùng SQLite sau commit, chặn Next, không phát lại | K | GD LK | Còn M2, T35, đơn cũ UNKNOWN, hàng trả muộn, nhiều SKU và phiên liên hệ thống trên cùng sổ |
| T65 | Kiểm tra hồ sơ IT, xử lý lỗi và duyệt cho chạy thử riêng | T64 | IN PROGRESS | IN PROGRESS | Ch.48 • Chương 48, bảng 140 ID và SHA-256 | K | VH | Chờ các phụ thuộc chương 29 và người dùng |
| T66 | Chuẩn bị cách start/stop hai dự án thử, xác nhận chủ nền tảng tự khởi động | T65 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • M, P • build, start, health, stop cục bộ | Đ | VH | Giữ một cụm trên cùng bộ cổng |
| T67 | Xác nhận F hiện trong Admin và map đúng một tenant | T66 | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Kiểm lại cùng chủ nền tảng |
| T68 | Thử quản lý từ N và đối chiếu từng thay đổi trên F | T67 | IN PROGRESS | IN PROGRESS | S A B P C • launcher M1, M2 và trình diễn M3, M4 tách phiên | F | VH | Chờ mở cụm rồi kiểm toàn bộ nghiệp vụ từ portal |
| T69 | Chủ shop kiểm giao diện, URL, giỏ, đơn, trạng thái và chat | T68 | BLOCKED | BLOCKED | Ch.48 • Ch.47 • Kịch bản thử ở cuối chương | U | VH | Chờ chủ nền tảng trực tiếp trải nghiệm |
| T70 | Hướng dẫn trải nghiệm, thu phản hồi, ghi yêu cầu chỉnh sửa | T69 | NOT TESTED | NOT TESTED | Ch.48 • Ch.47 • Không tạo phản hồi thay người dùng | U | VH | Chờ yêu cầu và kiểm chứng sau sửa |
| T71 | Cập nhật báo cáo tích hợp và hồ sơ tổng hợp sau triển khai, dừng chờ ý kiến | T70 | IN PROGRESS | IN PROGRESS | Chương 49 • 140 ID, bảng bằng chứng và SHA-256 | K | VH | Chờ các phụ thuộc chương 29 và người dùng |
| IT01 | Onboarding • Admin tiếp nhận một slug, lặp lại cùng request và thử host trùng • Một liên kết, không tạo shop lần hai, host trùng bị chặn • Registry và audit | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • P dùng liên kết có sẵn. Không đăng ký lại. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| IT02 | Thương hiệu • So ảnh 375 và 1440 px cùng mẫu trước và sau • Tên, màu, gallery, URL, back và focus giữ đúng, mọi sai khác có duyệt • Ảnh fixture và route | — | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • S, V • giữ thương hiệu, đổi và hoàn nguyên, kiểm ảnh trên web | E | ND LK | Chưa thử native |
| IT03 | Danh sách site • Lọc website ngoài, mở chi tiết, pause và xem lại • Đúng tenant, hostname, nguồn ghi và trạng thái • Ảnh Admin, audit | — | IN PROGRESS | IN PROGRESS | Ch.48 • S V O2 • site, trạng thái và chi tiết hàng đợi | F | LK VH | Thêm lọc nhiều site, kiểm lỗi và quyền đọc sau khi pause trên UI |
| IT04 | Owner • Owner A sửa nội dung A và thử xem B • Chỉ A thay đổi, B giữ nguyên • Grant và hash shop | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • S quyền Owner, V duyệt lại sự kiện. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| IT05 | Staff • Dùng tài khoản kho, support, người bị thu hồi • Chỉ hành động đã cấp, không lộ báo cáo, quyền cũ hết hiệu lực • Ma trận quyền | — | IN PROGRESS | IN PROGRESS | Ch.48 • A2 P2 • Staff nhận cuộc và chạy Operations theo quyền thử | F | LK VH | Chờ M3, xử lý đơn Fashion đúng nguồn, chặn vượt quyền kho và giao nhận |
| IT06 | Sản phẩm • Tạo mẫu, SKU, ảnh, duyệt và công bố ở N • F chỉ thấy mẫu đã duyệt, đúng ảnh màu và mã biến thể • ID map và version | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| IT07 | Giá và tồn • Thay giá và số khả dụng khi F đang mở giỏ • F cập nhật revision, quote cũ phải xác nhận lại • Bản chiếu và quote | — | BLOCKED | BLOCKED | Ch.48 • S U • giá và kho thuộc F | K | GD LK | Thử thay giá giữa hai bước quote sau khi được mở M3 |
| IT08 | Tài khoản • Đăng ký hợp lệ, thử trùng, kích hoạt và dùng lại mã • Đúng shop, không gộp ngầm, mã một lần, phiên bị thu hồi hết hiệu lực • Kết quả đã che | — | BLOCKED | BLOCKED | Ch.48 • A2 C2 • phiên thử, subject hạn chế theo shop | Q | GD LK | Chưa liên kết tài khoản. Xác minh, kích hoạt mới, email trùng, khóa phiên và cấp quyền lại, không dùng mật khẩu cũ |
| IT09 | Giỏ • Guest thêm, đổi cỡ, đăng nhập, đồng thời mở chat • Không mất dòng, không gộp ngầm, tách giỏ chat • Cart revision | — | IN PROGRESS | IN PROGRESS | Ch.48 • A2 S C2 • nút từ thẻ thêm vào giỏ web, checkout riêng | F | ND LK | Kiểm giỏ AI lưu bền, đổi phiên và đồng ý chuyển giỏ đăng nhập |
| IT10 | Đặt hàng • Thử buyer và guest, đổi phí, quá hạn, 40/41/50 dòng • Đúng quote và tiền, từ chối rõ khi chưa hỗ trợ, không cắt dòng • Mã thử và snapshot | — | IN PROGRESS | IN PROGRESS | Ch.48 • C2 • checkout guest từ SPA, lặp, ngắt trước và sau commit | F | GD LK | Đăng nhập, thay phí, hết hạn quote và 40/41/50 dòng qua adapter |
| IT11 | Đúng một lần • Bấm đôi, gửi đồng thời cùng khóa và thay payload • Một đơn, một tập hold, cùng kết quả hoặc 409 khi thay nội dung • Đếm theo key | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • C • hai lần lặp song song cùng key về một đơn, giữ một lần, đổi số lượng bị 409 | Đ | GD LK | Một SKU, gửi đồng thời sau mất phản hồi |
| IT12 | Tồn kho • Hai khách tranh SKU cuối, hủy, hết hold, giao thất bại và nhận lại • Không âm, không giải phóng hoặc nhập lại hai lần • Sổ move và số dư | — | IN PROGRESS | IN PROGRESS | Ch.48 • C2 J • giữ 1, hủy, giao và hoàn | F | GD LK | Đua tranh SKU cuối từ hai khách Fashion |
| IT13 | Staff xử lý • Thử bước sai rồi xác nhận, chuẩn bị và đóng gói • Sai bước bị chặn, lịch sử có actor và trình tự • order_history | — | BLOCKED | BLOCKED | Ch.48 • A2 P2 • Staff nhận cuộc và chạy Operations theo quyền thử | K | GD LK | Chờ M3, xử lý đơn Fashion đúng nguồn, chặn vượt quyền kho và giao nhận |
| IT14 | Khách theo dõi • Chuyển giao, giao thành công hoặc thất bại, làm mới MyOrders • Chỉ đúng khách thấy tracking và tình trạng mới • Ảnh và chuỗi event | — | IN PROGRESS | IN PROGRESS | Ch.48 • K C2 • giao thành công, chặn bỏ bước, lịch sử khách thử | F | GD LK | Kiểm giao thất bại, nhận hoàn, nhãn, in và tra đơn trên màn hình MyOrders |
| IT15 | Đổi trả và hoàn • Yêu cầu một phần, nhận hàng lỗi, hoàn lặp và vượt mức • Không vượt lượng bán hoặc tiền thu, hàng lỗi không tự nhập • Case, move và refunds | — | IN PROGRESS | IN PROGRESS | Ch.48 • K C2 • hai loại hàng trả và từ chối vượt tiền | F | GD LK | Hoàn nhiều đợt qua Staff và fixture đồng bộ kho Next |
| IT16 | AI tư vấn • Hỏi mẫu trùng tên hai shop, màu hết, giá mới và phối đồ • Thẻ và câu trả lời chỉ từ F, có nguồn, không gọi live • Fixture và trace lọc | — | IN PROGRESS | IN PROGRESS | Ch.48 • A2 • Sales tra công cụ, hiện thẻ và chọn biến thể | F | AI | Kiểm trùng tên giữa tenant, phối đồ, màu hết, giá thay đổi, giỏ tư vấn |
| IT17 | AI bàn giao • Khách yêu cầu người, staff nhận rồi chat tiếp • Một người nhận, bot ngừng, giữ đúng context • Handoff và sequence | — | PASS FIXTURE | PASS FIXTURE | A • Staff nhận, chặn nhận lặp, tin sau bàn giao không tạo run | Đ | AI | Giới hạn phiên và adapter thử |
| IT18 | Doanh thu • So đơn hoàn, chênh COD, đơn thiếu giá vốn và ngày giáp kỳ • Khớp quy tắc được duyệt, thiếu dữ kiện có cảnh báo • Bảng tổng theo kỳ | — | BLOCKED | BLOCKED | Ch.48 • K J C2 • tách chứng từ và kiểm tiền, lợi nhuận để trống | Q | GD LK | Chờ T36, T45 và duyệt giá vốn, ghi doanh thu, phí, thời điểm COD và hoàn |
| IT19 | Quota và dịch vụ • Gần hết quota, hai run, thay entitlement Mock • Không vượt trần, không phát sinh phí, Admin thấy đúng tenant • Usage và ledger SaaS | — | IN PROGRESS | IN PROGRESS | Ch.48 • C2 A2 B2 P2 • cạnh tranh quota, ghi usage một lần, Mock không tốn phí | F | AI | Kiểm thuê bao, ân hạn và chứng từ tách tiền hàng trong portal |
| IT20 | Cách ly • Hai tenant cùng external ID, kiểm API, ảnh, worker, SSE và giao dịch thiếu bind • Không đọc hoặc ghi chéo, không lộ metadata • Kết quả role ứng dụng | — | IN PROGRESS | IN PROGRESS | Ch.48 • I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | F | LK VH | Thử nhận event, media riêng và SSE đồng thời hai site |
| IT21 | Đứt kết nối • Ngắt sau commit trước ACK, khởi động lại consumer • Tra được cùng đơn, không mất hoặc gửi lại tiền, gap được bù • Inbox, outbox, audit | — | IN PROGRESS | IN PROGRESS | D R Z O • mất DB, mất phản hồi, khởi động lại, chặn nonce cũ | F | LK VH | Thử tồn đọng lớn và gateway restart giữa lệnh đang commit |
| IT22 | Khôi phục • Thử tách trước và sau ghi mới, restore bản lưu và delta • F độc lập, thu hồi client, tiền và kho khớp, giữ mọi giao dịch mới • Biên bản restore | — | IN PROGRESS | IN PROGRESS | C J K • trả cùng SQLite sau commit, chặn Next, không phát lại | F | GD LK | Còn M2, T35, đơn cũ UNKNOWN, hàng trả muộn, nhiều SKU và phiên liên hệ thống trên cùng sổ |
| IT23 | Hồi quy F • Chạy node:test, Chrome, PWA, CSV, nhãn, consent và native trên bản sao • Luồng cũ cần giữ qua kiểm thử, mục chưa chạy ghi riêng • So từng ca cũ và mới | — | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • Hồi quy hai kho trong chương này | F | VH | Chờ T37, T61 và hồi quy sau chuyển quyền |
| IT24 | Ba shop demo N • Dùng bản sao bep, nep, moc, so trước và sau tiếp nhận shop thứ tư • Host, owner, giá, kho, dữ liệu, quota từng shop giữ nguyên • Hash nghiệp vụ và Edge | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • P, S, R, V • hash ba shop trước và sau | Đ | VH | Giới hạn fixture |
| IT25 | Hợp đồng • Kiểm 152 dòng A, 204 FN theo phạm vi, mã lỗi, trang cuối, sort và SSE • Mỗi tuyến có kết quả hoặc lý do loại, trang không trùng hoặc thiếu • Bảng kết quả theo ID | — | IN PROGRESS | IN PROGRESS | A C S • ngắt SSE, tra lại cùng khóa, sản phẩm và checkout riêng | F | LK VH | Cần kiểm 152 tuyến, 204 FN, trang cuối, sort và truyền tệp qua cùng gateway |
| IT26 | Di chuyển • Chạy hai lần và ngắt giữa lô có SKU trùng, FK thiếu, ảnh hỏng • Cách ly đúng, không nhân bản, tổng kiểm khớp • Manifest và biên bản DM | — | IN PROGRESS | IN PROGRESS | G N • sổ rà soát có digest, dừng dòng 3, phục hồi, cách ly UNKNOWN | F | LK VH | Chưa nạp nguyên lô vào schema đích, còn mapping ảnh, chủ thể và chứng từ |
| IT27 | Đồng bộ • Đảo thứ tự, lặp event, cùng version khác hash, dừng worker • Không ghi đè mới hơn, không vòng lặp, có dead letter và khôi phục • Watermark và lag | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • D R V Z • chặn epoch cũ, 5 lần không có biên nhận, replay, DEAD và phục hồi | Đ | LK VH | Giới hạn nội dung |
| IT28 | Tiền • Sự kiện COD trùng, sai số, callback fixture muộn, UNKNOWN • Không ghi thu lặp, không cấn trừ SaaS, tra chứng từ trước đóng • Sổ đơn và đối soát | — | IN PROGRESS | IN PROGRESS | Ch.48 • C2 K • COD, chặn khi UNKNOWN | F | GD LK | Thử callback Mock sai tiền, trễ và trùng với đối soát trước retry |
| IT29 | Bảo mật • Kiểm cookie, CSRF, scope máy, chữ ký, nonce, hết hạn và thu hồi trên fixture • Từ chối sai phạm vi, nhật ký không có bí mật • Biên bản SEC | — | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • I, V, S, C và hồi quy | F | LK VH | Xem giới hạn từng SEC |
| IT30 | Hiệu năng • So baseline độc lập và qua adapter cùng bộ mẫu, tải và cấu hình • Ghi độ trễ p50/p95/p99, lỗi, queue, bộ nhớ, SSE. Ngưỡng cần duyệt trước nghiệm thu • Kết quả đo lặp | — | IN PROGRESS | IN PROGRESS | L H • 60 mẫu ACTIVE 10 client, P95 163,86 ms, 0 lỗi, lag toàn sổ 580,901 ms | F | VH | Cần cùng tải M3, M4, nhiều tenant, heap từng tiến trình và ngưỡng duyệt |
| IT31 | Tám Agent • Kiểm từng vai trò và công cụ, lỗi provider, quá quota, hết 30 ngày • Đúng grant, không tự duyệt, dọn đủ bản sao, không paid fallback • Trace và TTL fixture | — | IN PROGRESS | IN PROGRESS | A P B Q C • tám Agent, đối chiếu quota, TTL, handoff, CSKH, khôi phục SSE | F | AI | Đủ portal gắn session, provider lỗi/timeout, hết hạn và xóa mọi bản sao |
| IT32 | Accessibility • Dùng bàn phím, đọc màn hình, zoom, focus modal và báo lỗi • Đi hết mua, xác nhận, bàn giao và dừng bằng bàn phím, không mất focus • Biên bản thủ công | — | IN PROGRESS | IN PROGRESS | Ch.48 • S A2 • Edge nhiều kích thước và thao tác thật | E | VH | Cần thiết bị native, screen reader, zoom và kiểm bàn phím tất cả màn |
| DM01 | Kiểm kê • Mỗi DB, shop, tệp, bản ghi và luồng đang mở có chủ | — | IN PROGRESS | IN PROGRESS | Ch.48 • K J • 8 luồng cũ có chủ Fashion, tài liệu mới theo đích C2 | Q | DL GD | Kiểm kê toàn bộ DB, tệp và chứng từ đang mở theo phạm vi D09 |
| DM02 | Sao lưu • Khôi phục được SQLite nhất quán cùng WAL liên quan, media, registry, N và cấu hình tách bí mật | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM03 | Đối chiếu cấu trúc • Xác nhận version thực tế từng DB, hash DDL, mã, hợp đồng và migration áp dụng | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM04 | Mapping • Chốt từng trường theo ch.15, ghi rõ trường cấm | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM05 | Validation • Kiểm JSON, kiểu, số âm, bắt buộc, enum và giới hạn | — | IN PROGRESS | PASS FIXTURE | G N • lô danh mục, tài khoản, đơn nhiều dòng, thu và hoàn. Có JSON hỏng, 25 biến thể lỗi, 5 xung đột | Đ | DL GD | Đạt hợp đồng fixture. Xác minh lại khi thay nguồn hoặc phiên bản |
| DM06 | Chuẩn hóa • Tên, case, Unicode, TZ, tiền và đơn vị theo quy tắc đã duyệt | — | BLOCKED | BLOCKED | Ch.48 • N • NFC, VND, đơn vị piece, TZ và ngày lịch có kiểm tra | Q | DL GD | Chờ chính sách chuẩn hóa và xử lý sai khác đơn vị |
| DM07 | Trùng • Cách ly email, slug, ảnh, SKU, số chứng từ và khóa lệnh trùng | — | PASS FIXTURE | PASS FIXTURE | N G • 6 cặp trùng và 5 ca va chạm, cách ly hai phía | Đ | DL GD | Không gộp dữ liệu |
| DM08 | Map ID • Dành ID bền, duy nhất theo nguồn, kiểm ánh xạ ngược | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM09 | Map tenant • Chỉ một shop vào tenant cô lập, không lấy tenant từ payload | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM10 | Map SKU • Map category, mẫu, variant, size và màu, giữ variant cũ trong snapshot | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM11 | Tài khoản • Map subject khi xác minh. Loại hash, phiên và quyền nền tảng | — | BLOCKED | BLOCKED | Ch.48 • A2 C2 • phiên thử, subject hạn chế theo shop | Q | DL GD | Chưa liên kết tài khoản. Xác minh, kích hoạt mới, email trùng, khóa phiên và cấp quyền lại, không dùng mật khẩu cũ |
| DM12 | Đơn • Map dòng, giao, trả, thu và hoàn theo đơn gốc. Đơn lịch sử chỉ đối chiếu | — | IN PROGRESS | IN PROGRESS | Ch.48 • K C2 J • kiểm dòng đơn, COD, vận chuyển, nhận trả và hoàn từ chứng từ gốc | F | DL GD | Thử nhiều dòng nhiều đợt, gắn subject đã xác minh và chứng từ UNKNOWN |
| DM13 | Ảnh • Hash gốc, tập dẫn xuất, quyền, alt, URL cũ và tình trạng tệp thiếu | — | IN PROGRESS | IN PROGRESS | Ch.48 • S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | DL GD | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| DM14 | Nhập thử • Nạp theo thứ tự dưới, transaction từng lô, lưu reject có lý do và số đếm | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM15 | Số lượng • Nguồn = nhận + loại theo chính sách + cách ly. Quan hệ 1:n so thêm số phần tử | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM16 | Tiền • Tổng từng đơn và từng kỳ, tách phí, COD đã thu và đã về, hoàn, COGS, SaaS | — | IN PROGRESS | IN PROGRESS | J K C • 10 đơn, COD và hoàn tách nguồn, không tính SaaS hay giá vốn thiếu | F | DL GD | Chờ chính sách kỳ, giá vốn, phí, ngày ghi nhận, COD thực về và số dư đầu kỳ |
| DM17 | Kho • Tồn đầu + biến động = tồn cuối. Khả dụng = vật lý − giữ, so từng SKU | — | PASS FIXTURE | PASS FIXTURE | J C • 84 khóa, 100 biến động, giữ và hoàn theo SKU | Đ | DL GD | Hai sổ được kiểm riêng |
| DM18 | Quan hệ • Không orphan hoặc FK sai tenant. So cả tham chiếu trong JSON và ảnh | — | IN PROGRESS | IN PROGRESS | G J I • khác tenant, ảnh và FK, dòng đơn, trùng chứng từ | F | DL GD | Chưa phủ mọi tham chiếu trong JSON và quyền trên kho ảnh nhiều site |
| DM19 | RLS • Thử bằng role ứng dụng với bind và thiếu bind, không cấp bypass | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM20 | Chéo tenant • Cùng ID ngoài ở hai shop không đọc, ghi, tải ảnh hoặc nhận sự kiện chéo | — | IN PROGRESS | IN PROGRESS | Ch.48 • I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | F | DL GD | Thử nhận event, media riêng và SSE đồng thời hai site |
| DM21 | Lặp • Chạy lại cùng batch rồi ngắt giữa lô. Không tăng dòng, số tiền, tồn hay phát sự kiện trùng | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM22 | Rollback • Phục hồi bản sao, áp delta hợp lệ, so lại checksum, số dư, phiên và quyền | — | IN PROGRESS | IN PROGRESS | C J K • trả cùng SQLite sau commit, chặn Next, không phát lại | F | DL GD | Còn M2, T35, đơn cũ UNKNOWN, hàng trả muộn, nhiều SKU và phiên liên hệ thống trên cùng sổ |
| SEC01 | Định danh site • Đối chiếu host chuẩn, prefix, shop, phiên bản chứng minh và tenant đích. Sai một thành phần thì dừng | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| SEC02 | Credential • Cấp client server riêng mỗi site và môi trường sau duyệt, chỉ scope cần thiết. Bí mật nằm ở kho bí mật, cấu hình chỉ giữ tham chiếu. Xoay có thời hạn giao nhau, audit theo key ID. Thu hồi ngay, hủy phiên máy và kiểm lệnh đang chờ | — | IN PROGRESS | IN PROGRESS | O C • khởi động lại, từ chối khóa cũ, phát lại, sai chữ ký và scope | F | LK VH | Xoay khóa từng site, kiểm key ID và giai đoạn chuyển tiếp |
| SEC03 | Tenant và RLS • Mọi giao dịch tenant bind qua db.ts, dùng role ứng dụng, áp FORCE cho bảng tenant mới. Kiểm các bảng global riêng. Không cấp truy cập DB cho F | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • M, I • migration 026 không cấp thêm quyền, 90 FORCE, thiếu binding trả 0 | Đ | LK VH | Phạm vi DB diễn tập |
| SEC04 | RBAC và API • Kiểm lại grant, trạng thái shop, quyền trên ID, giới hạn đọc trường và điều kiện phê duyệt tại service | — | IN PROGRESS | IN PROGRESS | Ch.48 • O2 D A2 P2 • lệnh mất phiên, quyền workflow và Staff | F | LK VH | Kiểm toàn bộ phiên Reviewer, Customer, Staff bị thu hồi giữa lệnh |
| SEC05 | Cookie và session • Giữ host-only, HttpOnly, Secure trên TLS, SameSite phù hợp, giới hạn thời gian, đổi khi nâng quyền. Path chỉ hỗ trợ định tuyến | — | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • TLS Next riêng và cookie trong Edge | F | LK VH | Chưa HTTPS đồng bộ cả hai host lab, đổi và thu hồi session |
| SEC06 | CORS và CSRF • Dùng cùng origin, không wildcard có credential. So Origin, anti-CSRF và method cho thao tác ghi. Không chỉ dựa vào header client F | — | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • C, S và Edge • Origin, quyền ghi, cookie | F | LK VH | Cần kiểm CSRF đủ tuyến |
| SEC07 | XSS • Mã hóa theo ngữ cảnh, kiểm URL và nội dung HTML/Markdown trong chat, album, marketing. Chính sách tài nguyên phù hợp | — | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • S • mô tả chứa thẻ được hiển thị như chữ | F | ND LK | Cần kiểm chat và báo cáo |
| SEC08 | SSRF • Danh sách host đích được phê duyệt, chặn redirect ngoài phạm vi, không nhận URL tùy ý từ giao diện. Local fixture chỉ cho đúng đích nội bộ thử | — | PASS FIXTURE | PASS FIXTURE | Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| SEC09 | Webhook và replay • Ký thân thô, method, path, thời điểm, nonce, site, audience và eventId. Xác thực trước phân tích, từ chối hết hạn và sai chữ ký. Lặp cùng sự kiện hợp lệ chỉ trả biên nhận cũ | — | IN PROGRESS | IN PROGRESS | O C • khởi động lại, từ chối khóa cũ, phát lại, sai chữ ký và scope | F | LK VH | Khởi động lại toàn gateway cùng khóa và kiểm chữ ký theo audience, event ID với tất cả kênh |
| SEC10 | Giới hạn tải • Hạn mức theo site, actor và loại lệnh. Hạn chế kích thước, số stream, thời gian chờ và lượng tác vụ tồn | — | IN PROGRESS | IN PROGRESS | A L • có chặn số luồng và số lượt trong adapter, tải 10 client | F | LK VH | Đo rate limit theo actor, site, SSE và queue |
| SEC11 | Dữ liệu cá nhân • Giảm thiểu trường, che log, tách bản sao, mã hóa truyền và lưu, hạn truy cập. Chưa xác định quyền xử lý thì không nhập | — | IN PROGRESS | IN PROGRESS | Ch.48 • A2 • TTL 30 ngày, phiên tách | F | LK VH | Xác minh xóa mọi bản sao hội thoại, nhật ký, bản lưu và kiểm tối thiểu hóa |
| SEC12 | Media • Kiểm byte thật, kích thước sau giải mã, loại tệp, xóa metadata không cần thiết ở bản công khai, kiểm quyền phục vụ theo tenant | — | IN PROGRESS | IN PROGRESS | Ch.48 • S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | ND LK | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| SEC13 | Audit • Mã liên hệ, actor kỹ thuật, người duyệt, phiên bản, loại việc, kết quả và thời gian. Không ghi cookie, body hoặc dữ liệu nhận dạng | — | IN PROGRESS | IN PROGRESS | Ch.48 • Ch.47 • V, R, C • receipt, ACK và chứng từ | F | LK VH | Thiếu chuỗi audit chung xuyên portal và worker |
| SEC14 | AI • Giới hạn công cụ, lọc tri thức theo audience và shop. Không đưa dữ liệu tenant khác, nội dung riêng hoặc credential vào prompt | — | IN PROGRESS | IN PROGRESS | A Q I • hai hội thoại, quyền công cụ, RLS và hai site kiểm riêng | F | AI | Kiểm đồng thời hai hội thoại, hai tenant, lọc nội dung và công cụ ngoài quyền |
| SEC15 | Chuỗi phụ thuộc • Xác minh lại các phát hiện B/13,32–33, rà lockfile và giấy phép trước đóng gói, ghi ngoại lệ có người chịu trách nhiệm | — | BLOCKED | BLOCKED | E • bốn gói dev trong dải cũ ở ba bản audit | E | VH | Thiếu nguồn advisory hiện hành được phép và bản vá tương thích đã kiểm |

<a id="lab49"></a>
### Bàn giao tại D:\Atelier-Next

Dùng PowerShell, Node 24, Edge và hồ sơ trình duyệt riêng. Hai launcher đã dừng. Khi bản dựng còn khớp có thể bỏ build. Lệnh start giữ cửa sổ mở, dùng cửa sổ thứ hai để xem health và dừng.

~~~powershell
$env:ATELIER_AI_EGRESS='disabled'
npm.cmd run integration:build -- --rehearse
npm.cmd run integration:start -- --rehearse
npm.cmd run integration:health -- --rehearse
npm.cmd run integration:stop -- --rehearse
~~~

1. Tài khoản ở .atelier\integration-lab\m2\.atelier\integration-lab\next\.atelier\bridge\lab-accounts.json. Chỉ xem cục bộ. API 4380, DB 55480. Health cần ba mã 200.
2. M1 tại http://admin-lab.localhost:3800/admin → Website. Kiểm đúng site, READ_ONLY, không còn lệnh mở. Không đăng ký lại. Chuyển nội dung, chờ ACTIVE.
3. M2 tại http://shop-lab.localhost:3800/owner. Tạo nháp SKU mới, màu, cỡ, ảnh. Cấp giá và tồn mẫu tại http://fashion-lab.localhost:3801/app/settings. Đồng bộ, đối chiếu rồi công bố. Mở http://fashion-lab.localhost:3801/shop kiểm album, giỏ, lưu trữ, khôi phục. Kiểm quyền tại http://shop-lab.localhost:3800/staff. Hoàn tất hoặc bỏ nháp, trả nội dung và đợi READ_ONLY trước khi dừng.
4. Chờ thông báo đã dừng. Chạy từng lệnh bên dưới tại cửa sổ tương tác. Đây là trình diễn có hướng dẫn dùng Edge và cổng loopback động. Cửa sổ hiện URL, nhấn Enter ở PowerShell để chuyển bước. Phiên trình diễn tự dừng sau bước cuối. Không mở liên kết thật hoặc nhập dữ liệu cá nhân.

~~~powershell
npm.cmd run integration:demo -- --checkout
npm.cmd run integration:demo
npm.cmd run integration:demo -- --portal
npm.cmd run integration:demo -- --portal --professional
~~~

M3 xem báo giá, chờ kịch bản thử mất phản hồi, xem đơn trước khi giao, thu và trả trên DB riêng. M4 xem giỏ từ thẻ, nhân viên tiếp nhận và gửi thêm tin sau khi bot dừng. Hai lượt portal xem Product, Marketing, Analytics, Operations, Supplier Assistant và Owner Assistant. Bản trình diễn có dừng chờ Enter chưa được chủ nền tảng trải nghiệm. Đã kiểm tự động cùng luồng ở chế độ không hiển thị. Dữ liệu thử phát sinh được giữ trong bản sao riêng hoặc giao dịch AI được hủy. Chưa có phiên tự do toàn cụm M3–M4.

Nếu gián đoạn, kiểm tiến trình và cổng, không xóa PID hoặc dữ liệu. Dùng stop cùng --rehearse cho launcher đang chạy. Sau khi dừng hẳn kiểm node tests/integration/chat-demo.mjs --state. Nếu có lệnh treo, xem biên nhận và epoch trong Admin, đối chiếu trước khi xác nhận lại bằng người còn quyền. Không tự gửi lại UNKNOWN, không mở khóa bằng SQL. Nếu giá hoặc tồn SKU nền sai khác, giữ bản cũ để đối chiếu, không ép chạy COD. Không khởi động lại DB đích đã đóng băng để ghi thêm. Kiểm ngoại tuyến bằng node tests/integration/verify-record.mjs khi hai launcher dừng và manifest còn nguyên.

Tiếp theo xử lý T11 và T14, kiểm cùng sổ T35–T36, T54–T56 rồi nối phiên quản trị. D09 chờ chủ shop, slug, host, quyền, tenant, phạm vi và chấp thuận. T69 chờ trải nghiệm. T70 chỉ ghi phản hồi thực sau khi nhận. Không phát hành.


<a id="kq50"></a>
## Chương 50. Bàn giao nội dung và kiểm định một sổ giao dịch ngày 17/12/2026

### Phạm vi và kết luận

62/140 PASS FIXTURE, 70 IN PROGRESS, 7 BLOCKED, 1 NOT TESTED. 864 SHA-256 đã kiểm từ tệp, bao gồm 536 tệp lịch sử. Mới đạt T11, T14, T26, T27, T47, T48, IT03, IT05, IT07, IT08, IT12, IT13, IT14, IT15, IT28, DM11. Tất cả kết quả mới dùng dữ liệu synthetic, Mock và loopback. T69 vẫn do chủ nền tảng thực hiện.

| Nhóm | Tổng | PASS FIXTURE trước → sau | IN PROGRESS trước → sau | BLOCKED trước → sau | NOT TESTED |
|---|---:|---:|---:|---:|---:|
| T | 71 | 23 → 29 | 43 → 37 | 4 → 4 | 1 |
| IT | 32 | 7 → 16 | 21 → 15 | 4 → 1 | 0 |
| DM | 22 | 13 → 14 | 7 → 7 | 2 → 1 | 0 |
| SEC | 15 | 3 → 3 | 11 → 11 | 1 → 1 | 0 |
| Tổng | 140 | 46 → 62 | 82 → 70 | 11 → 7 | 1 |

- M0 và M1 giữ PASS FIXTURE. M2 đạt cổng kỹ thuật cho driver fashion-v1 và các writer đã kiểm kê. Giới hạn một site đã xác minh trên máy cục bộ, riêng nội dung và sản phẩm. Chưa mở nguồn thật, cron mới, driver khác hoặc vận hành hai máy.
- M3 vẫn BLOCKED về chuyển toàn cụm. C đã chạy chung một SQLite và một PostgreSQL thử cho COD. T35 thiếu các phụ thuộc T33, T34. T36 chưa có đường xử lý toàn bộ miền và mọi callback theo epoch. T56 còn phụ thuộc T36, T54, T55.
- M4 vẫn BLOCKED về quyền vận hành. Có thể xem tám Agent trên cùng một giao dịch thử theo gói. Portal AI dùng phiên thử của adapter. Phiên đăng nhập Staff xử lý đơn chạy qua Web và API Next thật trên bản sao C. Hai phạm vi chưa dùng chung phiên vận hành với nhau.
- Xuất phát từ f556d66 và 4d1adf4. Next 810021a cho ứng dụng, 00ead54 cho checkout, e5dd2c9 cho kiểm chứng hồ sơ, Fashion 9c63423, mã hồ sơ xem git log -1. Hai tệp untracked có trước phiên vẫn giữ ngoài Git. Không thay đổi D01–D08. D09 BLOCKED. Không shop thật, không thao tác trial, không gọi mạng ngoài, không phát hành.

### Tiếp nhận và bàn giao kỹ thuật

| Bước | Triển khai và điều kiện nghiệm thu fixture |
|---|---|
| ON01–ON05 | Cố định source fashion-fixture, tên miền fashion-lab.localhost, prefix / và shop-lab. Đối chiếu bằng khóa máy của lab, phiên quản trị và đúng một Owner đang hoạt động. Chỉ cho driver SPA phiên bản 1, giữ /shop. Không xác minh DNS thật hay ứng dụng native. |
| ON06–ON08 | Fashion server/integration-lab.mjs trả capabilities trên POST nội bộ có chữ ký. Driver kiểm schema, nonce, chữ ký, digest snapshot, ảnh WebP, guest cục bộ, mã lỗi, quyền đọc và chỉ cho chuyển content. Mọi năng lực ngoài danh sách bị từ chối. |
| ON09–ON12 | Kiểm SKU, biến thể, quan hệ ảnh, source và cấu trúc. Dry-run lưu JSON preview gồm dữ liệu và năng lực trong integration_runs. Admin thấy số thêm, số ghi đè, lỗi và hash. Nguồn sai không được duyệt. |
| ON13–ON15 | Bản duyệt gắn hash nguồn, năng lực, tenant, Owner và thời hạn 15 phút. Đọc lại trước khi gắn. Chặn tự duyệt, hash sai, preview bị sửa và hết hạn. Khóa tư vấn PostgreSQL và unique ngăn gắn lần hai. Lặp đúng trả site cũ. Giữ digest snapshot nguyên bản riêng cho đồng bộ. |
| ON16–ON17 | So watermark, scope, epoch và nguồn ghi. Admin lọc website ngoài hoặc SaaS, xem lỗi theo số lệnh, tạm dừng và khôi phục. Khi PAUSED, Owner và Staff không lấy được danh mục. Xem ON, V, O và L. |
| ON18 | POST /v1/integration/handover chỉ cho Owner tại shop-lab khi READ_ONLY, có Staff đang đăng nhập, nguồn khớp và không còn lệnh treo. Owner xác nhận URL, phạm vi và hướng dẫn dừng trên màn hình mẫu. Audit lưu actor, site, thời điểm và digest biên nhận. Sai URL, epoch, Customer và Staff bị chặn. Biên nhận kỹ thuật không xác nhận T69. |

Các tệp Next liên quan gồm apps/api/src/integration/{driver,service,controller,identity}.ts, apps/web/src/components/fashion-bridge.tsx, saas/wizard.tsx, scripts/integration-lab.mjs và scripts/integration/cluster.mjs. Dùng POST qua BFF /api/integration/* cùng origin. API identity chỉ hoạt động với khóa công khai của bên xác minh thử được truyền khi diễn tập. Launcher thường không có khóa này.

### Khóa ghi và phục hồi M2

- Y chạy import danh mục dưới FOR SHARE. Hai yêu cầu Admin cạnh tranh phải đợi khóa, đo bằng pg_blocking_pids. Provision tạo tenant thử riêng. AI Product chờ duyệt trước đổi epoch và duyệt sau đổi. Sai version trả STALE. Cùng SKU tại bảng native không phát sinh delivery Fashion. Lệnh cũ và import cũ bị chặn 409.
- Kiểm lại site, epoch, watermark, authority ở mapSnapshot, enqueue, tick và khi tải ảnh. Khóa phiên đồng bộ với trigger 026. D chặn epoch sai trước transport, mất kết nối giữa hai bước và giữ FROZEN sau năm lần không có biên nhận. V chặn lệnh hết quyền, yêu cầu duyệt lại, đối soát đúng biên nhận. R dừng worker sau commit, khởi động lại và trả quyền. O kiểm đủ 12 tổ hợp của PENDING, UNKNOWN và DEAD với bốn thao tác quản trị.
- F kiểm 25 thao tác SQL, U kiểm 16 đường gián tiếp, Z kiểm crash và replay SQLite. S kiểm nháp, ảnh, bốn biến thể, quyền giá và tồn, công bố, thay SKU, thao tác song song, giỏ cũ, cache PWA, lưu trữ, khôi phục và trả quyền. Không thay hash của nep, moc và bep.
- M cho thấy READ_ONLY, epoch 104, ACK 389/389. Fashion giữ content, commerce và ai. Đã dừng các launcher. Migration 027_subjects.sql chỉ áp cho bản diễn tập. Kiểm lại 27 checksum migration, 108 bảng và 91 FORCE RLS. Không sửa checksum cũ. Giữ nguyên manifest và DB lab chính.

### Danh tính và giao dịch

Bảng integration_subjects có FK tới site_links và shop_users, unique hai chiều theo tenant và site, vai trò, version và trạng thái. Nguồn Mock ký Ed25519 gắn audience, issuer, tenant, site, epoch, subject, đích, vai trò, hành động, hạn và version. LINK cần phiên đích, không gộp bằng email. REVOKE, RENEW và RESET thu hồi phiên. RESET chỉ thử với Customer và mật khẩu mới. Không nạp mật khẩu, hash, cookie, token hoặc quyền nền tảng từ Fashion. ID kiểm hai phiên đua cùng mã, mã dùng lại 409, sai nguồn hoặc phiên 403, khóa Customer trả 401 và mã đặt lại bị từ chối. Guest ở C dùng định danh riêng và không thể đọc đơn của người khác. Còn thiếu bên xác minh vận hành và đồng ý chuyển giỏ vào phiên đăng nhập.

C, J và X cùng tham chiếu atelier_restore_6a9121193fe1. Thử nghiệm chỉ áp trên thư mục bản sao do runner tạo. Không dùng snapshot để xóa đơn mới. Các bước có bằng chứng như sau.

1. Thêm tám đơn vào đúng SQLite trước khi đóng băng. Các tình huống gồm pending, held, paid, packed, shipping, cod_due, return_requested và unknown. Lưu id gốc và FASHION làm chủ chứng từ. Chọn SKU lịch sử khác sản phẩm checkout mới.
2. Fashion server/lab-settlement.mjs xác minh chứng từ từ ngân hàng Mock bằng khóa công khai ghim trước, phạm vi, mã đơn, giao dịch, VND, tiền, thời điểm và event. PENDING không kết luận. Sai chữ ký, sai đơn và sai giao dịch bị từ chối. Chứng từ trả muộn SUCCESS đọc lại được khi mở lại DB. Sai tiền hoặc mâu thuẫn giữ CONFLICT. Chỉ bản ghi FAILED đã ký của tình huống âm cho phép hủy đơn tranh chấp trên sổ chung. K giữ riêng đối chứng không đủ chứng từ, vẫn UNKNOWN. Không tự gán kết quả, không phát lại lệnh thu tiền.
3. Fashion server/commerce-lab.mjs kiểm digest lịch sử và khóa 67 bảng SQLite. Guest đặt hàng qua SPA và Express adapter có chữ ký. Khi giỏ đang mở, giá 591000 → 590000 VND, tồn khả dụng 12 → 13, revision 35 → 36. Báo giá cũ và báo giá đến muộn đều trả 409, không commit. Kiểm ba lần xem trước, đối chiếu nguyên giá và tồn sau lỗi hết hạn. Phải xem và xác nhận báo giá mới. Tra cứu sau mất phản hồi trước và sau commit, lặp cùng khóa không tạo đơn mới.
4. Staff đăng nhập Web Next vào cùng DB đích, thấy đúng đơn. Bỏ bước trả 409. Xác nhận, chuẩn bị và đóng gói tạo ba dòng order_history theo actor. Vượt quyền vận chuyển trả 403. Sau từng bước khách làm mới /my-orders. Bàn giao, vận chuyển và giao thành công commit riêng. Hệ thống thu COD, kiểm nhận và hoàn qua service trong thử nghiệm. Chưa thao tác giao, trả và hoàn qua nút trên portal.
5. Next khóa 98 bảng trước reverse. Chỉ khi khóa này đã có, xử lý tiếp đơn lịch sử và trả muộn bằng service Fashion bên trong giao dịch nhận lại. Chứng từ cũ không trở thành đơn Next. Nếu tổng tồn lỗi, bên ngoài vẫn thấy FROZEN. Sau khi khớp, commit delta vào schema nghiệp vụ, mở lại DB, áp lặp thêm 0 dòng và chặn digest mâu thuẫn. Khởi động Fashion độc lập, kiểm /shop, sản phẩm, giá, tồn, FK, tính toàn vẹn và chặn ghi Next sau khi trả.
6. Bằng chứng này chưa xử lý đơn lịch sử bằng Next trong lúc đang nhận quyền. Scope đóng băng theo mã DB thử, chưa phải epoch cho toàn cụm giao dịch. Chỉ dùng một SKU mới và một SKU lịch sử. Chưa có kết luận chuyển tất cả writer, worker, callback, đơn mở hoặc hoàn tiền ngoài hệ thống. Không mở quyền M3.

LU kiểm hai khách tranh SKU cuối ở tầng dịch vụ, hủy, hết hold, hai worker và callback Mock. Một lần giữ thành công, lần kia OUT_OF_STOCK. Callback sai tiền, đến muộn bị từ chối. Hai callback hợp lệ trùng nhau chỉ ghi một lần. Q kiểm giao thất bại, nhận lại, hai đợt hoàn có duyệt, một hàng lỗi không nhập và một hàng tốt có đúng một move. Từng đợt 590.000 VND. Không phát sinh hoàn trùng hoặc vượt. Đây là hai phiếu cho hai sản phẩm cùng SKU trên một đơn. Không thay quy tắc một chứng từ hoàn mỗi phiếu.

### Phiên nhân viên và theo dõi đơn hàng

C và C0 kiểm cùng mã đơn từ Express đến PostgreSQL, Staff Portal và MyOrders. Fashion server/commerce-lab.mjs chỉ tìm vận đơn trong lịch sử có chữ ký của phiên khách, không truy ngược SQLite khi thiếu đơn. Next tests/integration/checkout-browser.mjs đọc thời điểm, địa chỉ và dòng hàng từ chứng từ lúc chốt trong transaction theo tenant. Fashion src/pages/Store.tsx và Shipping.tsx hiển thị trạng thái liên kết riêng, không thay vòng đời đơn gốc.

IT14 kiểm cả trang trống trước khi mua và tám trạng thái NEW → CONFIRMED → PREPARING → PACKED → HANDED_OVER → IN_TRANSIT → DELIVERED → COMPLETED. Đối chiếu dòng hàng, cỡ, màu, số tiền, địa chỉ, mã vận đơn, ba event Staff và bốn event Owner. Khách khác nhận 403 kể cả khi biết mã, không lộ tracking. Tra cứu mã ngoài lịch sử trả 404. Ảnh từng bước giao trong gate47/atelier_restore_6a9121193fe1-checkout/guest-*.png. Đạt nhánh giao thành công theo tiêu chí gốc. Giao thất bại có kiểm service Q, còn thiếu hiển thị toàn bộ nhánh đó.

IT05 dùng phiên trình duyệt tách biệt qua /api/auth/login. Kiểm GET theo từng vai trò ở /api/commerce/manage. Hai vai trò kho và hỗ trợ thử xác nhận cùng một đơn đều nhận 403. Kiểm phản hồi từ chối không lộ mã đơn, địa chỉ, điện thoại hoặc tracking mẫu.

| Quyền | inventory | threads | orders/{id} | finance | Sau khi Owner PATCH /api/shop/staff/{id} lúc đơn đã xác nhận |
|---|---:|---:|---:|---:|---|
| INVENTORY | 200 | 403 | 403 | 403 | Bỏ quyền, phiên cũ truy cập kho nhận 403 |
| HANDOFF | 403 | 200 | 403 | 403 | Khóa tài khoản, phiên cũ đọc và thử chuẩn bị đơn đều nhận 401 |
| ORDERS | 403 | 403 | 200 | 403 | Vẫn đọc được đơn và tiếp tục đóng gói. Vận chuyển bị từ chối |

### T50 và quyết định cần duyệt

J đối soát lại độc lập đúng một tệp. 48 biến động, 34 khóa SKU và 10 đơn, không cộng chồng với 100 biến động và 84 khóa của hai sổ chương 49. Đã thử khóa trùng, sửa số dư và sửa delta. Tổng tiền sau đây là số ghi trên chứng từ. Báo cáo ghi ngày chứng từ theo UTC để đối chiếu kỹ thuật. Không ghi nhận doanh thu theo kỳ thay chủ nền tảng.

| Nguồn gốc | Đơn | COD ghi nhận (VND) | Hoàn (VND) | Ghi chú |
|---|---:|---:|---:|---|
| Fashion | 8 | 3.950.000 | 1.580.000 | Trả trước mẫu 790.000 tách riêng |
| Next | 2 | 615.000 | 590.000 | Phí giao ghi trên đơn 25.000, đã nằm trong COD |
| Cùng sổ | 10 | 4.565.000 | 2.170.000 | Không cộng doanh thu SaaS |

| Quyết định | Cần chủ nền tảng xác nhận trước khi hạch toán |
|---|---|
| Số dư đầu kỳ | Chọn ngày cắt, múi giờ, sao kê gốc, COD đang đi và công nợ nào chuyển tiếp |
| Doanh thu | Ghi theo giao thành công, hoàn tất hay thu tiền. Chọn cách xử lý đơn trước ngày cắt |
| Giá vốn | Chọn phương pháp, phân bổ chi phí nhập, giá trị hàng lỗi và giá vốn khi thiếu lô |
| Phí giao và phí dịch vụ | Chọn bên chịu, phần hoàn, thời điểm ghi và chứng từ nhà cung cấp |
| Hoàn và chênh COD | Chọn kỳ điều chỉnh, thẩm quyền duyệt và xử lý chênh với sao kê |
| Chi phí, lợi nhuận và khóa kỳ | Xác định khoản được trừ, công thức, người khóa và điều kiện mở lại. Sổ SaaS giữ riêng |

T50 và IT18 BLOCKED. Số dư tiền đầu kỳ, tiền ngân hàng thực nhận, phí dịch vụ, doanh thu ghi nhận, chi phí, giá vốn và lợi nhuận chưa xác định. Không thay dữ liệu thiếu bằng 0. DM06 chờ phê duyệt quy tắc chuẩn hóa.

### M4 và kiểm định

WB và WP dùng lại SPA và biểu mẫu portal trên hai gói riêng. Trong mỗi lần chạy có một giao dịch PG, một tenant, một đơn và cùng kết nối cho phần tư vấn, tiếp quản và quản trị. Kiểm tra txid và PID trước và sau. Cuối mỗi phiên hoàn tác dữ liệu AI thử. Không dùng bước dọn dữ liệu này làm chứng cứ rollback M3.

| Agent | Chứng cứ giao diện, workflow và backend |
|---|---|
| Sales | Hỏi tư vấn, thẻ theo giá và tồn lấy qua tool, chọn biến thể và thêm vào giỏ |
| Customer Service | Hỏi tiếp, chuyển người, Staff nhận và trả lời. Bot không chạy thêm. Kết nối lại SSE cùng khóa chỉ một run |
| Product | Bản nháp có version, chờ duyệt, thực thi. Y kiểm STALE |
| Marketing | Business bị từ chối theo gói. Professional tạo yêu cầu rồi từ chối duyệt, không đăng thật |
| Operations | Owner và Staff được cấp quyền thử gọi kiểm tra vận hành |
| Supplier Assistant | Đề xuất mua và tra dữ liệu nhập qua tool |
| Analytics | Báo cáo theo kỳ trên dữ liệu thử, giới hạn quy tắc tài chính tại T50 |
| Owner Assistant | Chạy câu hỏi của chủ shop theo phiên được gắn tenant |

WB dùng 293 đơn vị, WP dùng 353. Hai lần đều không còn đơn vị đặt trước và chi phí Mock bằng 0. Tranh quota C chỉ cấp một trong hai yêu cầu, một usage. TTL 30 ngày và xóa tin hết hạn trên DB thử. Chưa chứng minh xóa mọi bản sao, chat checkout trên tài khoản liên kết, provider ngoài, hoặc quản trị đầy đủ trên launcher lâu dài. Chưa đóng T38–T46, T51 và T60.

HTTPS staging loopback kiểm storefront 200, sai host 421, bỏ qua proxy 404, sai origin 403 và cookie secure host. O, C, ID kiểm khóa cũ, replay, scope, RLS, session và RBAC. Chưa đủ HTTPS hai host lab, mọi tuyến CSRF, SSRF, XSS, rate limit, media riêng, prompt injection và audit xuyên hệ thống. Chưa thay firewall, chưa chứng minh egress cấp OS, thiết bị Android/iOS và screen reader thật.

E kiểm package-lock, node_modules, giấy phép và npm cache offline. @capacitor/cli 8.5.3 trực tiếp dev, MIT. rimraf 6.1.3 → glob 13.0.6 → minimatch 10.2.6 gián tiếp dev, BlueOak-1.0.0. Không có bản runtime trong lock. Phạm vi ảnh hưởng cần xem ở công cụ build và đóng gói native. Ba trong bốn báo cáo cũ khớp dải, chưa chứng minh lỗ hổng hiện hành. Cache chỉ có đúng bốn phiên bản trên. Không thay lockfile. SEC15 BLOCKED cho đến khi có nguồn advisory mới được phép và kiểm bản vá tương thích, giấy phép hoặc ngoại lệ được duyệt.

### Hồi quy, lỗi và đo tải

Fashion 9c63423 chạy trong clone cục bộ, npm ci offline, Node 166/166, Chrome 79/79. Next d631fc5 với runtime 810021a chạy Vitest 227/227, Edge 35/35, preflight 2/2. HTTPS staging loopback sẵn sàng sau 8834 ms. Giữ timeout và assertion. Không dùng số S5-08 chương 49 làm thời gian của phiên này.

| Hiện tượng | Xử lý và kết quả |
|---|---|
| suite1 timeout tìm mã đơn sau đăng nhập Staff | Lần lỗi chưa thu được phản hồi danh sách nên chưa kết luận nguyên nhân backend. Bổ sung đợi tổng quan, kiểm JSON 200 có duy nhất mã đơn đã commit và kiểm heading. suite2, suite3 và suite-final chạy hết |
| content-final thiếu phiên Owner | Ca thu hồi đã xóa các phiên. delivery-faults tạo phiên kiểm tra riêng bên trong transaction sẽ hoàn tác. content-rerun và content-gate đạt |
| onboard-final không tìm được bộ lọc theo nhãn bao quanh select | PRE ghi nhận bước ký, liên kết và ON18 trước lỗi. Chọn theo role combobox và tên truy cập chính xác. ON chạy lại trên cùng site, kiểm pause và detach. V kiểm lỗi DEAD |
| Mô phỏng hết hạn bằng UPDATE trả 42501 | Giữ quyền bất biến. Dùng INSERT trên DB phục hồi để tạo chứng từ đến muộn. QUOTE_CHANGED và QUOTE_EXPIRED đều yêu cầu xác nhận lại. Đã thử qua trang giỏ |
| Lỗi assertion từng có thể bị ánh xạ chung thành 409 | 5b19ee1 bắt riêng REPLAY_CONFLICT và đòi đúng mã trong body. Lỗi ngoài dự kiến trả 500 và làm hỏng ca thử. C và C0 đều chỉ có một commit khách |
| APIRequestContext không phân giải drill.localhost | Chuyển sang fetch cùng origin trong từng trình duyệt thật. Không đổi DNS, quyền hoặc timeout. C và C0 kiểm đủ ma trận quyền |

P95 ACTIVE 10 client chương 49 là 163,86 ms. Lần đo L0 trước MyOrders cho 263,69 ms, P95 chờ khóa 124,54 ms. Có thao tác kiểm mã đồng thời. prevL đo lại riêng ở cùng build đạt 165,32 ms. Trên build có MyOrders, lần đầu L1 và H1 cho P50 152,94 ms, P95 203,12 ms, P99 288,32 ms, 61,08 yêu cầu/giây, 0/60 lỗi và P95 chờ khóa 65,44 ms ở 10 client ACTIVE. M1 ghi nhận epoch 102 và ACK 387/387. L và H dưới đây đo lại riêng vì P95 cao hơn mốc ban đầu. Không kết luận nguyên nhân chỉ từ tương quan. Không tăng giới hạn RAM hay bỏ khóa. Bảng dưới là lần đo riêng, P50–P99 theo ms và thông lượng theo yêu cầu/giây.

| Đường đo | Client | Mẫu | P50 | P95 | P99 | RPS | Lỗi |
|---|---:|---:|---:|---:|---:|---:|---:|
| adapter.READ_ONLY | 1 | 25 | 79.22 | 96.82 | 99.05 | 12.91 | 0 |
| adapter.READ_ONLY | 5 | 30 | 85.70 | 156.48 | 168.98 | 51.57 | 0 |
| adapter.READ_ONLY | 10 | 60 | 155.26 | 231.90 | 347.18 | 57.52 | 0 |
| adapter.ACTIVE | 1 | 25 | 63.34 | 95.21 | 113.01 | 14.72 | 0 |
| adapter.ACTIVE | 5 | 30 | 82.17 | 120.57 | 135.18 | 57.90 | 0 |
| adapter.ACTIVE | 10 | 60 | 165.51 | 249.51 | 277.11 | 55.70 | 0 |
| Fashion direct | 1 | 150 | 15.45 | 17.11 | 18.95 | 74.18 | 0 |
| Fashion liên kết | 1 | 150 | 15.11 | 16.94 | 18.64 | 82.20 | 0 |
| SSE direct | 1 | 5 | 28.92 | 55.01 | 55.01 | 28.09 | 0 |
| SSE liên kết | 1 | 5 | 36.93 | 44.15 | 44.15 | 27.17 | 0 |

P95 từ tạo delivery tới inbox 595,53 ms trên toàn lịch sử, còn 0 lệnh chờ. L và H lưu CPU, RAM từng tiến trình và heap runner. Thời gian khởi động lab 6826 ms. Cần tải M3 và M4 cùng nhiều tenant trước khi chốt T63.

Lần cuối P95 ACTIVE 10 client cao hơn 85,65 ms so với chương 49. So hai lượt L1 và L, P95 đọc snapshot giảm từ 66,72 xuống 63,67 ms, thời gian lấy khóa tăng từ 65,44 lên 124,46 ms, ghi và đọc lại tăng từ 19,52 lên 20,89 ms. Các phân vị được tính riêng, không cộng chúng để suy ra tổng thời gian. Với một client, bước lấy khóa trên L chỉ mất 0,84 ms ở P95.

Đường đo gọi control với action sync trên cùng site. Trong apps/api/src/integration/controller.ts, đoạn đo khóa bao gồm câu truy vấn link(db,true) với FOR UPDATE, cả thời gian đợi, đọc và giải mã snapshot. Transaction vẫn giữ khóa trong lúc kiểm epoch, ghi synced_at, audit hai phía và đọc overview. Hai lượt chưa tách riêng thời gian chờ PostgreSQL khỏi thời gian xử lý của ứng dụng. MyOrders không nằm trên đường gọi này. Cần lấy thêm pg_blocking_pids và thời gian từng truy vấn ở mức tải 10 client trước khi thay phạm vi khóa. Giữ IT30 và T63 IN PROGRESS.

### Bằng chứng và 140 ID

Gốc đường dẫn là .atelier/integration-lab/. JSON lưu manifest, log lỗi và hồi quy, hash ảnh và tệp JSON. Các chữ cái trong bảng sau chỉ dùng trong chương 50. Dòng giữ kết quả cũ dẫn tới đúng chương có chứng cứ. Chương 22 và MASTER_CHECKLIST.csv giữ 62 ID chính thức, 42 PASS, 16 BLOCKED, 3 NOT TESTED và 1 NOT APPLICABLE.

Bản trước MyOrders d5e20977d33f được đối chiếu lại ở thư mục onboarding. Bản cuối 172549befab9 chỉ khác ba tệp Fashion nêu trên. beforeTracking.cases trong JSON chỉ rõ bằng chứng thuộc bản trước, gồm ca tiếp nhận và khóa ghi. Bản cuối chạy lại Fashion Node, Chrome, suite tích hợp, đo tải và hồi quy Next. Sau d631fc5 chỉ thay kiểm thử, chạy lại checkout thường và có lịch sử, đối soát sổ và khóa ghi. Mã C và C0 ghi bằng chứng cuối. Mã C1–C5 và prev lưu lượt kiểm trước.

| Mã | Tệp | SHA-256 |
|---|---|---|
| M | m2/.atelier/integration-lab/state-1797498702629.json | cc02e62bf1aefe1c67965a34603d455bd07cdbb6a50368e9c62728a17fba6bef |
| O | m2/.atelier/integration-lab/controls-1797498166452.json | 16da402862bdfce2f162211960cb1716dc2de7fe46bad16d14ba330cdb9572ae |
| C | m2/.atelier/integration-lab/atelier_restore_6a9121193fe1.json | aa16965662680cf1063a4dd10a2c176009e1bf50c466802bf0ee2f76f956b201 |
| C0 | m2/.atelier/integration-lab/atelier_restore_918611df5b56.json | 49dcfb536b6cb500f6a1b5aa87f05ce1ea64ecb6a7fa6539feacdd28c567a191 |
| C1 | m2/.atelier/integration-lab/atelier_restore_7e4210019bab.json | 97b7921cf33ab3ec5e6ae109e787aee4e87dce99dd164ef4b8808becf412cdb8 |
| C2 | m2/.atelier/integration-lab/atelier_restore_f2bd7976b2ed.json | 830d057cee5110dfa100c7c0450f4e2d4c06e279a6ab01e0369af91e43f63803 |
| C3 | m2/.atelier/integration-lab/atelier_restore_feba74a6ddc2.json | c1731a20e50bc4d1263f17634c67f1a719e3766da0f2514a347cf8fdba80f8c3 |
| A | m2/.atelier/integration-lab/rehearsal-1797498202751.json | 6d06f065db8c1ca4dfcbb4c46b5ea33883fe9a09e6277331baea439268816bdd |
| B | m2/.atelier/integration-lab/rehearsal-1797498214100.json | 5455b0bd624226652245f8417ade7f9755fd14273c54a377e9cd333786879ab6 |
| P | m2/.atelier/integration-lab/rehearsal-1797498223124.json | 32385ee21585c0e0c6e811cdcdf70ed0143a89d8205ecbcd663157c5fb51e1d1 |
| WB | m2/.atelier/integration-lab/rehearsal-1797498232619.json | f66fd8c4bd7d246458b60a259dbb0b590bce3cdba173c2ab5da57fa2ccc1a72c |
| WP | m2/.atelier/integration-lab/rehearsal-1797498251364.json | b5f2020296205bc26e8931576fb1dca0140b8d067963be6d8e21dfd98b0de607 |
| Q | m2/.atelier/integration-lab/rehearsal-1797498269570.json | 1f5f71f3dcbde311240b3a0a7d5e8ae544907af3dba26d2bf746668f39b0b21a |
| LU | m2/.atelier/integration-lab/last-unit-1797498172725.json | 58789bce8034d5be3e966483b424969221b6072789743971b5ba59c9b0cc72f3 |
| M0 | m2/.atelier/integration-lab/state-1797498160252.json | 228dfeb7c504857f3c7ad3db8e45bd0d4281207954a8a3ca828e0c76cf1a3d03 |
| L | m2/.atelier/integration-lab/checks-1797498671520/checks.json | dea1d1d5a92b5e89853c36dde2ae8d0850f8c012c61c4619b81a1d093196ecc0 |
| H | m2/.atelier/integration-lab/perf-1797498697798.json | cd3eb80c420f1217d9e99a1e9e386b170d9e992bff0d1ded38d1f4605f9255b2 |
| L1 | m2/.atelier/integration-lab/checks-1797498616981/checks.json | 58fd579fda6d531a1197408f15560df157fda1dee25bcbf52907ba6895377af1 |
| M1 | m2/.atelier/integration-lab/state-1797498649114.json | aa57544d0f33de0824605a0bb914eb5de4c1787fe48d4d50ecc26dd99d092f3c |
| H1 | m2/.atelier/integration-lab/perf-1797498644715.json | cce15ce0232967fe682bc742561835abf17fcf7e8045723a67e85fd7ad78126e |
| J | ledger-fLZc5A/evidence.json | 430d99e88ff395aa79dc5b599a13fb6c3defbeff550c6d3ca28c924727792d83 |
| X | history-qaZqYW/evidence.json | 1f0576f1f0be0c1537d19ced2140870250bea27952d8a81a2788f50893573eee |
| J1 | ledger-L9mhdJ/evidence.json | a44f024d1860ae45e60a7bb0de9f419d779c1e73ac7f416ebfc6cc372861f2f6 |
| X1 | history-FFhxzL/evidence.json | 49adc4ed41310634f00ed4a6d250653cdbb282fb3f0b98eb86776bec5fd675f8 |
| C4 | m2/.atelier/integration-lab/atelier_restore_b37ee3c79b7a.json | 4c11edff2c44c23105990efdd7390f217a9128cd6c0c4f560b56ed4a0f6bb6d3 |
| C5 | m2/.atelier/integration-lab/atelier_restore_2b7ea2243b4a.json | 2731cc188d41e064497a2b22c481f0d5d9be47ffd2059b83b6a0d22cbe8223c7 |
| J2 | ledger-a8spuD/evidence.json | eb40c660225c42145d15477785fe3ccc987721671c3b63fcdb110b7664073052 |
| X2 | history-E2sSOG/evidence.json | 00c318fec3410a534139469b9a95f035ef15cfd1f5157064d10a122b44e39606 |
| prevM | m2/.atelier/integration-lab/state-1797497637812.json | 1738092825ac1b15d8b0a9ccd335ac3acfa1cf57a59a777fba5da458da3d321d |
| prevO | m2/.atelier/integration-lab/controls-1797497476198.json | 388e11ef8af5808f9e75a741eadcb7b0fd32b9d9c75b2e82a399684eae9c8b59 |
| prevC | m2/.atelier/integration-lab/atelier_restore_551f828de44a.json | ed6c97dea2b9c844f8d3b287b73a3f97455a34dcf2d7a3ac722a1086286cad13 |
| prevA | m2/.atelier/integration-lab/rehearsal-1797497501774.json | 9522fd4aad98fe66b0d66dc57d717a79cccd65fe4f82730c95638ebbe059862a |
| prevB | m2/.atelier/integration-lab/rehearsal-1797497511098.json | 97290775d329555be76c78060772cc9df4a362195694b397b96c108a1579fbef |
| prevP | m2/.atelier/integration-lab/rehearsal-1797497516884.json | 4d18d99003dd41a9444ca99c6a82b9828c85fa4b78bd53c10cec033d3eece56a |
| prevWB | m2/.atelier/integration-lab/rehearsal-1797497522749.json | a5155f7eae8b8a623c163b6d2eadbae4f87ed9e5a1a7aa3c271d20b9237f7490 |
| prevWP | m2/.atelier/integration-lab/rehearsal-1797497535291.json | 34e01688ae0accd30a891f0732c555bd89549cf148b8c7393f1a395e27148654 |
| prevQ | m2/.atelier/integration-lab/rehearsal-1797497548781.json | 4d22d7149a6a60e1e1480f94bd79e1a86e374c944d3e908e2816c805a4ce12df |
| N | m2/.atelier/integration-lab/mixed-1797497123651.json | a8c452e2a743e79b22cce1d7fa39eec23370bbeae9b41e7107cf8c82a262fe0f |
| I | m2/.atelier/integration-lab/peer-1797497276360.json | 3fad5786b65aa596997edf5e480d825ec03a3564f2c49460df337aadca0942e5 |
| D | m2/.atelier/integration-lab/faults-1797497275986.json | a93114b5d9f792f191957794a05222a6d2960887ef4aaea979e3e7d1b80c5dff |
| prevH | m2/.atelier/integration-lab/perf-1797497633274.json | b4edfc4a56ed7283c9eeaf77e897288e3ea09e7f46a20f6d25757607bf57a9ab |
| prevLU | m2/.atelier/integration-lab/last-unit-1797497482558.json | d78e0e2069ff011b1b1228cc91b42fded1e5f43879d24c0a14f9b6c308a08a81 |
| Y | m2/.atelier/integration-lab/checks-1797497276933/checks.json | ffd015ad0163d674ebf01012f77c9bd78f710774f5b9b57288eeb9ff1f491e89 |
| V | m2/.atelier/integration-lab/checks-1797497293293/checks.json | b48b64a3c77ff682163514a07b926c35a7b162c8bca59d372685e5a02c3a588f |
| R | m2/.atelier/integration-lab/checks-1797497311757/checks.json | b8622a385de778a05d29682a3294de7710ee173297b63e814304f6f452090207 |
| S | m2/.atelier/integration-lab/checks-1797497367131/checks.json | 201ad79dbf5eeddd147972900e3b6b98480614f34adc84f763a16ba5ebd0bf89 |
| L0 | m2/.atelier/integration-lab/checks-1797497435836/checks.json | 8963363c1dfa6414aebb5ed79c657ff9cca6dfd007e3a5f52e094d2c585e44a1 |
| prevL | m2/.atelier/integration-lab/checks-1797497606224/checks.json | 1252b2fbe5690ed400ec154f62e15e3b216516c0a4eba165e11b21e2eddae895 |
| prevM0 | m2/.atelier/integration-lab/state-1797497470951.json | 588538b11e52878c6594299cf95c87e9dea58f4845e47d2493a051431de91fa8 |
| ID | m2/.atelier/integration-lab/checks-1797497341117/checks.json | 3685fc3cb782fa42dc651b1ec89e18f295e5f8f6da95017daa57da80b6f7b75b |
| ON | onboard-1797497000001/.atelier/integration-lab/checks-1797497415833/checks.json | f3a32243d5a02b7239ceeee5b6db74d893a1d3099839b19cc4886e0a8ad76afc |
| PRE | onboard-1797497000001/.atelier/integration-lab/checks-1797497234836/checks.json | a8ebf8613774e3e02cacf2348f922350d6be9f2b40e594655cc61ae3efdf60f0 |
| K | legacy-Du33Jm/evidence.json | e469026558cec2b363df3832a041516961ec12c7fe327a793cdf06601def6819 |
| prevJ | ledger-CbY9EJ/evidence.json | 6e6e4043e2c48244f7ec7ff57f1e3f33ff24452de4b6d005de1e099a2c615c0c |
| prevX | history-SCkDP4/evidence.json | c66f0785c179612cc18b46e4d7337e2cc7b985e0b5bd733112e4085b4ee58f6f |
| U | indirect-rmbDNg/evidence.json | a4289eddd496c7c701554163c6d35e6ce08044929fae637edcebe60944b7fc90 |
| F | fence-hoZR5K/evidence.json | 540a1c54a898f8dc169cdf086ffa5c8ec630af2f616ea81b158c7837dd58e15c |
| Z | interruption-x9OXLF/evidence.json | d98f5cbcd6ee00f45117af73d89704152972ab852f28207289f15783a7a2718a |
| G | documents-n39xDg/evidence.json | 368822470e0c1b64e72ebb6719c0ebf65d9ab118e44f20bd2302a7a2a13e1505 |
| E | gate50/dependency.json | 51bfd9482667e46aa7d8fb4115950343f6646eadf54004d24184e3da99f5076c |
| QA1 | m2/.atelier/integration-lab/atelier_restore_46f485d0d039.json | fe38d8cafec177aa08dbd649d397d5c7ae0be319ea8f7d7854472843bd9f21dd |
| QA2 | m2/.atelier/integration-lab/atelier_restore_f8ecd70c5417.json | b1d8cb169544fb83226fc63f283612ecb8dbacf85146352881c8e564597b9978 |
| QAJ | ledger-LkjQfz/evidence.json | 00bdaf2e1bf6c31b65e5650f9eb681cdbd1d15e460335e828f73c090d1db1012 |
| QAX | history-xTPiuj/evidence.json | 59c58081b318cb416db681172298f6ecb41b11421da29b6bdb9464174421c97e |

<a id="matrix50"></a>
### Ma trận công việc và kiểm thử

Cột loại và mã nguồn theo chú giải chương 48. Tên file triển khai và test xem git diff --stat f556d66..00ead54 và git diff --stat 4d1adf4..9c63423 trong từng kho. Thứ tự xử lý còn lại là danh tính vận hành và hai giỏ, nhiều SKU nhập kho, quote nhiều dòng, thanh toán và giao hàng, rồi T35–T36. T54 và T55 kiểm phủ trước T56. Các việc vận hành M4 chờ đúng quyền. Chính sách, thiết bị, cấp phép mạng và T69–T70 theo điều kiện từng dòng.

| ID | Tiêu chí gốc | Phụ thuộc | Trước | Sau | Đã làm và bằng chứng | Loại | Mã nguồn | Thiếu, bước kiểm tiếp và điều kiện |
|---|---|---|---|---|---|---|---|---|
| T01 | Đọc lại báo cáo, lập biên bản phạm vi, shop, người duyệt và ngoại lệ | DUYỆT | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • D09 giữ nguyên | Đ | VH | Chờ lựa chọn và quyền quản lý shop thật |
| T02 | So Git hai kho, bảo toàn untracked và checkpoint riêng sau khi được phép | T01 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • gate48 • bundle hai kho đã kiểm bằng git bundle verify | Đ | VH | Giữ các tệp ngoài Git, không kèm trong bundle |
| T03 | Sao lưu mã và ref, kiểm hash bản giải nén độc lập | T02 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • gate48 • bundle hai kho đã kiểm bằng git bundle verify | Đ | VH | Giữ các tệp ngoài Git, không kèm trong bundle |
| T04 | Sao lưu SQLite nhất quán, PG, media, registry và cấu hình tách bí mật | T02 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Chưa cấp phép sao lưu shop thật |
| T05 | Tạo cụm cô lập, role, host, port và fixture không egress | T03, T04 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Bản sao m2, build khớp lab chính | Đ | VH | Xác minh thêm egress cấp máy |
| T06 | Diễn tập restore, so manifest, xác nhận đường về độc lập | T05 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Kiểm thêm cụm có chứng từ sau tích hợp |
| T07 | Chụp baseline UI, API, luồng đặc thù và ba shop mẫu | T06 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Thiết bị thật chưa thử |
| T08 | Thiết kế schema mới cho registry ngoài, khóa duy nhất, RLS và audit | T07 | PASS FIXTURE | PASS FIXTURE | M I ID • 27 migration, 108 bảng, 91 FORCE RLS. Khác tenant không đọc được ánh xạ | Đ | LK VH | Chỉ lab riêng, chưa triển khai ngoài. |
| T09 | Xác minh quyền nguồn, hostname, prefix và tạo map tenant thử | T08 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | D09 khóa xác minh ngoài lab |
| T10 | Quản lý cấu hình driver, phiên bản, scope, epoch và client server | T08 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Kho khóa và vòng đời nhiều client chưa có |
| T11 | Bổ sung wizard ON01–18, tách provision và phê duyệt hash | T09, T10 | IN PROGRESS | PASS FIXTURE | PRE ON • khám phá ký, duyệt hai người, hết hạn, sửa preview, Owner nhận URL và quy trình dừng có audit | Đ | LK VH | Đạt ON01–18 cho một website mẫu. Bàn giao thật thuộc T69. |
| T12 | Xây inbox, outbox delivery, kiểm lặp, gap và checkpoint sự kiện | T10 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • D R V Z • chặn epoch cũ, 5 lần không có biên nhận, replay, DEAD và phục hồi | Đ | LK VH | Giới hạn nội dung |
| T13 | Bảng theo dõi lag, health, lỗi, cách ly, pause và thu hồi | T12 | PASS FIXTURE | PASS FIXTURE | O V ON • trạng thái, lag, pause, tiếp tục, chặn và tra lại lệnh | Đ | LK VH | Cần môi trường riêng khi kiểm chứng hai máy. |
| T14 | Kiểm chuyển quyền, chặn ghi cả hai phía khi mất kết nối, thử detach | T11, T13 | IN PROGRESS | PASS FIXTURE | Y V R D O S ON • khóa import, provision, AI Product, quyền phiên, crash, ACK, trả quyền, detach | Đ | ND LK | Đạt fixture các writer đã đăng ký. Thêm driver, cron hoặc SQL mới phải kiểm lại. |
| T15 | Chốt từng cột DM, phân loại bí mật, chứng từ và các trường phải giữ | T14 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | DL GD | Rà lại giá trị khi có nguồn được phép |
| T16 | Bộ kiểm tra nguồn, JSON, slug, trùng, tiền, ngày và quan hệ | T15 | PASS FIXTURE | PASS FIXTURE | Ch.49 • G N • lô danh mục, tài khoản, đơn nhiều dòng, thu và hoàn. Có JSON hỏng, 25 biến thể lỗi, 5 xung đột | Đ | DL GD | Đạt hợp đồng fixture. Xác minh lại khi thay nguồn hoặc phiên bản |
| T17 | Tạo external_ids và tra cứu ngược theo site, tenant, loại và ID | T16 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • I • hai tenant cùng mã có hai đích | Đ | DL GD | Chưa mở site thứ hai thật |
| T18 | Map ảnh màu, thumbnail, hash, alt, định dạng và URL | T17 | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | DL GD | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| T19 | Map subject, guest, SKU, đơn, trạng thái và receipt | T17 | IN PROGRESS | IN PROGRESS | ID C G • xác minh subject, đơn, chứng từ, nguồn và số tiền | F | DL GD | Chưa nhập nguyên lô đơn nhiều dòng và toàn bộ trạng thái vào schema đích. |
| T20 | Viết công cụ nhập thử theo lô, manifest và reject, không phát tác dụng ngoài | T18, T19 | IN PROGRESS | IN PROGRESS | G N ID C • lô có digest, ngắt, kiểm FK, subject và reverse commit | K | DL GD | Còn nguyên lô đích nhiều dòng, ảnh riêng, chủ thể, đối soát mọi trạng thái và bản lưu. |
| T21 | Dry-run hai lượt, ngắt giữa lô, kiểm RLS, số lượng và FK | T20 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Import có ngắt, tiếp tục, phát lại và undo | Đ | DL GD | Bảo toàn staging thử |
| T22 | Đối chiếu từng SKU, tổng đơn, COD, phí, hoàn và giá vốn | T21 | IN PROGRESS | IN PROGRESS | J C LU • 10 đơn cùng SQLite, tách kỳ chứng từ theo nguồn, cấm tính SaaS và lợi nhuận thiếu dữ kiện | F | DL GD | Chờ phê duyệt bảng quyết định tài chính và số dư có nguồn xác thực. |
| T23 | Kiểm reverse delta, phục hồi và ký biên bản DM01–22 | T22 | IN PROGRESS | IN PROGRESS | C J X • giữ 8 đơn cũ tại Fashion và trả 2 đơn đã commit, chặn ghi ở Next | K | DL GD | Còn quyền nguyên cụm, chứng từ khi Next đang ghi, nhiều SKU mới, phiên và phục hồi đầy đủ. |
| T24 | Dựng adapter đọc ở F và endpoint N, schema lỗi, scope, health | T23 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Chỉ giao thức fixture, không mở quyền ngoài |
| T25 | Thử M1 đối chiếu snapshot có version. Không ghi nguồn | T24 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Chưa nghiệm thu nguồn thật |
| T26 | Thiết kế phiên máy và người, khách kích hoạt, liên kết và reset fixture | T25 | IN PROGRESS | PASS FIXTURE | ID C • Guest tách phiên. Ba vai trò có chữ ký gắn subject và tài khoản đích. Đua mã, trùng email, khóa, reset và thu hồi | Đ | GD LK | Chỉ nguồn xác minh synthetic. Không nhập credential và không cấp quyền từ nguồn. Còn đăng nhập liên hệ thống vận hành. |
| T27 | Thử guest, chặn trùng tài khoản, map staff và khóa tài khoản | T26 | IN PROGRESS | PASS FIXTURE | ID C • Guest tách phiên. Ba vai trò có chữ ký gắn subject và tài khoản đích. Đua mã, trùng email, khóa, reset và thu hồi | Đ | GD LK | Chỉ nguồn xác minh synthetic. Không nhập credential và không cấp quyền từ nguồn. Còn đăng nhập liên hệ thống vận hành. |
| T28 | Đồng bộ mẫu, danh mục, SKU, thuộc tính, album và trạng thái công bố | T25 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| T29 | Kiểm cache, phân trang, tìm kiếm và tương đương UI trước M2 | T28 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| T30 | Xây hồ sơ khách, địa chỉ và hai giỏ có kiểm phiên bản | T27, T29 | IN PROGRESS | IN PROGRESS | C WB WP • guest và giỏ thẻ sản phẩm có phiên thử | K | GD LK | Chưa đồng ý chuyển giỏ vào tài khoản liên kết hoặc lưu bền giỏ AI. |
| T31 | Map NCC, nhập, điều chỉnh và giữ kho, đối chiếu số dư | T29 | IN PROGRESS | IN PROGRESS | C J LU • giữ kho, nhập hàng, kiểm SKU cuối và sổ biến động | F | GD LK | Thiếu thao tác nhiều SKU qua Owner trên cùng cầu nối. |
| T32 | Tích hợp quote, giá, xác nhận đơn và recover theo key | T30, T31 | IN PROGRESS | IN PROGRESS | C C0 Q • quote cũ, hết hạn, thay phí, gián đoạn trước và sau commit, tra cứu lại theo mã | K | GD LK | Còn phiên đăng nhập, ranh giới 40/41/50 dòng qua adapter. |
| T33 | Thanh toán thử, COD, đối soát và hàng đợi UNKNOWN | T32 | IN PROGRESS | IN PROGRESS | C LU • sai số COD, lặp, Mock sai tiền, callback trễ, chữ ký và chứng từ mâu thuẫn | K | GD LK | Chờ T32 và callback cùng worker trên cụm đã chuyển. |
| T34 | Vận chuyển thử, trạng thái, nhãn và phiếu, tra đơn cũ | T32 | IN PROGRESS | IN PROGRESS | C C0 Q • Guest theo dõi vận đơn trên MyOrders, kiểm nhận giao thất bại ở service | K | GD LK | Còn nhãn, in và hiển thị khi giao thất bại. |
| T35 | Hủy, kiểm nhận trả, nhập lại và hoàn thử có duyệt | T33, T34 | IN PROGRESS | IN PROGRESS | Q C J • hai đợt hàng trả, Staff kiểm nhận, Owner hoàn, chặn vượt và lặp, trả muộn trong reverse | K | GD LK | Chờ T33, T34. Cần xử lý nhiều đợt qua Staff Portal với chứng từ mới ngay trong thời gian Next nắm quyền. |
| T36 | Diễn tập chuyển nguyên cụm M3, khóa nguồn cũ và thử rollback | T35 | BLOCKED | BLOCKED | C J X • giữ 8 đơn cũ tại Fashion và trả 2 đơn đã commit, chặn ghi ở Next | K | GD LK | Còn quyền nguyên cụm, chứng từ khi Next đang ghi, nhiều SKU mới, phiên và phục hồi đầy đủ. |
| T37 | Bảo toàn marketing, opt-out, lịch và CSV. Cấm phát thật | T29 | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | F | GD LK | Cần đối chiếu lại sau khi nối giao dịch |
| T38 | Hợp đồng chat, SSE, usage, quota, phê duyệt, TTL và audit fixture | T36 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T39 | Sales tra SKU, phối đồ, giá và giỏ đúng shop | T38 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T40 | Customer Service kiểm chủ đơn, chuyển người và ngừng bot | T38 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T41 | Product tạo nháp và kiểm version trước khi duyệt | T38 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T42 | Marketing dùng nội dung đã duyệt với Facebook Mock | T37, T38 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T43 | Operations đọc đúng số tồn và báo bất thường | T38 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T44 | Supplier Assistant so chứng từ nhập và đề nghị mua | T38 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T45 | Analytics phân tích kỳ có đủ dữ kiện và cảnh báo thiếu vốn | T38 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T46 | Owner Assistant khóa theo role, trình việc cần duyệt | T38 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T47 | Admin liệt kê site, trạng thái đồng bộ và xem chi tiết lỗi | T14, T25 | IN PROGRESS | PASS FIXTURE | ON V • bộ lọc ngoài/SaaS, tenant, nguồn, pause, đọc lại, audit và lỗi DEAD trên giao diện | Đ | LK VH | Chỉ registry mẫu một website ngoài. Không cấp scope site thật. |
| T48 | Owner quản lý thương hiệu, công bố và truy vết storefront | T29, T47 | IN PROGRESS | PASS FIXTURE | S V • Owner quản lý thương hiệu, ảnh, công bố và đối chiếu storefront, xử lý phiên bị thu hồi | Đ | ND LK | Giới hạn nội dung đã duyệt của M2. Quyền bán hàng thuộc Fashion. |
| T49 | Staff Portal bám quyền từng bước và nguồn đơn | T36, T47 | IN PROGRESS | IN PROGRESS | C ID • phiên Staff thật trên DB thử. ORDERS được xử lý, vận chuyển trả 403 | K | GD LK | Còn các vai trò kho, hỗ trợ, quyền xem báo cáo và thu hồi giữa các bước trên cùng đơn. |
| T50 | Bảng doanh thu, chi phí và lợi nhuận theo định nghĩa đã duyệt | T36, T45 | BLOCKED | BLOCKED | J C LU • 10 đơn cùng SQLite, tách kỳ chứng từ theo nguồn, cấm tính SaaS và lợi nhuận thiếu dữ kiện | Q | GD LK | Chờ phê duyệt bảng quyết định tài chính và số dư có nguồn xác thực. |
| T51 | Gói SaaS thử, quota, trạng thái dịch vụ và đối chiếu usage riêng | T38, T47 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI VH | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T52 | Rà audit, thông báo, accessibility và màn hình dừng kết nối | T48, T49, T50, T51 | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | E | AI VH | Thiếu kiểm bàn phím, AT và bàn giao |
| T53 | Unit test quy đổi, trạng thái, hash và khóa | T16, T24 | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Duy trì bộ kiểm khi mở thêm miền |
| T54 | Contract test API, SSE, upload, lỗi và phân trang | T29, T53 | IN PROGRESS | IN PROGRESS | C N G WB • adapter, mapping lỗi, Guest, SSE, tệp và hồ sơ nhiều dòng | F | LK VH | Chưa phủ 152 tuyến và 204 FN, phân trang, sort và upload cùng gateway. |
| T55 | Migration test DM, chạy lặp, kiểm bản lưu và FK | T23, T53 | IN PROGRESS | IN PROGRESS | G N ID C • lô có digest, ngắt, kiểm FK, subject và reverse commit | K | DL GD | Còn nguyên lô đích nhiều dòng, ảnh riêng, chủ thể, đối soát mọi trạng thái và bản lưu. |
| T56 | Integration test mua, COD, giao, trả, hoàn trên cụm riêng | T36, T54, T55 | BLOCKED | BLOCKED | C • SPA đến Staff Portal cùng đơn thật trên PG thử. Guest theo dõi tám trạng thái trên MyOrders và kiểm COD qua API | K | GD LK | Chờ T36, T54, T55, xử lý giao, trả và hoàn xuyên UI với worker. |
| T57 | Tenant isolation test shop thứ tư, worker và các route riêng tư | T52, T56 | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | K | DL GD | Thử nhận event, media riêng và SSE đồng thời hai site |
| T58 | Security test phòng vệ, thu hồi credential và tách realm | T57 | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Ch.47 • I, V, S, C và hồi quy | K | LK VH | Xem giới hạn từng SEC |
| T59 | Synchronization test mất kết nối, lặp, sai thứ tự, khôi phục queue | T56 | IN PROGRESS | IN PROGRESS | Ch.49 • D R Z O • mất DB, mất phản hồi, khởi động lại, chặn nonce cũ | K | LK VH | Thử tồn đọng lớn và gateway restart giữa lệnh đang commit |
| T60 | Kiểm định tám Agent bằng fixture, quota, retention và bàn giao | T39, T40, T41, T42, T43, T44, T45, T46, T51 | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | K | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| T61 | E2E Chrome và Edge, UI di động, native theo điều kiện và accessibility | T58, T59, T60 | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • S A2 • Edge nhiều kích thước và thao tác thật | E | VH | Cần thiết bị native, screen reader, zoom và kiểm bàn phím tất cả màn |
| T62 | Regression test hai kho, ba shop mẫu, marketing, URL và báo cáo | T37, T61 | IN PROGRESS | IN PROGRESS | Regression • Fashion 166 và 79, Next 227 và 35. Preflight 2, HTTPS đạt | K | VH | Chờ hồi quy sau chuyển quyền hoàn chỉnh. |
| T63 | Đo tải, độ trễ, queue và tiêu chí vận hành đã thống nhất | T62 | IN PROGRESS | IN PROGRESS | L H • thống kê API, adapter, queue, SSE và tài nguyên | K | VH | Chưa chốt ngưỡng, tải M3 và M4 nhiều tenant. |
| T64 | Rollback test trước và sau ghi, chốt sai lệch và điều kiện dừng | T63 | IN PROGRESS | IN PROGRESS | C J X • giữ 8 đơn cũ tại Fashion và trả 2 đơn đã commit, chặn ghi ở Next | K | GD LK | Còn quyền nguyên cụm, chứng từ khi Next đang ghi, nhiều SKU mới, phiên và phục hồi đầy đủ. |
| T65 | Kiểm tra hồ sơ IT, xử lý lỗi và duyệt cho chạy thử riêng | T64 | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Chương 48, bảng 140 ID và SHA-256 | K | VH | Chờ các phụ thuộc chương 29 và người dùng |
| T66 | Chuẩn bị cách start/stop hai dự án thử, xác nhận chủ nền tảng tự khởi động | T65 | PASS FIXTURE | PASS FIXTURE | ON S C WB WP • launcher nội dung, COD, Staff và chế độ tám Agent chung giao dịch thử | Đ | VH | Chưa duyệt quyền giao dịch, AI vận hành hoặc trải nghiệm của chủ nền tảng. |
| T67 | Xác nhận F hiện trong Admin và map đúng một tenant | T66 | PASS FIXTURE | PASS FIXTURE | ON S C WB WP • launcher nội dung, COD, Staff và chế độ tám Agent chung giao dịch thử | Đ | VH | Chưa duyệt quyền giao dịch, AI vận hành hoặc trải nghiệm của chủ nền tảng. |
| T68 | Thử quản lý từ N và đối chiếu từng thay đổi trên F | T67 | IN PROGRESS | IN PROGRESS | ON S C WB WP • launcher nội dung, COD, Staff và chế độ tám Agent chung giao dịch thử | F | VH | Chưa duyệt quyền giao dịch, AI vận hành hoặc trải nghiệm của chủ nền tảng. |
| T69 | Chủ shop kiểm giao diện, URL, giỏ, đơn, trạng thái và chat | T68 | BLOCKED | BLOCKED | Ch.49 • Ch.48 • Ch.47 • Kịch bản thử ở cuối chương | U | VH | Chờ chủ nền tảng trực tiếp trải nghiệm |
| T70 | Hướng dẫn trải nghiệm, thu phản hồi, ghi yêu cầu chỉnh sửa | T69 | NOT TESTED | NOT TESTED | Ch.49 • Ch.48 • Ch.47 • Không tạo phản hồi thay người dùng | U | VH | Chờ yêu cầu và kiểm chứng sau sửa |
| T71 | Cập nhật báo cáo tích hợp và hồ sơ tổng hợp sau triển khai, dừng chờ ý kiến | T70 | IN PROGRESS | IN PROGRESS | Chương 50 • 140 ID và định danh chứng cứ theo SHA-256 | K | VH | T69, T70 và các phụ thuộc chương 29. |
| IT01 | Onboarding • Admin tiếp nhận một slug, lặp lại cùng request và thử host trùng • Một liên kết, không tạo shop lần hai, host trùng bị chặn • Registry và audit | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • P dùng liên kết có sẵn. Không đăng ký lại. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| IT02 | Thương hiệu • So ảnh 375 và 1440 px cùng mẫu trước và sau • Tên, màu, gallery, URL, back và focus giữ đúng, mọi sai khác có duyệt • Ảnh fixture và route | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Ch.47 • S, V • giữ thương hiệu, đổi và hoàn nguyên, kiểm ảnh trên web | E | ND LK | Chưa thử native |
| IT03 | Danh sách site • Lọc website ngoài, mở chi tiết, pause và xem lại • Đúng tenant, hostname, nguồn ghi và trạng thái • Ảnh Admin, audit | — | IN PROGRESS | PASS FIXTURE | ON V • bộ lọc ngoài/SaaS, tenant, nguồn, pause, đọc lại, audit và lỗi DEAD trên giao diện | Đ | LK VH | Chỉ registry mẫu một website ngoài. Không cấp scope site thật. |
| IT04 | Owner • Owner A sửa nội dung A và thử xem B • Chỉ A thay đổi, B giữ nguyên • Grant và hash shop | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • S quyền Owner, V duyệt lại sự kiện. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| IT05 | Staff • Dùng tài khoản kho, support, người bị thu hồi • Chỉ hành động đã cấp, không lộ báo cáo, quyền cũ hết hiệu lực • Ma trận quyền | — | IN PROGRESS | PASS FIXTURE | C C0 • ba vai trò, cô lập báo cáo, thu hồi quyền và phiên qua Owner | Đ | LK VH | Phạm vi tài khoản thử và tuyến đã ghi trong ma trận quyền. |
| IT06 | Sản phẩm • Tạo mẫu, SKU, ảnh, duyệt và công bố ở N • F chỉ thấy mẫu đã duyệt, đúng ảnh màu và mã biến thể • ID map và version | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| IT07 | Giá và tồn • Thay giá và số khả dụng khi F đang mở giỏ • F cập nhật revision, quote cũ phải xác nhận lại • Bản chiếu và quote | — | BLOCKED | PASS FIXTURE | C • F đổi revision, giá và khả dụng. Báo giá cũ trả 409, 0 commit, yêu cầu báo giá mới | Đ | GD LK | Phạm vi một SKU Guest. |
| IT08 | Tài khoản • Đăng ký hợp lệ, thử trùng, kích hoạt và dùng lại mã • Đúng shop, không gộp ngầm, mã một lần, phiên bị thu hồi hết hiệu lực • Kết quả đã che | — | BLOCKED | PASS FIXTURE | ID C • Guest tách phiên. Ba vai trò có chữ ký gắn subject và tài khoản đích. Đua mã, trùng email, khóa, reset và thu hồi | Đ | GD LK | Chỉ nguồn xác minh synthetic. Không nhập credential và không cấp quyền từ nguồn. Còn đăng nhập liên hệ thống vận hành. |
| IT09 | Giỏ • Guest thêm, đổi cỡ, đăng nhập, đồng thời mở chat • Không mất dòng, không gộp ngầm, tách giỏ chat • Cart revision | — | IN PROGRESS | IN PROGRESS | C WB WP • guest và giỏ thẻ sản phẩm có phiên thử | F | ND LK | Chưa đồng ý chuyển giỏ vào tài khoản liên kết hoặc lưu bền giỏ AI. |
| IT10 | Đặt hàng • Thử buyer và guest, đổi phí, quá hạn, 40/41/50 dòng • Đúng quote và tiền, từ chối rõ khi chưa hỗ trợ, không cắt dòng • Mã thử và snapshot | — | IN PROGRESS | IN PROGRESS | C C0 Q • quote cũ, hết hạn, thay phí, gián đoạn trước và sau commit, tra cứu lại theo mã | F | GD LK | Còn phiên đăng nhập, ranh giới 40/41/50 dòng qua adapter. |
| IT11 | Đúng một lần • Bấm đôi, gửi đồng thời cùng khóa và thay payload • Một đơn, một tập hold, cùng kết quả hoặc 409 khi thay nội dung • Đếm theo key | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • C • hai lần lặp song song cùng key về một đơn, giữ một lần, đổi số lượng bị 409 | Đ | GD LK | Một SKU, gửi đồng thời sau mất phản hồi |
| IT12 | Tồn kho • Hai khách tranh SKU cuối, hủy, hết hold, giao thất bại và nhận lại • Không âm, không giải phóng hoặc nhập lại hai lần • Sổ move và số dư | — | IN PROGRESS | PASS FIXTURE | LU Q C • hai giao dịch tranh đơn vị cuối, hủy, hết giữ, giao thất bại và nhận lại | Đ | GD LK | Cạnh tranh tại service PostgreSQL với hai buyer. Chưa thử hai thiết bị Fashion. |
| IT13 | Staff xử lý • Thử bước sai rồi xác nhận, chuẩn bị và đóng gói • Sai bước bị chặn, lịch sử có actor và trình tự • order_history | — | BLOCKED | PASS FIXTURE | C • đăng nhập Staff, bỏ bước 409, ba chuyển trạng thái đúng actor và thứ tự, vượt quyền 403 | Đ | GD LK | Đơn COD trên bản sao tổng hợp. |
| IT14 | Khách theo dõi • Chuyển giao, giao thành công hoặc thất bại, làm mới MyOrders • Chỉ đúng khách thấy tracking và tình trạng mới • Ảnh và chuỗi event | — | IN PROGRESS | PASS FIXTURE | C C0 • tám trạng thái đúng đơn trên MyOrders, ảnh, event, khách khác 403 và sai đơn 404 | Đ | GD LK | Đạt nhánh giao thành công. Giao thất bại qua UI còn theo T34. |
| IT15 | Đổi trả và hoàn • Yêu cầu một phần, nhận hàng lỗi, hoàn lặp và vượt mức • Không vượt lượng bán hoặc tiền thu, hàng lỗi không tự nhập • Case, move và refunds | — | IN PROGRESS | PASS FIXTURE | Q C • hai case, hai refund, một move nhập lại. Hàng lỗi không nhập, chặn vượt và nhận trùng | Đ | GD LK | Kiểm nhận nhiều đợt ở service, chưa cấp quyền hoàn trên launcher. |
| IT16 | AI tư vấn • Hỏi mẫu trùng tên hai shop, màu hết, giá mới và phối đồ • Thẻ và câu trả lời chỉ từ F, có nguồn, không gọi live • Fixture và trace lọc | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • A2 • Sales tra công cụ, hiện thẻ và chọn biến thể | F | AI | Kiểm trùng tên giữa tenant, phối đồ, màu hết, giá thay đổi, giỏ tư vấn |
| IT17 | AI bàn giao • Khách yêu cầu người, staff nhận rồi chat tiếp • Một người nhận, bot ngừng, giữ đúng context • Handoff và sequence | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • A • Staff nhận, chặn nhận lặp, tin sau bàn giao không tạo run | Đ | AI | Giới hạn phiên và adapter thử |
| IT18 | Doanh thu • So đơn hoàn, chênh COD, đơn thiếu giá vốn và ngày giáp kỳ • Khớp quy tắc được duyệt, thiếu dữ kiện có cảnh báo • Bảng tổng theo kỳ | — | BLOCKED | BLOCKED | J • tách kỳ chứng từ, phí giao ghi nhận, chi phí và giá vốn thiếu để trống | Q | GD LK | Chờ quy tắc theo kỳ, phí, hoàn, COD và giá vốn. |
| IT19 | Quota và dịch vụ • Gần hết quota, hai run, thay entitlement Mock • Không vượt trần, không phát sinh phí, Admin thấy đúng tenant • Usage và ledger SaaS | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • C2 A2 B2 P2 • cạnh tranh quota, ghi usage một lần, Mock không tốn phí | F | AI | Kiểm thuê bao, ân hạn và chứng từ tách tiền hàng trong portal |
| IT20 | Cách ly • Hai tenant cùng external ID, kiểm API, ảnh, worker, SSE và giao dịch thiếu bind • Không đọc hoặc ghi chéo, không lộ metadata • Kết quả role ứng dụng | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | F | LK VH | Thử nhận event, media riêng và SSE đồng thời hai site |
| IT21 | Đứt kết nối • Ngắt sau commit trước ACK, khởi động lại consumer • Tra được cùng đơn, không mất hoặc gửi lại tiền, gap được bù • Inbox, outbox, audit | — | IN PROGRESS | IN PROGRESS | Ch.49 • D R Z O • mất DB, mất phản hồi, khởi động lại, chặn nonce cũ | F | LK VH | Thử tồn đọng lớn và gateway restart giữa lệnh đang commit |
| IT22 | Khôi phục • Thử tách trước và sau ghi mới, restore bản lưu và delta • F độc lập, thu hồi client, tiền và kho khớp, giữ mọi giao dịch mới • Biên bản restore | — | IN PROGRESS | IN PROGRESS | C J X • giữ 8 đơn cũ tại Fashion và trả 2 đơn đã commit, chặn ghi ở Next | F | GD LK | Còn quyền nguyên cụm, chứng từ khi Next đang ghi, nhiều SKU mới, phiên và phục hồi đầy đủ. |
| IT23 | Hồi quy F • Chạy node:test, Chrome, PWA, CSV, nhãn, consent và native trên bản sao • Luồng cũ cần giữ qua kiểm thử, mục chưa chạy ghi riêng • So từng ca cũ và mới | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Ch.47 • Hồi quy hai kho trong chương này | F | VH | Chờ T37, T61 và hồi quy sau chuyển quyền |
| IT24 | Ba shop demo N • Dùng bản sao bep, nep, moc, so trước và sau tiếp nhận shop thứ tư • Host, owner, giá, kho, dữ liệu, quota từng shop giữ nguyên • Hash nghiệp vụ và Edge | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • P, S, R, V • hash ba shop trước và sau | Đ | VH | Giới hạn fixture |
| IT25 | Hợp đồng • Kiểm 152 dòng A, 204 FN theo phạm vi, mã lỗi, trang cuối, sort và SSE • Mỗi tuyến có kết quả hoặc lý do loại, trang không trùng hoặc thiếu • Bảng kết quả theo ID | — | IN PROGRESS | IN PROGRESS | C N G WB • adapter, mapping lỗi, Guest, SSE, tệp và hồ sơ nhiều dòng | F | LK VH | Chưa phủ 152 tuyến và 204 FN, phân trang, sort và upload cùng gateway. |
| IT26 | Di chuyển • Chạy hai lần và ngắt giữa lô có SKU trùng, FK thiếu, ảnh hỏng • Cách ly đúng, không nhân bản, tổng kiểm khớp • Manifest và biên bản DM | — | IN PROGRESS | IN PROGRESS | G N ID C • lô có digest, ngắt, kiểm FK, subject và reverse commit | F | LK VH | Còn nguyên lô đích nhiều dòng, ảnh riêng, chủ thể, đối soát mọi trạng thái và bản lưu. |
| IT27 | Đồng bộ • Đảo thứ tự, lặp event, cùng version khác hash, dừng worker • Không ghi đè mới hơn, không vòng lặp, có dead letter và khôi phục • Watermark và lag | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • D R V Z • chặn epoch cũ, 5 lần không có biên nhận, replay, DEAD và phục hồi | Đ | LK VH | Giới hạn nội dung |
| IT28 | Tiền • Sự kiện COD trùng, sai số, callback fixture muộn, UNKNOWN • Không ghi thu lặp, không cấn trừ SaaS, tra chứng từ trước đóng • Sổ đơn và đối soát | — | IN PROGRESS | PASS FIXTURE | C LU J • COD sai số và trùng, callback muộn, tra chứng từ UNKNOWN, không bù trừ SaaS | Đ | GD LK | Chỉ Mock và đối soát chứng từ fixture. |
| IT29 | Bảo mật • Kiểm cookie, CSRF, scope máy, chữ ký, nonce, hết hạn và thu hồi trên fixture • Từ chối sai phạm vi, nhật ký không có bí mật • Biên bản SEC | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Ch.47 • I, V, S, C và hồi quy | F | LK VH | Xem giới hạn từng SEC |
| IT30 | Hiệu năng • So baseline độc lập và qua adapter cùng bộ mẫu, tải và cấu hình • Ghi độ trễ p50/p95/p99, lỗi, queue, bộ nhớ, SSE. Ngưỡng cần duyệt trước nghiệm thu • Kết quả đo lặp | — | IN PROGRESS | IN PROGRESS | L H • thống kê API, adapter, queue, SSE và tài nguyên | F | VH | Chưa chốt ngưỡng, tải M3 và M4 nhiều tenant. |
| IT31 | Tám Agent • Kiểm từng vai trò và công cụ, lỗi provider, quá quota, hết 30 ngày • Đúng grant, không tự duyệt, dọn đủ bản sao, không paid fallback • Trace và TTL fixture | — | IN PROGRESS | IN PROGRESS | A B P WB WP Y • Chat, Staff và Owner trên giao dịch thử chung. Duyệt, từ chối, phiên bản và usage | F | AI | Giữ yêu cầu riêng chương 49. Còn liên kết vận hành, phiên thật của launcher và kiểm provider theo từng vai trò. |
| IT32 | Accessibility • Dùng bàn phím, đọc màn hình, zoom, focus modal và báo lỗi • Đi hết mua, xác nhận, bàn giao và dừng bằng bàn phím, không mất focus • Biên bản thủ công | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • S A2 • Edge nhiều kích thước và thao tác thật | E | VH | Cần thiết bị native, screen reader, zoom và kiểm bàn phím tất cả màn |
| DM01 | Kiểm kê • Mỗi DB, shop, tệp, bản ghi và luồng đang mở có chủ | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • K J • 8 luồng cũ có chủ Fashion, tài liệu mới theo đích C2 | Q | DL GD | Kiểm kê toàn bộ DB, tệp và chứng từ đang mở theo phạm vi D09 |
| DM02 | Sao lưu • Khôi phục được SQLite nhất quán cùng WAL liên quan, media, registry, N và cấu hình tách bí mật | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM03 | Đối chiếu cấu trúc • Xác nhận version thực tế từng DB, hash DDL, mã, hợp đồng và migration áp dụng | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM04 | Mapping • Chốt từng trường theo ch.15, ghi rõ trường cấm | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM05 | Validation • Kiểm JSON, kiểu, số âm, bắt buộc, enum và giới hạn | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • G N • lô danh mục, tài khoản, đơn nhiều dòng, thu và hoàn. Có JSON hỏng, 25 biến thể lỗi, 5 xung đột | Đ | DL GD | Đạt hợp đồng fixture. Xác minh lại khi thay nguồn hoặc phiên bản |
| DM06 | Chuẩn hóa • Tên, case, Unicode, TZ, tiền và đơn vị theo quy tắc đã duyệt | — | BLOCKED | BLOCKED | Ch.49 • Ch.48 • N • NFC, VND, đơn vị piece, TZ và ngày lịch có kiểm tra | Q | DL GD | Chờ chính sách chuẩn hóa và xử lý sai khác đơn vị |
| DM07 | Trùng • Cách ly email, slug, ảnh, SKU, số chứng từ và khóa lệnh trùng | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • N G • 6 cặp trùng và 5 ca va chạm, cách ly hai phía | Đ | DL GD | Không gộp dữ liệu |
| DM08 | Map ID • Dành ID bền, duy nhất theo nguồn, kiểm ánh xạ ngược | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM09 | Map tenant • Chỉ một shop vào tenant cô lập, không lấy tenant từ payload | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM10 | Map SKU • Map category, mẫu, variant, size và màu, giữ variant cũ trong snapshot | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM11 | Tài khoản • Map subject khi xác minh. Loại hash, phiên và quyền nền tảng | — | BLOCKED | PASS FIXTURE | ID C • Guest tách phiên. Ba vai trò có chữ ký gắn subject và tài khoản đích. Đua mã, trùng email, khóa, reset và thu hồi | Đ | DL GD | Chỉ nguồn xác minh synthetic. Không nhập credential và không cấp quyền từ nguồn. Còn đăng nhập liên hệ thống vận hành. |
| DM12 | Đơn • Map dòng, giao, trả, thu và hoàn theo đơn gốc. Đơn lịch sử chỉ đối chiếu | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • K C2 J • kiểm dòng đơn, COD, vận chuyển, nhận trả và hoàn từ chứng từ gốc | F | DL GD | Thử nhiều dòng nhiều đợt, gắn subject đã xác minh và chứng từ UNKNOWN |
| DM13 | Ảnh • Hash gốc, tập dẫn xuất, quyền, alt, URL cũ và tình trạng tệp thiếu | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | DL GD | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| DM14 | Nhập thử • Nạp theo thứ tự dưới, transaction từng lô, lưu reject có lý do và số đếm | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM15 | Số lượng • Nguồn = nhận + loại theo chính sách + cách ly. Quan hệ 1:n so thêm số phần tử | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM16 | Tiền • Tổng từng đơn và từng kỳ, tách phí, COD đã thu và đã về, hoàn, COGS, SaaS | — | IN PROGRESS | IN PROGRESS | J C LU • 10 đơn cùng SQLite, tách kỳ chứng từ theo nguồn, cấm tính SaaS và lợi nhuận thiếu dữ kiện | F | DL GD | Chờ phê duyệt bảng quyết định tài chính và số dư có nguồn xác thực. |
| DM17 | Kho • Tồn đầu + biến động = tồn cuối. Khả dụng = vật lý − giữ, so từng SKU | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • J C • 84 khóa, 100 biến động, giữ và hoàn theo SKU | Đ | DL GD | Hai sổ được kiểm riêng |
| DM18 | Quan hệ • Không orphan hoặc FK sai tenant. So cả tham chiếu trong JSON và ảnh | — | IN PROGRESS | IN PROGRESS | Ch.49 • G J I • khác tenant, ảnh và FK, dòng đơn, trùng chứng từ | F | DL GD | Chưa phủ mọi tham chiếu trong JSON và quyền trên kho ảnh nhiều site |
| DM19 | RLS • Thử bằng role ứng dụng với bind và thiếu bind, không cấp bypass | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM20 | Chéo tenant • Cùng ID ngoài ở hai shop không đọc, ghi, tải ảnh hoặc nhận sự kiện chéo | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | F | DL GD | Thử nhận event, media riêng và SSE đồng thời hai site |
| DM21 | Lặp • Chạy lại cùng batch rồi ngắt giữa lô. Không tăng dòng, số tiền, tồn hay phát sự kiện trùng | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM22 | Rollback • Phục hồi bản sao, áp delta hợp lệ, so lại checksum, số dư, phiên và quyền | — | IN PROGRESS | IN PROGRESS | C J X • giữ 8 đơn cũ tại Fashion và trả 2 đơn đã commit, chặn ghi ở Next | F | DL GD | Còn quyền nguyên cụm, chứng từ khi Next đang ghi, nhiều SKU mới, phiên và phục hồi đầy đủ. |
| SEC01 | Định danh site • Đối chiếu host chuẩn, prefix, shop, phiên bản chứng minh và tenant đích. Sai một thành phần thì dừng | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| SEC02 | Credential • Cấp client server riêng mỗi site và môi trường sau duyệt, chỉ scope cần thiết. Bí mật nằm ở kho bí mật, cấu hình chỉ giữ tham chiếu. Xoay có thời hạn giao nhau, audit theo key ID. Thu hồi ngay, hủy phiên máy và kiểm lệnh đang chờ | — | IN PROGRESS | IN PROGRESS | Ch.49 • O C • khởi động lại, từ chối khóa cũ, phát lại, sai chữ ký và scope | F | LK VH | Xoay khóa từng site, kiểm key ID và giai đoạn chuyển tiếp |
| SEC03 | Tenant và RLS • Mọi giao dịch tenant bind qua db.ts, dùng role ứng dụng, áp FORCE cho bảng tenant mới. Kiểm các bảng global riêng. Không cấp truy cập DB cho F | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • M, I • migration 026 không cấp thêm quyền, 90 FORCE, thiếu binding trả 0 | Đ | LK VH | Phạm vi DB diễn tập |
| SEC04 | RBAC và API • Kiểm lại grant, trạng thái shop, quyền trên ID, giới hạn đọc trường và điều kiện phê duyệt tại service | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • O2 D A2 P2 • lệnh mất phiên, quyền workflow và Staff | F | LK VH | Kiểm toàn bộ phiên Reviewer, Customer, Staff bị thu hồi giữa lệnh |
| SEC05 | Cookie và session • Giữ host-only, HttpOnly, Secure trên TLS, SameSite phù hợp, giới hạn thời gian, đổi khi nâng quyền. Path chỉ hỗ trợ định tuyến | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Ch.47 • TLS Next riêng và cookie trong Edge | F | LK VH | Chưa HTTPS đồng bộ cả hai host lab, đổi và thu hồi session |
| SEC06 | CORS và CSRF • Dùng cùng origin, không wildcard có credential. So Origin, anti-CSRF và method cho thao tác ghi. Không chỉ dựa vào header client F | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Ch.47 • C, S và Edge • Origin, quyền ghi, cookie | F | LK VH | Cần kiểm CSRF đủ tuyến |
| SEC07 | XSS • Mã hóa theo ngữ cảnh, kiểm URL và nội dung HTML/Markdown trong chat, album, marketing. Chính sách tài nguyên phù hợp | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Ch.47 • S • mô tả chứa thẻ được hiển thị như chữ | F | ND LK | Cần kiểm chat và báo cáo |
| SEC08 | SSRF • Danh sách host đích được phê duyệt, chặn redirect ngoài phạm vi, không nhận URL tùy ý từ giao diện. Local fixture chỉ cho đúng đích nội bộ thử | — | PASS FIXTURE | PASS FIXTURE | Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| SEC09 | Webhook và replay • Ký thân thô, method, path, thời điểm, nonce, site, audience và eventId. Xác thực trước phân tích, từ chối hết hạn và sai chữ ký. Lặp cùng sự kiện hợp lệ chỉ trả biên nhận cũ | — | IN PROGRESS | IN PROGRESS | Ch.49 • O C • khởi động lại, từ chối khóa cũ, phát lại, sai chữ ký và scope | F | LK VH | Khởi động lại toàn gateway cùng khóa và kiểm chữ ký theo audience, event ID với tất cả kênh |
| SEC10 | Giới hạn tải • Hạn mức theo site, actor và loại lệnh. Hạn chế kích thước, số stream, thời gian chờ và lượng tác vụ tồn | — | IN PROGRESS | IN PROGRESS | Ch.49 • A L • có chặn số luồng và số lượt trong adapter, tải 10 client | F | LK VH | Đo rate limit theo actor, site, SSE và queue |
| SEC11 | Dữ liệu cá nhân • Giảm thiểu trường, che log, tách bản sao, mã hóa truyền và lưu, hạn truy cập. Chưa xác định quyền xử lý thì không nhập | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • A2 • TTL 30 ngày, phiên tách | F | LK VH | Xác minh xóa mọi bản sao hội thoại, nhật ký, bản lưu và kiểm tối thiểu hóa |
| SEC12 | Media • Kiểm byte thật, kích thước sau giải mã, loại tệp, xóa metadata không cần thiết ở bản công khai, kiểm quyền phục vụ theo tenant | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | ND LK | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| SEC13 | Audit • Mã liên hệ, actor kỹ thuật, người duyệt, phiên bản, loại việc, kết quả và thời gian. Không ghi cookie, body hoặc dữ liệu nhận dạng | — | IN PROGRESS | IN PROGRESS | Ch.49 • Ch.48 • Ch.47 • V, R, C • receipt, ACK và chứng từ | F | LK VH | Thiếu chuỗi audit chung xuyên portal và worker |
| SEC14 | AI • Giới hạn công cụ, lọc tri thức theo audience và shop. Không đưa dữ liệu tenant khác, nội dung riêng hoặc credential vào prompt | — | IN PROGRESS | IN PROGRESS | Ch.49 • A Q I • hai hội thoại, quyền công cụ, RLS và hai site kiểm riêng | F | AI | Kiểm đồng thời hai hội thoại, hai tenant, lọc nội dung và công cụ ngoài quyền |
| SEC15 | Chuỗi phụ thuộc • Xác minh lại các phát hiện B/13,32–33, rà lockfile và giấy phép trước đóng gói, ghi ngoại lệ có người chịu trách nhiệm | — | BLOCKED | BLOCKED | E • lockfile, phiên bản cài, phạm vi dev, giấy phép, 4 bản audit và cache | E | VH | Chờ nguồn advisory mới được phép và bản vá tương thích đã kiểm, hoặc ngoại lệ có chủ trách nhiệm. |

<a id="lab50"></a>
### Bàn giao tại D:\Atelier-Next

Chạy PowerShell tại thư mục Next. Chỉ dùng bản diễn tập. Dữ liệu còn lại sau khi dừng. Các lệnh demo dùng chung cổng DB nên chạy tuần tự sau khi đã dừng cụm.

~~~powershell
Set-Location D:\Atelier-Next
$env:ATELIER_AI_EGRESS='disabled'
$env:npm_config_offline='true'
npm.cmd run integration:build -- --rehearse
npm.cmd run integration:start -- --rehearse
~~~

Ở cửa sổ PowerShell thứ hai tại cùng thư mục, kiểm tra và chỉ dừng khi hết thao tác.

~~~powershell
npm.cmd run integration:health -- --rehearse
npm.cmd run integration:stop -- --rehearse
~~~

Tài khoản tại .atelier\integration-lab\m2\.atelier\integration-lab\next\.atelier\bridge\lab-accounts.json. Không chia sẻ tệp. Dùng hồ sơ trình duyệt riêng cho từng vai trò.

1. Admin và reviewer tại http://admin-lab.localhost:3800/admin. Mở Website, chọn nguồn ngoài, xem hostname, tenant, lần đồng bộ, nhật ký và lỗi. Site đã tiếp nhận nên không tạo lại.
2. Đăng nhập Staff tại http://shop-lab.localhost:3800/staff và Owner tại http://shop-lab.localhost:3800/owner. Kiểm tra cùng một mẫu tại http://fashion-lab.localhost:3801/shop. Khi Chỉ đọc, Owner có thể mở Bàn giao kỹ thuật cửa hàng mẫu và kiểm quy trình.
3. Admin đối chiếu rồi chuyển nội dung. Chờ ACTIVE. Owner tạo nháp, ảnh và biến thể. Dùng tài khoản fashion ở http://fashion-lab.localhost:3801/app/settings để cấp giá và tồn. Đồng bộ, kiểm lại rồi công bố. Xem trên storefront, thử giỏ và lưu trữ. Staff chỉ xem. Dọn nháp qua UI, trả nội dung rồi chờ READ_ONLY.
4. Nếu gián đoạn, giữ nguyên DB và log. Kiểm health, dừng đúng launcher, đợi dừng xong và khởi động lại cùng lệnh. Không gửi lại giao dịch UNKNOWN. Với lệnh nội dung, tra biên nhận, kiểm epoch và hash. Nếu lỗi AUTHORITY, Owner đăng nhập mới và duyệt đúng lệnh trước khi Admin khôi phục. Không khớp thì giữ khóa. Không detach trên cụm muốn tái sử dụng.

Sau khi dừng, các lệnh dưới mở từng phiên có hướng dẫn. Nhấn Enter ở cửa sổ lệnh để tiếp tục theo lời nhắc. URL tạm và tài khoản Staff đóng gói do runner quản lý. Không dùng cho shop thật.

~~~powershell
npm.cmd run integration:demo -- --checkout
npm.cmd run integration:demo -- --checkout --history
npm.cmd run integration:demo
npm.cmd run integration:demo -- --portal
npm.cmd run integration:demo -- --portal --professional
npm.cmd run integration:demo -- --workspace
npm.cmd run integration:demo -- --workspace --professional
~~~

Chọn --checkout --history để xem Guest COD, Staff và MyOrders trên sổ có lịch sử. Đợi ba lượt xem trước để quan sát giá đổi và hết hạn. Sau khi giao, kiểm lại trạng thái và mã vận đơn ở màn hình khách. --workspace nối tư vấn, giỏ chat, Staff nhận và sáu chức năng quản trị trên cùng giao dịch PG của từng gói. Bộ tự động chạy headless với --suite --history. Chưa xác nhận phiên tương tác của người dùng. Chưa có launcher vận hành M1–M4 liên tục. Thử lại bằng node tests/integration/verify-record.mjs khi các launcher đã dừng. Tra commit hồ sơ bằng git log -1.


<a id="kq51"></a>

## Chương 51. Đơn nhiều dòng, đối soát sau commit và AI trên cùng dữ liệu thử

Ngày 17/12/2026. Chương này nối tiếp chương 50. Kết quả ở đây thay cho số liệu hiện tại, các kết luận lịch sử giữ nguyên theo mã và phạm vi đã chạy.

Checkpoint mã Next 1af7f1a gồm runtime ab34586 và kiểm thử. Fashion 84a443c. Đầu phiên 57f3470 và 9c63423. Commit hồ sơ nhận diện bằng git log -1 trong Atelier-Next. Cả hai tệp untracked ban đầu được giữ riêng. Đã kiểm 1060 SHA-256 từ tệp thực tế, gồm 864 tệp cũ. Build diễn tập 969ab94bdbdd55f0a05ee93050ca881c78b976d0c6f4c31f84633dcf9a574f51 có 388 tệp. CSV chính thức giữ 62 ID, 42 PASS, 16 BLOCKED, 3 NOT TESTED và 1 NOT APPLICABLE.

Từ 62 lên 67/140 PASS FIXTURE. Mới đạt T30, T31, T32, IT10, SEC14. Còn 65 IN PROGRESS, 7 BLOCKED và T70 NOT TESTED.

| Nhóm | Tổng | PASS FIXTURE | IN PROGRESS | BLOCKED | NOT TESTED |
|---|---:|---:|---:|---:|---:|
| T | 71 | 29 → 32 | 37 → 34 | 4 → 4 | 1 → 1 |
| IT | 32 | 16 → 17 | 15 → 14 | 1 → 1 | 0 → 0 |
| DM | 22 | 14 → 14 | 7 → 7 | 1 → 1 | 0 → 0 |
| SEC | 15 | 3 → 4 | 11 → 10 | 1 → 1 | 0 → 0 |
| Tổng | 140 | 62 → 67 | 70 → 65 | 7 → 7 | 1 → 1 |

M0–M2 PASS FIXTURE. M3, M4 và D09 BLOCKED. D01–D08 giữ nguyên. Bản diễn tập đã dừng, READ_ONLY, epoch 130, ACK 433/433, không còn lệnh chờ. Fashion giữ quyền content, commerce và ai. PostgreSQL 108 bảng, 91 FORCE RLS. Đã đối chiếu 28 migration gồm 028_sync_indexes.sql riêng lab. Không thay đổi lab chính, trial, shop thật hoặc dịch vụ bên ngoài.

### 51.1. Đường ghi và phiên giao dịch

- Fashion server/commerce-lab.mjs kiểm Origin, kiểu JSON và header X-Atelier-Client, trả no-store. POST /api/bridge/basket cần cờ thử nghiệm. Đầu vào vượt 40 dòng nhận CART_LIMIT 422. Checkout trực tiếp nhiều dòng yêu cầu chuyển sang giỏ liên kết, tránh cắt dòng. Trong bản sao, checkout-browser.mjs kiểm chữ ký, phạm vi, thời gian và nonce rồi gọi nghiệp vụ trong transaction tenant.
- Next apps/api/src/integration/baskets.ts và controller.ts kiểm host drill.localhost, mode local, phiên CUSTOMER, advisory lock của 026, thời hạn, tenant, database và epoch. POST /v1/integration/basket sau BFF chỉ nhận vé còn hạn và consent rõ ràng. Vé ngẫu nhiên lưu digest, ràng buộc người nhận, hết hạn sau hai phút, dùng một lần. Khóa hai giỏ, kiểm version, biến thể, quyền bán và khả dụng trước khi chuyển, ghi audit. Hai giỏ SHOP và CHAT phân biệt theo subject. Không tự gộp theo email.
- C và P dùng hai khách Guest, hai tài khoản Customer, Owner và các phiên Staff. Đổi cỡ S sang M đồng thời lưu giỏ chat, đọc lại sau tải trang. Chặn phiên bản cũ, sai người, vé đã dùng, vai trò sai và thiếu đồng ý. 40 mã chưa ánh xạ bị 409. Một danh mục tổng hợp riêng 40 SKU đã map chỉ dùng cho báo giá. Tổng hàng 400.820, báo giá 425.820, sau đổi phí là 426.820 VNĐ. Báo giá cũ trả QUOTE_CHANGED, không tạo đơn. Đã trả phí thử về giá trị cũ. Checkout một dòng từ SPA và hai dòng từ phiên tài khoản qua API. Không có bằng chứng chốt 40 dòng.
- Thực thi trong tests/integration/cluster-sale.mjs, staff-sale.mjs, committed-delta.mjs và checkout-browser.mjs. Owner nhập bốn mã từ một NCC, hai yêu cầu nhận đồng thời cùng mã trả về một chứng từ. Nhận 12, từ chối 4, Owner và INVENTORY điều chỉnh hai dòng. Hai buyer mua song song, mỗi người gửi hai lần cùng khóa, mỗi đơn giữ hai SKU. Mất phản hồi Guest được tra cứu lại. Staff đăng nhập, sai bước 409, vượt phạm vi 403, thu hồi phiên 401, khách thấy tám trạng thái. Hai đơn nhiều dòng được xử lý qua API trong phiên web. COD và VNPAY_MOCK đi với MANUAL và GHN_MOCK. Phát lại thành công trả biên nhận cũ, báo thất bại sau thành công bị 409. Hai lượt trả hàng trên một đơn hoàn 2.780.000 VNĐ tiền hàng, một lần nhập lại, một hàng lỗi. Đã kiểm nhận trùng, vượt thu và lặp hoàn.

### 51.2. Reverse delta và cổng M3

C dùng atelier_restore_bf8b362c0c56, P dùng atelier_restore_aedd68473b80. Đây là hai lần độc lập theo gói. Mỗi lần có đủ cả lịch sử và đơn mới trên cùng SQLite. Không cộng dồn hai lượt.

1. Đóng băng bản sao nguồn Fashion, bảo vệ 67 bảng. cluster-fence.mjs tạo drill_gate, drill_skus, drill_baskets, drill_history, drill_events trong PostgreSQL tạm. Bốn bảng tenant có FORCE RLS. Khóa ghi cấp câu lệnh trên 102 bảng, epoch riêng 1 FROZEN → 2 NEXT → 3 FROZEN. Thiếu epoch hoặc epoch cũ đều bị chặn. Giao dịch mô phỏng worker đang ghi khiến thao tác đóng băng phải đợi, xác nhận bằng pg_blocking_pids. Ghi muộn bị từ chối.
2. Tám đơn gốc thuộc Fashion. Khi Next giữ quyền thử, ghi bảy quyết định theo mã gốc cho cod_due, held, packed, paid, pending, return_requested và shipping. Thử hủy giữ, thu, hoàn và hàng trả muộn. Lặp không sinh thêm sự kiện, đổi nội dung bị chặn. Điểm giới hạn là quyết định ghi trong drill_events rồi áp qua nghiệp vụ Fashion khi nguồn đã đóng băng. Chưa vận hành đủ bảy trạng thái qua giao diện Next.
3. UNKNOWN chỉ được mở bằng chứng từ Mock có chữ ký. Đã thử thiếu, đến muộn thành công, thất bại, sai số tiền, chữ ký sai, lặp và mâu thuẫn sau mở lại. Các nhánh kiểm tra độc lập. Đơn thứ tám trong sổ chung nhận chứng từ FAILED, không tạo giao dịch mới. Khi chưa xác định vẫn chặn chuyển. Không suy ra thành công từ timeout.
4. cluster-delta.mjs, unified-history.mjs và restore-fashion.mjs đọc giao dịch đã commit, đóng băng đích rồi áp thay đổi vào suppliers, purchase_receipts, products, inventory_ledger, orders, order_metadata, shipments, order_returns và order_financials. lab_cluster_documents lưu chi tiết và digest cho chứng từ chưa có biểu diễn native tương ứng. Lỗi nhập giữ khóa. Kiểm lặp không thêm bản ghi, khởi động Fashion độc lập và thử ghi Next sau trả bị chặn. Đợt AI có transaction riêng được hủy sau kiểm tra, bốn đơn vẫn còn trước khi reverse.
5. reconcile-copies.mjs và history-fence.mjs đối chiếu 12 đơn gồm tám cũ và bốn mới, 34 khóa SKU và 59 biến động. Từng lượt có COD ghi nhận 7.370.000, hoàn 4.950.000, phí giao 82.000, thu trước Next 2.812.000 và thu trước cũ 790.000 VNĐ. Các khoản này không phải kết luận doanh thu. JC và JP tách nguồn, loại SaaS, để trống COGS, chi phí và lợi nhuận. Giữ bảng quyết định T50 và IT18 chương 50. Cần chủ nền tảng duyệt số dư có nguồn, phương pháp giá vốn, thời điểm ghi nhận, lợi nhuận, phí và khóa kỳ. DM06 chờ quy tắc chuẩn hóa.
6. T36 chưa đạt toàn cụm. Còn writer thật của worker, webhook, cron, AI Tool, import, phiên và giỏ đang mở, chứng từ thanh toán trước native, callback muộn và UNKNOWN đồng thời restart. T33–T35, T54, T55, T56 còn theo từng dòng. Không sử dụng kết quả này làm căn cứ chuyển quyền trên liên kết chính.

### 51.3. Hai gói và cổng M4

chat-demo.mjs --cluster chạy các bước nối tiếp. agent-workspace.mjs, fashion-chat.mjs và rehearsal.mjs dùng lại Agent hiện có. Cùng tenant, DB, sản phẩm và mã đơn đã commit từ Storefront, Staff Portal và MyOrders. Giao diện adapter AI dùng phiên thử ngắn. Giỏ tư vấn lưu riêng bằng kết nối mới, kiểm nút cập nhật và tải lại. Phần Agent, grant tạm, phê duyệt và retention được cô lập, sau kiểm tra xác minh quyền ORDERS cũ và đơn hàng còn nguyên.

| Agent | Bằng chứng C và P |
|---|---|
| Sales | Thẻ sản phẩm, giá và tồn từ công cụ, lưu giỏ CHAT, SSE ngắt và nối lại cùng key sinh một run |
| Customer Service | Tra đơn gốc của phiên, chuyển Staff, chặn claim lặp, tin tiếp không sinh bot |
| Product | Tạo nháp, chờ duyệt, thực thi sau duyệt trong phiên thử |
| Marketing | Business từ chối, Professional chờ duyệt rồi bị từ chối bởi kịch bản, không gửi thật |
| Operations | Owner và Staff có quyền chạy công cụ vận hành |
| Supplier Assistant | Truy vấn đề xuất nhập SKU |
| Analytics | Báo cáo từ nghiệp vụ của tenant thử |
| Owner Assistant | Câu hỏi của Owner qua portal và công cụ backend |

Quota lấy từ thuê bao fixture được gán khi tạo DB. Business dùng 305 đơn vị, Professional 365, còn giữ 0 và chi phí Mock 0. Hai đối thủ tranh một đơn vị có một được cấp, một từ chối, hai lần quyết toán tạo một dòng usage. Kiểm thời hạn 30 ngày theo cấu hình và dọn hội thoại bằng cách mô phỏng hết hạn, không chờ 30 ngày thực. Chưa có phiên thống nhất luôn chạy cho Platform, Owner, Staff, khách, Gateway và worker. Chưa mở checkout từ chat, chuyển quyền AI hay cấp quyền quản trị dài hạn.

### 51.4. Bảo mật và dữ liệu

- agent-isolation.mjs chạy hai tenant trên restore riêng với cùng tên và SKU, giá 320.000 và 330.000. Tài liệu PUBLIC, STAFF và OWNER cho kết quả lần lượt 1, 2, 3 đúng phạm vi. Hai hội thoại đồng thời kiểm nguồn, input và working của Mock bằng dấu nhận diện synthetic. Chặn đọc SKU chéo, thay audience, gọi công cụ ngoài quyền và sửa giỏ thiếu thao tác người dùng. Lệnh xác nhận đơn thay khách chuyển WAITING_HUMAN, không gọi tool và không tạo đơn. SEC14 chỉ đạt fixture. Không gửi prompt ra ngoài.
- ID, O, D, I, Y, V, R và Z kiểm subject, thu hồi phiên, replay, mất ACK, ngắt SQLite trước và sau commit, worker crash và ba shop demo. N phân loại 23 bản ghi, G kiểm chứng từ. Giới hạn kiểm bảo mật còn lại nằm tại từng dòng SEC. HTTPS staging chỉ trên loopback. Không đo cách ly egress toàn hệ điều hành, không sửa firewall.
- E kiểm lockfile, cache và bốn bản audit cũ. @capacitor/cli 8.5.3 là devDependency trực tiếp MIT, dẫn tới rimraf 6.1.3 → glob 13.0.6 → minimatch 10.2.6 gián tiếp, BlueOak-1.0.0. Mỗi gói có một tarball trong cache, không có instance runtime trong cây đã kiểm. Phạm vi cần xét là công cụ phát triển và đóng gói. Khớp dải cảnh báo lịch sử chưa chứng minh lỗ hổng hiện tại. SEC15 đợi advisory mới có mã, dải ảnh hưởng, bản vá và kiểm tương thích hoặc ngoại lệ được phê duyệt. Không đổi lockfile.

### 51.5. Hiệu suất và hồi quy

controller.ts thu gọn dữ liệu đọc trước khóa, service.ts gộp truy vấn trạng thái, giữ xác minh epoch và digest sau khi khóa, hai bản ghi audit và lịch sử ACK. scripts/integration/cluster.mjs áp db/integration/028_sync_indexes.sql cho hàng đợi chưa ACK và cửa sổ audit. adapter-load.mjs đo 60 mẫu ACTIVE mỗi lượt 10 client, cùng hash fixture. Đợt quan sát khóa riêng sau đo dùng pg_stat_activity và pg_blocking_pids. Số lần thấy chặn là mẫu quan sát, một giao dịch có thể được thấy nhiều lần.

| Lượt | P50 ms | P95 ms | P99 ms | req/s | Lỗi | P95 đọc ms | P95 lấy khóa ms | P95 ghi đến hết view ms | Mẫu chờ row | Mẫu chờ advisory | Lag P95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Trước 1 | 189.34 | 300.4 | 345.66 | 46 | 0 | 61.25 | 142.25 | 25.06 | 172 | 0 | 605.77 |
| Trước 2 | 186.2 | 340.67 | 351.81 | 44.08 | 0 | 63.78 | 187.15 | 27.42 | 173 | 0 | 605.77 |
| Trước 3 | 213.51 | 394.69 | 525.35 | 41.52 | 0 | 42.69 | 241.01 | 28.39 | 223 | 0 | 605.77 |
| L1 | 150.95 | 182.75 | 184.8 | 62.34 | 0 | 93.4 | 1.07 | 5.26 | 0 | 0 | 605.77 |
| L2 | 158.69 | 168.55 | 180.01 | 61.33 | 0 | 87.27 | 1.22 | 4.36 | 1 | 0 | 605.77 |
| L3 | 163.27 | 197.2 | 200.95 | 59.06 | 0 | 103.12 | 0.99 | 5.01 | 1 | 0 | 605.77 |

Ba lượt đầu dùng build b738fbfb04ae, ba lượt sau dùng build hiện tại. Lỗi 0/180 ở nhóm sau. Chờ tập trung ở tuple và transactionid. P95 ghi đến hết view chưa gồm COMMIT. Lag tính trên lịch sử delivery tới inbox, không phải độ trễ riêng từng request. Quan sát phù hợp với giảm tranh chấp sau tối ưu, chưa tách tác động từng thay đổi hay độ nhiễu máy. H1–H3 ghi tài nguyên và tải trực tiếp, qua cầu nối. Không đặt SLA.

| Vấn đề | Xử lý và kiểm lại |
|---|---|
| perf1, perf2, perf6 | PID cũ đã được tiến trình khác dùng. Đối chiếu trạng thái rồi lưu lock cũ, không dừng tiến trình của người dùng. Hai lượt dừng vì RAM thấp. Giữ bảo vệ RAM và đo lại độc lập |
| cluster1–4 | Thiếu tenant module gây 404, FOR SHARE cần quyền UPDATE gây lỗi, nhầm replay hợp lệ và bộ đếm hoàn toàn DB. Bind đúng tenant, dùng khóa phiên 026, kiểm cờ replay và phản hồi ngược 409, kiểm từng đơn và tổng. cluster5 qua |
| cluster6 | Shop không có subscription trả 200 cho Marketing. Khởi tạo đúng gói từ đầu và đọc quota thực của gói. cluster7–10 qua. C và P là lượt 9 và 10 có thêm giỏ 40 dòng và đồng bộ giỏ chat |
| iso1 | Email seed chữ hoa bị CHECK từ chối. Sửa dữ liệu mẫu, iso2, iso3 và suite đạt |

Hồi quy trên mã runtime của lượt này. Fashion Node 166/166 và Chrome 79/79 từ bản sao offline. Next Vitest 227/227, Edge 35/35, preflight 2/2. Build API, web và integration thành công. HTTPS staging loopback trả 200, host sai 421, truy cập trực tiếp 404, sai Origin 403, có cookie Secure. Các suite integration, hợp đồng, migration, bảo mật và rollback chạy trong phạm vi chỉ rõ, không đại diện đủ mọi ID. Chrome và Edge gồm kiểm bàn phím, viewport, PWA trong bộ hiện có. Không chứng nhận native hay thiết bị thật.

### 51.6. Tệp bằng chứng

Gốc đường dẫn .atelier/integration-lab/. Log, ảnh và tệp chi tiết được băm riêng trong docs/completion/evidence/integration-lab.json. Tệp có chứa thông tin tài khoản không đưa vào Git. Nhãn dưới đây chỉ áp dụng chương 51.

| Mã | Đường dẫn | SHA-256 |
|---|---|---|
| M | m2/.atelier/integration-lab/state-1797516749970.json | 61f9fd87811ca036eb93d1d7669936477765dc8b0d295fc013541c66718241e1 |
| M0 | m2/.atelier/integration-lab/state-1797516637333.json | 61f9fd87811ca036eb93d1d7669936477765dc8b0d295fc013541c66718241e1 |
| AI | m2/.atelier/integration-lab/isolation-1797516640692.json | c37dcdb57cea6be2c06eb6c2df1815d196c6a9515e0be7a1331474e43b97c327 |
| O | m2/.atelier/integration-lab/controls-1797516644447.json | be7445e0d3613b7a7b381adf8e4bf52b7f062923a62455a65ba42de791d4be38 |
| LU | m2/.atelier/integration-lab/last-unit-1797516648472.json | 378f042aab2655e9f8b735c7ead3463f8d501ddb4fe7efbe507076d56a31bf12 |
| C0 | m2/.atelier/integration-lab/atelier_restore_55d2c63ee524.json | 08e8ef83b452bbe00d7eab18f4fed6f30a45b3ede78fed2c3b854b725242a05c |
| A | m2/.atelier/integration-lab/rehearsal-1797516694240.json | e9dd64e982ef6969d80bfe695e39429ab813f20932109a4c783aef3e599a8105 |
| B | m2/.atelier/integration-lab/rehearsal-1797516703514.json | e6b215acf93bf220e58c2d474a7e3fb557465b44c20ab3241d03e529b8b296ae |
| PRO | m2/.atelier/integration-lab/rehearsal-1797516710822.json | 463be2c11316561435574fa7e5dfb4d5091d2b38580646084c2c10aa90c16358 |
| WB | m2/.atelier/integration-lab/rehearsal-1797516718751.json | d5deef0ad05e05b941a9163fecdac5f72bbb60ce741b3293263f0d8d388c2e1d |
| WP | m2/.atelier/integration-lab/rehearsal-1797516730930.json | 85ec839ebbff668ea3bfc072f0b1ae34469dfd8d285a7a4fd0bdb2dab3fb52fb |
| Q | m2/.atelier/integration-lab/rehearsal-1797516744056.json | 5dc0c1386c12b484b3d4ab9db4a8f7334131039e40a3459aa592884d46de8a44 |
| C | m2/.atelier/integration-lab/atelier_restore_bf8b362c0c56.json | a0d55aa6362176863b9f7995c6b317761fba8b7cef74dfb06d173f95636a825e |
| P | m2/.atelier/integration-lab/atelier_restore_aedd68473b80.json | 63057356973fbfb24bc60699d984c06f3cbdf8dfef6b1b35d6e2e8e7855ce132 |
| ID | m2/.atelier/integration-lab/checks-1797516562932/checks.json | ad645f765880203a8ab91a80896116b6cf9404832f2ba52b3002da45545d2152 |
| N | m2/.atelier/integration-lab/mixed-1797516258446.json | 42215ac9a662daa325467ef5f15917ff8680e347b937f45bc0a6b9bfb94701d8 |
| I | m2/.atelier/integration-lab/peer-1797516586111.json | 905dc008f02e7b8cb0b72a409a92368befcaf3cf08dd8e7678761a379aa3347e |
| D | m2/.atelier/integration-lab/faults-1797516585825.json | 0a256c4132a2c369ad2105d2736d861bf7d389654eeef8e9278e3994af176bea |
| Y | m2/.atelier/integration-lab/checks-1797516586540/checks.json | 20d11d2b23ba1492eca9eb7ae606cef225f511e33161e94afeb1f0a2ef894a72 |
| V | m2/.atelier/integration-lab/checks-1797516598673/checks.json | 830a1b380519322357f914fb3b738a84bbc56d1bccc963ddd6daf316aeec8e33 |
| R | m2/.atelier/integration-lab/checks-1797516613549/checks.json | d96720f9924b566aa126672f80d08c3e9215650f487d4810dae1823ad2894068 |
| L1 | m2/.atelier/integration-lab/checks-1797515759485/checks.json | 7c18391cdb1df3001550e870071f478208380427a97d1ed6bf4c067381347620 |
| H1 | m2/.atelier/integration-lab/perf-1797515794071.json | a372871aee24252e7cadf63d98b9575d17c3d55caf15232220b5c2fce57d8cf3 |
| L2 | m2/.atelier/integration-lab/checks-1797515804706/checks.json | 404264b0c19e332a47b2295828e711ad1fa501fc5c62a31a7aefab79ba71d025 |
| H2 | m2/.atelier/integration-lab/perf-1797515845922.json | 318a86441f11e7d9c1e813dab6df4cec8de0c07a920fac9f7901270d045ef2d0 |
| L3 | m2/.atelier/integration-lab/checks-1797515856092/checks.json | a66d2d22b9d78874f10de396605e3e4461fe6c3f5ec85848262294378c3ecff4 |
| H3 | m2/.atelier/integration-lab/perf-1797515892125.json | 7c523c984d5aaeede7355cca6b0479bac7a3eb5a1b4223fc6046069d856f333d |
| JC | ledger-CgqhcA/evidence.json | a4940528c2c835fdc2ff27aa107019d87bca183cf9465175f7de013ddf9cf165 |
| XC | history-ubH9aD/evidence.json | e4cd1470640200fb196ce8d0a6c7c4820a2a905484f4b1701ebe18dbe0882d84 |
| JP | ledger-1mTFGB/evidence.json | 43d09472650c07eefd203665fdee2dde7ccb15335bf920d7e552e7d9e4966cbd |
| XP | history-xdhIym/evidence.json | f099a4f4deb60ffefd5a20e0e942347842b6076c4284d387ebd9318c24e73685 |
| G | documents-CLPfDn/evidence.json | 838096164d93090526ac64f0703a8577d3b4a5c4baa71c81b807c120dde87a39 |
| Z | interruption-UR0Y7v/evidence.json | 31a3b43dce81f2edb79dbf528f90af27c9a868410a5bda3234ee4c4bfbd6d3f8 |
| E | gate51/dependency.json | 63885c3b111fd5e02aa7109ed304f9c444f839b754c44ee94f4c9bc431ca9e30 |

<a id="matrix51"></a>

### 51.7. Ma trận 140 ID

Loại và mã nguồn theo chú giải chương 48. Ch.50 trỏ tới bằng chứng kế thừa. Ưu tiên T33 và T34 rồi T35, T36. Kiểm phủ T54 và T55 trước khi xét T56. Phần chưa duyệt không thay đổi bằng kết quả kỹ thuật.

| ID | Tiêu chí gốc | Phụ thuộc | Trước | Sau | Đã làm và bằng chứng | Loại | Mã nguồn | Thiếu, bước kiểm tiếp và điều kiện |
|---|---|---|---|---|---|---|---|---|
| T01 | Đọc lại báo cáo, lập biên bản phạm vi, shop, người duyệt và ngoại lệ | DUYỆT | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • D09 giữ nguyên | Đ | VH | Chờ lựa chọn và quyền quản lý shop thật |
| T02 | So Git hai kho, bảo toàn untracked và checkpoint riêng sau khi được phép | T01 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • gate48 • bundle hai kho đã kiểm bằng git bundle verify | Đ | VH | Giữ các tệp ngoài Git, không kèm trong bundle |
| T03 | Sao lưu mã và ref, kiểm hash bản giải nén độc lập | T02 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • gate48 • bundle hai kho đã kiểm bằng git bundle verify | Đ | VH | Giữ các tệp ngoài Git, không kèm trong bundle |
| T04 | Sao lưu SQLite nhất quán, PG, media, registry và cấu hình tách bí mật | T02 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Chưa cấp phép sao lưu shop thật |
| T05 | Tạo cụm cô lập, role, host, port và fixture không egress | T03, T04 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Bản sao m2, build khớp lab chính | Đ | VH | Xác minh thêm egress cấp máy |
| T06 | Diễn tập restore, so manifest, xác nhận đường về độc lập | T05 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Kiểm thêm cụm có chứng từ sau tích hợp |
| T07 | Chụp baseline UI, API, luồng đặc thù và ba shop mẫu | T06 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | VH | Thiết bị thật chưa thử |
| T08 | Thiết kế schema mới cho registry ngoài, khóa duy nhất, RLS và audit | T07 | PASS FIXTURE | PASS FIXTURE | M I • 28 migration, 108 bảng, 91 FORCE RLS. Bốn bảng tenant tạm ở bản sao có FORCE riêng | Đ | LK VH | Giữ phạm vi lab, không cấp DB cho Fashion. |
| T09 | Xác minh quyền nguồn, hostname, prefix và tạo map tenant thử | T08 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | D09 khóa xác minh ngoài lab |
| T10 | Quản lý cấu hình driver, phiên bản, scope, epoch và client server | T08 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Kho khóa và vòng đời nhiều client chưa có |
| T11 | Bổ sung wizard ON01–18, tách provision và phê duyệt hash | T09, T10 | PASS FIXTURE | PASS FIXTURE | Ch.50 • PRE ON • khám phá ký, duyệt hai người, hết hạn, sửa preview, Owner nhận URL và quy trình dừng có audit | Đ | LK VH | Đạt ON01–18 cho một website mẫu. Bàn giao thật thuộc T69. |
| T12 | Xây inbox, outbox delivery, kiểm lặp, gap và checkpoint sự kiện | T10 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • D R V Z • chặn epoch cũ, 5 lần không có biên nhận, replay, DEAD và phục hồi | Đ | LK VH | Giới hạn nội dung |
| T13 | Bảng theo dõi lag, health, lỗi, cách ly, pause và thu hồi | T12 | PASS FIXTURE | PASS FIXTURE | Ch.50 • O V ON • trạng thái, lag, pause, tiếp tục, chặn và tra lại lệnh | Đ | LK VH | Cần môi trường riêng khi kiểm chứng hai máy. |
| T14 | Kiểm chuyển quyền, chặn ghi cả hai phía khi mất kết nối, thử detach | T11, T13 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Y V R D O S ON • khóa import, provision, AI Product, quyền phiên, crash, ACK, trả quyền, detach | Đ | ND LK | Đạt fixture các writer đã đăng ký. Thêm driver, cron hoặc SQL mới phải kiểm lại. |
| T15 | Chốt từng cột DM, phân loại bí mật, chứng từ và các trường phải giữ | T14 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | DL GD | Rà lại giá trị khi có nguồn được phép |
| T16 | Bộ kiểm tra nguồn, JSON, slug, trùng, tiền, ngày và quan hệ | T15 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • G N • lô danh mục, tài khoản, đơn nhiều dòng, thu và hoàn. Có JSON hỏng, 25 biến thể lỗi, 5 xung đột | Đ | DL GD | Đạt hợp đồng fixture. Xác minh lại khi thay nguồn hoặc phiên bản |
| T17 | Tạo external_ids và tra cứu ngược theo site, tenant, loại và ID | T16 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • I • hai tenant cùng mã có hai đích | Đ | DL GD | Chưa mở site thứ hai thật |
| T18 | Map ảnh màu, thumbnail, hash, alt, định dạng và URL | T17 | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | DL GD | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| T19 | Map subject, guest, SKU, đơn, trạng thái và receipt | T17 | IN PROGRESS | IN PROGRESS | Ch.50 • ID C G • xác minh subject, đơn, chứng từ, nguồn và số tiền | F | DL GD | Chưa nhập nguyên lô đơn nhiều dòng và toàn bộ trạng thái vào schema đích. |
| T20 | Viết công cụ nhập thử theo lô, manifest và reject, không phát tác dụng ngoài | T18, T19 | IN PROGRESS | IN PROGRESS | Ch.50 • G N ID C • lô có digest, ngắt, kiểm FK, subject và reverse commit | K | DL GD | Còn nguyên lô đích nhiều dòng, ảnh riêng, chủ thể, đối soát mọi trạng thái và bản lưu. |
| T21 | Dry-run hai lượt, ngắt giữa lô, kiểm RLS, số lượng và FK | T20 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Import có ngắt, tiếp tục, phát lại và undo | Đ | DL GD | Bảo toàn staging thử |
| T22 | Đối chiếu từng SKU, tổng đơn, COD, phí, hoàn và giá vốn | T21 | IN PROGRESS | IN PROGRESS | Ch.50 • J C LU • 10 đơn cùng SQLite, tách kỳ chứng từ theo nguồn, cấm tính SaaS và lợi nhuận thiếu dữ kiện | F | DL GD | Chờ phê duyệt bảng quyết định tài chính và số dư có nguồn xác thực. |
| T23 | Kiểm reverse delta, phục hồi và ký biên bản DM01–22 | T22 | IN PROGRESS | IN PROGRESS | Ch.50 • C J X • giữ 8 đơn cũ tại Fashion và trả 2 đơn đã commit, chặn ghi ở Next | K | DL GD | Còn quyền nguyên cụm, chứng từ khi Next đang ghi, nhiều SKU mới, phiên và phục hồi đầy đủ. |
| T24 | Dựng adapter đọc ở F và endpoint N, schema lỗi, scope, health | T23 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Chỉ giao thức fixture, không mở quyền ngoài |
| T25 | Thử M1 đối chiếu snapshot có version. Không ghi nguồn | T24 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Chưa nghiệm thu nguồn thật |
| T26 | Thiết kế phiên máy và người, khách kích hoạt, liên kết và reset fixture | T25 | PASS FIXTURE | PASS FIXTURE | Ch.50 • ID C • Guest tách phiên. Ba vai trò có chữ ký gắn subject và tài khoản đích. Đua mã, trùng email, khóa, reset và thu hồi | Đ | GD LK | Chỉ nguồn xác minh synthetic. Không nhập credential và không cấp quyền từ nguồn. Còn đăng nhập liên hệ thống vận hành. |
| T27 | Thử guest, chặn trùng tài khoản, map staff và khóa tài khoản | T26 | PASS FIXTURE | PASS FIXTURE | Ch.50 • ID C • Guest tách phiên. Ba vai trò có chữ ký gắn subject và tài khoản đích. Đua mã, trùng email, khóa, reset và thu hồi | Đ | GD LK | Chỉ nguồn xác minh synthetic. Không nhập credential và không cấp quyền từ nguồn. Còn đăng nhập liên hệ thống vận hành. |
| T28 | Đồng bộ mẫu, danh mục, SKU, thuộc tính, album và trạng thái công bố | T25 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| T29 | Kiểm cache, phân trang, tìm kiếm và tương đương UI trước M2 | T28 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| T30 | Xây hồ sơ khách, địa chỉ và hai giỏ có kiểm phiên bản | T27, T29 | IN PROGRESS | PASS FIXTURE | ID C P • hai Customer đăng nhập lưu địa chỉ, SHOP và CHAT có revision. SPA lưu giỏ tư vấn, kết nối khác đọc lại. Chuyển SHOP theo vé, đúng người và có đồng ý | Đ | GD LK | Đạt phạm vi hồ sơ và giỏ synthetic. Liên thông danh tính vận hành và giao diện chuyển vé còn thuộc luồng xuyên hệ thống. |
| T31 | Map NCC, nhập, điều chỉnh và giữ kho, đối chiếu số dư | T29 | IN PROGRESS | PASS FIXTURE | C P JC JP LU • Owner và INVENTORY, NCC có 4 mã, nhận 12, từ chối 4, điều chỉnh 2, giữ 4. Đối soát cả SKU cuối và trả hàng | Đ | GD LK | Đạt số dư từng biến thể trên bản sao. Chưa chuyển quyền thường trực. |
| T32 | Tích hợp quote, giá, xác nhận đơn và recover theo key | T30, T31 | IN PROGRESS | PASS FIXTURE | C P • Guest và hai buyer. Quote cũ, hết hạn, đổi phí 1.000, đủ 40 dòng, 41 và 50 bị 422, bấm đôi, mất phản hồi và recover cùng key | Đ | GD LK | 40 dòng đến báo giá. Đơn commit có một hoặc hai dòng. Checkout nhiều dòng cần giỏ tài khoản. |
| T33 | Thanh toán thử, COD, đối soát và hàng đợi UNKNOWN | T32 | IN PROGRESS | IN PROGRESS | C P LU • VNPAY_MOCK thành công, lặp, báo ngược 409. COD, UNKNOWN ký, xung đột và mở lại | K | GD LK | Cần worker thanh toán, hàng đợi và callback ký đầu cuối trên cùng quyền đang chuyển. |
| T34 | Vận chuyển thử, trạng thái, nhãn và phiếu, tra đơn cũ | T32 | IN PROGRESS | IN PROGRESS | C P C0 Q • MANUAL, GHN_MOCK, tracking, MyOrders tám trạng thái và kiểm giao thất bại tại service | K | GD LK | Thiếu nhãn, phiếu in, đơn cũ và giao thất bại trên UI. |
| T35 | Hủy, kiểm nhận trả, nhập lại và hoàn thử có duyệt | T33, T34 | IN PROGRESS | IN PROGRESS | C P Q • hai lượt nhận, hỏng và nhập lại, chống vượt, lặp, hủy giữ và trả muộn | K | GD LK | Chờ T33, T34. Thiếu nghiệp vụ Staff xuyên UI và hoàn một phần đơn lịch sử khi Next đang ghi. |
| T36 | Diễn tập chuyển nguyên cụm M3, khóa nguồn cũ và thử rollback | T35 | BLOCKED | BLOCKED | C P JC JP XC XP • chặn epoch, drain giao dịch đang mở, 8 đơn gốc và 4 đơn mới cùng SQLite sau commit, Fashion chạy riêng | K | GD LK | Chưa phục hồi tất cả phiên, giỏ mở, chứng từ trả trước native, hàng đợi, webhook và mọi writer trên cụm vận hành. |
| T37 | Bảo toàn marketing, opt-out, lịch và CSV. Cấm phát thật | T29 | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | F | GD LK | Cần đối chiếu lại sau khi nối giao dịch |
| T38 | Hợp đồng chat, SSE, usage, quota, phê duyệt, TTL và audit fixture | T36 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T39 | Sales tra SKU, phối đồ, giá và giỏ đúng shop | T38 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T40 | Customer Service kiểm chủ đơn, chuyển người và ngừng bot | T38 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T41 | Product tạo nháp và kiểm version trước khi duyệt | T38 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T42 | Marketing dùng nội dung đã duyệt với Facebook Mock | T37, T38 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T43 | Operations đọc đúng số tồn và báo bất thường | T38 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T44 | Supplier Assistant so chứng từ nhập và đề nghị mua | T38 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T45 | Analytics phân tích kỳ có đủ dữ kiện và cảnh báo thiếu vốn | T38 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T46 | Owner Assistant khóa theo role, trình việc cần duyệt | T38 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T47 | Admin liệt kê site, trạng thái đồng bộ và xem chi tiết lỗi | T14, T25 | PASS FIXTURE | PASS FIXTURE | Ch.50 • ON V • bộ lọc ngoài/SaaS, tenant, nguồn, pause, đọc lại, audit và lỗi DEAD trên giao diện | Đ | LK VH | Chỉ registry mẫu một website ngoài. Không cấp scope site thật. |
| T48 | Owner quản lý thương hiệu, công bố và truy vết storefront | T29, T47 | PASS FIXTURE | PASS FIXTURE | Ch.50 • S V • Owner quản lý thương hiệu, ảnh, công bố và đối chiếu storefront, xử lý phiên bị thu hồi | Đ | ND LK | Giới hạn nội dung đã duyệt của M2. Quyền bán hàng thuộc Fashion. |
| T49 | Staff Portal bám quyền từng bước và nguồn đơn | T36, T47 | IN PROGRESS | IN PROGRESS | C P ID • Staff đăng nhập, xác nhận, đóng gói, mất grant 403, mất phiên 401. Hai điều chỉnh kho song song | K | GD LK | Phạm vi đơn mẫu và ma trận INVENTORY, HANDOFF, ORDERS, FINANCE. T49 chờ T36. |
| T50 | Bảng doanh thu, chi phí và lợi nhuận theo định nghĩa đã duyệt | T36, T45 | BLOCKED | BLOCKED | JC JP • mỗi lượt 12 đơn. Tách COD, trả trước, phí vận chuyển, hoàn và SaaS. Không suy ra lợi nhuận | Q | GD LK | Giữ các quyết định chương 50. Thiếu số dư có chứng từ, COD thực về, giá vốn, phí và chốt kỳ. |
| T51 | Gói SaaS thử, quota, trạng thái dịch vụ và đối chiếu usage riêng | T38, T47 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI VH | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T52 | Rà audit, thông báo, accessibility và màn hình dừng kết nối | T48, T49, T50, T51 | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | E | AI VH | Thiếu kiểm bàn phím, AT và bàn giao |
| T53 | Unit test quy đổi, trạng thái, hash và khóa | T16, T24 | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Giữ kết quả chương 33 | Đ | LK VH | Duy trì bộ kiểm khi mở thêm miền |
| T54 | Contract test API, SSE, upload, lỗi và phân trang | T29, T53 | IN PROGRESS | IN PROGRESS | C P N G AI • hợp đồng giỏ, quote, checkout, lỗi, idempotency, SSE, chứng từ và tệp | F | LK VH | Thiếu ma trận 152 tuyến và 204 FN, phân trang, sort và upload trên cùng gateway. |
| T55 | Migration test DM, chạy lặp, kiểm bản lưu và FK | T23, T53 | IN PROGRESS | IN PROGRESS | N G ID Z D C P • phân loại, chứng từ, ngắt, khôi phục, FK, subject, reverse hai đơn nhiều dòng | K | DL GD | Còn đồng bộ ảnh riêng, tài khoản, mọi trạng thái và khôi phục cả cụm. |
| T56 | Integration test mua, COD, giao, trả, hoàn trên cụm riêng | T36, T54, T55 | BLOCKED | BLOCKED | C P • SPA, Staff Portal và MyOrders cùng đơn. Owner mở dashboard. Hai buyer khác đặt và xử lý bằng API qua phiên web | K | GD LK | Chờ T36, T54, T55, giao, trả và hoàn xuyên UI với worker. |
| T57 | Tenant isolation test shop thứ tư, worker và các route riêng tư | T52, T56 | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | K | DL GD | Thử nhận event, media riêng và SSE đồng thời hai site |
| T58 | Security test phòng vệ, thu hồi credential và tách realm | T57 | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • Ch.47 • I, V, S, C và hồi quy | K | LK VH | Xem giới hạn từng SEC |
| T59 | Synchronization test mất kết nối, lặp, sai thứ tự, khôi phục queue | T56 | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • D R Z O • mất DB, mất phản hồi, khởi động lại, chặn nonce cũ | K | LK VH | Thử tồn đọng lớn và gateway restart giữa lệnh đang commit |
| T60 | Kiểm định tám Agent bằng fixture, quota, retention và bàn giao | T39, T40, T41, T42, T43, T44, T45, T46, T51 | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | K | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| T61 | E2E Chrome và Edge, UI di động, native theo điều kiện và accessibility | T58, T59, T60 | IN PROGRESS | IN PROGRESS | Regression • Fashion Node 166, Chrome 79, Next Vitest 227, Edge 35, preflight 2, HTTPS staging loopback | E | VH | Chưa kiểm thiết bị native, screen reader toàn bộ hoặc hồi quy sau chuyển quyền hoàn chỉnh. |
| T62 | Regression test hai kho, ba shop mẫu, marketing, URL và báo cáo | T37, T61 | IN PROGRESS | IN PROGRESS | Regression • Fashion Node 166, Chrome 79, Next Vitest 227, Edge 35, preflight 2, HTTPS staging loopback | K | VH | Chưa kiểm thiết bị native, screen reader toàn bộ hoặc hồi quy sau chuyển quyền hoàn chỉnh. |
| T63 | Đo tải, độ trễ, queue và tiêu chí vận hành đã thống nhất | T62 | IN PROGRESS | IN PROGRESS | L1–L3 H1–H3 • cùng fixture, đo lặp, quan sát blocker tách tải, CPU, RAM, độ trễ và hàng đợi | K | VH | Chưa tách hết pool, thời gian COMMIT, tải M3/M4 đồng thời nhiều shop và mục tiêu được duyệt. |
| T64 | Rollback test trước và sau ghi, chốt sai lệch và điều kiện dừng | T63 | IN PROGRESS | IN PROGRESS | Ch.50 • C J X • giữ 8 đơn cũ tại Fashion và trả 2 đơn đã commit, chặn ghi ở Next | K | GD LK | Còn quyền nguyên cụm, chứng từ khi Next đang ghi, nhiều SKU mới, phiên và phục hồi đầy đủ. |
| T65 | Kiểm tra hồ sơ IT, xử lý lỗi và duyệt cho chạy thử riêng | T64 | IN PROGRESS | IN PROGRESS | M • chương 51, so 140 ID, 62 ID chính thức và tệp bằng chứng | K | VH | Chờ các phụ thuộc chương 29 và người dùng |
| T66 | Chuẩn bị cách start/stop hai dự án thử, xác nhận chủ nền tảng tự khởi động | T65 | PASS FIXTURE | PASS FIXTURE | C P • một lệnh cho từng bản sao gồm bán hàng, tám Agent và trả quyền. Có dừng để quan sát | Đ | VH | Chưa mở toàn bộ phiên vận hành, chưa nghiệm thu người dùng. |
| T67 | Xác nhận F hiện trong Admin và map đúng một tenant | T66 | PASS FIXTURE | PASS FIXTURE | C P • một lệnh cho từng bản sao gồm bán hàng, tám Agent và trả quyền. Có dừng để quan sát | Đ | VH | Chưa mở toàn bộ phiên vận hành, chưa nghiệm thu người dùng. |
| T68 | Thử quản lý từ N và đối chiếu từng thay đổi trên F | T67 | IN PROGRESS | IN PROGRESS | C P • một lệnh cho từng bản sao gồm bán hàng, tám Agent và trả quyền. Có dừng để quan sát | F | VH | Chưa mở toàn bộ phiên vận hành, chưa nghiệm thu người dùng. |
| T69 | Chủ shop kiểm giao diện, URL, giỏ, đơn, trạng thái và chat | T68 | BLOCKED | BLOCKED | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Kịch bản thử ở cuối chương | U | VH | Chờ chủ nền tảng trực tiếp trải nghiệm |
| T70 | Hướng dẫn trải nghiệm, thu phản hồi, ghi yêu cầu chỉnh sửa | T69 | NOT TESTED | NOT TESTED | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Không tạo phản hồi thay người dùng | U | VH | Chờ yêu cầu và kiểm chứng sau sửa |
| T71 | Cập nhật báo cáo tích hợp và hồ sơ tổng hợp sau triển khai, dừng chờ ý kiến | T70 | IN PROGRESS | IN PROGRESS | Ch.50 • Chương 50 • 140 ID và định danh chứng cứ theo SHA-256 | K | VH | T69, T70 và các phụ thuộc chương 29. |
| IT01 | Onboarding • Admin tiếp nhận một slug, lặp lại cùng request và thử host trùng • Một liên kết, không tạo shop lần hai, host trùng bị chặn • Registry và audit | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • P dùng liên kết có sẵn. Không đăng ký lại. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| IT02 | Thương hiệu • So ảnh 375 và 1440 px cùng mẫu trước và sau • Tên, màu, gallery, URL, back và focus giữ đúng, mọi sai khác có duyệt • Ảnh fixture và route | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • Ch.47 • S, V • giữ thương hiệu, đổi và hoàn nguyên, kiểm ảnh trên web | E | ND LK | Chưa thử native |
| IT03 | Danh sách site • Lọc website ngoài, mở chi tiết, pause và xem lại • Đúng tenant, hostname, nguồn ghi và trạng thái • Ảnh Admin, audit | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • ON V • bộ lọc ngoài/SaaS, tenant, nguồn, pause, đọc lại, audit và lỗi DEAD trên giao diện | Đ | LK VH | Chỉ registry mẫu một website ngoài. Không cấp scope site thật. |
| IT04 | Owner • Owner A sửa nội dung A và thử xem B • Chỉ A thay đổi, B giữ nguyên • Grant và hash shop | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • S quyền Owner, V duyệt lại sự kiện. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| IT05 | Staff • Dùng tài khoản kho, support, người bị thu hồi • Chỉ hành động đã cấp, không lộ báo cáo, quyền cũ hết hiệu lực • Ma trận quyền | — | PASS FIXTURE | PASS FIXTURE | C P ID • Staff đăng nhập, xác nhận, đóng gói, mất grant 403, mất phiên 401. Hai điều chỉnh kho song song | Đ | LK VH | Phạm vi đơn mẫu và ma trận INVENTORY, HANDOFF, ORDERS, FINANCE. T49 chờ T36. |
| IT06 | Sản phẩm • Tạo mẫu, SKU, ảnh, duyệt và công bố ở N • F chỉ thấy mẫu đã duyệt, đúng ảnh màu và mã biến thể • ID map và version | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • S U X • duyệt, công bố, biến thể, album, giỏ cũ, cache, giá và tồn | Đ | ND LK | SKU ngừng dùng vẫn giữ chứng từ cũ |
| IT07 | Giá và tồn • Thay giá và số khả dụng khi F đang mở giỏ • F cập nhật revision, quote cũ phải xác nhận lại • Bản chiếu và quote | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • C • F đổi revision, giá và khả dụng. Báo giá cũ trả 409, 0 commit, yêu cầu báo giá mới | Đ | GD LK | Phạm vi một SKU Guest. |
| IT08 | Tài khoản • Đăng ký hợp lệ, thử trùng, kích hoạt và dùng lại mã • Đúng shop, không gộp ngầm, mã một lần, phiên bị thu hồi hết hiệu lực • Kết quả đã che | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • ID C • Guest tách phiên. Ba vai trò có chữ ký gắn subject và tài khoản đích. Đua mã, trùng email, khóa, reset và thu hồi | Đ | GD LK | Chỉ nguồn xác minh synthetic. Không nhập credential và không cấp quyền từ nguồn. Còn đăng nhập liên hệ thống vận hành. |
| IT09 | Giỏ • Guest thêm, đổi cỡ, đăng nhập, đồng thời mở chat • Không mất dòng, không gộp ngầm, tách giỏ chat • Cart revision | — | IN PROGRESS | IN PROGRESS | C P • Guest đổi S sang M khi lưu CHAT, đăng nhập, reload, giỏ riêng và không gộp ngầm. Giỏ AI từ SPA lưu và đọc qua PG | F | ND LK | Còn mở đồng thời chính cửa sổ chat của cùng phiên Guest trong lúc đăng nhập và đổi cỡ. |
| IT10 | Đặt hàng • Thử buyer và guest, đổi phí, quá hạn, 40/41/50 dòng • Đúng quote và tiền, từ chối rõ khi chưa hỗ trợ, không cắt dòng • Mã thử và snapshot | — | IN PROGRESS | PASS FIXTURE | C P • Guest và hai buyer. Quote cũ, hết hạn, đổi phí 1.000, đủ 40 dòng, 41 và 50 bị 422, bấm đôi, mất phản hồi và recover cùng key | Đ | GD LK | 40 dòng đến báo giá. Đơn commit có một hoặc hai dòng. Checkout nhiều dòng cần giỏ tài khoản. |
| IT11 | Đúng một lần • Bấm đôi, gửi đồng thời cùng khóa và thay payload • Một đơn, một tập hold, cùng kết quả hoặc 409 khi thay nội dung • Đếm theo key | — | PASS FIXTURE | PASS FIXTURE | C P Q • hai lần gửi song song mỗi buyer cùng một kết quả. Hai đợt trả và hoàn, chặn trùng, hỏng không nhập | Đ | GD LK | Phạm vi API trên bản sao và đối chiếu sổ. |
| IT12 | Tồn kho • Hai khách tranh SKU cuối, hủy, hết hold, giao thất bại và nhận lại • Không âm, không giải phóng hoặc nhập lại hai lần • Sổ move và số dư | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • LU Q C • hai giao dịch tranh đơn vị cuối, hủy, hết giữ, giao thất bại và nhận lại | Đ | GD LK | Cạnh tranh tại service PostgreSQL với hai buyer. Chưa thử hai thiết bị Fashion. |
| IT13 | Staff xử lý • Thử bước sai rồi xác nhận, chuẩn bị và đóng gói • Sai bước bị chặn, lịch sử có actor và trình tự • order_history | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • C • đăng nhập Staff, bỏ bước 409, ba chuyển trạng thái đúng actor và thứ tự, vượt quyền 403 | Đ | GD LK | Đơn COD trên bản sao tổng hợp. |
| IT14 | Khách theo dõi • Chuyển giao, giao thành công hoặc thất bại, làm mới MyOrders • Chỉ đúng khách thấy tracking và tình trạng mới • Ảnh và chuỗi event | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • C C0 • tám trạng thái đúng đơn trên MyOrders, ảnh, event, khách khác 403 và sai đơn 404 | Đ | GD LK | Đạt nhánh giao thành công. Giao thất bại qua UI còn theo T34. |
| IT15 | Đổi trả và hoàn • Yêu cầu một phần, nhận hàng lỗi, hoàn lặp và vượt mức • Không vượt lượng bán hoặc tiền thu, hàng lỗi không tự nhập • Case, move và refunds | — | PASS FIXTURE | PASS FIXTURE | C P Q • hai lần gửi song song mỗi buyer cùng một kết quả. Hai đợt trả và hoàn, chặn trùng, hỏng không nhập | Đ | GD LK | Phạm vi API trên bản sao và đối chiếu sổ. |
| IT16 | AI tư vấn • Hỏi mẫu trùng tên hai shop, màu hết, giá mới và phối đồ • Thẻ và câu trả lời chỉ từ F, có nguồn, không gọi live • Fixture và trace lọc | — | IN PROGRESS | IN PROGRESS | AI C P • hai shop tên và SKU trùng giá khác, công cụ đúng tenant, có nguồn, thẻ và giỏ tư vấn | F | AI | Cần phối đồ, đổi giá và màu hết hàng trên cùng SPA. |
| IT17 | AI bàn giao • Khách yêu cầu người, staff nhận rồi chat tiếp • Một người nhận, bot ngừng, giữ đúng context • Handoff và sequence | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • A • Staff nhận, chặn nhận lặp, tin sau bàn giao không tạo run | Đ | AI | Giới hạn phiên và adapter thử |
| IT18 | Doanh thu • So đơn hoàn, chênh COD, đơn thiếu giá vốn và ngày giáp kỳ • Khớp quy tắc được duyệt, thiếu dữ kiện có cảnh báo • Bảng tổng theo kỳ | — | BLOCKED | BLOCKED | JC JP • mỗi lượt 12 đơn. Tách COD, trả trước, phí vận chuyển, hoàn và SaaS. Không suy ra lợi nhuận | Q | GD LK | Giữ các quyết định chương 50. Thiếu số dư có chứng từ, COD thực về, giá vốn, phí và chốt kỳ. |
| IT19 | Quota và dịch vụ • Gần hết quota, hai run, thay entitlement Mock • Không vượt trần, không phát sinh phí, Admin thấy đúng tenant • Usage và ledger SaaS | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • C2 A2 B2 P2 • cạnh tranh quota, ghi usage một lần, Mock không tốn phí | F | AI | Kiểm thuê bao, ân hạn và chứng từ tách tiền hàng trong portal |
| IT20 | Cách ly • Hai tenant cùng external ID, kiểm API, ảnh, worker, SSE và giao dịch thiếu bind • Không đọc hoặc ghi chéo, không lộ metadata • Kết quả role ứng dụng | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | F | LK VH | Thử nhận event, media riêng và SSE đồng thời hai site |
| IT21 | Đứt kết nối • Ngắt sau commit trước ACK, khởi động lại consumer • Tra được cùng đơn, không mất hoặc gửi lại tiền, gap được bù • Inbox, outbox, audit | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • D R Z O • mất DB, mất phản hồi, khởi động lại, chặn nonce cũ | F | LK VH | Thử tồn đọng lớn và gateway restart giữa lệnh đang commit |
| IT22 | Khôi phục • Thử tách trước và sau ghi mới, restore bản lưu và delta • F độc lập, thu hồi client, tiền và kho khớp, giữ mọi giao dịch mới • Biên bản restore | — | IN PROGRESS | IN PROGRESS | Ch.50 • C J X • giữ 8 đơn cũ tại Fashion và trả 2 đơn đã commit, chặn ghi ở Next | F | GD LK | Còn quyền nguyên cụm, chứng từ khi Next đang ghi, nhiều SKU mới, phiên và phục hồi đầy đủ. |
| IT23 | Hồi quy F • Chạy node:test, Chrome, PWA, CSV, nhãn, consent và native trên bản sao • Luồng cũ cần giữ qua kiểm thử, mục chưa chạy ghi riêng • So từng ca cũ và mới | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Hồi quy hai kho trong chương này | F | VH | Chờ T37, T61 và hồi quy sau chuyển quyền |
| IT24 | Ba shop demo N • Dùng bản sao bep, nep, moc, so trước và sau tiếp nhận shop thứ tư • Host, owner, giá, kho, dữ liệu, quota từng shop giữ nguyên • Hash nghiệp vụ và Edge | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • P, S, R, V • hash ba shop trước và sau | Đ | VH | Giới hạn fixture |
| IT25 | Hợp đồng • Kiểm 152 dòng A, 204 FN theo phạm vi, mã lỗi, trang cuối, sort và SSE • Mỗi tuyến có kết quả hoặc lý do loại, trang không trùng hoặc thiếu • Bảng kết quả theo ID | — | IN PROGRESS | IN PROGRESS | C P N G AI • hợp đồng giỏ, quote, checkout, lỗi, idempotency, SSE, chứng từ và tệp | F | LK VH | Thiếu ma trận 152 tuyến và 204 FN, phân trang, sort và upload trên cùng gateway. |
| IT26 | Di chuyển • Chạy hai lần và ngắt giữa lô có SKU trùng, FK thiếu, ảnh hỏng • Cách ly đúng, không nhân bản, tổng kiểm khớp • Manifest và biên bản DM | — | IN PROGRESS | IN PROGRESS | N G ID Z D C P • phân loại, chứng từ, ngắt, khôi phục, FK, subject, reverse hai đơn nhiều dòng | F | LK VH | Còn đồng bộ ảnh riêng, tài khoản, mọi trạng thái và khôi phục cả cụm. |
| IT27 | Đồng bộ • Đảo thứ tự, lặp event, cùng version khác hash, dừng worker • Không ghi đè mới hơn, không vòng lặp, có dead letter và khôi phục • Watermark và lag | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • D R V Z • chặn epoch cũ, 5 lần không có biên nhận, replay, DEAD và phục hồi | Đ | LK VH | Giới hạn nội dung |
| IT28 | Tiền • Sự kiện COD trùng, sai số, callback fixture muộn, UNKNOWN • Không ghi thu lặp, không cấn trừ SaaS, tra chứng từ trước đóng • Sổ đơn và đối soát | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • C LU J • COD sai số và trùng, callback muộn, tra chứng từ UNKNOWN, không bù trừ SaaS | Đ | GD LK | Chỉ Mock và đối soát chứng từ fixture. |
| IT29 | Bảo mật • Kiểm cookie, CSRF, scope máy, chữ ký, nonce, hết hạn và thu hồi trên fixture • Từ chối sai phạm vi, nhật ký không có bí mật • Biên bản SEC | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • Ch.47 • I, V, S, C và hồi quy | F | LK VH | Xem giới hạn từng SEC |
| IT30 | Hiệu năng • So baseline độc lập và qua adapter cùng bộ mẫu, tải và cấu hình • Ghi độ trễ p50/p95/p99, lỗi, queue, bộ nhớ, SSE. Ngưỡng cần duyệt trước nghiệm thu • Kết quả đo lặp | — | IN PROGRESS | IN PROGRESS | L1–L3 H1–H3 • cùng fixture, đo lặp, quan sát blocker tách tải, CPU, RAM, độ trễ và hàng đợi | F | VH | Chưa tách hết pool, thời gian COMMIT, tải M3/M4 đồng thời nhiều shop và mục tiêu được duyệt. |
| IT31 | Tám Agent • Kiểm từng vai trò và công cụ, lỗi provider, quá quota, hết 30 ngày • Đúng grant, không tự duyệt, dọn đủ bản sao, không paid fallback • Trace và TTL fixture | — | IN PROGRESS | IN PROGRESS | C P AI WB WP • tám Agent trên DB của đơn mới, entitlement đúng gói, approval, handoff, quota, retention, ngữ cảnh cách ly | F | AI | Còn yêu cầu riêng chương 50, phiên launcher liên tục, provider lỗi trên cùng cụm và thẩm quyền AI. |
| IT32 | Accessibility • Dùng bàn phím, đọc màn hình, zoom, focus modal và báo lỗi • Đi hết mua, xác nhận, bàn giao và dừng bằng bàn phím, không mất focus • Biên bản thủ công | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • S A2 • Edge nhiều kích thước và thao tác thật | E | VH | Cần thiết bị native, screen reader, zoom và kiểm bàn phím tất cả màn |
| DM01 | Kiểm kê • Mỗi DB, shop, tệp, bản ghi và luồng đang mở có chủ | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • K J • 8 luồng cũ có chủ Fashion, tài liệu mới theo đích C2 | Q | DL GD | Kiểm kê toàn bộ DB, tệp và chứng từ đang mở theo phạm vi D09 |
| DM02 | Sao lưu • Khôi phục được SQLite nhất quán cùng WAL liên quan, media, registry, N và cấu hình tách bí mật | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM03 | Đối chiếu cấu trúc • Xác nhận version thực tế từng DB, hash DDL, mã, hợp đồng và migration áp dụng | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM04 | Mapping • Chốt từng trường theo ch.15, ghi rõ trường cấm | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM05 | Validation • Kiểm JSON, kiểu, số âm, bắt buộc, enum và giới hạn | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • G N • lô danh mục, tài khoản, đơn nhiều dòng, thu và hoàn. Có JSON hỏng, 25 biến thể lỗi, 5 xung đột | Đ | DL GD | Đạt hợp đồng fixture. Xác minh lại khi thay nguồn hoặc phiên bản |
| DM06 | Chuẩn hóa • Tên, case, Unicode, TZ, tiền và đơn vị theo quy tắc đã duyệt | — | BLOCKED | BLOCKED | Ch.50 • Ch.49 • Ch.48 • N • NFC, VND, đơn vị piece, TZ và ngày lịch có kiểm tra | Q | DL GD | Chờ chính sách chuẩn hóa và xử lý sai khác đơn vị |
| DM07 | Trùng • Cách ly email, slug, ảnh, SKU, số chứng từ và khóa lệnh trùng | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • N G • 6 cặp trùng và 5 ca va chạm, cách ly hai phía | Đ | DL GD | Không gộp dữ liệu |
| DM08 | Map ID • Dành ID bền, duy nhất theo nguồn, kiểm ánh xạ ngược | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM09 | Map tenant • Chỉ một shop vào tenant cô lập, không lấy tenant từ payload | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM10 | Map SKU • Map category, mẫu, variant, size và màu, giữ variant cũ trong snapshot | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM11 | Tài khoản • Map subject khi xác minh. Loại hash, phiên và quyền nền tảng | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • ID C • Guest tách phiên. Ba vai trò có chữ ký gắn subject và tài khoản đích. Đua mã, trùng email, khóa, reset và thu hồi | Đ | DL GD | Chỉ nguồn xác minh synthetic. Không nhập credential và không cấp quyền từ nguồn. Còn đăng nhập liên hệ thống vận hành. |
| DM12 | Đơn • Map dòng, giao, trả, thu và hoàn theo đơn gốc. Đơn lịch sử chỉ đối chiếu | — | IN PROGRESS | IN PROGRESS | C P JC JP • map từng dòng của hai đơn, tracking, thu và hai đợt hoàn. Tám đơn gốc giữ nguyên ID | F | DL GD | Còn liên kết subject đã xác minh vào từng chứng từ và mapping đầy đủ đơn cũ còn UNKNOWN. |
| DM13 | Ảnh • Hash gốc, tập dẫn xuất, quyền, alt, URL cũ và tình trạng tệp thiếu | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | DL GD | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| DM14 | Nhập thử • Nạp theo thứ tự dưới, transaction từng lô, lưu reject có lý do và số đếm | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM15 | Số lượng • Nguồn = nhận + loại theo chính sách + cách ly. Quan hệ 1:n so thêm số phần tử | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM16 | Tiền • Tổng từng đơn và từng kỳ, tách phí, COD đã thu và đã về, hoàn, COGS, SaaS | — | IN PROGRESS | IN PROGRESS | JC JP • mỗi lượt 12 đơn. Tách COD, trả trước, phí vận chuyển, hoàn và SaaS. Không suy ra lợi nhuận | F | DL GD | Giữ các quyết định chương 50. Thiếu số dư có chứng từ, COD thực về, giá vốn, phí và chốt kỳ. |
| DM17 | Kho • Tồn đầu + biến động = tồn cuối. Khả dụng = vật lý − giữ, so từng SKU | — | PASS FIXTURE | PASS FIXTURE | C P JC JP • 34 khóa, 59 biến động mỗi bản sao, số dư cuối và giữ theo SKU | Đ | DL GD | Đối soát một sổ thống nhất mỗi lần. |
| DM18 | Quan hệ • Không orphan hoặc FK sai tenant. So cả tham chiếu trong JSON và ảnh | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • G J I • khác tenant, ảnh và FK, dòng đơn, trùng chứng từ | F | DL GD | Chưa phủ mọi tham chiếu trong JSON và quyền trên kho ảnh nhiều site |
| DM19 | RLS • Thử bằng role ứng dụng với bind và thiếu bind, không cấp bypass | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM20 | Chéo tenant • Cùng ID ngoài ở hai shop không đọc, ghi, tải ảnh hoặc nhận sự kiện chéo | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • I U • trùng ID khác đích, RLS chặn ghi, ảnh riêng kiểm một shop | F | DL GD | Thử nhận event, media riêng và SSE đồng thời hai site |
| DM21 | Lặp • Chạy lại cùng batch rồi ngắt giữa lô. Không tăng dòng, số tiền, tồn hay phát sự kiện trùng | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | DL GD | Giữ phạm vi fixture đã kiểm |
| DM22 | Rollback • Phục hồi bản sao, áp delta hợp lệ, so lại checksum, số dư, phiên và quyền | — | IN PROGRESS | IN PROGRESS | C P JC JP XC XP • chặn epoch, drain giao dịch đang mở, 8 đơn gốc và 4 đơn mới cùng SQLite sau commit, Fashion chạy riêng | F | DL GD | Chưa phục hồi tất cả phiên, giỏ mở, chứng từ trả trước native, hàng đợi, webhook và mọi writer trên cụm vận hành. |
| SEC01 | Định danh site • Đối chiếu host chuẩn, prefix, shop, phiên bản chứng minh và tenant đích. Sai một thành phần thì dừng | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| SEC02 | Credential • Cấp client server riêng mỗi site và môi trường sau duyệt, chỉ scope cần thiết. Bí mật nằm ở kho bí mật, cấu hình chỉ giữ tham chiếu. Xoay có thời hạn giao nhau, audit theo key ID. Thu hồi ngay, hủy phiên máy và kiểm lệnh đang chờ | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • O C • khởi động lại, từ chối khóa cũ, phát lại, sai chữ ký và scope | F | LK VH | Xoay khóa từng site, kiểm key ID và giai đoạn chuyển tiếp |
| SEC03 | Tenant và RLS • Mọi giao dịch tenant bind qua db.ts, dùng role ứng dụng, áp FORCE cho bảng tenant mới. Kiểm các bảng global riêng. Không cấp truy cập DB cho F | — | PASS FIXTURE | PASS FIXTURE | M I • 28 migration, 108 bảng, 91 FORCE RLS. Bốn bảng tenant tạm ở bản sao có FORCE riêng | Đ | LK VH | Giữ phạm vi lab, không cấp DB cho Fashion. |
| SEC04 | RBAC và API • Kiểm lại grant, trạng thái shop, quyền trên ID, giới hạn đọc trường và điều kiện phê duyệt tại service | — | IN PROGRESS | IN PROGRESS | C P ID • sai Origin 403, sai chủ vé 409, quyền và session được kiểm lại trước khi chuyển giỏ | F | LK VH | Kiểm toàn bộ phiên Reviewer, Customer, Staff bị thu hồi giữa lệnh |
| SEC05 | Cookie và session • Giữ host-only, HttpOnly, Secure trên TLS, SameSite phù hợp, giới hạn thời gian, đổi khi nâng quyền. Path chỉ hỗ trợ định tuyến | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • Ch.47 • TLS Next riêng và cookie trong Edge | F | LK VH | Chưa HTTPS đồng bộ cả hai host lab, đổi và thu hồi session |
| SEC06 | CORS và CSRF • Dùng cùng origin, không wildcard có credential. So Origin, anti-CSRF và method cho thao tác ghi. Không chỉ dựa vào header client F | — | IN PROGRESS | IN PROGRESS | C P ID • sai Origin 403, sai chủ vé 409, quyền và session được kiểm lại trước khi chuyển giỏ | F | LK VH | Cần kiểm CSRF đủ tuyến |
| SEC07 | XSS • Mã hóa theo ngữ cảnh, kiểm URL và nội dung HTML/Markdown trong chat, album, marketing. Chính sách tài nguyên phù hợp | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • Ch.47 • S • mô tả chứa thẻ được hiển thị như chữ | F | ND LK | Cần kiểm chat và báo cáo |
| SEC08 | SSRF • Danh sách host đích được phê duyệt, chặn redirect ngoài phạm vi, không nhận URL tùy ý từ giao diện. Local fixture chỉ cho đúng đích nội bộ thử | — | PASS FIXTURE | PASS FIXTURE | Ch.50 • Ch.49 • Ch.48 • Ch.47 • Ch.46 • Kế thừa kết quả và giới hạn chương 41. | Đ | LK VH | Giữ phạm vi fixture đã kiểm |
| SEC09 | Webhook và replay • Ký thân thô, method, path, thời điểm, nonce, site, audience và eventId. Xác thực trước phân tích, từ chối hết hạn và sai chữ ký. Lặp cùng sự kiện hợp lệ chỉ trả biên nhận cũ | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • O C • khởi động lại, từ chối khóa cũ, phát lại, sai chữ ký và scope | F | LK VH | Khởi động lại toàn gateway cùng khóa và kiểm chữ ký theo audience, event ID với tất cả kênh |
| SEC10 | Giới hạn tải • Hạn mức theo site, actor và loại lệnh. Hạn chế kích thước, số stream, thời gian chờ và lượng tác vụ tồn | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • A L • có chặn số luồng và số lượt trong adapter, tải 10 client | F | LK VH | Đo rate limit theo actor, site, SSE và queue |
| SEC11 | Dữ liệu cá nhân • Giảm thiểu trường, che log, tách bản sao, mã hóa truyền và lưu, hạn truy cập. Chưa xác định quyền xử lý thì không nhập | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • A2 • TTL 30 ngày, phiên tách | F | LK VH | Xác minh xóa mọi bản sao hội thoại, nhật ký, bản lưu và kiểm tối thiểu hóa |
| SEC12 | Media • Kiểm byte thật, kích thước sau giải mã, loại tệp, xóa metadata không cần thiết ở bản công khai, kiểm quyền phục vụ theo tenant | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • S U Z N • ảnh riêng, thumbnail, quyền, MIME thật, sai kích thước, mất tệp và checksum | F | ND LK | Thử tải riêng từ site thứ hai, metadata phức tạp, ảnh cũ của chứng từ qua adapter |
| SEC13 | Audit • Mã liên hệ, actor kỹ thuật, người duyệt, phiên bản, loại việc, kết quả và thời gian. Không ghi cookie, body hoặc dữ liệu nhận dạng | — | IN PROGRESS | IN PROGRESS | Ch.50 • Ch.49 • Ch.48 • Ch.47 • V, R, C • receipt, ACK và chứng từ | F | LK VH | Thiếu chuỗi audit chung xuyên portal và worker |
| SEC14 | AI • Giới hạn công cụ, lọc tri thức theo audience và shop. Không đưa dữ liệu tenant khác, nội dung riêng hoặc credential vào prompt | — | IN PROGRESS | PASS FIXTURE | AI C P • hai tenant đồng thời, ba audience, kiểm input và working của Mock, SKU chéo 404, công cụ và thao tác thiếu xác nhận 403, câu lệnh trái quyền chuyển nhân viên | Đ | AI | Chỉ Mock và dữ liệu synthetic. Không kiểm hoặc cho phép truyền ra provider thật. |
| SEC15 | Chuỗi phụ thuộc • Xác minh lại các phát hiện B/13,32–33, rà lockfile và giấy phép trước đóng gói, ghi ngoại lệ có người chịu trách nhiệm | — | BLOCKED | BLOCKED | E • bốn gói dev, kiểm tệp khóa, giấy phép, cache và bốn bản audit lịch sử | E | VH | Chờ advisory hiện hành được phép, thông tin phiên bản vá và xác minh tương thích hoặc ngoại lệ có chủ trách nhiệm. |

<a id="lab51"></a>

### 51.8. Chạy thử

Trong PowerShell tại D:\Atelier-Next, chỉ dùng môi trường diễn tập.

~~~powershell
$env:ATELIER_AI_EGRESS='disabled'
npm.cmd run integration:build -- --rehearse
npm.cmd run integration:start -- --rehearse
~~~

Dùng cửa sổ PowerShell thứ hai để kiểm tra và dừng sau khi thử.

~~~powershell
npm.cmd run integration:health -- --rehearse
npm.cmd run integration:stop -- --rehearse
~~~

1. Tài khoản nằm tại .atelier\integration-lab\m2\.atelier\integration-lab\next\.atelier\bridge\lab-accounts.json. Dùng hồ sơ trình duyệt riêng. Tại http://admin-lab.localhost:3800/admin xem website đã tiếp nhận, nhật ký, nguồn và trạng thái. Không tạo lại site.
2. Tại http://shop-lab.localhost:3800/owner và http://shop-lab.localhost:3800/staff kiểm vai trò. Khi được duyệt nội dung trên bản diễn tập, chờ ACTIVE, tạo nháp và ảnh, kiểm biến thể, đặt giá và tồn tại http://fashion-lab.localhost:3801/app/settings rồi đồng bộ và xem http://fashion-lab.localhost:3801/shop. Trả nội dung và đợi READ_ONLY.
3. Sau khi dừng launcher, chọn một lệnh dưới đây. Cần terminal tương tác. Mỗi lượt tạo một bản sao mới. Chỉ chọn Professional để kiểm đúng gói fixture riêng.

~~~powershell
npm.cmd run integration:demo -- --cluster
npm.cmd run integration:demo -- --cluster --professional
~~~

4. Theo dõi đơn Guest, Staff đăng nhập và đóng gói, xem MyOrders. Ở điểm dừng Owner xem kho và đơn, nhấn Enter để tiếp tục. Kịch bản tự xử lý hai buyer, giao, nhận trả, hoàn và đối soát. Đến AI, xem thẻ và giỏ, chuyển nhân viên và theo dõi phê duyệt. Khi kết thúc kiểm RECONCILED ON COPY. Cửa sổ dừng tương tác cần người dùng kiểm tại T69. Lượt tự động chạy cùng mã không có --show.
5. Khi lỗi, giữ DB và log, kiểm health, dừng đúng launcher rồi khởi động lại cùng lệnh sau khi dừng hẳn. Kiểm epoch, hash, ACK và chứng từ. Giữ khóa nếu sai, không phát lại UNKNOWN, không phục hồi snapshot đè đơn mới. Lỗi AUTHORITY cần phiên Owner mới và duyệt lại trước khôi phục. Bản sao lỗi cần đối soát riêng, lượt mới không sửa bản sao cũ. Không detach, không dùng trial.
6. Chưa mở quản trị giao dịch và AI liên tục. T69 chờ chủ nền tảng trực tiếp trải nghiệm, T70 chờ phản hồi thật. Không phát hành.
