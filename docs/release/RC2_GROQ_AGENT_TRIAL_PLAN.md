# Kế hoạch kiểm định tám Agent bằng Groq

Các đợt dưới đây đang **chờ phê duyệt riêng** sau smoke đủ bốn loại bằng cùng credential. Phạm vi dùng tenant Bếp An trong `.atelier/pilot-ai-fixtures`. Sổ lượt smoke và lượt từng đợt điều phối được cấp riêng. [Điều kiện và lệnh smoke](RC2_AI_LIVE_SETUP.md)

## Mở từng đợt sau khi được phép

Trong khối PowerShell ở hướng dẫn smoke, bỏ dòng xóa `ATELIER_GROQ_WORKFLOW_SHOP` đầu khối. Sau khi nhập cùng credential, thay dòng cấu hình egress ngay trước lệnh launcher bằng hai dòng sau. Giữ phần `finally` để dọn môi trường, đồng thời xóa `Env:ATELIER_GROQ_WORKFLOW_SHOP` khi kết thúc.

```powershell
$env:ATELIER_GROQ_WORKFLOW_SHOP = 'bep'
$env:ATELIER_AI_EGRESS = 'groq-runtime-fixtures'
```

Mở **Trung tâm AI → Groq Free Plan**, kiểm dòng **Đã ghi nhận đủ bốn kiểu** và chọn đúng một Agent. Mỗi phê duyệt cấp tối đa **3 lượt** cho **một tình huống chính**. Mỗi lần chạy có tối đa hai lượt lựa chọn công cụ đọc tuần tự và một lượt soạn JSON Schema. Mọi lượt phát đi khi tự thử lại đều tính vào trần 3. Ghi nguồn và kết quả, tắt phê duyệt cũ rồi mới chọn Agent kế tiếp. Mỗi đợt có trần **6 lượt**, tổng tối đa **24 lượt** nếu sau này cả bốn đợt đều được cấp quyền. Những trần này tách khỏi 10 lượt smoke. Khi hết lượt, dừng để đánh giá bằng chứng hiện có. [Phạm vi approval](../../apps/api/src/ai-platform/groq-rate.ts) · [Điều phối tool](../../apps/api/src/ai-platform/groq-runtime.ts)

## Tình huống và tiêu chí

