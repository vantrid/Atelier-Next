import { readFile,mkdir,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { test,expect,type Page,type TestInfo } from '@playwright/test';
import { browserStatus } from './loopback';

const port=process.env.ATELIER_E2E_WEB_PORT??'4081';
const web=(shop:string,path='/')=>'http://'+shop+'.localhost:'+port+path;
const shots='docs/ui-ux/screenshots';
const evidence='docs/ui-ux/evidence';
const record=process.env.ATELIER_RECORD_QA==='1';
const widths=[360,390,768,1024,1280,1440,1920];
test.use({actionTimeout:15000});
const runtimeErrors=new WeakMap<Page,string[]>();
test.beforeEach(({page})=>{
  const errors:string[]=[];
  runtimeErrors.set(page,errors);
  page.on('pageerror',error=>errors.push(error.name));
});
test.afterEach(({page})=>expect(runtimeErrors.get(page)).toEqual([]));
const area=(p:Page,label:string)=>p.getByRole('navigation',{name:'Điều hướng quản lý'}).getByRole('button',{name:label,exact:true});
let accounts:Record<string,{email:string;password:string}>;
test.beforeAll(async()=>{
  accounts=JSON.parse(await readFile(join('.atelier','test-e2e-'+port,'demo-accounts.json'),'utf8'));
  if(record) {await mkdir(shots,{recursive:true});await mkdir(evidence,{recursive:true});}
});
async function login(page:Page,shop:string,role:string,to:string) {
  const credential=accounts[shop==='atelier'?'admin':shop+role];
  await page.goto(web(shop,'/login'));
  await page.getByLabel('Email',{exact:true}).fill(credential.email);
  await page.getByLabel('Mật khẩu',{exact:true}).fill(credential.password);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(page).toHaveURL(web(shop,to));
}
async function image(page:Page,name:string,info:TestInfo,fullPage=false) {
  if(record) {
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('.skeleton-group:visible')).toHaveCount(0);
    await page.screenshot({path:join(shots,name+'.png'),fullPage,animations:'disabled'});
  } else if(process.env.ATELIER_TEST_SCREENSHOTS==='1') {
    await page.screenshot({path:info.outputPath(name+'.png'),fullPage,animations:'disabled'});
  }
}
async function portalWidths(page:Page,screen:string) {
  const original=page.viewportSize()!;
  const rows=[];
  for(const width of widths) {
    await page.setViewportSize({width,height:original.height});
    const {scrollWidth,overflow}=await page.evaluate(()=>{
      const scrollWidth=document.documentElement.scrollWidth;
      const overflow=scrollWidth>innerWidth?Array.from(document.querySelectorAll('main > *, main .table-wrap'))
        .filter(el=>el.getBoundingClientRect().right>innerWidth).map(el=>el.className):[];
      return {scrollWidth,overflow};
    });
    expect(scrollWidth,screen+' ở '+width+(overflow.length?' · '+overflow.join(', '):'')).toBeLessThanOrEqual(width);
    await expect(page.getByRole('navigation',{name:'Điều hướng quản lý'})).toBeVisible();
    rows.push({screen,width,scrollWidth});
  }
  await page.setViewportSize(original);
  if(record) await writeFile(join(evidence,'responsive-'+screen+'.json'),JSON.stringify(rows,null,2));
}
async function product(page:Page,shop:string,name:string) {
  await page.goto(web(shop,'/products'));
  await page.getByRole('heading',{name,exact:true}).getByRole('link').click();
  await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
}
async function checkout(page:Page,info:TestInfo,shop:string,mode:'COD'|'MOC',capture=false) {
  await page.getByRole('button',{name:'Thêm vào giỏ',exact:true}).click();
  await expect(page.getByText('Đã thêm sản phẩm vào giỏ.',{exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Giỏ hàng',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Giỏ hàng',exact:true})).toBeVisible();
  if(capture) await image(page,'04-nep-gio-hang-mobile',info);
  await page.getByRole('link',{name:'Tiến hành thanh toán'}).click();
  await page.getByRole('button',{name:'Thêm địa chỉ',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Địa chỉ nhận hàng'});
  await dialog.getByLabel('Người nhận').fill('Khách Kiểm Thử');
  await dialog.getByLabel('Điện thoại').fill('0900000000');
  await dialog.getByLabel('Tỉnh hoặc thành phố').fill('TP. Hồ Chí Minh');
  await dialog.getByLabel('Phường hoặc xã').fill('Phường Mẫu');
  await dialog.getByLabel('Số nhà và đường').fill('101 Đường Mẫu');
  await dialog.getByRole('button',{name:'Lưu địa chỉ'}).click();
  await expect(dialog.getByText('Đã lưu địa chỉ nhận hàng.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Thêm địa chỉ',exact:true})).toBeFocused();
  await page.getByRole('radio',{name:mode==='COD'?/Giao hàng thủ công/:/GHN mô phỏng/}).check();
  await page.getByRole('radio',{name:mode==='COD'?/Thanh toán khi nhận hàng/:/VNPAY mô phỏng/}).check();
  await page.getByRole('button',{name:'Tính tổng đơn'}).click();
  await expect(page.getByRole('button',{name:'Xác nhận đặt hàng'})).toBeVisible();
  if(capture) await image(page,'05-nep-checkout-mobile',info,true);
  await page.getByRole('button',{name:'Xác nhận đặt hàng'}).click();
  await expect(page).toHaveURL(new RegExp('/orders/[a-f0-9-]{36}$'));
  const heading=page.getByRole('heading',{name:/Đơn AT-/});
  await expect(heading).toBeVisible();
  return {id:page.url().split('/').at(-1)!,number:(await heading.textContent())!.replace('Đơn ','')};
}
async function orderAction(page:Page,label:string,status:string,tracking?:string) {
  await page.getByRole('button',{name:label,exact:true}).click();
  const dialog=page.getByRole('dialog',{name:label,exact:true});
  if(tracking) await dialog.getByLabel('Mã vận đơn thủ công').fill(tracking);
  await dialog.getByRole('button',{name:'Xác nhận thao tác'}).click();
  await expect(page.locator('.order-hero .panel-heading').getByText(status,{exact:true})).toBeVisible();
}

test('UX2-01 · hai nhãn hàng, lọc, bàn phím và bảy viewport',async({page},info)=>{
  test.slow();
  const measurements=[];
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:1440,height:920});
  await page.goto(web('nep'));
  await expect(page.getByRole('heading',{name:'Mộc mạc trong từng nếp vải'})).toBeVisible();
  await image(page,'01-nep-trang-chu-desktop',info,true);
  await page.goto(web('nep','/products'));
  await expect(page.getByRole('heading',{name:'Danh mục sản phẩm'})).toBeVisible();
  await image(page,'02-nep-danh-muc-desktop',info);
  await page.goto(web('moc'));
  await expect(page.getByRole('heading',{name:'Dưỡng da mỗi ngày, nhẹ nhàng'})).toBeVisible();
  await image(page,'01-moc-trang-chu-desktop',info,true);
  for(const width of widths) {
    await page.setViewportSize({width,height:900});
    for(const [shop,path] of [['nep','/products'],['moc','/']] as const) {
      await page.goto(web(shop,path));
      await expect(page.locator('h1').first()).toBeVisible();
      const actual=await page.evaluate(()=>document.documentElement.scrollWidth);
      expect(actual,shop+' '+path+' '+width).toBeLessThanOrEqual(width);
      measurements.push({shop,path,width,scrollWidth:actual});
    }
  }
  await page.setViewportSize({width:390,height:844});
  await page.goto(web('nep'));
  await expect(page.getByRole('heading',{name:'Mộc mạc trong từng nếp vải'})).toBeVisible();
  await image(page,'01-nep-trang-chu-mobile',info,true);
  await page.goto(web('moc'));
  await expect(page.getByRole('heading',{name:'Dưỡng da mỗi ngày, nhẹ nhàng'})).toBeVisible();
  await expect.poll(()=>page.locator('.store-hero img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
  await image(page,'01-moc-trang-chu-mobile',info,true);
  await page.goto(web('moc','/products'));
  await page.getByRole('button',{name:'Bộ lọc',exact:true}).click();
  const drawer=page.getByRole('dialog',{name:'Lọc sản phẩm'});
  await expect(drawer).toBeVisible();
  await drawer.getByLabel('Danh mục').selectOption('tinh-chat');
  await image(page,'02-moc-bo-loc-mobile',info);
  await drawer.getByRole('button',{name:'Áp dụng bộ lọc'}).click();
  await expect(page.getByRole('heading',{name:'Tinh chất Hổ Phách',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Kem dưỡng Mây Hồng',exact:true})).toHaveCount(0);
  expect(errors).toEqual([]);
  if(record) await writeFile(join(evidence,'responsive.json'),JSON.stringify(measurements,null,2));
});

test('UX2-02 · COD, portal nhân viên, đổi trả và hộp thư có phân công',async({page,browser},info)=>{
  test.slow();
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:390,height:844});
  await login(page,'nep','customer','/account');
  await product(page,'nep','Áo linen Nắng');
  await image(page,'03-nep-chi-tiet-mobile',info,true);
  const placed=await checkout(page,info,'nep','COD',true);
  await image(page,'06-nep-ket-qua-mobile',info,true);
  const staff=await browser.newPage({viewport:{width:1440,height:920}});
  staff.on('pageerror',error=>errors.push(error.message));
  try {
    await login(staff,'nep','staff','/staff');
    await expect(staff.getByRole('heading',{name:'Công việc đang chờ'})).toBeVisible();
    await image(staff,'10-staff-tong-quan',info);
    await area(staff,'Đơn hàng').click();
    await expect(staff.getByRole('button',{name:placed.number,exact:true})).toBeVisible();
    await portalWidths(staff,'staff-orders');
    await image(staff,'11-staff-danh-sach-don',info);
    await staff.getByRole('button',{name:placed.number,exact:true}).click();
    await expect(staff.getByRole('heading',{name:'Đơn '+placed.number})).toBeVisible();
    await orderAction(staff,'Xác nhận đơn','Đã xác nhận');
    await orderAction(staff,'Bắt đầu chuẩn bị','Đang chuẩn bị');
    await orderAction(staff,'Xác nhận đóng gói','Đã đóng gói');
    await image(staff,'12-staff-chi-tiet-don',info,true);
    await orderAction(staff,'Bàn giao vận chuyển','Đã bàn giao','LOCAL-E2E-01');
    await orderAction(staff,'Cập nhật đang giao','Đang giao');
    await orderAction(staff,'Xác nhận giao thành công','Đã giao');
    const finance=await browser.newPage({viewport:{width:390,height:844}});
    try {
      await login(finance,'nep','owner','/owner');
      await area(finance,'Đơn hàng').click();
      await finance.getByRole('button',{name:placed.number,exact:true}).click();
      const open=finance.getByRole('button',{name:'Đối soát tiền',exact:true});
      await open.press('Enter');
      const dialog=finance.getByRole('dialog',{name:'Đối soát tiền'});
      await dialog.getByLabel('Số tiền đã thu theo sao kê').fill('1');
      await dialog.getByLabel('Ngày sao kê').fill(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()));
      await dialog.getByLabel('Mã vận đơn trên bảng kê COD').fill('LOCAL-E2E-01');
      await dialog.getByLabel('Mã dòng chứng từ đối soát').fill('E2E-COD-1');
      await dialog.getByRole('button',{name:'Xác nhận thao tác'}).press('Enter');
      await expect(dialog.getByRole('alert')).toContainText('số tiền thu');
      await finance.keyboard.press('Escape');
      await expect(open).toBeFocused();
    } finally {await finance.close();}
    await page.reload();
    await page.getByRole('button',{name:'Yêu cầu đổi trả'}).click();
    const ret=page.getByRole('dialog',{name:'Yêu cầu đổi trả'});
    await ret.getByRole('spinbutton').fill('1');
    await ret.getByLabel('Lý do').fill('Trả sản phẩm của đơn thử nghiệm.');
    await ret.getByRole('button',{name:'Gửi yêu cầu đổi trả'}).click();
    await expect(ret.getByText('Yêu cầu đã vào hàng đợi xét duyệt.')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('link',{name:'Liên hệ nhân viên'}).click();
    await page.getByRole('button',{name:'Tạo yêu cầu hỗ trợ'}).click();
    const form=page.getByRole('dialog',{name:'Yêu cầu hỗ trợ',exact:true});
    await form.getByLabel('Chủ đề').fill('Cần hỗ trợ cập nhật đơn');
    await form.getByLabel('Nội dung').fill('Tôi đang theo dõi tiến độ đổi trả.');
    await form.getByRole('button',{name:'Gửi yêu cầu hỗ trợ'}).click();
    await expect(form.getByText('Đã gửi cho cửa hàng.')).toBeVisible();
    await page.keyboard.press('Escape');
    await area(staff,'Hội thoại khách hàng').click();
    await staff.getByRole('button',{name:/Cần hỗ trợ cập nhật đơn/}).click();
    await staff.getByRole('button',{name:'Tiếp nhận hội thoại'}).click();
    await staff.getByLabel('Tin nhắn').fill('Cửa hàng đã nhận yêu cầu.');
    await staff.getByRole('button',{name:'Gửi tin nhắn'}).click();
    await expect(staff.getByText('Cửa hàng đã nhận yêu cầu.',{exact:true})).toBeVisible();
    await image(staff,'15-staff-hoi-thoai',info,true);
    await staff.setViewportSize({width:390,height:844});
    expect(await staff.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await area(staff,'Hộp việc').click();
    await expect(staff.getByRole('heading',{name:'Yêu cầu cần người hỗ trợ'})).toBeVisible();
    await image(staff,'16-staff-hop-viec-mobile',info);
  } finally { await staff.close(); }
  await page.goto(web('nep','/account'));
  await expect(page.getByRole('link',{name:placed.number,exact:true})).toBeVisible();
  await image(page,'07-nep-lich-su-mobile',info,true);
  expect(errors).toEqual([]);
});

test('UX2-03 · Mộc Dịu checkout VNPAY mock và mở trợ lý',async({page},info)=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'moc','customer','/account');
  await product(page,'moc','Tinh chất Hổ Phách');
  await page.getByRole('button',{name:'Tư vấn với AI',exact:true}).click();
  const assistant=page.getByRole('dialog',{name:'Trợ lý mua sắm'});
  await assistant.getByLabel('Nội dung tìm kiếm hoặc hỗ trợ').fill('tinh chất');
  await assistant.getByRole('button',{name:'Tìm với AI'}).click();
  await expect(assistant.getByText('Hoàn tất',{exact:true})).toBeVisible();
  await image(page,'08-moc-tro-ly-ai',info);
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await image(page,'08-moc-tro-ly-ai-mobile',info);
  await page.setViewportSize({width:1440,height:920});
  await page.keyboard.press('Escape');
  const placed=await checkout(page,info,'moc','MOC');
  await expect(page.locator('.order-hero').getByText('Chờ thanh toán',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Mở thanh toán mô phỏng'}).click();
  await page.getByRole('button',{name:'Mô phỏng thành công'}).click();
  await expect(page.locator('.order-hero').getByText('Đã thu tiền',{exact:true})).toBeVisible();
  expect(await browserStatus(page,web('nep','/api/commerce/orders/'+placed.id))).toBe(401);
  await image(page,'09-moc-ket-qua-vnpay',info,true);
});

test('UX2-04 · nghiệp vụ nhập hàng và ảnh bốn khu vực quản trị',async({page,browser},info)=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'nep','staff','/staff');
  await area(page,'Nhà cung cấp').click();
  await page.getByRole('button',{name:'Thêm nhà cung cấp'}).click();
  const supplier=page.getByRole('dialog',{name:'Tạo hồ sơ nhà cung cấp'});
  await supplier.getByLabel('Tên nhà cung cấp').fill('Kho Fixture QA');
  await supplier.getByLabel('Liên hệ').fill('Đầu mối kiểm thử');
  await supplier.getByRole('button',{name:'Lưu nhà cung cấp'}).click();
  await expect(supplier.getByText('Đã lưu nhà cung cấp.')).toBeVisible();
  await page.keyboard.press('Escape');
  await area(page,'Nhập hàng').click();
  await page.getByRole('button',{name:'Tạo đơn nhập'}).click();
  const purchase=page.getByRole('dialog',{name:'Tạo đơn nhập hàng'});
  await purchase.getByRole('combobox',{name:'Nhà cung cấp',exact:true}).selectOption({label:'Kho Fixture QA'});
  await expect(purchase.locator('select[name=sku0] option').nth(1)).toBeAttached();
  await purchase.locator('select[name=sku0]').selectOption({index:1});
  await purchase.getByLabel('Số lượng đặt').fill('2');
  await purchase.getByLabel('Giá nhập VND').fill('25000');
  await purchase.getByRole('button',{name:'Xác nhận đơn nhập'}).click();
  await expect(page.getByRole('heading',{name:/Đơn nhập [a-f0-9]{8}/})).toBeVisible();
  await page.getByRole('button',{name:'Lập phiếu nhận'}).click();
  const receipt=page.getByRole('dialog',{name:'Kiểm nhận hàng'});
  await receipt.getByLabel('Số lượng đạt').fill('1');
  await receipt.getByRole('button',{name:'Xác nhận phiếu nhận'}).click();
  await expect(receipt.getByText('Đã ghi nhận phiếu nhận hàng.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Nhận một phần',{exact:true})).toBeVisible();
  await image(page,'13-staff-nhap-hang',info);
  await area(page,'Kho hàng').click();
  await expect(page.getByRole('heading',{name:'Tồn theo SKU'})).toBeVisible();
  await image(page,'14-staff-ton-kho',info);
  const owner=await browser.newPage({viewport:{width:1440,height:920}});
  try {
    await login(owner,'nep','owner','/owner');
    await expect(owner.getByRole('heading',{name:'Công việc đang chờ'})).toBeVisible();
    await expect(owner.getByRole('heading',{name:'Kinh doanh trong kỳ'})).toBeVisible();
    await owner.getByRole('combobox',{name:'Khoảng thời gian'}).selectOption('7');
    await portalWidths(owner,'owner-overview');
    await owner.setViewportSize({width:390,height:844});
    await image(owner,'20-owner-tong-quan-mobile',info);
    await owner.setViewportSize({width:1440,height:920});
    for(const [tab,name,heading] of [
      ['Tổng quan','20-owner-tong-quan','Công việc đang chờ'],['Sản phẩm','21-owner-san-pham','Cấu trúc danh mục'],
      ['Tài chính và báo cáo','22-owner-tai-chinh','Chứng từ kinh doanh'],['Nhân viên','23-owner-nhan-vien','Tài khoản nhân viên'],
      ['Tác vụ AI','24-owner-trung-tam-ai','Lịch sử tác vụ'],['Duyệt nội dung','25-owner-phe-duyet','Yêu cầu xét duyệt'],
      ['Thương hiệu','26-owner-thuong-hieu','Nội dung và nhận diện website'],
    ]) {
      if(tab!=='Tổng quan') await area(owner,tab).click();
      await expect(owner.getByRole('heading',{name:heading,exact:true})).toBeVisible();
      await image(owner,name,info,true);
    }
    await owner.getByRole('button',{name:'Xem trước giao diện'}).click();
    await expect(owner.getByRole('dialog',{name:'Xem trước bản nháp'})).toBeVisible();
    await image(owner,'27-owner-preview',info);
    await owner.keyboard.press('Escape');
    const headline=owner.getByLabel('Tiêu đề ảnh bìa');
    const initialHeadline=await headline.inputValue();
    await headline.fill('Tiêu đề thử trong bản nháp');
    await owner.getByRole('button',{name:'Xem trước trang chủ',exact:true}).click();
    const preview=owner.getByRole('dialog',{name:'Bản nháp trang chủ'});
    await expect(preview.getByRole('heading',{name:'Tiêu đề thử trong bản nháp'})).toBeVisible();
    await image(owner,'28-owner-preview-trang-chu',info);
    await owner.keyboard.press('Escape');
    const publicHeadline=()=>owner.evaluate(async()=>{
      const res=await fetch('/api/context',{cache:'no-store'});
      return (await res.json()).brand?.headline;
    });
    expect(await publicHeadline()).toBe(initialHeadline);
    const apply=owner.getByRole('button',{name:'Lưu thương hiệu',exact:true});
    await apply.click();
    await expect.poll(publicHeadline).toBe('Tiêu đề thử trong bản nháp');
    await headline.fill(initialHeadline);
    await apply.click();
    await expect.poll(publicHeadline).toBe(initialHeadline);
  } finally {await owner.close();}
});

test('UX2-05 · wizard platform và giám sát theo dữ liệu',async({page},info)=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'atelier','admin','/admin');
  await expect(page.getByRole('heading',{name:'Tổng quan nền tảng'})).toBeVisible();
  await portalWidths(page,'admin-overview');
  await image(page,'30-admin-tong-quan',info,true);
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Thu gọn thanh bên'}).click();
  await expect(page.getByRole('button',{name:'Mở rộng thanh bên'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Mở rộng thanh bên'}).click();
  await image(page,'30-admin-tong-quan-mobile',info);
  await page.setViewportSize({width:1440,height:920});
  await area(page,'Cửa hàng').click();
  await image(page,'31-admin-website',info);
  await page.getByRole('button',{name:'Tạo website theo bước'}).click();
  const wizard=page.locator('.wizard');
  const next=()=>wizard.getByRole('button',{name:'Tiếp tục',exact:true}).click();
  await wizard.getByLabel('Tên cửa hàng').fill('Bếp Mẫu QA');await next();
  await wizard.getByLabel('Ngành hàng').selectOption('homeware');await next();
  await expect(wizard.getByLabel('Bảng màu')).toHaveValue('ink');await next();
  await wizard.getByLabel('Mã cửa hàng').fill('bep-mau-qa');await next();
  await wizard.getByLabel('Tên chủ cửa hàng').fill('Chủ Bếp Mẫu');
  await wizard.getByLabel('Email chủ cửa hàng').fill('owner@bep-mau.test');
  await wizard.getByLabel('Mật khẩu khởi tạo').fill(randomUUID());await next();
  await wizard.getByLabel('Hạn mức AI mỗi tháng').fill('1234');await image(page,'33-admin-han-muc',info);await next();
  await expect(wizard.getByText('bep-mau-qa.localhost',{exact:true})).toBeVisible();
  await image(page,'32-admin-wizard',info);
  await wizard.getByRole('button',{name:'Xác nhận tạo website'}).click();
  await expect(wizard.getByText('Website Bếp Mẫu QA đã sẵn sàng')).toBeVisible();
  await area(page,'Giám sát hệ thống').click();
  await expect(page.getByRole('heading',{name:'Giám sát hệ thống',exact:true})).toBeVisible();
  await expect(page.getByText(/Lần quan sát cuối/)).toBeVisible();
  await image(page,'34-admin-giam-sat',info,true);
});

test('UX2-06 · đo lab LCP, CLS và navigation timing trong Edge',async({page})=>{
  await page.setViewportSize({width:1440,height:920});
  await page.addInitScript(()=>{
    const result={lcp:0,cls:0};
    Object.assign(window,{atelierLab:result});
    new PerformanceObserver(list=>{
      for(const item of list.getEntries()) result.lcp=Math.max(result.lcp,item.startTime);
    }).observe({type:'largest-contentful-paint',buffered:true});
    new PerformanceObserver(list=>{
      for(const item of list.getEntries()) {
        const shift=item as PerformanceEntry&{hadRecentInput:boolean;value:number};
        if(!shift.hadRecentInput) result.cls+=shift.value;
      }
    }).observe({type:'layout-shift',buffered:true});
  });
  const rows=[];
  for(const [shop,path] of [['nep','/'],['moc','/products']] as const) {
    await page.goto(web(shop,path),{waitUntil:'load'});
    await expect(page.locator('h1')).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    await expect.poll(()=>page.evaluate(()=>(window as Window&{atelierLab:{lcp:number}}).atelierLab.lcp)).toBeGreaterThan(0);
    const timing=await page.evaluate(()=>{
      const sample=(window as Window&{atelierLab:{lcp:number;cls:number}}).atelierLab;
      const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return {lcpMs:Math.round(sample.lcp),cls:Number(sample.cls.toFixed(4)),ttfbMs:Math.round(navigation.responseStart),
        loadMs:Math.round(navigation.loadEventEnd),jsTransferBytes:performance.getEntriesByType('resource').filter(
          item=>(item as PerformanceResourceTiming).initiatorType==='script').reduce((sum,item)=>sum+(item as PerformanceResourceTiming).transferSize,0)};
    });
    rows.push({shop,path,...timing});
  }
  if(record) await writeFile(join(evidence,'performance.json'),JSON.stringify({browser:'Microsoft Edge',viewport:'1440 x 920',
    environment:'local production build, PostgreSQL portable, no throttle',interaction:'INP not measured in this run',samples:rows},null,2));
});

test('UX2-07 · loading, mất kết nối, thử lại và hết phiên',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await login(page,'moc','customer','/account');
  const api='**/api/commerce/cart';
  let disconnect=()=>{};
  const held=new Promise<void>(resolve=>{disconnect=resolve;});
  await page.route(api,async route=>{
    await held;
    await route.abort('internetdisconnected');
  });
  try {
    await page.goto(web('moc','/cart'));
    await expect(page.getByRole('status').getByText('Đang tải dữ liệu')).toBeVisible();
  } finally {disconnect();}
  const fault=page.getByRole('alert').filter({hasText:'Không kết nối được.'});
  await expect(fault).toBeVisible();
  await image(page,'04-moc-gio-mat-ket-noi',info);
  await page.unroute(api);
  await fault.getByRole('button',{name:'Thử lại',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Giỏ hàng đang trống'})).toBeVisible();
  await page.context().clearCookies();
  await page.reload();
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.getByRole('heading',{name:'Đăng nhập'})).toBeVisible();
});
