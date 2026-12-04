import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {expect,test,type Page} from '@playwright/test';

const port=process.env.ATELIER_E2E_WEB_PORT??'4081';
const record=process.env.ATELIER_RECORD_AGENT_QA==='1';
const photos='docs/ui-ux/screenshots/phase-04';
const evidence='docs/ui-ux/evidence/phase-04';
const widths=[360,390,768,1024,1280,1440,1920];
const web=(shop:string,path='/')=>'http://'+shop+'.localhost:'+port+path;
const shopNav=(page:Page)=>page.getByRole('navigation',{name:'Điều phối AI'});
const platformNav=(page:Page)=>page.getByRole('navigation',{name:'Điều khiển AI nền tảng'});
const workspace=(page:Page)=>page.getByRole('navigation',{name:'Điều hướng quản lý'});
let users:Record<string,{email:string;password:string}>;
const seen=new WeakMap<Page,string[]>();
test.beforeAll(async()=>{
  users=JSON.parse(await readFile(join('.atelier','test-e2e-'+port,'demo-accounts.json'),'utf8'));
  if(record) {await mkdir(photos,{recursive:true});await mkdir(evidence,{recursive:true});}
});
test.beforeEach(({page})=>{
  const errors:string[]=[];
  seen.set(page,errors);page.on('pageerror',error=>errors.push(error.name));
});
test.afterEach(({page})=>expect(seen.get(page)).toEqual([]));
async function login(page:Page,shop:string,role:'owner'|'customer'|'staff'|'admin') {
  const credentials=users[role==='admin'?'admin':shop+role];
  await page.goto(web(shop,'/login'));
  await page.getByLabel('Email',{exact:true}).fill(credentials.email);
  await page.getByLabel('Mật khẩu',{exact:true}).fill(credentials.password);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(page).toHaveURL(web(shop,role==='customer'?'/account':'/'+role));
}
async function resize(page:Page,name:string) {
  const initial=page.viewportSize()!;
  const samples=[];
  for(const width of widths) {
    await page.setViewportSize({width,height:initial.height});
    const scrollWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
    expect(scrollWidth,name+' '+width).toBeLessThanOrEqual(width);
    samples.push({width,scrollWidth});
  }
  await page.setViewportSize(initial);
  if(record) await writeFile(join(evidence,name+'.json'),JSON.stringify(samples,null,2));
}
async function shot(page:Page,name:string,fullPage=false) {
  if(!record) return;
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:join(photos,name+'.png'),animations:'disabled',fullPage});
}
async function request<T>(page:Page,path:string,method='GET',data?:unknown):Promise<T> {
  return page.evaluate(async({path,method,data})=>{
    const answer=await fetch('/api/'+path,{method,headers:method==='GET'?undefined:{'Content-Type':'application/json'},
      body:method==='GET'?undefined:JSON.stringify(data)});
    if(!answer.ok) throw new Error('Fixture API '+answer.status);
    return answer.json();
  },{path,method,data});
}
const localInputTime=()=>{
  const when=new Date(Date.now()+180000);
  const adjusted=new Date(when.getTime()-when.getTimezoneOffset()*60000);
  return adjusted.toISOString().slice(0,16);
};

