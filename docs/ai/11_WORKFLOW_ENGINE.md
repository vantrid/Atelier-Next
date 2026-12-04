# Workflow bền vững

Workflow cố định theo mẫu code. Các bước có thể thu thập, gọi công cụ, tạo kết quả, dừng chờ duyệt, chờ người xử lý, thông báo và kết thúc. Tác vụ có next step, checkpoint, mã lỗi, timeout, trạng thái, correlation ID và timeline. Delay ngắn dùng available_at trong retry.

Claim dùng advisory lock theo tenant, FOR UPDATE SKIP LOCKED, lease 24 giây và trần đồng thời theo shop. Tác vụ mất lease được lấy lại. Ba lần thử mỗi bước, backoff theo lũy thừa và deadline ba phút cho xử lý thông thường. Phê duyệt có TTL 24 giờ. Heartbeat giới hạn vào bước provider để worker giải phóng kết nối DB trong khi đợi.

Ghi nội bộ và cập nhật trạng thái dùng cùng transaction. Event và chứng từ mock có khóa duy nhất. Kết quả provider chưa xác định dùng sổ quota bảo thủ. Workflow vận hành theo khả năng lease/replay có rào chắn. [Mã vòng đời](../../apps/api/src/ai-platform/runs.ts)
