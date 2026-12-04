# Giám sát nền tảng

Dashboard đọc trạng thái API và DB từ truy vấn hiện tại, schema và nhịp worker đã quan sát. Registry hiển thị TXT, hiệu lực và chứng chỉ staging từ cấu hình server. Backup có bản ghi sau khi công cụ ghi snapshot. Số shop, thuê bao, usage, công nợ, media và lỗi đọc từ dữ liệu nghiệp vụ. Chưa có quan sát thì hiển thị trạng thái chưa kiểm tra.

AI Center tiếp tục quản lý kỹ thuật Groq, backlog, model và lỗi. Lịch sử sự cố dùng nhật ký và ticket, mức cảnh báo production chưa cấu hình. [Monitoring](../../apps/web/src/components/saas/monitor.tsx) · [API điều phối](../../apps/api/src/saas/controller.ts)
