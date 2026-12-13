# Phiếu chọn 18 nhóm quyết định cho ATELIER

Chưa có lựa chọn nào trong bảng được duyệt. Có thể trả lời từng phần, ví dụ `01A, 02B, 03A, 04C (tự giao), 07 chờ kế toán`. Cột A là đề xuất để thảo luận cho pilot. Với phương án khác, ghi mã nhóm và giá trị mong muốn. Các con số trong bảng là phương án thử. Lựa chọn ở đây chưa cấp quyền gọi API, mua hạ tầng, xử lý dữ liệu thật hay phát hành.

Giữ nguyên Groq Free Plan, `openai/gpt-oss-20b`, 0 VNĐ/tháng, không chuyển sang dịch vụ trả phí. Facebook Mock, hội thoại 30 ngày, thao tác quan trọng phải duyệt. Mỗi shop có website, tên miền và thương hiệu riêng.

| Mã và nhóm | A | B | Cần chốt thêm trước khi áp dụng |
| --- | --- | --- | --- |
| 01 Giá vốn | Bình quân gia quyền sau mỗi lần nhận | FIFO sau khi bổ sung sổ lô | Kế toán xác nhận tồn, giá đầu kỳ, ngày khóa số liệu |
| 02 Chi phí | Phân bổ theo số lượng đạt, ghi hao hụt riêng | Phân bổ theo giá trị hàng đạt | Người đóng kỳ, quyền mở lại, xử lý hàng lỗi |
| 03 Quyền tài chính | Người lập và người duyệt riêng cho mọi khoản hoàn | Duyệt một người dưới ngưỡng, hai người từ ngưỡng | Ngưỡng VND, thời hạn, người thay thế và ngoại lệ |
| 04 Giao nhận | Một đơn vị giao thủ công trong pilot | GHN sau nghiệm thu Sandbox | Địa chỉ lấy và trả, SLA, bên chịu phí, ngày chuyển COD |
| 05 Đổi trả | Theo danh mục, lưu điều kiện khi mua | Một chính sách chung mỗi shop | Số ngày, ngoại lệ, ai trả phí và cách phân loại khi nhận |
| 06 Hoàn tiền | Qua kênh gốc, COD theo chứng từ đã xác minh | Kênh thay thế sau phê duyệt ngoại lệ | Thời hạn và chứng từ chứng minh cả thành công lẫn chưa thực hiện |
| 07 Giá thuê bao | Pilot miễn phí, chưa thu tiền | Gói cố định theo tháng sau duyệt giá | Số tiền, tiền tệ, ngày hiệu lực, thuế, chuyển gói |
| 08 Phí AI | Bao gồm trong gói, không phụ thu | Tách dòng AI 0 VNĐ để minh bạch | Thông báo hết lượt, chuyển nhân viên, không tự nâng gói |
| 09 Quota | Trần cứng mỗi shop, giữ phần dự phòng tổ chức | Chia theo tỷ lệ gói với trần tổ chức | RPM/RPD/TPM/TPD thực tế, quota từng gói và cảnh báo |
| 10 Gia hạn | Chủ shop xác nhận từng kỳ | Lên lịch gia hạn sau đồng ý riêng | Mốc giờ, làm tròn, đổi gói giữa kỳ, không tự trừ tiền khi chưa duyệt |
| 11 Ân hạn | 7 ngày rồi ngừng nhận đơn mới | 14 ngày rồi ngừng nhận đơn mới | Lịch nhắc, xử lý đơn mở, hạn xuất dữ liệu |
| 12 Điều khoản | Pilot giới hạn có hỗ trợ giờ hành chính | Hợp đồng dịch vụ kèm SLA | Chủ thể hợp đồng, hỗ trợ, hoàn phí, chấm dứt, pháp chế duyệt |
| 13 Dữ liệu | Chỉ synthetic cho AI trong pilot | Cho phép thêm trường đã giảm định danh sau rà soát | Cơ sở xử lý, vùng, Data Controls, quyền người dùng, lưu từng loại dữ liệu |
| 14 Thuế và hóa đơn | Kế toán lập và đối chiếu thủ công qua hệ thống được duyệt | Kết nối nhà cung cấp hóa đơn sau nghiệm thu | Chủ thể xuất hóa đơn, thuế suất, thời điểm lập và điều chỉnh do kế toán duyệt |
| 15 Hạ tầng | Máy thử một shop với backup tách biệt | App và PostgreSQL quản lý riêng | Trần VNĐ/tháng, vùng, nhà cung cấp, giám sát và chủ tài khoản |
| 16 Tên miền | Nền tảng vận hành DNS theo ủy quyền | Shop giữ DNS và xác minh tên miền | Host nền tảng và shop, người giữ quyền DNS và gia hạn TLS |
| 17 Phục hồi | Mất tối đa 24 giờ dữ liệu, phục hồi trong 4 giờ | Mất tối đa 15 phút, phục hồi trong 1 giờ | Mục tiêu cần đo, người giữ khóa dự phòng, PITR, offsite, lịch diễn tập |
| 18 Pilot | Một shop, 7 ngày dữ liệu tổng hợp trước | Một shop, 14 ngày dữ liệu tổng hợp trước | Shop, bốn vai trò UAT, người trực và duyệt mở, ngưỡng dừng, cách rút lui |

Ghi người quyết định, ngày, phạm vi, giá trị cụ thể và dẫn chứng đã che dữ liệu nhạy cảm khi chốt. Chỉ cập nhật C2-01 trong [checklist](../completion/MASTER_CHECKLIST.csv) khi có đủ phê duyệt phù hợp. [Quy tắc đang triển khai](../completion/07_BUSINESS_RULES_REVIEW.md)
