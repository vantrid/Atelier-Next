# Bộ tình huống đánh giá

Có 128 tình huống tiếng Việt, tám tình huống cho mỗi cặp Agent và tenant Nếp Studio hoặc Mộc Dịu. Mỗi dòng có đầu vào, điều kiện fixture, dịch vụ nguồn, kết quả mong đợi, phương pháp và tiêu chí đạt. Các nhóm có ca dữ liệu thiếu, quyền, replay và shop khác. [Tệp dữ liệu](../../tests/fixtures/phase4-agent-evaluation.vi.json)

Kiểm tra tự động đọc dữ liệu và đối chiếu 14 ý định với bộ phân loại. Các group proof trỏ đến kịch bản nghiệp vụ hoặc transport liên quan. Tình huống cần model thật vẫn chờ phạm vi Live có phê duyệt. [Kiểm tra](../../tests/core/phase4-evaluation.test.mjs) · [Kết quả](15_AI_EVALUATION_REPORT.md)
