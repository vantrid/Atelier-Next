import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {expect,test,type Page} from '@playwright/test';
import type {ServicePlan,ServiceStatement,OwnerServiceView,WebsiteProvisioning} from '@atelier/contracts';

const port=process.env.ATELIER_E2E_WEB_PORT??'4081';
const record=process.env.ATELIER_RECORD_SAAS_QA==='1';
const photos='docs/ui-ux/screenshots/phase-05';
const evidence='docs/ui-ux/evidence/phase-05';
const widths=[360,390,768,1024,1280,1440,1920];
const web=(shop:string,path='/')=>'http://'+shop+'.localhost:'+port+path;
const nav=(page:Page,name:string)=>page.getByRole('navigation',{name:'Điều hướng quản lý'}).getByRole('button',{name,exact:true});
const base='platform/saas';
const password='Fixture-Demo-User-2026';
let users:Record<string,{email:string;password:string}>;
const pageErrors=new WeakMap<Page,string[]>();
test.beforeAll(async()=>{
  users=JSON.parse(await readFile(join('.atelier','test-e2e-'+port,'demo-accounts.json'),'utf8'));
  if(record) {await mkdir(photos,{recursive:true});await mkdir(evidence,{recursive:true});}
});
test.beforeEach(({page})=>{
  const errors:string[]=[];
  pageErrors.set(page,errors);
  page.on('pageerror',error=>errors.push(error.name));
});
test.afterEach(({page})=>expect(pageErrors.get(page)).toEqual([]));
async function login(page:Page,shop:string,role:'owner'|'admin'|'staff',override?:{email:string;password:string}) {
  const user=override??users[role==='admin'?'admin':shop+role];
  await page.goto(web(shop,'/login'));
  await page.getByLabel('Email',{exact:true}).fill(user.email);
  await page.getByLabel('Mật khẩu',{exact:true}).fill(user.password);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(page).toHaveURL(web(shop,'/'+role));
}
async function request<T>(page:Page,path:string,method='GET',body?:unknown):Promise<T> {
  return page.evaluate(async({path,method,body})=>{
    const res=await fetch('/api/'+path,{method,headers:method==='GET'?undefined:{'Content-Type':'application/json'},
      body:method==='GET'?undefined:JSON.stringify(body)});
    if(!res.ok) throw new Error('Fixture API '+res.status);
    return res.json();
  },{path,method,body});
}
async function resize(page:Page,name:string) {
  const prior=page.viewportSize()!;
  const samples=[];
  for(const width of widths) {
    await page.setViewportSize({width,height:prior.height});
    const scrollWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
    expect(scrollWidth,name+' '+width).toBeLessThanOrEqual(width);
    samples.push({width,scrollWidth});
  }
  await page.setViewportSize(prior);
  if(record) await writeFile(join(evidence,name+'.json'),JSON.stringify(samples,null,2)+'\n');
}
async function shot(page:Page,name:string,fullPage=true) {
  if(!record) return;
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:join(photos,name+'.png'),animations:'disabled',fullPage});
}