test('UX4-01 · trạng thái Groq Free Plan, giới hạn và keyboard',async({page})=>{
  await page.setViewportSize({width:1440,height:920});
  await page.emulateMedia({reducedMotion:'reduce'});
  await login(page,'atelier','admin');
  await workspace(page).getByRole('button',{name:'Trung tâm AI',exact:true}).click();
  const start=Date.now();
  await platformNav(page).getByRole('button',{name:'Groq Free Plan',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Groq Free Plan',exact:true})).toBeVisible();
  const elapsed=Date.now()-start;
  await expect(page.getByText('Chờ xác nhận',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Kiểm tra Groq bằng fixture'})).toBeDisabled();
  await resize(page,'platform-groq');
  await shot(page,'01-platform-groq',true);
  const trigger=page.getByRole('button',{name:'Xác nhận điều kiện thử nghiệm'});
  await trigger.focus();await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Cấp phép thử Groq'});
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(node=>getComputedStyle(node).animationName)).toBe('none');
  await shot(page,'02-groq-approval');
  await page.keyboard.press('Escape');await expect(trigger).toBeFocused();
  if(record) await writeFile(join(evidence,'interaction.json'),JSON.stringify({action:'Mở tab Groq đến khi hiện thông tin',elapsedMs:elapsed,
    browser:'Edge',viewport:'1440x920',provider:'disabled',condition:'local production, no throttle'},null,2));
});

test('UX4-02 · tư vấn theo ngân sách hai shop và liên kết checkout',async({page})=>{
  test.slow();
  for(const [shop,phrase,productName] of [['nep','Áo linen Nắng dưới 700.000 đồng','Áo linen Nắng'],
    ['moc','Tinh chất Hổ Phách dưới 500k','Tinh chất Hổ Phách']]) {
    await page.setViewportSize({width:390,height:844});
    await login(page,shop,'customer');
    await page.goto(web(shop));
    await page.getByRole('button',{name:'Trò chuyện AI',exact:true}).click();
    const chat=page.getByRole('dialog',{name:'Hội thoại tư vấn'});
    await chat.getByRole('button',{name:'Hội thoại mới'}).click();
    const message=chat.getByRole('textbox',{name:'Tin nhắn',exact:true});
    await message.fill(phrase);
    await chat.getByRole('button',{name:'Gửi tin nhắn'}).click();
    await expect(chat.getByRole('link',{name:productName,exact:true}).first()).toBeVisible();
    await resize(page,'shop-'+shop);
    await shot(page,'10-chat-'+shop+'-mobile');
    await chat.getByRole('button',{name:'Cập nhật giỏ',exact:true}).first().click();
    await expect(chat.getByText('Đã cập nhật số lượng trong giỏ.')).toBeVisible();
    await message.fill('Mở checkout để xem báo giá');
    await chat.getByRole('button',{name:'Gửi tin nhắn'}).click();
    await chat.getByRole('link',{name:'Mở trang thanh toán'}).click();
    await expect(page).toHaveURL(web(shop,'/checkout'));
  }
});

test('UX4-03 · sản phẩm từ phiếu nhận, duyệt và lịch chiến dịch',async({page})=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'nep','owner');
  await workspace(page).getByRole('button',{name:'Điều phối AI',exact:true}).click();
  await shopNav(page).getByRole('button',{name:'Sản phẩm AI',exact:true}).click();
  await page.getByLabel('Chuẩn bị sản phẩm sau kiểm nhận').check();
  await page.getByRole('button',{name:'Lưu tự động hóa'}).click();
  await expect(page.getByText('Đã lưu tự động hóa.')).toBeVisible();
  const catalog=await request<{categories:{id:string}[];products:{id:string;name:string;status:string}[]}>(page,'shop/catalog');
  const product=await request<{id:string}>(page,'shop/products','POST',{name:'Áo nhận hàng QA GĐ4',sku:'NEP-QA-PHASE4',description:'Mẫu linen đã kiểm.',
    categoryId:catalog.categories[0].id,price:390000,stock:0,assetKey:null,attributes:[{label:'Chất liệu',value:'Linen'}]});
  const item=await request<{variants:{id:string}[]}>(page,'commerce/manage/products/'+product.id);
  const vendor=await request<{id:string}>(page,'commerce/manage/suppliers','POST',{name:'Nguồn hàng QA GĐ4',contact:'Mẫu',email:'',note:'',active:true});
  const purchase=await request<{id:string}>(page,'commerce/manage/purchases','POST',{supplierId:vendor.id,note:'QA GĐ4',
    lines:[{variantId:item.variants[0].id,quantity:2,unitCost:160000}]});
  await request(page,'commerce/manage/purchases/'+purchase.id+'/receive','POST',{key:crypto.randomUUID(),extraCost:0,note:'Đã kiểm',
    lines:[{variantId:item.variants[0].id,accepted:2,rejected:0}]});
  const intake=page.locator('article').filter({hasText:'Áo nhận hàng QA GĐ4'});
  await expect(intake.getByText('Chờ duyệt',{exact:true})).toBeVisible();
  await shot(page,'20-nhap-hang-va-ban-nhap');
  await shopNav(page).getByRole('button',{name:'Phê duyệt AI',exact:true}).click();
  const card=page.locator('article').filter({hasText:'Áo nhận hàng QA GĐ4'});
  await card.getByRole('button',{name:'Xem và xử lý'}).click();
  const approval=page.getByRole('dialog',{name:'Duyệt đăng sản phẩm'});
  await approval.getByLabel('Lý do quyết định').fill('Đối chiếu phiếu nhận và nội dung.');
  await shot(page,'21-phe-duyet-san-pham');
  await approval.getByRole('button',{name:'Xác nhận quyết định'}).click();
  await expect(card.getByText('Đã thực thi',{exact:true}).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await shopNav(page).getByRole('button',{name:'Marketing',exact:true}).click();
  await page.getByRole('button',{name:'Cấu hình Page mô phỏng'}).click();
  const config=page.getByRole('dialog',{name:'Page Facebook mô phỏng'});
  await config.getByLabel('Tên Page').fill('Nếp Studio QA');
  await config.getByRole('button',{name:'Lưu Page'}).click();
  await expect(config.getByText('Đã lưu Page mô phỏng.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Tạo chiến dịch'}).click();
  const campaign=page.getByRole('dialog',{name:'Tạo chiến dịch Facebook mô phỏng'});
  await campaign.getByLabel('Tên chiến dịch').fill('Giới thiệu sản phẩm mới');
  await campaign.getByLabel('Sản phẩm đã công khai').selectOption(product.id);
  await campaign.getByLabel('Thời điểm đăng theo giờ thiết bị').fill(localInputTime());
  await campaign.getByRole('button',{name:'Chuẩn bị nội dung'}).click();
  await expect(campaign.getByText('Đã đưa chiến dịch vào hàng đợi chuẩn bị nội dung.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading',{name:'Giới thiệu sản phẩm mới'})).toBeVisible();
  await resize(page,'owner-calendar');
  await shot(page,'22-lich-noi-dung',true);
  await page.setViewportSize({width:390,height:844});
  await shot(page,'23-lich-noi-dung-mobile',true);
});

test('UX4-04 · vận hành, phân tích và trợ lý chủ shop',async({page})=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'moc','owner');
  await workspace(page).getByRole('button',{name:'Điều phối AI',exact:true}).click();
  await shopNav(page).getByRole('button',{name:'Vận hành AI'}).click();
  await page.getByRole('button',{name:'Kiểm tra vận hành',exact:true}).click();
  await expect(page.getByText('Đơn chờ hơn 24 giờ',{exact:true})).toBeVisible();
  await shot(page,'30-van-hanh');
  await shopNav(page).getByRole('button',{name:'Trợ lý chủ shop',exact:true}).click();
  await page.getByRole('button',{name:'AI có công việc nào chờ duyệt?'}).click();
  await page.getByRole('button',{name:'Hỏi trợ lý chủ shop'}).click();
  await expect(page.getByText('Đơn vị sử dụng và giữ chỗ',{exact:true})).toBeVisible();
  await shot(page,'31-tro-ly-chu-shop',true);
  await page.getByRole('button',{name:'So sánh với kỳ trước'}).click();
  await expect(page.getByText('Thay đổi doanh thu',{exact:true})).toBeVisible();
  await shot(page,'32-so-sanh-ky',true);
});

