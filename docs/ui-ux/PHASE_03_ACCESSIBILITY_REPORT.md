# Giai đoạn 3 · Accessibility

Dialog dùng HTML `dialog`, tiêu đề gắn qua `aria-labelledby`, nút mở gắn `aria-haspopup` và focus trở về nút mở sau khi đóng. Playwright dùng Enter mở chat, Escape đóng chat và xác nhận focus. Ca mobile chọn gợi ý đưa focus vào ô nhập có nhãn. Bài Edge bật `prefers-reduced-motion` và kiểm animation của dialog tắt. [Kiểm thử Edge](../../tests/e2e/phase3.spec.ts) · [Dialog và focus](../../apps/web/src/components/commerce/ui.tsx)

Transcript có `role=log` và vùng thông báo lịch sự. Nội dung, giờ gửi và tên vai trò được ghi bằng văn bản. Lỗi dùng `role=alert`. Một số trạng thái tải và phục hồi dùng `role=status`. Thẻ sản phẩm có văn bản thay thế ảnh. Các nút chính của chat mobile và menu AI có chiều cao tối thiểu 44 px. [Chat](../../apps/web/src/components/ai-platform/chat.tsx) · [Design System](02_DESIGN_SYSTEM.md)

| Cặp màu CSS đại diện | Tỷ lệ nhỏ nhất |
| --- | ---: |
| `#1c2621` trên các nền khách, AI, nhân viên và hệ thống | 13,83:1 |
| `#5d6b63` trên bốn nền hội thoại | 4,97:1 |
| `#ffffff` trên màu nút mặc định `#25483a` | 10,16:1 |
| Vòng focus `#897330` trên nền trắng | 4,61:1 |

Tỷ lệ tính từ CSS bằng công thức độ chói tương đối. Phạm vi gồm các cặp màu trên và kiểm tra tự động ghi ở đây. Cần rà soát bàn phím toàn bộ màn hình, screen reader và thiết bị thật trước khi kết luận mức tuân thủ WCAG 2.2 AA. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
