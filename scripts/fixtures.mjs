import { Client } from 'pg';
import {randomUUID} from 'node:crypto';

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
];

const homeware={
  slug:'bep',name:'Bếp An',industry:'homeware',logo:'BẾP AN',
  eyebrow:'DỤNG CỤ BẾP',headline:'Ấm nước cho những buổi sáng chậm',
  description:'Đồ dùng gọn gàng cho căn bếp. Thông số và ảnh ở cửa hàng này dùng cho diễn tập pilot.',
  theme:'ink',layout:'split',accent:'#32465d',
  categories:[['thiet-bi-bep','Thiết bị bếp'],['do-luu-tru','Đồ lưu trữ']],
  products:[['thiet-bi-bep','BEP-01','Ấm Dáng Mộc',520000,20,'kettle','Ấm điện màu kem, tay cầm đen, có đế rời.',
    [['Công suất','1500 W'],['Dung tích','1,2 lít'],['Kích thước','22 × 17 × 22 cm'],['Bảo hành','12 tháng']]]],
  draft:['do-luu-tru','BEP-NHAP','Hộp bếp Mộc'],
};

async function seedPilotRecords(db,shop,tenantId) {
  const {saveAddress,updateCart,createQuote,checkout}=await import('../apps/api/dist/commerce/checkout.js');
  const {saveDocument,changeDocument}=await import('../apps/api/dist/ai-platform/knowledge.js');
  const {startSubscription}=await import('../apps/api/dist/saas/service.js');
  const {rows:users}=await db.query('SELECT id,role,name,email,grants FROM shop_users WHERE tenant_id=$1',[tenantId]);
  const owner=users.find(row=>row.role==='OWNER');
  const buyer=users.find(row=>row.role==='CUSTOMER');
  const variant=(await db.query('SELECT id,price,sku FROM variants WHERE tenant_id=$1 AND sku=$2',[tenantId,shop.products[0][1]])).rows[0];
  const vendor=(await db.query('INSERT INTO suppliers(tenant_id,name,contact,note) VALUES($1,$2,$3,$4) RETURNING id',
    [tenantId,'Kho mẫu '+shop.name,'Đầu mối diễn tập','Nguồn hàng tổng hợp'])).rows[0];
  await db.query('INSERT INTO supplier_items(tenant_id,supplier_id,variant_id,vendor_sku,unit_cost) VALUES($1,$2,$3,$4,$5)',
    [tenantId,vendor.id,variant.id,variant.sku+'-NCC',Math.floor(variant.price/2)]);
  const trace=randomUUID();
  const doc=await saveDocument(db,owner,{title:'Chính sách đổi trả '+shop.name,kind:'POLICY',audience:'PUBLIC',format:'TEXT',
    content:'Trong diễn tập, khách gửi yêu cầu đổi trả từ chi tiết đơn. Nhân viên kiểm tra hàng và xác nhận theo điều kiện của cửa hàng.'},undefined,trace);
  await changeDocument(db,owner,doc.id,{action:'PUBLISH',version:doc.revision},trace);
  const plan=(await db.query('SELECT v.id FROM saas_plan_versions v JOIN saas_plans p ON p.id=v.plan_id WHERE p.code=$1 ORDER BY v.version DESC LIMIT 1',
    [shop.industry==='homeware'?'professional':'business'])).rows[0];
  await startSubscription(db,plan.id,randomUUID(),0);
  const address=await saveAddress(db,buyer.id,{recipient:'Khách diễn tập',phone:'0900000000',
    street:'12 Đường Mẫu',ward:'Phường Mẫu',city:'TP. Hồ Chí Minh'});
  await updateCart(db,buyer.id,{variantId:variant.id,quantity:1,mode:'set'});
  const quote=await createQuote(db,buyer.id,{addressId:address.id,payment:'COD',delivery:'MANUAL'});
  await checkout(db,buyer.id,{quoteId:quote.id,key:randomUUID()});
}

