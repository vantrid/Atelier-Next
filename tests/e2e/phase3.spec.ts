import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {expect,test,type Page,type TestInfo} from '@playwright/test';

const port=process.env.ATELIER_E2E_WEB_PORT??'4081';
const web=(shop:string,path='/')=>'http://'+shop+'.localhost:'+port+path;
const record=process.env.ATELIER_RECORD_AI_QA==='1';
const photos='docs/ui-ux/screenshots/phase-03';
const evidence='docs/ui-ux/evidence/phase-03';
const widths=[360,390,768,1024,1280,1440,1920];
const nav=(page:Page)=>page.getByRole('navigation',{name:'Điều hướng quản lý'});
const platformNav=(page:Page)=>page.getByRole('navigation',{name:'Điều khiển AI nền tảng'});
const shopNav=(page:Page)=>page.getByRole('navigation',{name:'Điều phối AI'});
let users:Record<string,{email:string;password:string}>;
test.use({actionTimeout:14000});
const errors=new WeakMap<Page,string[]>();
test.beforeEach(({page})=>{
  const seen:string[]=[];
  errors.set(page,seen);
  page.on('pageerror',error=>seen.push(error.name));
});
test.afterEach(({page})=>expect(errors.get(page)).toEqual([]));
test.beforeAll(async()=>{
  users=JSON.parse(await readFile(join('.atelier','test-e2e-'+port,'demo-accounts.json'),'utf8'));
  if(record) {await mkdir(photos,{recursive:true});await mkdir(evidence,{recursive:true});}
});
async function login(page:Page,shop:string,role:'owner'|'customer'|'staff'|'admin') {
  const account=users[role==='admin'?'admin':shop+role];
  await page.goto(web(shop,'/login'));
  await page.getByLabel('Email',{exact:true}).fill(account.email);
  await page.getByLabel('Mật khẩu',{exact:true}).fill(account.password);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(page).toHaveURL(web(shop,role==='customer'?'/account':'/'+role));
}
async function capture(page:Page,info:TestInfo,name:string,fullPage=false) {
  if(record) {
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('.skeleton-group:visible')).toHaveCount(0);
    await page.screenshot({path:join(photos,name+'.png'),animations:'disabled',fullPage});
  } else if(process.env.ATELIER_TEST_SCREENSHOTS==='1') await page.screenshot({path:info.outputPath(name+'.png'),fullPage});
}
async function responsive(page:Page,screen:string) {
  const original=page.viewportSize()!;
  const rows=[];
  for(const width of widths) {
    await page.setViewportSize({width,height:original.height});
    const scrollWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
    expect(scrollWidth,screen+' '+width).toBeLessThanOrEqual(width);
    rows.push({screen,width,scrollWidth});
  }
  await page.setViewportSize(original);
  if(record) await writeFile(join(evidence,screen+'.json'),JSON.stringify(rows,null,2));
}
async function openChat(page:Page,shop:string) {
  await page.goto(web(shop));
  await page.getByRole('button',{name:'Trò chuyện AI',exact:true}).click();
  const chat=page.getByRole('dialog',{name:'Hội thoại tư vấn'});
  await chat.getByRole('button',{name:'Hội thoại mới'}).click();
  await expect(chat.getByRole('log',{name:'Tin nhắn hội thoại'})).toBeVisible();
  return chat;
}

