import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import { browserStatus,loopbackStatus } from './loopback';

const port = process.env.ATELIER_E2E_WEB_PORT ?? '4081';
const url = (shop:string,path = '/') => 'http://'+shop+'.localhost:'+port+path;
const platform = 'atelier';
type Credentials = { email:string; password:string };
let users: Record<string,Credentials>;

test.beforeAll(async()=>{
  const directory = join('.atelier','test-e2e-'+port);
  users = JSON.parse(await readFile(join(directory,'demo-accounts.json'),'utf8'));
});

async function signIn(page:Page, shop:string, account:Credentials, path:string) {
  await page.goto(url(shop,'/login'));
  await page.getByLabel('Email',{exact:true}).fill(account.email);
  await page.getByLabel('Mật khẩu',{exact:true}).fill(account.password);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(page).toHaveURL(url(shop,path));
}

test('AT-06 · hai storefront có bố cục, danh mục và ảnh riêng trên desktop và mobile',async({page},testInfo)=>{
  await page.goto(url('nep'));
  await expect(page.getByRole('heading',{name:'Mộc mạc trong từng nếp vải'})).toBeVisible();
  await expect(page.locator('.store-hero')).toHaveClass(/split/);
  await expect(page.getByRole('heading',{name:'Áo linen Nắng',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Tinh chất Hổ Phách'})).toHaveCount(0);
  await expect.poll(()=>page.locator('.store-hero img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
  await page.screenshot({path:testInfo.outputPath('nep-desktop.png'),fullPage:true});
  await page.getByRole('link',{name:'Phụ kiện',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Túi canvas Mây'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Áo linen Nắng'})).toHaveCount(0);
  await page.setViewportSize({width:390,height:844});
  await page.goto(url('moc'));
  await expect(page.getByRole('heading',{name:'Dưỡng da mỗi ngày, nhẹ nhàng'})).toBeVisible();
  await expect(page.locator('.store-hero')).toHaveClass(/cover/);
  await expect(page.getByRole('heading',{name:'Tinh chất Hổ Phách'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Áo linen Nắng'})).toHaveCount(0);
  await expect.poll(()=>page.locator('.store-hero img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({path:testInfo.outputPath('moc-mobile.png'),fullPage:true});
});

test('AT-03 · admin tạo website, lọc và ngừng dịch vụ',async({page},testInfo)=>{
  await signIn(page,platform,users.admin,'/admin');
  await expect(page.getByRole('heading',{name:'Tổng quan nền tảng'})).toBeVisible();
  await expect(page.getByText('Nếp Studio',{exact:true})).toBeVisible();
  await page.screenshot({path:testInfo.outputPath('admin-desktop.png'),fullPage:true});
  await page.getByRole('button',{name:'Tạo cửa hàng',exact:true}).click();
  const editor = page.locator('.editor-panel');
  await editor.getByLabel('Tên cửa hàng',{exact:true}).fill('Nhà Gốm QA');
  await editor.getByLabel('Mã cửa hàng').fill('nha-gom-qa');
  await editor.getByLabel('Ngành hàng').selectOption('homeware');
  await editor.getByLabel('Tên chủ cửa hàng').fill('Chủ Nhà Gốm');
  await editor.getByLabel('Email chủ cửa hàng').fill('owner@nha-gom-qa.test');
  await editor.getByLabel('Mật khẩu khởi tạo').fill(randomUUID());
  await editor.getByRole('button',{name:'Tạo cửa hàng',exact:true}).click();
  await expect(editor.getByRole('status')).toContainText('Đã tạo cửa hàng');
  await expect(page.getByRole('row',{name:/Nhà Gốm QA/})).toBeVisible();
  const storefront = await page.context().newPage();
  try {
    await storefront.goto(url('nha-gom-qa'));
    await expect(storefront.getByRole('heading',{name:'Nhà Gốm QA',exact:true})).toBeVisible();
  } finally { await storefront.close(); }
  await editor.getByRole('button',{name:'Đóng'}).click();
  await page.getByLabel('Tìm cửa hàng').fill('nha-gom-qa');
  await expect(page.getByRole('row',{name:/Mộc Dịu/})).toHaveCount(0);
  await page.getByRole('button',{name:'Cấu hình Nhà Gốm QA'}).click();
  await editor.getByLabel('Trạng thái dịch vụ').selectOption('SUSPENDED');
  await editor.getByRole('button',{name:'Lưu cấu hình'}).click();
  await expect(page.getByRole('row',{name:/Nhà Gốm QA/})).toContainText('Tạm dừng');
  expect((await page.goto(url('nha-gom-qa','/api/context')))?.status()).toBe(404);
});

test('AT-05 · chủ shop xem bản nháp, gửi yêu cầu và duyệt đăng',async({page})=>{
  await signIn(page,'nep',users.nepowner,'/owner');
  await expect(page.getByRole('heading',{name:'Quản lý cửa hàng'})).toBeVisible();
  await page.getByRole('button',{name:'Sản phẩm',exact:true}).click();
  const draft = page.getByRole('row',{name:/Áo linen Bờ Cát/});
  await expect(draft).toContainText('Bản nháp');
  await draft.getByRole('button',{name:'Đề nghị đăng'}).click();
  await expect(page.getByRole('status')).toContainText('Đã xếp hàng');
  await page.getByRole('button',{name:'Duyệt nội dung',exact:true}).click();
  const article = page.locator('article').filter({hasText:'Áo linen Bờ Cát'});
  await expect(article.getByText('Chờ duyệt',{exact:true})).toBeVisible();
  await article.getByText('Nội dung đã gửi duyệt',{exact:true}).click();
  await expect(article.getByText('Bản nháp minh họa quy trình duyệt đăng.')).toBeVisible();
  await article.getByLabel('Lý do').fill('Đã đối chiếu ảnh và giá trong dữ liệu mẫu.');
  await article.getByRole('button',{name:'Duyệt và đăng'}).click();
  await expect(article.getByText('Đã đăng',{exact:true})).toBeVisible();
  await page.goto(url('nep','/?q=NEP-NHAP'));
  await expect(page.getByRole('heading',{name:'Áo linen Bờ Cát'})).toBeVisible();
});

test('AT-04 · khách tìm sản phẩm, nhân viên nhận chuyển giao theo cùng tenant',async({page,browser})=>{
  await signIn(page,'moc',users.moccustomer,'/account');
  await page.goto(url('moc','/#tu-van'));
  const prompt = page.getByLabel('Nội dung tìm kiếm hoặc hỗ trợ');
  await prompt.fill('tinh chất');
  await page.getByRole('button',{name:'Tìm với AI'}).click();
  const assistant = page.locator('#tu-van');
  await expect(assistant.getByText('Hoàn tất',{exact:true})).toBeVisible();
  await expect(assistant.getByText('Tinh chất Hổ Phách',{exact:true})).toBeVisible();
  await prompt.fill('Tôi cần nhân viên hỗ trợ đơn thử nghiệm.');
  await page.getByRole('button',{name:'Yêu cầu nhân viên'}).click();
  await expect(assistant.getByText('Đã chuyển nhân viên',{exact:true})).toBeVisible();
  const staffContext = await browser.newContext({viewport:{width:390,height:844}});
  const staff = await staffContext.newPage();
  try {
    await signIn(staff,'moc',users.mocstaff,'/staff');
    await expect(staff.getByRole('button',{name:'Thương hiệu',exact:true})).toHaveCount(0);
    expect(await browserStatus(staff,url('moc','/api/shop/brand'))).toBe(403);
    expect(await browserStatus(staff,url('nep','/api/shop/overview'))).toBe(401);
    await staff.getByRole('button',{name:'Hộp việc',exact:true}).click();
    const item = staff.locator('article').filter({hasText:'Tôi cần nhân viên hỗ trợ đơn thử nghiệm.'});
    await expect(item).toBeVisible();
    await item.getByRole('button',{name:'Tiếp nhận'}).click();
    await expect(item.getByText('Đang xử lý',{exact:true})).toBeVisible();
    await item.getByRole('button',{name:'Đã xử lý'}).click();
    await expect(item.getByText('Đã xử lý',{exact:true})).toBeVisible();
    expect(await staff.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally {await staffContext.close();}
});

test('AT-02 · origin và cookie ngăn dùng lại phiên ở shop khác',async({page,context})=>{
  const rejected = await loopbackStatus(url('nep','/api/auth/login'),{
    headers:{origin:url('moc').slice(0,-1)},body:users.nepowner,
  });
  expect(rejected).toBe(403);
  await signIn(page,'nep',users.nepowner,'/owner');
  const cookies = await context.cookies();
  expect(cookies.map(({name,domain,httpOnly,sameSite})=>({name,domain,httpOnly,sameSite})))
    .toEqual([{name:'atelier_session',domain:'nep.localhost',httpOnly:true,sameSite:'Strict'}]);
  const replay = await loopbackStatus(url('moc','/api/shop/brand'),{
    headers:{cookie:cookies[0].name+'='+cookies[0].value,'x-atelier-host':'nep.localhost','x-forwarded-host':'nep.localhost'},
  });
  expect(replay).toBe(401);
  const auth = await page.evaluate(async()=>{
    const payload=await (await fetch('/api/auth/me')).json();
    return {exposesToken:'token' in payload,role:payload.account?.role};
  });
  expect(auth).toEqual({exposesToken:false,role:'OWNER'});
});
