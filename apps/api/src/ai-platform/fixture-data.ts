// Curated synthetic catalog shared by the seeder and the Groq data boundary.
export const demoShops = [
  {
    slug: 'nep', name: 'Nếp Studio', industry: 'fashion', logo: 'NẾP STUDIO',
    eyebrow: 'BỘ SƯU TẬP LINEN', headline: 'Mộc mạc trong từng nếp vải',
    description: 'Linen tự nhiên, phom dáng thoải mái và màu sắc dễ phối cho tủ đồ hằng ngày.',
    theme: 'olive', layout: 'split', accent: '#46513b',
    categories: [['ao', 'Áo'], ['quan', 'Quần'], ['phu-kien', 'Phụ kiện']],
    products: [
      ['ao', 'NEP-01', 'Áo linen Nắng', 620000, 18, 'linen-shirt', 'Áo cổ sơ mi phom rộng, vải linen màu yến mạch.', [['Chất liệu','Linen'],['Kích cỡ','S–L']]],
      ['quan', 'NEP-02', 'Quần ống rộng Nâu Ôliu', 790000, 12, 'linen-trousers', 'Quần linen cạp cao, ống suông và có túi hai bên.', [['Chất liệu','Linen'],['Màu','Ôliu']]],
      ['phu-kien', 'NEP-03', 'Túi canvas Mây', 290000, 25, 'canvas-tote', 'Túi vải canvas dày vừa, quai đeo vai, màu kem.', [['Chất liệu','Canvas'],['Màu','Kem']]],
    ],
    draft: ['ao','NEP-NHAP','Áo linen Bờ Cát'],
  },
  {
    slug: 'moc', name: 'Mộc Dịu', industry: 'beauty', logo: 'Mộc Dịu',
    eyebrow: 'CHĂM SÓC DA HẰNG NGÀY', headline: 'Dưỡng da mỗi ngày, nhẹ nhàng',
    description: 'Làm sạch và dưỡng ẩm với ba kết cấu để bạn chọn theo thói quen chăm sóc da.',
    theme: 'clay', layout: 'cover', accent: '#874333',
    categories: [['tinh-chat', 'Tinh chất'], ['duong-am', 'Dưỡng ẩm'], ['lam-sach', 'Làm sạch']],
    products: [
      ['tinh-chat', 'MOC-01', 'Tinh chất Hổ Phách', 420000, 21, 'amber-serum', 'Tinh chất kết cấu lỏng trong chai thủy tinh có ống nhỏ giọt.', [['Dung tích','30 ml'],['Kết cấu','Lỏng']]],
      ['duong-am', 'MOC-02', 'Kem dưỡng Mây Hồng', 360000, 16, 'rose-cream', 'Kem dưỡng ẩm trong hũ nắp vặn, kết cấu kem mềm.', [['Dung tích','50 ml'],['Kết cấu','Kem']]],
      ['lam-sach', 'MOC-03', 'Gel làm sạch Sương', 240000, 30, 'soft-cleanser', 'Gel làm sạch dùng trong bước rửa mặt.', [['Dung tích','100 ml'],['Kết cấu','Gel']]],
    ],
    draft: ['lam-sach','MOC-NHAP','Gel làm sạch Bình Minh'],
  },
] as const;

export const homeware={
  slug:'bep',name:'Bếp An',industry:'homeware',logo:'BẾP AN',
  eyebrow:'DỤNG CỤ BẾP',headline:'Ấm nước cho những buổi sáng chậm',
  description:'Đồ dùng gọn gàng cho căn bếp. Thông số và ảnh ở cửa hàng này dùng cho diễn tập pilot.',
  theme:'ink',layout:'split',accent:'#32465d',
  categories:[['thiet-bi-bep','Thiết bị bếp'],['do-luu-tru','Đồ lưu trữ']],
  products:[['thiet-bi-bep','BEP-01','Ấm Dáng Mộc',520000,20,'kettle','Ấm điện màu kem, tay cầm đen, có đế rời.',
    [['Công suất','1500 W'],['Dung tích','1,2 lít'],['Kích thước','22 × 17 × 22 cm'],['Bảo hành','12 tháng']]]],
  draft:['do-luu-tru','BEP-NHAP','Hộp bếp Mộc'],
} as const;
export const fixtureReturnPolicy='Trong diễn tập, khách gửi yêu cầu đổi trả từ chi tiết đơn. Nhân viên kiểm tra hàng và xác nhận theo điều kiện của cửa hàng.';
export const fixtureDraftDescription='Bản nháp minh họa quy trình duyệt đăng.';
export type FixtureShop=typeof homeware|typeof demoShops[number];
export function fixtureShop(slug:string):FixtureShop|undefined {return [...demoShops,homeware].find(shop=>shop.slug===slug);}

export const fixtureDrafts={
  nep:{description:'Áo vải linen màu kem, phom rộng.',attributes:[['Chất liệu','Linen'],['Màu','Kem']]},
  moc:{description:'Gel làm sạch dùng trong bước rửa mặt, kết cấu gel.',attributes:[['Kết cấu','Gel'],['Dung tích','100 ml']]},
  bep:{description:'Hộp đựng đồ bếp có nắp rời, dùng để sắp xếp vật dụng khô.',attributes:[['Chất liệu','Nhựa'],['Kích thước','18 × 12 × 8 cm']]},
} as const;

// Exact reviewed wording only. The egress path never serializes arbitrary chat or owner text.
export const fixtureQuestions={
  nep:{find:'Tôi muốn áo linen màu kem, tối đa 700.000 đồng.',compare:'So sánh hai lựa chọn áo linen cho tôi.',
    owner:'Tôi nên ưu tiên tồn kho hay đơn hàng hôm nay?'},
  moc:{find:'Tôi muốn tìm gel làm sạch, dưới 300.000 đồng.',compare:'Tôi muốn so sánh hai loại dưỡng ẩm hoặc tinh chất.',
    owner:'Cho tôi xem doanh thu và việc cần ưu tiên hôm nay.'},
  bep:{find:'Tôi muốn tìm ấm điện dưới 600.000 đồng.',compare:'So sánh các dung tích của ấm điện giúp tôi.',
    owner:'Cho tôi biết tồn kho và nội dung đang chờ phê duyệt.'},
} as const;
export const commonFixtureQuestions={
  followup:'Mẫu vừa xem còn hàng không?',clarify:'Tôi đang tìm một món phù hợp.',checkout:'Tôi muốn xem lại giỏ trước khi thanh toán.',
  policy:'Cửa hàng có chính sách đổi trả như thế nào?',order:'Đơn hàng của tôi đã giao tới đâu?',
} as const;
