# Giai đoạn 4 · Accessibility

Playwright bật reduced motion, dùng Enter mở dialog Groq, Escape đóng và kiểm focus về nút mở. Form có tên trường hiển thị. Nút điều hướng tháng có accessible name. Lịch dùng aria-pressed cho ngày chọn và nhãn có số chiến dịch. Chat phân vai bằng văn bản, logs có aria-live; phản hồi lỗi được thông báo theo role.

Các token màu nền, chữ và focus giữ từ Design System. Các cặp dưới đây được tính bằng độ chói sRGB của giá trị CSS.

| Cặp kiểm | Tỷ lệ |
| --- | ---: |
| Chữ lịch trên nền trắng | 15,57:1 |
| Chữ lịch ở ngày được chọn | 13,55:1 |
| Chú thích trên nền trắng | 5,60:1 |
| Vòng focus trên nền trắng | 4,61:1 |
| Nhãn nút màu thương hiệu mặc định | 10,16:1 |

Phạm vi kiểm là các cặp màu và thao tác ở trên. Screen reader thủ công và xác nhận đầy đủ WCAG 2.2 AA còn chờ. [Design System](02_DESIGN_SYSTEM.md) · [Kiểm thử](../../tests/e2e/phase4.spec.ts) · [WCAG](https://www.w3.org/TR/WCAG22/)
