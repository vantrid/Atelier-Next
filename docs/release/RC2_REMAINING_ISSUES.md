# Điều kiện còn mở của RC.2

| Mức | Điều kiện | Trạng thái |
| --- | --- | --- |
| P1 | Smoke Groq bằng tài khoản Free Plan và credential cục bộ. Cần giới hạn tổ chức thật, Data Controls, vùng, số lượt và cửa sổ có phép. | BLOCKED |
| P1 | Chất lượng tiếng Việt, hiểu ngữ cảnh, nhận định tài chính và nội dung thật của mỗi Agent. Phê duyệt bốn đợt đánh giá fixture sau smoke. | BLOCKED |
| P1 | Dữ liệu khách hàng thật. Cần chính sách phân loại, mục đích, thời hạn, căn cứ xử lý và đánh giá truyền dữ liệu. Hiện chỉ cho luồng synthetic có phạm vi. | BLOCKED |
| P2 | Tình huống cũ chưa có lớp đánh giá nghiệp vụ riêng và tình huống cần model thật. Danh sách theo ID ở báo cáo. | NOT TESTED |
| P0/P1 | Domain, hạ tầng, merchant, Sandbox, biểu giá, đối soát, điều khoản, UAT và pilot. | BLOCKED |

Giới hạn bản RC.2 gồm hai lượt công cụ đọc cho mỗi lần điều phối, danh sách câu mẫu đóng và nội dung bản nháp cần người kiểm duyệt. Người dùng xác nhận checkout. Workflow lịch và sự kiện hiện dùng các quyền nghiệp vụ sẵn có. [Thiết lập thử Groq](RC2_AI_LIVE_SETUP.md) · [Ma trận phát hành](20_RELEASE_READINESS.md)
