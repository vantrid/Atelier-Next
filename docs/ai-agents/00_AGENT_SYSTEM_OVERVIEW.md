# Hệ thống Agent Giai đoạn 4

Tám nhóm dùng chung registry, workflow, dữ liệu RLS, hàng đợi PostgreSQL và Approval Center. Bán hàng và chăm sóc khách xử lý hội thoại. Phiếu nhận, tồn và đơn hàng kích hoạt công việc nền. Chủ shop có khu vực sản phẩm, Marketing, vận hành và trợ lý tổng hợp. [Luồng tám Agent](../diagrams/12_PHASE_04_AGENTS.md)

Quản trị nền tảng ghi nhận trạng thái Groq Free Plan và số liệu kỹ thuật. Ngân sách được khóa ở 0 VNĐ. Groq chỉ có đường kiểm tra fixture khi thỏa các điều kiện phê duyệt. Luồng shop cục bộ trả dữ liệu của backend và sử dụng mock ở bước sinh kết quả đã kiểm. [Kiến trúc](../09_SYSTEM_ARCHITECTURE.md) · [Hướng dẫn Live](16_LIVE_PROVIDER_SETUP.md)
