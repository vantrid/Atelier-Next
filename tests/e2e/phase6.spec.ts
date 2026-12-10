import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {expect,test,type Page} from '@playwright/test';

const port=process.env.ATELIER_E2E_WEB_PORT??'4081';
const record=process.env.ATELIER_RECORD_RELEASE_QA==='1';
const shots='docs/ui-ux/screenshots/phase-06';
const evidence='docs/ui-ux/evidence/phase-06';
const widths=[360,390,768,1024,1280,1440,1920];
const web=(shop:string,path='/')=>'http://'+shop+'.localhost:'+port+path;
let accounts:Record<string,{email:string;password:string}>;
const measurements:{screen:string;width:number;body:number;height:number}[]=[];
const contrastSamples:{screen:string;ratio:number}[]=[];
const nav=(page:Page,label:string)=>page.getByRole('navigation',{name:'Điều hướng quản lý'}).getByRole('button',{name:label,exact:true});

test.beforeAll(async()=>{
  accounts=JSON.parse(await readFile(join('.atelier','test-e2e-'+port,'demo-accounts.json'),'utf8'));
  if(record) {await mkdir(shots,{recursive:true});await mkdir(evidence,{recursive:true});}
});
test.afterAll(async()=>{
  if(record) {
    await writeFile(join(evidence,'responsive.json'),JSON.stringify(measurements,null,2)+'\n');
    await writeFile(join(evidence,'contrast.json'),JSON.stringify(contrastSamples,null,2)+'\n');
  }
});

async function login(page:Page,shop:string,role:'customer'|'staff'|'owner'|'admin') {
  const credentials=accounts[role==='admin'?'admin':shop+role];
  await page.goto(web(shop,'/login'));
  await page.getByLabel('Email',{exact:true}).fill(credentials.email);
  await page.getByLabel('Mật khẩu',{exact:true}).fill(credentials.password);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(page).toHaveURL(web(shop,role==='customer'?'/account':'/'+role));
}
async function snapshot(page:Page,name:string,fullPage=true) {
  if(!record) return;
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:join(shots,name+'.png'),animations:'disabled',fullPage});
}
async function responsive(page:Page,screen:string) {
  const original=page.viewportSize()!;
  for(const width of widths) {
    await page.setViewportSize({width,height:original.height});
    const body=await page.evaluate(()=>document.documentElement.scrollWidth);
    expect(body,screen+' · '+width).toBeLessThanOrEqual(width);
    measurements.push({screen,width,body,height:original.height});
  }
  await page.setViewportSize(original);
}
async function headingContrast(page:Page,screen:string) {
  const ratio=await page.getByRole('heading',{level:1}).evaluate(heading=>{
    const channels=(value:string)=>value.match(/[\d.]+/g)?.map(Number)??[];
    const luminosity=(value:number[])=>value.slice(0,3).map(channel=>{
      const n=channel/255;
      return n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4;
    }).reduce((sum,channel,index)=>sum+channel*[0.2126,0.7152,0.0722][index],0);
    const front=channels(getComputedStyle(heading).color);
    let back=[255,255,255];
    for(let node:Element|null=heading;node;node=node.parentElement) {
      const color=channels(getComputedStyle(node).backgroundColor);
      if(color.length===3||color[3]===1) {back=color;break;}
    }
    const [a,b]=[luminosity(front),luminosity(back)].sort((x,y)=>y-x);
    return Math.round((a+0.05)/(b+0.05)*100)/100;
  });
  expect(ratio,screen).toBeGreaterThanOrEqual(4.5);
  contrastSamples.push({screen,ratio});
}
test('C3-03 · tên truy cập, tương phản và điều hướng modal bằng bàn phím',async({browser})=>{
  const observations=[];
  for(const [shop,role] of [['nep','customer'],['bep','staff'],['moc','owner'],['atelier','admin']] as const) {
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    try {
      await page.goto(web(shop,'/login'));
      for(const label of ['Email','Mật khẩu']) await expect(page.getByLabel(label,{exact:true})).toBeEditable();
      await expect.poll(async()=>page.getByRole('main').ariaSnapshot()).toContain('textbox "Email"');
      await login(page,shop,role);
      if(role==='customer') await page.goto(web(shop));
      await headingContrast(page,'C3-03 '+role);
      await page.keyboard.press('Tab');
      const skip=page.getByRole('link',{name:role==='customer'?'Đến nội dung cửa hàng':'Đến nội dung quản lý',exact:true});
      await expect(skip).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('main')).toBeFocused();
      if(role==='customer') {
        const trigger=page.getByRole('button',{name:'Trò chuyện AI',exact:true});
        await trigger.focus();
        await page.keyboard.press('Space');
        const dialog=page.getByRole('dialog',{name:'Hội thoại tư vấn'});
        await expect(dialog.getByRole('button',{name:'Đóng',exact:true})).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(dialog.getByRole('button',{name:'Hội thoại mới'})).toBeFocused();
        await page.keyboard.press('Enter');
        const composer=dialog.getByRole('textbox',{name:'Tin nhắn',exact:true});
        await expect(composer).toBeEditable();
        await expect(dialog.getByRole('log',{name:'Tin nhắn hội thoại'})).toHaveAttribute('aria-live','polite');
        await expect.poll(async()=>dialog.ariaSnapshot()).toContain('textbox "Tin nhắn"');
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
      }
      observations.push({role,shop,width:390,loginLabels:true,skipFocus:true,headingContrast:contrastSamples.at(-1)?.ratio,
        chatKeyboard:role==='customer'?'PASS':'NOT APPLICABLE'});
    } finally {await page.close();}
  }
  const folder=process.env.ATELIER_COMPLETION_EVIDENCE;
  if(folder) {
    await mkdir(folder,{recursive:true});
    await writeFile(join(folder,'accessibility-follow-up.json'),JSON.stringify(observations,null,2)+'\n');
  }
});