test('UX5-01 · tạo website đồ gia dụng, quay lại bước, xem trước và bàn giao',async({page})=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'atelier','admin');
  await nav(page,'Website').click();
  await page.getByRole('button',{name:'Tạo website SaaS'}).click();
  const next=()=>page.getByRole('button',{name:'Tiếp tục',exact:true}).click();
  await page.getByLabel('Họ tên chủ shop').fill('Chủ shop thử nghiệm');
  await page.getByLabel('Email chủ shop').fill('owner@saas-preview.example');
  await next();
  await page.getByLabel('Tên website').fill('Góc Bếp An');
  await page.getByLabel('Mã cửa hàng').fill('goc-bep-an');
  await next();
  await page.getByRole('radio',{name:/Đồ gia dụng/}).check();
  await next();
  await expect(page.getByText('Đồ gia dụng và thông số',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Quay lại'}).click();
  await expect(page.getByRole('radio',{name:/Đồ gia dụng/})).toBeChecked();
  await next();await next();
  await page.getByLabel('Logo chữ').fill('Góc Bếp An');
  await page.getByLabel('Tiêu đề trang chủ').fill('Một căn bếp gọn gàng');
  await resize(page,'website-wizard');
  await shot(page,'01-website-wizard');
  await page.setViewportSize({width:390,height:844});await shot(page,'02-website-wizard-mobile');
  await page.setViewportSize({width:1440,height:920});
  await next();
  await page.getByLabel('Tên miền riêng tùy chọn').fill('goc-bep-an.example');
  await next();await next();
  const offers=await request<ServicePlan[]>(page,base+'/plans');
  const business=offers.find(plan=>plan.code==='business')!;
  const planInput=page.getByRole('combobox',{name:'Gói dịch vụ',exact:true});
  await planInput.selectOption(business.id);
  await expect(planInput).toHaveValue(business.id);
  await page.getByLabel('Số ngày dùng thử').fill('0');
  await next();
  await page.getByLabel('Hạn mức AI mỗi tháng').fill('5000');
  await next();
  await expect(page.getByText('goc-bep-an.localhost',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Xác nhận tạo website'}).click();
  await expect(page.getByRole('heading',{name:/Góc Bếp An đã sẵn sàng để bàn giao/})).toBeVisible();
  await shot(page,'03-website-handover');
  await page.getByRole('button',{name:'Hiện liên kết kích hoạt'}).click();
  const activation=await page.getByRole('link',{name:'Mở liên kết kích hoạt tài khoản'}).getAttribute('href');
  const owner=await page.context().newPage();
  try {
    await owner.goto(activation!);
    await owner.getByLabel('Mật khẩu mới').fill(password);
    await owner.getByRole('button',{name:'Kích hoạt tài khoản'}).click();
    await expect(owner.getByText('Tài khoản chủ shop đã được kích hoạt.')).toBeVisible();
    await owner.goto(web('goc-bep-an'));
    await expect(owner.getByRole('heading',{name:'Một căn bếp gọn gàng'})).toBeVisible();
    await expect(owner.getByRole('link',{name:'Thiết bị bếp',exact:true})).toBeVisible();
    await shot(owner,'04-homeware-storefront');
    await owner.setViewportSize({width:390,height:844});
    await resize(owner,'homeware-storefront');
    await shot(owner,'05-homeware-storefront-mobile');
  } finally {await owner.close();}
  await nav(page,'Tên miền').click();
  const pending=page.getByRole('row').filter({hasText:'goc-bep-an.example'});
  await expect(pending).toContainText('Chờ TXT');
  await expect(pending).toContainText('Chưa kiểm tra');
  await resize(page,'domain-registry');
  await shot(page,'06-domain-registry');
});

test('UX5-02 · chứng từ, thanh toán và đối soát nội bộ qua hai vai trò',async({page})=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'atelier','admin');
  const plans=await request<ServicePlan[]>(page,base+'/plans');
  const plan=plans.find(row=>row.code==='business')!;
  const provisioned=await request<WebsiteProvisioning>(page,base+'/websites','POST',{
    key:crypto.randomUUID(),slug:'qa-dich-vu',name:'Studio Dịch Vụ QA',template:'FASHION_EDITORIAL',planVersionId:plan.id,aiLimit:2000,
    owner:{name:'Chủ shop QA',email:'owner@atelier-service.example'},
    brand:{logo:'Dịch Vụ QA',headline:'Cửa hàng kiểm thử dịch vụ',description:'Dữ liệu thử nghiệm',accent:'#46513b',font:'editorial',layout:'split'},
  });
  const tenant=provisioned.website.id;
  const owner=await page.context().newPage();
  try {
    await owner.goto(web('qa-dich-vu','/activate#'+provisioned.activation!.code));
    await owner.getByLabel('Mật khẩu mới').fill(password);
    await owner.getByRole('button',{name:'Kích hoạt tài khoản'}).click();
    await expect(owner.getByText('Tài khoản chủ shop đã được kích hoạt.')).toBeVisible();
    await login(owner,'qa-dich-vu','owner',{email:'owner@atelier-service.example',password});
    await nav(owner,'Dịch vụ nền tảng').click();
    await expect(owner.getByText('Chưa có chứng từ trong kỳ này.')).toBeVisible();
    const service=await request<OwnerServiceView>(owner,'saas/service');
    const started=Date.now();
    await nav(page,'Chứng từ và đối soát').click();
    await expect(page.getByRole('heading',{name:'Chứng từ theo cửa hàng'})).toBeVisible();
    await page.getByRole('button',{name:'Xem Studio Dịch Vụ QA',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Studio Dịch Vụ QA',exact:true})).toBeVisible();
    if(record) await writeFile(join(evidence,'billing-interaction.json'),JSON.stringify({action:'Vào chứng từ rồi mở cửa hàng',
      elapsedMs:Date.now()-started,browser:'Microsoft Edge',viewport:'1440x920',conditions:'loopback production build, egress off'},null,2));
    await page.getByRole('button',{name:'Lập chứng từ',exact:true}).click();
    const invoice=page.getByRole('dialog',{name:'Chốt chứng từ thử nghiệm'});
    await invoice.getByLabel('Kỳ thanh toán').selectOption(service.service.period!.id);
    await invoice.getByRole('button',{name:'Chốt chứng từ',exact:true}).click();
    await expect(invoice.getByText('Đã chốt chứng từ nội bộ.',{exact:true})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button',{name:'Lập chứng từ'})).toBeFocused();
    await expect(page.locator('.metric').filter({hasText:'Công nợ nội bộ'})).toContainText('490.000');
    await resize(page,'billing-center');
    await shot(page,'07-platform-billing');
    const start=owner.getByRole('button',{name:/Xem chứng từ/}).first();
    await nav(owner,'Tổng quan').click();await nav(owner,'Dịch vụ nền tảng').click();
    await start.click();
    const customerDoc=owner.getByRole('dialog',{name:'Chứng từ dịch vụ nội bộ'});
    await expect(customerDoc.getByText('AI đủ điều kiện tính phí')).toBeVisible();
    const [download]=await Promise.all([owner.waitForEvent('download'),customerDoc.getByRole('link',{name:'Tải chứng từ CSV'}).click()]);
    expect(download.suggestedFilename()).toBe('atelier-service.csv');
    await customerDoc.getByRole('button',{name:'Tạo thanh toán mô phỏng'}).click();
    await expect(customerDoc.getByText('Chờ xác nhận',{exact:true})).toBeVisible();
    await shot(owner,'08-owner-billing',false);
    await owner.keyboard.press('Escape');
    await resize(owner,'service-center');
    await owner.setViewportSize({width:390,height:844});
    await shot(owner,'09-service-center-mobile');
    await page.getByRole('button',{name:/Xem chứng từ/}).first().click();
    const staffDoc=page.getByRole('dialog',{name:'Chứng từ dịch vụ nội bộ'});
    await staffDoc.getByRole('button',{name:'Ghi thất bại'}).click();
    await expect(staffDoc.getByText('Thất bại',{exact:true})).toBeVisible();
    await owner.getByRole('button',{name:/Xem chứng từ/}).first().click();
    await customerDoc.getByRole('button',{name:'Tạo thanh toán mô phỏng'}).click();
    await expect(customerDoc.getByText('Chờ xác nhận',{exact:true})).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:/Xem chứng từ/}).first().click();
    await staffDoc.getByRole('button',{name:'Chưa rõ kết quả'}).press('Enter');
    await expect(staffDoc.getByRole('status').filter({hasText:'Không thanh toán lại'})).toBeVisible();
    await expect(staffDoc.getByRole('button',{name:'Chưa rõ kết quả'})).toHaveCount(0);
    await staffDoc.getByRole('button',{name:'Xác nhận thành công'}).click();
    await expect(staffDoc.getByText('Thành công',{exact:true})).toBeVisible();
    await expect(page.locator('.metric').filter({hasText:'Đã đối soát mock'})).toContainText('490.000');
    await shot(page,'10-reconciled-statement',false);
    const current=await request<{statements:ServiceStatement[]}>(page,base+'/shops/'+tenant);
    expect(current.statements[0].state).toBe('SETTLED');
  } finally {await owner.close();}
});

test('UX5-03 · chủ shop gửi hỗ trợ, quản trị tiếp nhận và nhân viên bị giới hạn quyền',async({page,browser})=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await page.emulateMedia({reducedMotion:'reduce'});
  await login(page,'nep','owner');
  await nav(page,'Dịch vụ nền tảng').click();
  const trigger=page.getByRole('button',{name:'Tạo yêu cầu hỗ trợ'});
  await trigger.focus();await page.keyboard.press('Enter');
  const form=page.getByRole('dialog',{name:'Gửi yêu cầu hỗ trợ'});
  await form.getByLabel('Chủ đề').fill('Kiểm tra tên miền thử nghiệm');
  await form.getByLabel('Nội dung').fill('Cần đối chiếu TXT DNS cho website.');
  await form.getByRole('button',{name:'Gửi hỗ trợ',exact:true}).click();
  await expect(form.getByText('Đã mở yêu cầu hỗ trợ.')).toBeVisible();
  await page.keyboard.press('Escape');await expect(trigger).toBeFocused();
  const admin=await browser.newPage({viewport:{width:1440,height:920}});
  try {
    await login(admin,'atelier','admin');await nav(admin,'Hỗ trợ dịch vụ').click();
    await admin.getByRole('button',{name:'Tiếp nhận yêu cầu',exact:true}).first().click();
    await admin.getByLabel('Phản hồi hỗ trợ').fill('Đã tiếp nhận. Vui lòng chuẩn bị bản ghi TXT.');
    await admin.getByRole('button',{name:'Gửi phản hồi',exact:true}).click();
    await expect(admin.getByText('Đã tiếp nhận. Vui lòng chuẩn bị bản ghi TXT.',{exact:true})).toBeVisible();
    await resize(admin,'support-center');await shot(admin,'11-support-center');
  } finally {await admin.close();}
  await page.context().clearCookies();
  await login(page,'nep','staff');
  await expect(nav(page,'Dịch vụ nền tảng')).toHaveCount(0);
  expect(await page.evaluate(async()=> (await fetch('/api/saas/service')).status)).toBe(403);
  await resize(page,'staff-workspace');await shot(page,'12-staff-workspace');
});