test('UX3-01 · Platform, cấu hình registry, probe mock và giám sát',async({page},info)=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'atelier','admin');
  const started=Date.now();
  await nav(page).getByRole('button',{name:'Trung tâm AI',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Sức khỏe model',exact:true})).toBeVisible();
  const elapsed=Date.now()-started;
  await responsive(page,'platform');
  await capture(page,info,'01-platform-ai',true);
  await platformNav(page).getByRole('button',{name:'Provider',exact:true}).click();
  await expect(page.getByText('Thiếu credential phía máy chủ')).toBeVisible();
  await capture(page,info,'02-provider');
  await page.getByRole('button',{name:'Thêm provider'}).click();
  const dialog=page.getByRole('dialog',{name:'Đăng ký provider'});
  await dialog.getByLabel('Mã provider').fill('mock-ui-qa');
  await dialog.getByLabel('Tên hiển thị').fill('Mock nội bộ QA');
  await dialog.getByRole('combobox',{name:'Driver'}).selectOption('MOCK');
  await dialog.getByLabel('Bật provider').check();
  await dialog.getByRole('button',{name:'Lưu provider'}).click();
  await expect(dialog.getByText('Đã lưu provider.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading',{name:'Mock nội bộ QA'})).toBeVisible();
  await platformNav(page).getByRole('button',{name:'Model',exact:true}).click();
  await page.getByRole('button',{name:'Kiểm tra mock'}).click();
  await expect(page.getByText('Adapter mock phản hồi thành công.')).toBeVisible();
  await capture(page,info,'03-model');
  await platformNav(page).getByRole('button',{name:'Agent và chính sách',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Nhóm nhiệm vụ AI',exact:true})).toBeVisible();
  await capture(page,info,'04-agent-va-han-muc',true);
  await platformNav(page).getByRole('button',{name:'Giám sát workflow',exact:true}).click();
  await expect(page.getByRole('button',{name:'Lọc quy trình'})).toBeVisible();
  await capture(page,info,'05-workflow-monitor');
  if(record) await writeFile(join(evidence,'platform-load.json'),JSON.stringify({
    action:'Từ khi bấm Trung tâm AI đến khi thấy mục Sức khỏe model',elapsedMs:elapsed,viewport:'1440x920',
    environment:'Edge, bản production local, không throttle',inp:'chưa đo',
  },null,2));
});

test('UX3-02 · kho tri thức, lịch và báo cáo có dữ liệu',async({page},info)=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'nep','owner');
  await nav(page).getByRole('button',{name:'Điều phối AI',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Hạn mức tháng',exact:true})).toBeVisible();
  await responsive(page,'owner');
  await capture(page,info,'10-owner-ai');
  await shopNav(page).getByRole('button',{name:'Tri thức',exact:true}).click();
  await page.getByRole('button',{name:'Tạo tài liệu'}).click();
  const editor=page.getByRole('dialog',{name:'Tạo tài liệu tri thức'});
  await editor.getByLabel('Tiêu đề tài liệu').fill('Đổi size áo linen');
  await editor.getByRole('combobox',{name:'Phạm vi đọc'}).selectOption('PUBLIC');
  await editor.getByLabel('Nội dung tài liệu').fill('Áo linen áp dụng hướng dẫn đổi size trong bảy ngày theo điều kiện cửa hàng.');
  await editor.getByRole('button',{name:'Lưu bản nháp'}).click();
  await expect(editor.getByText('Đã lưu bản nháp.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Kích hoạt bản mới nhất'}).click();
  const publication=page.getByRole('dialog',{name:'Duyệt và kích hoạt tri thức'});
  await publication.getByRole('button',{name:'Xác nhận kích hoạt'}).click();
  await expect(page.getByText('Đang sử dụng',{exact:true})).toBeVisible();
  await page.keyboard.press('Escape');
  await capture(page,info,'11-kho-tri-thuc');
  await shopNav(page).getByRole('button',{name:'Lịch tự động',exact:true}).click();
  await page.getByRole('button',{name:'Thêm lịch'}).click();
  const schedule=page.getByRole('dialog',{name:'Tạo lịch báo cáo'});
  await schedule.getByLabel('Tên lịch').fill('Báo cáo sáng');
  await schedule.getByLabel('Giờ chạy').fill('08:45');
  await schedule.getByRole('button',{name:'Lưu lịch báo cáo'}).click();
  await expect(schedule.getByText('Đã lưu lịch.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading',{name:'Báo cáo sáng',exact:true})).toBeVisible();
  await capture(page,info,'12-lich-tu-dong');
  await shopNav(page).getByRole('button',{name:'Quy trình',exact:true}).click();
  await page.getByRole('button',{name:'Tạo công việc AI',exact:true}).click();
  const workflow=page.getByRole('dialog',{name:'Khởi tạo quy trình'});
  await workflow.getByRole('button',{name:'Tạo quy trình AI',exact:true}).click();
  await expect(workflow.getByText('Đã đưa quy trình vào hàng đợi.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Báo cáo kinh doanh',exact:true}).click();
  await expect(page.getByText('Ngày số liệu',{exact:true})).toBeVisible();
  await capture(page,info,'13-timeline-bao-cao',true);
  await shopNav(page).getByRole('button',{name:'Mức sử dụng',exact:true}).click();
  await expect(page.getByRole('region',{name:'Bảng mức sử dụng AI'})).toBeVisible();
  await capture(page,info,'14-usage-shop');
});

test('UX3-03 · Chat hai ngành, giỏ, mobile và khôi phục SSE',async({page},info)=>{
  test.slow();
  const measurements=[];
  const cases=[{shop:'nep',asked:'Áo linen Nắng',name:'Áo linen Nắng'},
    {shop:'moc',asked:'Tinh chất Hổ Phách',name:'Tinh chất Hổ Phách'}];
  for(const entry of cases) {
    await page.setViewportSize({width:390,height:844});
    await login(page,entry.shop,'customer');
    const chat=await openChat(page,entry.shop);
    const message=chat.getByRole('textbox',{name:'Tin nhắn',exact:true});
    const send=chat.getByRole('button',{name:'Gửi tin nhắn',exact:true});
    await chat.getByRole('button',{name:'Chính sách đổi trả thế nào?',exact:true}).click();
    await expect(message).toHaveValue('Chính sách đổi trả thế nào?');
    await expect(message).toBeFocused();
    await message.fill(entry.asked);const started=Date.now();await send.click();
    await expect(chat.locator('[data-author=AI]').first().getByRole('link',{name:entry.name,exact:true}).first()).toBeVisible();
    measurements.push({shop:entry.shop,elapsedMs:Date.now()-started});
    await responsive(page,'chat-'+entry.shop);
    await expect(message).toBeInViewport({ratio:1});
    await expect(send).toBeInViewport({ratio:1});
    await expect(chat.getByRole('button',{name:'Chuyển nhân viên',exact:true})).toBeInViewport({ratio:1});
    await capture(page,info,'20-chat-'+entry.shop+'-mobile');
    if(entry.shop==='nep') {
      await chat.getByRole('button',{name:'Cập nhật giỏ',exact:true}).first().click();
      await expect(chat.getByText('Đã cập nhật số lượng trong giỏ.')).toBeVisible();
    }
    await page.route('**/api/ai-center/conversations/*/events',route=>route.abort('internetdisconnected'));
    const fallback=chat.getByText('Đang cập nhật theo từng lượt tải.');
    await expect(fallback).toBeVisible({timeout:20000});
    await message.fill('Còn hàng không?');await send.click();
    await expect(chat.locator('[data-author=AI]')).toHaveCount(2);
    await page.unroute('**/api/ai-center/conversations/*/events');
    await expect(fallback).toBeHidden({timeout:18000});
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button',{name:'Trò chuyện AI',exact:true})).toBeFocused();
  }
  if(record) await writeFile(join(evidence,'chat-reply.json'),JSON.stringify({
    action:'Từ thao tác gửi đến thẻ sản phẩm xuất hiện',viewport:'390x844',mode:'mock',samples:measurements,
  },null,2));
});

test('UX3-04 · Nhân viên nhận thông báo, tiếp nhận và phản hồi khách',async({page,browser},info)=>{
  test.slow();
  await page.setViewportSize({width:390,height:844});
  await login(page,'moc','customer');
  const chat=await openChat(page,'moc');
  await chat.getByRole('button',{name:'Chuyển nhân viên',exact:true}).click();
  await expect(chat.getByText('Chờ tiếp nhận',{exact:true})).toBeVisible();
  const context=await browser.newContext({viewport:{width:1440,height:920}});
  const staff=await context.newPage();
  try {
    await login(staff,'moc','staff');
    await nav(staff).getByRole('button',{name:'Điều phối AI',exact:true}).click();
    await shopNav(staff).getByRole('button',{name:'Thông báo AI',exact:true}).click();
    const notice=staff.locator('article').filter({hasText:'Có hội thoại cần nhân viên'}).first();
    await expect(notice).toBeVisible();
    await capture(staff,info,'30-thong-bao-handoff');
    await notice.getByRole('button',{name:'Mở công việc'}).click();
    await staff.getByRole('button',{name:'Tiếp nhận hội thoại AI',exact:true}).click();
    await expect(staff.getByRole('heading',{name:'Ngữ cảnh',exact:true})).toBeVisible();
    await staff.getByRole('textbox',{name:'Tin nhắn',exact:true}).fill('Mộc Dịu đã tiếp nhận yêu cầu của bạn.');
    await staff.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();
    await expect(chat.getByText('Mộc Dịu đã tiếp nhận yêu cầu của bạn.',{exact:true})).toBeVisible();
    await responsive(staff,'staff');
    await capture(staff,info,'31-staff-inbox');
    await staff.setViewportSize({width:390,height:844});
    await capture(staff,info,'32-staff-inbox-mobile');
    await staff.getByRole('button',{name:'Bàn giao lại AI',exact:true}).click();
    await expect(chat.getByText('Trợ lý sẵn sàng cho tin nhắn tiếp theo.')).toBeVisible();
  } finally {await context.close();}
});

test('UX3-05 · Duyệt đăng sản phẩm và phát hành Facebook mô phỏng',async({page},info)=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'moc','owner');
  await nav(page).getByRole('button',{name:'Điều phối AI',exact:true}).click();
  const create=async(kind:'PRODUCT'|'MARKETING',title:string)=>{
    await shopNav(page).getByRole('button',{name:'Quy trình',exact:true}).click();
    await page.getByRole('button',{name:'Tạo công việc AI',exact:true}).click();
    const workflow=page.getByRole('dialog',{name:'Khởi tạo quy trình'});
    await workflow.getByRole('combobox',{name:'Loại công việc'}).selectOption(kind);
    await workflow.getByRole('combobox',{name:'Sản phẩm nguồn'}).selectOption({label:title});
    await workflow.getByRole('button',{name:'Tạo quy trình AI',exact:true}).click();
    await expect(workflow.getByText('Đã đưa quy trình vào hàng đợi.')).toBeVisible();
    await page.keyboard.press('Escape');
  };
  await create('PRODUCT','Gel làm sạch Bình Minh');
  await shopNav(page).getByRole('button',{name:'Phê duyệt AI',exact:true}).click();
  const product=page.locator('article').filter({hasText:'Gel làm sạch Bình Minh'});
  await product.getByRole('button',{name:'Xem và xử lý'}).click();
  const approval=page.getByRole('dialog',{name:'Duyệt đăng sản phẩm'});
  await approval.getByLabel('Lý do quyết định').fill('Đã kiểm tra bản và tác động trước khi đăng.');
  await capture(page,info,'40-phe-duyet');
  await approval.getByRole('button',{name:'Xác nhận quyết định'}).click();
  await expect(product.getByText('Đã thực thi',{exact:true}).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await create('MARKETING','Tinh chất Hổ Phách');
  await shopNav(page).getByRole('button',{name:'Phê duyệt AI',exact:true}).click();
  const marketing=page.locator('article').filter({hasText:'Bản nháp Facebook'});
  await marketing.getByRole('button',{name:'Xem và xử lý'}).click();
  const approveMarketing=page.getByRole('dialog',{name:'Bản nháp Facebook'});
  await approveMarketing.getByLabel('Lý do quyết định').fill('Duyệt phát hành mô phỏng.');
  await approveMarketing.getByRole('button',{name:'Xác nhận quyết định'}).click();
  await expect(marketing.getByText('Đã thực thi',{exact:true}).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await shopNav(page).getByRole('button',{name:'Quy trình',exact:true}).click();
  await page.getByRole('button',{name:'Bản nháp Facebook',exact:true}).click();
  await expect(page.getByText('Đã ghi chứng từ phát hành Facebook mô phỏng.')).toBeVisible();
  await capture(page,info,'41-ket-qua-marketing',true);
});

test('UX3-06 · Chủ shop chia sẻ trace giới hạn cho hỗ trợ nền tảng',async({page},info)=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'nep','owner');
  await nav(page).getByRole('button',{name:'Điều phối AI',exact:true}).click();
  await shopNav(page).getByRole('button',{name:'Quy trình',exact:true}).click();
  await page.getByRole('button',{name:'Tạo công việc AI',exact:true}).click();
  const flow=page.getByRole('dialog',{name:'Khởi tạo quy trình'});
  await flow.getByRole('button',{name:'Tạo quy trình AI',exact:true}).click();
  await expect(flow.getByText('Đã đưa quy trình vào hàng đợi.')).toBeVisible();
  await page.keyboard.press('Escape');
  await shopNav(page).getByRole('button',{name:'Hỗ trợ kỹ thuật',exact:true}).click();
  await page.getByRole('button',{name:'Gửi yêu cầu hỗ trợ AI'}).click();
  const ticket=page.getByRole('dialog',{name:'Yêu cầu hỗ trợ AI',exact:true});
  await ticket.getByRole('combobox',{name:'Workflow liên quan'}).selectOption({index:1});
  await ticket.getByRole('checkbox',{name:/Cho phép người xử lý/}).check();
  await ticket.getByRole('button',{name:'Gửi hỗ trợ AI',exact:true}).click();
  await expect(ticket.getByText('Đã gửi yêu cầu hỗ trợ.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'Thu hồi quyền xem trace'})).toBeVisible();
  await capture(page,info,'50-owner-ho-tro');
  await login(page,'atelier','admin');
  await nav(page).getByRole('button',{name:'Trung tâm AI',exact:true}).click();
  await platformNav(page).getByRole('button',{name:'Hỗ trợ kỹ thuật',exact:true}).click();
  await page.getByRole('button',{name:'Tiếp nhận hỗ trợ'}).click();
  await page.getByRole('button',{name:'Xem trace kỹ thuật'}).click();
  const trace=page.getByRole('dialog',{name:'Trace đã được chia sẻ'});
  await expect(trace.getByText('Đã ghi nhật ký truy cập.')).toBeVisible();
  await capture(page,info,'51-platform-trace');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Đóng yêu cầu'}).click();
  await expect(page.getByText('Đã đóng',{exact:true})).toBeVisible();
});

test('UX3-07 · Tải, lỗi, thử lại và hết phiên trong hội thoại',async({page,context})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await login(page,'nep','customer');
  expect(await page.evaluate(async()=>(await fetch('/api/ai-center/knowledge')).status)).toBe(403);
  let unblock!:()=>void;
  const failure=new Promise<void>(resolve=>{unblock=resolve;});
  let first=true;
  await page.route('**/api/ai-center/conversations',async route=>{
    if(first&&route.request().method()==='GET') {
      first=false;
      await failure;
      await route.abort('internetdisconnected');
    } else await route.continue();
  });
  await page.goto(web('nep'));
  const trigger=page.getByRole('button',{name:'Trò chuyện AI',exact:true});
  await trigger.focus();
  await page.keyboard.press('Enter');
  const chat=page.getByRole('dialog',{name:'Hội thoại tư vấn'});
  try {
    await expect(chat.getByText('Đang tải dữ liệu',{exact:true})).toBeVisible();
    expect(await chat.evaluate(dialog=>getComputedStyle(dialog).animationName)).toBe('none');
  } finally {unblock();}
  const retry=chat.getByRole('alert').filter({hasText:'Không kết nối được'});
  await expect(retry).toBeVisible();
  await retry.getByRole('button',{name:'Thử lại'}).click();
  await expect(retry).toBeHidden();
  await expect(chat.getByText('Mở một hội thoại để hỏi giá, tồn kho hoặc chính sách đổi trả.')).toBeVisible();
  await context.clearCookies({name:'atelier_session'});
  await chat.getByRole('button',{name:'Hội thoại mới'}).click();
  await expect(chat.getByRole('alert').filter({hasText:'Vui lòng đăng nhập.'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