test('UX4-05 · CSKH chuyển giao, nhân viên phản hồi và điều hướng mobile',async({page,browser})=>{
  test.slow();
  await page.setViewportSize({width:390,height:844});
  await login(page,'moc','customer');
  await page.goto(web('moc'));
  await page.getByRole('button',{name:'Trò chuyện AI',exact:true}).click();
  const chat=page.getByRole('dialog',{name:'Hội thoại tư vấn'});
  await chat.getByRole('button',{name:'Hội thoại mới'}).click();
  const requestText='Tôi muốn khiếu nại về một đơn hàng GĐ4.';
  await chat.getByRole('textbox',{name:'Tin nhắn',exact:true}).fill(requestText);
  await chat.getByRole('button',{name:'Gửi tin nhắn'}).click();
  await expect(chat.getByText('Chờ tiếp nhận',{exact:true})).toBeVisible();
  const context=await browser.newContext({viewport:{width:1440,height:920}});
  const staff=await context.newPage();
  try {
    await login(staff,'moc','staff');
    await workspace(staff).getByRole('button',{name:'Điều phối AI',exact:true}).click();
    await shopNav(staff).getByRole('button',{name:'Thông báo AI'}).click();
    await staff.locator('article').filter({hasText:'Có hội thoại cần nhân viên'}).first().getByRole('button',{name:'Mở công việc'}).click();
    await expect(staff.getByText(requestText,{exact:true}).first()).toBeVisible();
    await staff.getByRole('button',{name:'Tiếp nhận hội thoại AI'}).click();
    await staff.getByRole('textbox',{name:'Tin nhắn',exact:true}).fill('Nhân viên đã tiếp nhận và đang kiểm tra đơn của bạn.');
    await staff.getByRole('button',{name:'Gửi tin nhắn'}).click();
    await expect(chat.getByText('Nhân viên đã tiếp nhận và đang kiểm tra đơn của bạn.',{exact:true})).toBeVisible();
    await resize(staff,'staff-inbox');
    await shot(staff,'40-hop-thu-nhan-vien');
    await staff.setViewportSize({width:390,height:844});
    await shot(staff,'41-hop-thu-mobile',true);
    await staff.getByRole('button',{name:'Bàn giao lại AI'}).click();
    await expect(chat.getByText('Trợ lý sẵn sàng cho tin nhắn tiếp theo.')).toBeVisible();
  } finally {await context.close();}
});
