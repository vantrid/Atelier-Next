# Báo cáo hiệu suất

Kịch bản Edge ghi nhận LCP qua PerformanceObserver, CLS từ layout shifts không có recent input, TTFB/load qua Navigation Timing và bytes JavaScript theo Resource Timing. Đo trên bản build production cục bộ, dữ liệu fixture, desktop, không giả lập tốc độ mạng. Kết quả theo phiên ở [performance.json](evidence/performance.json).

| Trang · viewport 1440 × 920 | LCP | CLS | TTFB | Navigation load | JS truyền |
| --- | ---: | ---: | ---: | ---: | ---: |
| Nếp Studio · `/` | 508 ms | 0,0003 | 13 ms | 186 ms | 144.277 byte |
| Mộc Dịu · `/products` | 432 ms | 0 | 8 ms | 148 ms | 144.277 byte |

Đây là phép đo lab cục bộ. INP đại diện cho người dùng thực chưa được đo. Nội dung động, môi trường tải cao và dữ liệu production cần phép đo riêng. Các cải tiến đã dùng gồm lazy loading, thumbnail WebP, tỷ lệ ảnh giữ chỗ, phân trang phía máy chủ và cache giới hạn theo scope. [Đo Web Vitals](https://web.dev/articles/vitals)