async function json<T>(page:Page,route:string):Promise<T> {
  return page.evaluate(async path=>{
    const response=await fetch('/api/'+path);
    if(!response.ok) throw new Error('API '+response.status);
    return response.json();
  },route);
}
function observe(page:Page) {
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.name));
  return errors;
}

test('UX6-01 · ba storefront, tìm kiếm, lọc, nhãn ảnh và responsive',async({page})=>{
  test.slow();
  const errors=observe(page);
  await page.setViewportSize({width:1440,height:920});
  const fixtures=[['nep','Mộc mạc trong từng nếp vải','Áo linen Nắng'],
    ['moc','Dưỡng da mỗi ngày, nhẹ nhàng','Tinh chất Hổ Phách'],
    ['bep','Ấm nước cho những buổi sáng chậm','Ấm Dáng Mộc']];
  for(const [shop,title,product] of fixtures) {
    await page.goto(web(shop));
    await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
    expect(await page.locator('img:not([alt])').count()).toBe(0);
    await responsive(page,shop+' home');
    await snapshot(page,shop+'-desktop');
    await page.setViewportSize({width:390,height:844});
    await snapshot(page,shop+'-mobile');
    await page.setViewportSize({width:1440,height:920});
    await page.goto(web(shop,'/products'));
    await expect(page.getByRole('heading',{name:product,exact:true})).toBeVisible();
    await headingContrast(page,shop+' catalog');
    await responsive(page,shop+' catalog');
    await snapshot(page,shop+'-catalog');
  }
  await page.getByRole('link',{name:'1500 W',exact:true}).click();
  await expect(page).toHaveURL(/facet=cong-suat/);
  await expect(page.getByRole('heading',{name:'Ấm Dáng Mộc',exact:true})).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  const filters=page.getByRole('button',{name:'Bộ lọc',exact:true});
  await filters.focus();
  await page.keyboard.press('Enter');
  const drawer=page.getByRole('dialog',{name:'Lọc sản phẩm'});
  await expect(drawer).toBeVisible();
  await expect(drawer.getByLabel('Thuộc tính')).toHaveValue('cong-suat');
  await snapshot(page,'bep-filter-mobile',false);
  await page.keyboard.press('Escape');
  await expect(filters).toBeFocused();
  await page.goto(web('bep','/products?q=khong-co-mat-hang-tuong-ung'));
  await expect(page.getByRole('heading',{name:'Chưa tìm thấy sản phẩm'})).toBeVisible();
  expect(errors).toEqual([]);
});