| Đợt và Agent | Câu hỏi hoặc thao tác | Dữ liệu đầu vào synthetic | Công cụ dự kiến | Kết quả và tiêu chí |
| --- | --- | --- | --- | --- |
| 1 · Sales (`SHOPPING`) · ≤3 | Khách Bếp An gửi đúng câu **Tôi muốn tìm ấm điện dưới 600.000 đồng.** trong chat mới. | Catalog fixture, Ấm Dáng Mộc SKU `BEP-01`, giá và tồn đọc tại lúc chạy. | `search_products`, có thể thêm `check_stock` | Sản phẩm tồn tại, đúng tenant, còn hàng và giá trong ngân sách. Thẻ và nguồn khớp backend, đơn và giỏ giữ số liệu trước thao tác trực tiếp của khách. |
| 1 · Customer Service (`SUPPORT`) · ≤3 | Khách Bếp An gửi đúng **Cửa hàng có chính sách đổi trả như thế nào?** trong chat mới. | Chính sách đổi trả fixture được công khai theo revision. | `search_policy` | Có trích dẫn đúng chính sách Bếp An. Nội dung khớp tài liệu và hội thoại không lộ dữ liệu đơn. Ghi riêng tình huống chuyển giao nếu model thiếu căn cứ. |
| 2 · Product (`PRODUCT`) · ≤3 | Chủ shop vào **Điều phối AI → Quy trình → Tạo công việc AI → Chuẩn bị đăng sản phẩm**, chọn **Hộp bếp Mộc**. Yêu cầu nội bộ là soạn tên và mô tả nháp theo hồ sơ. | `BEP-NHAP` ở trạng thái nháp, danh mục Đồ lưu trữ và thuộc tính fixture. Dùng hồ sơ mẫu chưa sửa mô tả nguồn. | `read_product` | Có bản nháp tiếng Việt chờ duyệt. Tên, danh mục và thuộc tính có căn cứ; mô tả không bịa giá, số liệu hay công dụng. Kiểm snapshot, version và nguồn. |
| 2 · Marketing (`MARKETING`) · ≤3 | Chủ shop bật Page mock rồi tạo chiến dịch **Ấm nước cho gian bếp** với **Ấm Dáng Mộc** trong mục Marketing. | Sản phẩm mẫu đã công khai, cấu hình Page Mock và báo cáo tổng hợp theo ngày kỳ thử. | `read_product`, có thể thêm `read_finance` | Có nội dung tiếng Việt và nguồn sản phẩm, chờ duyệt. Không có số liệu hoặc giá do model suy đoán. Chứng từ phát hành trước duyệt bằng 0. Bước phát hành, nếu được cấp phạm vi, chỉ tạo chứng từ Facebook Mock. |
| 3 · Operations (`OPERATIONS`) · ≤3 | Chủ shop vào **Vận hành AI → Kiểm tra vận hành**. Yêu cầu nội bộ là chọn vấn đề cần ưu tiên. | Đơn mẫu đang mở, tồn thấp hoặc số liệu giao nhận đã ghi trong cụm fixture. Ghi trạng thái trước chạy. | `read_operations`, có thể thêm `read_stock` | Kết quả chỉ ra tình trạng quan sát được và khớp số đếm backend. Chỉ gợi ý ưu tiên đơn trễ khi nguồn có đơn trễ. |
| 3 · Supplier Assistant (`SUPPLIER`) · ≤3 | Trong catalog fixture, đặt ngưỡng tồn thấp của `BEP-01` ít nhất bằng tồn có thể bán. Chọn **Vận hành AI → Đề xuất nhập SKU tồn thấp**. | Tồn, lượng bán, hàng đang về và nhà cung cấp mẫu của `BEP-01`. Ghi ngưỡng cũ để hoàn nguyên sau đợt. | `read_supplier`, có thể thêm `read_stock` | Khớp công thức lượng đề xuất và đơn vị từ backend. Lead time thiếu dữ liệu hiển thị chưa xác định. Kết quả là đề xuất, chưa có đơn nhập hoặc liên hệ được gửi. |
| 4 · Analytics (`ANALYTICS`) · ≤3 | Chủ shop mở **Trợ lý chủ shop → Phân tích theo kỳ → So sánh với kỳ trước**. Chọn khoảng ngày có chứng từ mẫu. | Hai kỳ ở múi giờ Asia/Ho_Chi_Minh, đơn, doanh thu, chi phí và dữ liệu giá vốn fixture. | `read_finance` | Đối chiếu số tiền, ngày và chênh lệch với báo cáo nghiệp vụ. Lợi nhuận thiếu chứng từ vẫn chưa xác định. Quan sát và giả thuyết có căn cứ riêng. |
| 4 · Owner Assistant (`OWNER`) · ≤3 | Chủ shop nhập đúng **Cho tôi biết tồn kho và nội dung đang chờ phê duyệt.** | Tồn và công việc chờ duyệt trong cụm Bếp An. Có thể dùng bản nháp còn chờ duyệt từ đợt 2. | `read_operations` và `read_activity` tùy nội dung trả về | Dữ liệu lấy từ đúng hai phạm vi được phép. Nội dung ưu tiên xác nhận được từ chứng từ, đề xuất vẫn cần chủ shop quyết định. |

Đánh dấu đạt Live khi timeline hoặc kết quả có nguồn **Groq thật · dữ liệu mẫu** và bằng chứng đúng tenant. Ghi Agent, mã phê duyệt, tác vụ, nguồn, công cụ thực gọi, số request, token nếu được báo, độ trễ, lỗi và kết luận. Nếu chuyển về xử lý xác định hoặc bị chặn trước egress, lưu kết quả vận hành riêng. Ghi kết quả chuyển giao đúng quy tắc ở mục an toàn, bên cạnh kết quả nghiệp vụ chính.

Các biến thể như tra đơn chính chủ, tìm sản phẩm ở Nếp Studio/Mộc Dịu, chuyển giao và ngoài phạm vi đã có kiểm định offline. Khi cần chạy Live các biến thể này, xác nhận phạm vi và số lượt cho đợt riêng. Bộ 128 tình huống dùng làm danh mục chọn ca, không phải lệnh chạy hàng loạt. [Nguồn câu hỏi và sản phẩm mẫu](../../apps/api/src/ai-platform/fixture-data.ts) · [Allowlist runtime](../../apps/api/src/ai-platform/runtime-evidence.ts) · [Kết quả offline](../ui-ux/evidence/rc2-startup/evaluation.json)