export async function seed(connectionString, accounts, { platform = 'atelier.localhost', port = 3000, includeHomeware=false, pilot=false } = {}) {
  const { hashPassword } = await import('../apps/api/dist/auth.js');
  const hashes = new Map();
  await Promise.all(Object.values(accounts).map(async account => hashes.set(account.email, await hashPassword(account.password))));
  const db = new Client({ connectionString });
  await db.connect();
  try {
    await db.query('BEGIN');
    await db.query('SELECT pg_advisory_xact_lock(320417202)');
    const phase2 = !!(await db.query("SELECT to_regclass('public.commerce_settings') AS table_name")).rows[0].table_name;
    await db.query(
      'INSERT INTO platform_users(name,email,password_hash) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING',
      ['Quản trị Atelier', accounts.admin.email, hashes.get(accounts.admin.email)]);
    for (const shop of includeHomeware?[...demoShops,homeware]:demoShops) {
      const existing = await db.query('SELECT id FROM shops WHERE slug=$1', [shop.slug]);
      if (existing.rowCount) continue;
      const created = await db.query('INSERT INTO shops(slug,name,industry,ai_limit) VALUES ($1,$2,$3,25000) RETURNING id',
        [shop.slug, shop.name, shop.industry]);
      const tenantId = created.rows[0].id;
      await db.query("INSERT INTO domains(host,tenant_id,verification) VALUES ($1,$2,'LOCAL')", [shop.slug + '.localhost', tenantId]);
      await db.query("SELECT set_config('atelier.tenant_id',$1,true)", [tenantId]);
      if(phase2) {
        await db.query('INSERT INTO commerce_settings(tenant_id) VALUES($1)',[tenantId]);
        await db.query('INSERT INTO shop_themes(tenant_id) VALUES($1)',[tenantId]);
        const attributes=shop.industry==='homeware'
          ? [['cong-suat','Công suất',['1500 W']],['dung-tich','Dung tích',['1,2 lít','1,7 lít']],
            ['kich-thuoc','Kích thước',[]],['bao-hanh','Bảo hành',['12 tháng']]]
          : shop.industry==='fashion'
          ? [['size','Kích cỡ',['S','M','L']],['mau','Màu',['Kem','Ôliu']],['chat-lieu','Chất liệu',['Linen','Canvas']]]
          : [['dung-tich','Dung tích',['30 ml','50 ml','100 ml']],['ket-cau','Kết cấu',['Lỏng','Kem','Gel']],['loai-da','Loại da',[]],['thanh-phan','Thành phần',[]]];
        for(const [key,label,choices] of attributes) await db.query(
          'INSERT INTO attribute_definitions(tenant_id,key,label,choices) VALUES($1,$2,$3,$4)',[tenantId,key,label,choices]);
      }
      for (const key of ['hero', ...shop.products.map(row => row[5])]) {
        await db.query('INSERT INTO tenant_assets(tenant_id,key,fixture_file) VALUES ($1,$2,$3)', [tenantId, key, shop.slug + '-' + key + '.webp']);
      }
      await db.query(
        `INSERT INTO brands(tenant_id,name,logo,eyebrow,headline,description,theme,layout,accent,hero_asset)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'hero')`,
        [tenantId, shop.name, shop.logo, shop.eyebrow, shop.headline, shop.description, shop.theme, shop.layout, shop.accent]);
      for (const role of ['OWNER','STAFF','CUSTOMER']) {
        const account = accounts[shop.slug + role.toLowerCase()];
        const name = { OWNER: 'Chủ shop', STAFF: 'Nhân viên', CUSTOMER: 'Khách hàng' }[role];
        const grants = role === 'STAFF' ? ['AI_RUN','AI_VIEW','CATALOG_EDIT','APPROVE','HANDOFF'] : [];
        if (phase2 && role==='STAFF') grants.push('ORDERS','SHIPPING','INVENTORY','PURCHASE','RETURNS');
        await db.query('INSERT INTO shop_users(tenant_id,role,name,email,password_hash,grants) VALUES ($1,$2,$3,$4,$5,$6)',
          [tenantId, role, name + ' ' + shop.name, account.email, hashes.get(account.email), grants]);
        if(phase2 && role==='OWNER') await db.query('UPDATE shops SET owner_name=$2 WHERE id=$1',[tenantId,name + ' ' + shop.name]);
      }
      const categories = new Map();
      for (const [slug, name] of shop.categories) {
        const { rows } = await db.query('INSERT INTO categories(tenant_id,slug,name) VALUES ($1,$2,$3) RETURNING id',
          [tenantId, slug, name]);
        categories.set(slug, rows[0].id);
      }
      for (const [category, sku, name, price, stock, key, description, attributes] of shop.products) {
        await db.query(
          `INSERT INTO products(tenant_id,category_id,asset_key,sku,name,description,price,stock,status,attributes)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PUBLISHED',$9)`,
          [tenantId, categories.get(category), key, sku, name, description, price, stock,
            JSON.stringify(attributes.map(([label,value]) => ({label,value})))]);
      }
      if(phase2) {
        const target=shop.products[0][1];
        const options=shop.industry==='fashion'?{size:'M'}:{'dung-tich':shop.industry==='homeware'?'1,2 lít':'30 ml'};
        const alternate=shop.industry==='fashion'?{size:'L'}:{'dung-tich':shop.industry==='homeware'?'1,7 lít':'50 ml'};
        await db.query('UPDATE variants SET options=$1 WHERE tenant_id=$2 AND sku=$3',[JSON.stringify(options),tenantId,target]);
        await db.query(`INSERT INTO variants(tenant_id,product_id,sku,price,asset_key,options)
          SELECT tenant_id,id,sku||'-B',price+20000,asset_key,$3 FROM products WHERE tenant_id=$1 AND sku=$2`,
          [tenantId,target,JSON.stringify(alternate)]);
      }
      const [category, sku, name] = shop.draft;
      await db.query('INSERT INTO products(tenant_id,category_id,sku,name,description,price,stock) VALUES ($1,$2,$3,$4,$5,280000,5)',
        [tenantId, categories.get(category), sku, name, 'Bản nháp minh họa quy trình duyệt đăng.']);
      if(pilot||shop.slug==='bep') await seedPilotRecords(db,shop,tenantId);
    }
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    await db.end();
  }
  return { platform, port };
}