test('UX6-02 · đồ gia dụng từ giỏ tới giao COD và cổng nhân viên',async({page,browser})=>{
  test.slow();
  const errors=observe(page);
  await page.setViewportSize({width:390,height:844});
  await login(page,'bep','customer');
  await page.goto(web('bep'));
  await page.getByRole('button',{name:'Trò chuyện AI',exact:true}).click();
  const chat=page.getByRole('dialog',{name:'Hội thoại tư vấn'});
  await chat.getByRole('button',{name:'Hội thoại mới'}).click();
  await chat.getByRole('textbox',{name:'Tin nhắn',exact:true}).fill('Tìm ấm điện dưới 700.000 đồng');
  await chat.getByRole('button',{name:'Gửi tin nhắn'}).click();
  await expect(chat.getByRole('link',{name:'Ấm Dáng Mộc',exact:true}).first()).toBeVisible();
  await responsive(page,'bep chat');
  await snapshot(page,'bep-chat-mobile',false);
  await chat.getByRole('button',{name:'Chuyển nhân viên',exact:true}).click();
  await expect(chat.getByText('Chờ tiếp nhận',{exact:true})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'Trò chuyện AI',exact:true})).toBeFocused();
  await page.goto(web('bep','/products'));
  await page.getByRole('heading',{name:'Ấm Dáng Mộc',exact:true}).getByRole('link').click();
  await expect(page.getByRole('heading',{name:'Ấm Dáng Mộc',exact:true})).toBeVisible();
  await expect(page.getByRole('img',{name:'Ấm Dáng Mộc',exact:true}).first()).toBeVisible();
  await responsive(page,'bep product');
  await snapshot(page,'bep-product-mobile');
  await page.getByRole('button',{name:'Thêm vào giỏ',exact:true}).click();
  await expect(page.getByText('Đã thêm sản phẩm vào giỏ.',{exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Giỏ hàng',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Giỏ hàng',exact:true})).toBeVisible();
  const checkout=page.getByRole('link',{name:'Tiến hành thanh toán'});
  await expect(checkout).toBeVisible();
  await responsive(page,'bep cart');
  await snapshot(page,'bep-cart-mobile');
  await checkout.click();
  await page.getByRole('combobox',{name:'Chọn địa chỉ'}).selectOption({index:1});
  await page.getByRole('radio',{name:/Giao hàng thủ công/}).check();
  await page.getByRole('radio',{name:/Thanh toán khi nhận hàng/}).check();
  await page.getByRole('button',{name:'Tính tổng đơn'}).click();
  await expect(page.getByRole('button',{name:'Xác nhận đặt hàng'})).toBeVisible();
  await responsive(page,'bep checkout');
  await snapshot(page,'bep-checkout-mobile');
  await page.getByRole('button',{name:'Xác nhận đặt hàng'}).click();
  await expect(page).toHaveURL(/\/orders\/[a-f0-9-]{36}$/);
  const heading=page.getByRole('heading',{name:/Đơn AT-/});
  const order=(await heading.textContent())!.replace('Đơn ','');
  await snapshot(page,'bep-order-mobile');
  const staff=await browser.newPage({viewport:{width:1440,height:920}});
  const staffErrors=observe(staff);
  try {
    await login(staff,'bep','staff');
    await expect(staff.getByRole('heading',{name:'Khu vực nhân viên'})).toBeVisible();
    await headingContrast(staff,'staff overview');
    await expect(nav(staff,'Dịch vụ nền tảng')).toHaveCount(0);
    await expect(nav(staff,'Tài chính và báo cáo')).toHaveCount(0);
    await snapshot(staff,'staff-overview');
    await nav(staff,'Đơn hàng').click();
    await staff.getByRole('button',{name:order,exact:true}).click();
    await expect(staff.getByRole('heading',{name:'Đơn '+order,exact:true})).toBeVisible();
    await responsive(staff,'staff order');
    for(const [name,status,code] of [
      ['Xác nhận đơn','Đã xác nhận'],['Bắt đầu chuẩn bị','Đang chuẩn bị'],
      ['Xác nhận đóng gói','Đã đóng gói'],['Bàn giao vận chuyển','Đã bàn giao','QA-DRILL-COD'],
      ['Xác nhận giao thành công','Đã giao'],
    ]) {
      await staff.getByRole('button',{name,exact:true}).click();
      const dialog=staff.getByRole('dialog',{name,exact:true});
      if(code) await dialog.getByLabel('Mã vận đơn thủ công').fill(code);
      await dialog.getByRole('button',{name:'Xác nhận thao tác'}).click();
      await expect(staff.locator('.order-hero .panel-heading').getByText(status,{exact:true})).toBeVisible();
    }
    await snapshot(staff,'staff-order');
    await nav(staff,'Nhập hàng').click();
    await expect(staff.getByRole('heading',{name:'Nhập hàng',exact:true}).first()).toBeVisible();
    await snapshot(staff,'staff-purchases');
    await nav(staff,'Hội thoại khách hàng').click();
    await expect(staff.getByText('Chưa có hội thoại.',{exact:true})).toBeVisible();
    await snapshot(staff,'staff-inbox');
    await nav(staff,'Điều phối AI').click();
    await staff.getByRole('button',{name:'Hộp thư AI',exact:true}).click();
    await staff.getByRole('button',{name:/Khách hàng Bếp An/}).click({timeout:12000});
    await expect(staff.getByRole('button',{name:'Tiếp nhận hội thoại AI'})).toBeVisible();
    await responsive(staff,'staff ai inbox');
    await snapshot(staff,'staff-ai-handoff');
    await staff.getByRole('button',{name:'Tiếp nhận hội thoại AI'}).click();
    await expect(staff.getByRole('textbox',{name:'Tin nhắn',exact:true})).toBeVisible();
    expect(staffErrors).toEqual([]);
  } finally {await staff.close();}
  await page.reload();
  await expect(page.getByText('Đã giao',{exact:true}).first()).toBeVisible();
  await page.goto(web('bep','/account'));
  await expect(page.getByRole('link',{name:order,exact:true})).toBeVisible();
  await snapshot(page,'bep-account-mobile');
  expect(errors).toEqual([]);
});

