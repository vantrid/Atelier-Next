# Khởi chạy và triển khai

Tại thư mục dự án có Node 24 và npm 11, cài đúng lockfile và chạy local bằng PowerShell.

~~~powershell
Set-Location D:\Atelier-Next
npm.cmd ci
npm.cmd run dev
~~~

Mở quản trị tại http://atelier.localhost:3000/admin. Nếp Studio ở nep.localhost:3000 và Mộc Dịu ở moc.localhost:3000. Muốn diễn tập ba ngành, chạy npm.cmd run pilot. Phiên pilot dùng cổng web 3600 và thư mục DB riêng. Trang Bếp An ở bep.localhost:3600. Tài khoản fixture được tạo trên máy, xem tệp demo-accounts.json trong thư mục dev hoặc pilot tương ứng dưới .atelier, không sao chép credential đi nơi khác.

Để kiểm TLS staging, chạy npm.cmd run build và npm.cmd run staging. Dùng chứng chỉ fixture và trình duyệt cục bộ. npm.cmd run staging:smoke dựng một cụm cô lập và tự đóng khi hoàn tất. Dừng dev hoặc pilot bằng Ctrl+C.

Triển khai production theo hướng dẫn riêng sau khi có máy, domain, chứng chỉ và phê duyệt. Kiểm ZIP bằng checksum, giải nén mới, xác minh manifest trước npm ci. Kiểm backup/rollback và migration trước đổi phiên bản. [Hướng dẫn production](../release/15_PRODUCTION_DEPLOYMENT.md) · [Mã và ZIP](../release/01_SOURCE_CODE_VERIFICATION.md)
