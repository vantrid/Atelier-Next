import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {expect,test,type Page} from '@playwright/test';

const port=process.env.ATELIER_E2E_WEB_PORT??'4081';
const recording=process.env.ATELIER_RECORD_RC2_QA==='1';
const screenshots='docs/ui-ux/screenshots/rc2';
const widths=[360,390,768,1024,1280,1440,1920];
const observations:Array<{screen:string;width:number;scrollWidth:number}>=[];
let accounts:Record<string,{email:string;password:string}>;
const url=(shop:string,path:string)=>'http://'+shop+'.localhost:'+port+path;
const menu=(page:Page,label:string)=>page.getByRole('navigation',{name:'Điều hướng quản lý'}).getByRole('button',{name:label,exact:true});

test.beforeAll(async()=>{
  accounts=JSON.parse(await readFile(join('.atelier','test-e2e-'+port,'demo-accounts.json'),'utf8'));
  if(recording) await mkdir(screenshots,{recursive:true});
});
test.afterAll(async()=>{
  if(recording) {
    const directory='docs/ui-ux/evidence/rc2';
    await mkdir(directory,{recursive:true});
    await writeFile(join(directory,'responsive.json'),JSON.stringify(observations,null,2)+'\n');
  }
});
async function login(page:Page,shop:string,role:'admin'|'owner'|'staff'|'customer') {
  const entry=accounts[role==='admin'?'admin':shop+role];
  await page.goto(url(shop,'/login'));
  await page.getByLabel('Email',{exact:true}).fill(entry.email);
  await page.getByLabel('Mật khẩu',{exact:true}).fill(entry.password);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(page).toHaveURL(url(shop,role==='customer'?'/account':'/'+role));
}
async function screen(page:Page,name:string,fullPage=true) {
  if(!recording) return;
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:join(screenshots,name+'.png'),animations:'disabled',fullPage});
}
async function checkWidths(page:Page,screen:string) {
  const current=page.viewportSize()!;
  for(const width of widths) {
    await page.setViewportSize({...current,width});
    const scrollWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
    expect(scrollWidth,screen+' '+width).toBeLessThanOrEqual(width);
    observations.push({screen,width,scrollWidth});
  }
  await page.setViewportSize(current);
}

test('RC2-UI-01 · chat hiển thị đúng nguồn, chờ nhân viên và hộp thư tiếp nhận',async({page,browser})=>{
  test.slow();
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.name));
  await page.setViewportSize({width:390,height:844});
  await login(page,'bep','customer');
  await page.goto(url('bep','/'));
  const launcher=page.getByRole('button',{name:'Trò chuyện AI',exact:true});
  await launcher.focus();
  await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Hội thoại tư vấn'});
  await dialog.getByRole('button',{name:'Hội thoại mới'}).click();
  await dialog.getByRole('textbox',{name:'Tin nhắn',exact:true}).fill('Tôi muốn tìm ấm điện dưới 600.000 đồng.');
  await dialog.getByRole('button',{name:'Gửi tin nhắn'}).click();
  await expect(dialog.getByRole('link',{name:'Ấm Dáng Mộc',exact:true}).first()).toBeVisible();
  await expect(dialog.getByText('Dữ liệu nghiệp vụ · xử lý xác định',{exact:true})).toBeVisible();
  await expect(dialog.getByText('Groq thật · dữ liệu mẫu')).toHaveCount(0);
  await checkWidths(page,'Shopping Assistant');
  await screen(page,'chat-mobile',false);
  await page.setViewportSize({width:1440,height:920});
  await screen(page,'chat-desktop',false);
  await dialog.getByRole('button',{name:'Chuyển nhân viên'}).click();
  await expect(dialog.getByText('Chờ tiếp nhận',{exact:true})).toBeVisible();
  await screen(page,'chat-handoff',false);

  const staff=await browser.newPage({viewport:{width:1440,height:920}});
  try {
    await login(staff,'bep','staff');
    await menu(staff,'Điều phối AI').click();
    await staff.getByRole('button',{name:'Hộp thư AI',exact:true}).click();
    await staff.getByRole('button',{name:/Khách hàng Bếp An.*Chờ tiếp nhận/}).first().click({timeout:12000});
    await expect(staff.getByText('Tôi muốn tìm ấm điện dưới 600.000 đồng.',{exact:true})).toBeVisible();
    await expect(staff.getByText('Dữ liệu nghiệp vụ · xử lý xác định',{exact:true})).toBeVisible();
    await checkWidths(staff,'Staff Inbox');
    await screen(staff,'staff-inbox');
    await staff.getByRole('button',{name:'Tiếp nhận hội thoại AI'}).click();
    await expect(staff.getByRole('textbox',{name:'Tin nhắn',exact:true})).toBeVisible();
    await staff.setViewportSize({width:390,height:844});
    await screen(staff,'staff-inbox-mobile');
    await staff.getByRole('textbox',{name:'Tin nhắn',exact:true}).fill('Nhân viên Bếp An đã tiếp nhận yêu cầu.');
    await staff.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();
    await expect(dialog.getByText('Nhân viên Bếp An đã tiếp nhận yêu cầu.',{exact:true})).toBeVisible();
  } finally {await staff.close();}
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
  expect(errors).toEqual([]);
});

test('RC2-UI-02 · các khu vực nghiệp vụ và cổng Groq hiển thị trạng thái quan sát được',async({page})=>{
  test.slow();
  await page.setViewportSize({width:1440,height:920});
  await login(page,'bep','owner');
  await menu(page,'Điều phối AI').click();
  await page.getByRole('button',{name:'Sản phẩm AI',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Sản phẩm từ phiếu nhận'})).toBeVisible();
  await checkWidths(page,'Product Center');
  await screen(page,'owner-product');
  await page.getByRole('button',{name:'Marketing',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Facebook mô phỏng',exact:true})).toBeVisible();
  await checkWidths(page,'Marketing Center');
  await screen(page,'owner-marketing');
  await page.getByRole('button',{name:'Phê duyệt AI',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Phê duyệt quy trình AI',exact:true})).toBeVisible();
  await checkWidths(page,'Approval Center');
  await screen(page,'owner-approval');
  await page.getByRole('button',{name:'Trợ lý chủ shop',exact:true}).click();
  await page.getByRole('button',{name:'Hôm nay doanh thu thế nào?',exact:true}).click();
  await page.getByRole('button',{name:'Hỏi trợ lý chủ shop',exact:true}).click();
  await expect(page.getByText('Dữ liệu nghiệp vụ · xử lý xác định',{exact:true})).toBeVisible();
  await checkWidths(page,'Owner Assistant');
  await screen(page,'owner-assistant');
  await page.setViewportSize({width:390,height:844});
  await screen(page,'owner-assistant-mobile');

  await page.setViewportSize({width:1440,height:920});
  await login(page,'atelier','admin');
  await menu(page,'Trung tâm AI').click();
  await page.getByRole('button',{name:'Groq Free Plan',exact:true}).click();
  await expect(page.getByText('Chờ kết quả Groq thật',{exact:true})).toBeVisible();
  await expect(page.getByText('Đang tắt',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Kiểm tra Groq bằng fixture'})).toBeDisabled();
  await expect(page.getByText('Phản hồi Groq thật với dữ liệu mẫu trong 24 giờ',{exact:true}).locator('..').getByText('0',{exact:true})).toBeVisible();
  await checkWidths(page,'Platform AI Control Center');
  await screen(page,'platform-groq');
  await page.setViewportSize({width:390,height:844});
  await screen(page,'platform-groq-mobile');
});
