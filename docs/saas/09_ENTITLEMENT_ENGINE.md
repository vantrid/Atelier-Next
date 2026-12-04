# Quyền sử dụng theo gói

Entitlement giao với quyền actor và tenant. Cổng API hạn chế staff, upload, tên miền, cấu hình tích hợp, báo cáo và Marketing. Tạo hoặc kích hoạt nhân viên và upload khóa theo tenant trước khi tính giới hạn. Worker xét quyền nhóm Agent ở mỗi lần thực thi và trước khi phát hành. Hạn mức AI hiệu lực là giá trị nhỏ nhất giữa quota đã cấp và gói, bên dưới vẫn giữ quota ngày, tháng và organization.

Workshop AI có thể báo lỗi hoặc chuyển người xử lý sau khi thu hồi quyền. Quyền đọc đơn, đối soát và xử lý ngoại lệ hiện có được giữ khi dịch vụ hạn chế. Tenant chưa được cấp gói tiếp tục theo cấu hình lịch sử. [Entitlement](../../apps/api/src/saas/service.ts) · [Workflow](../../apps/api/src/ai-platform/runs.ts)
