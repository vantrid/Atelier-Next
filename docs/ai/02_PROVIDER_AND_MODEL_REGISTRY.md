# Danh mục provider và model

Quản trị nền tảng cấu hình provider, model ID, giới hạn context và đầu ra, giá micro USD trên triệu token, tốc độ, trạng thái và tuyến theo nhóm nhiệm vụ. Model mock được seed để hệ thống chạy khi chưa có credential. OpenAI có driver và endpoint cố định ở adapter. Danh mục không đưa model trả phí vào mặc định.

Các thay đổi dùng version lạc quan. Bảng giá tăng revision khi thay giá. Secret reference chỉ chấp nhận tên biến môi trường theo tiền tố quy định. API trả trạng thái có hoặc thiếu credential. Nhà cung cấp có thể được tắt độc lập với model và quyền của shop.

Bộ đếm theo phút cùng trạng thái circuit breaker lưu trong PostgreSQL. Sau ba lần lỗi liên tiếp, circuit mở một phút. Kết quả thành công đóng circuit. Lệnh kiểm tra trong UI chạy mock. Live có thể dùng trên tổng hợp REPORT sau khi đủ điều kiện ở backend. [Registry](../../apps/api/src/ai-platform/registry.ts) · [Gateway](01_AI_GATEWAY.md)