test('UX6-03 · chủ shop và quản trị xem đúng dữ liệu, quyền và trạng thái phát hành',async({page})=>{
  test.slow();
  const errors=observe(page);
  await page.setViewportSize({width:1440,height:920});
  await login(page,'bep','owner');
  await expect(page.getByRole('heading',{name:'Quản lý cửa hàng',exact:true})).toBeVisible();
  await headingContrast(page,'owner overview');
  await responsive(page,'owner overview');
  await snapshot(page,'owner-overview');
  await nav(page,'Tài chính và báo cáo').click();
  await expect(page.getByRole('heading',{name:'Chứng từ kinh doanh',exact:true})).toBeVisible();
  await responsive(page,'owner finance');
  await snapshot(page,'owner-finance');
  await nav(page,'Dịch vụ nền tảng').click();
  await expect(page.getByRole('heading',{name:'Gói dịch vụ cửa hàng',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Professional · v1'})).toBeVisible();
  await responsive(page,'owner service');
  await snapshot(page,'owner-service');
  await page.setViewportSize({width:390,height:844});
  await snapshot(page,'owner-service-mobile');
  const code=await page.evaluate(async()=> (await fetch('/api/platform/saas/readiness')).status);
  expect(code).toBe(404);
  await page.setViewportSize({width:1440,height:920});
  await login(page,'atelier','admin');
  await expect(page.getByRole('heading',{name:'Tổng quan nền tảng',exact:true})).toBeVisible();
  await snapshot(page,'admin-overview');
  await nav(page,'Tên miền').click();
  await expect(page.getByRole('row').filter({hasText:'bep.localhost'})).toBeVisible();
  await snapshot(page,'admin-domains');
  await nav(page,'Trung tâm AI').click();
  await page.getByRole('button',{name:'Groq Free Plan',exact:true}).click();
  await expect(page.getByText('Đang tắt',{exact:true})).toBeVisible();
  await snapshot(page,'admin-groq');
  await nav(page,'Sẵn sàng phát hành').click();
  await expect(page.getByRole('heading',{name:'Kiểm tra trên cụm đang chạy'})).toBeVisible();
  await headingContrast(page,'admin release');
  await expect(page.getByText('Merchant thanh toán',{exact:true})).toBeVisible();
  const assessment=await json<{items:{id:string;status:string}[]}>(page,'platform/saas/readiness');
  expect(assessment.items.find(row=>row.id==='REL-07')?.status).toBe('BLOCKED');
  expect(assessment.items.find(row=>row.id==='REL-12')?.status).toBe('BLOCKED');
  await responsive(page,'admin release');
  await page.emulateMedia({reducedMotion:'reduce'});
  await snapshot(page,'admin-release');
  await page.setViewportSize({width:390,height:844});
  await snapshot(page,'admin-release-mobile');
  expect(errors).toEqual([]);
});
