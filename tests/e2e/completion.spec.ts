import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {expect, test} from '@playwright/test';

const widths=[360,390,768,1024,1280,1440,1920];
const port=process.env.ATELIER_E2E_WEB_PORT??'4081';
const output=process.env.ATELIER_COMPLETION_EVIDENCE;
const screens=[
  {id:'nep',host:'nep',path:'/',heading:'Mộc mạc trong từng nếp vải',skip:'Đến nội dung cửa hàng'},
  {id:'moc',host:'moc',path:'/',heading:'Dưỡng da mỗi ngày, nhẹ nhàng',skip:'Đến nội dung cửa hàng'},
  {id:'bep',host:'bep',path:'/',heading:'Ấm nước cho những buổi sáng chậm',skip:'Đến nội dung cửa hàng'},
  {id:'staff',host:'bep',path:'/staff',role:'bepstaff',heading:'Khu vực nhân viên',skip:'Đến nội dung quản lý'},
  {id:'owner',host:'bep',path:'/owner',role:'bepowner',heading:'Quản lý cửa hàng',skip:'Đến nội dung quản lý'},
  {id:'admin',host:'atelier',path:'/admin',role:'admin',heading:'Tổng quan nền tảng',skip:'Đến nội dung quản lý'},
];

test('C10-C03 · ba nhãn hàng, bốn khu vực, bàn phím và reduced motion',async({browser})=>{
  test.slow();
  const accounts=JSON.parse(await readFile(join('.atelier','test-e2e-'+port,'demo-accounts.json'),'utf8'));
  const observations=[];
  if(output) await mkdir(join(output,'screens'),{recursive:true});
  for(const screen of screens) {
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.name));
    const origin='http://'+screen.host+'.localhost:'+port;
    try {
      if(screen.role){
        const account=accounts[screen.role];
        await page.goto(origin+'/login');
        await page.getByLabel('Email',{exact:true}).fill(account.email);
        await page.getByLabel('Mật khẩu',{exact:true}).fill(account.password);
        await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
        await page.waitForURL(origin+screen.path);
      }
      expect((await page.goto(origin+screen.path))?.status()).toBe(200);
      await expect(page.getByRole('heading',{name:screen.heading,exact:true}).first()).toBeVisible();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link',{name:screen.skip,exact:true})).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('main')).toBeFocused();
      if(screen.role) {
        const profile=page.getByRole('button',{name:/^Tài khoản /}).first();
        await profile.press('Enter');
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button',{name:'Đăng xuất'})).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(profile).toBeFocused();
        await expect(profile).toHaveAttribute('aria-expanded','false');
      }
      const reduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches&&
        getComputedStyle(document.documentElement).scrollBehavior==='auto');
      expect(reduced).toBe(true);
      for(const width of widths) {
        await page.setViewportSize({width,height:900});
        const scrollWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
        expect(scrollWidth,screen.id+' '+width).toBeLessThanOrEqual(width);
        observations.push({screen:screen.id,width,scrollWidth,reducedMotion:reduced,skipLink:true});
        if(output&&(width===390||width===1440)) {
          await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0);});
          await page.screenshot({path:join(output,'screens',screen.id+'-'+width+'.png'),animations:'disabled'});
        }
      }
      expect(errors).toEqual([]);
    } finally {await page.close();}
  }
  if(output) await writeFile(join(output,'ui.json'),JSON.stringify(observations,null,2)+'\n');
});

test('C3-04 · đổi giữa đăng ký và đăng nhập không giữ lại mật khẩu',async({page})=>{
  await page.goto('http://bep.localhost:'+port+'/login');
  const field=page.getByLabel('Mật khẩu',{exact:true});
  await field.fill('placeholder');
  await page.getByRole('button',{name:'Tạo tài khoản khách hàng'}).click();
  await expect(field).toHaveValue('');
  await expect(field).toHaveAccessibleDescription('Dùng từ 12 đến 128 ký tự.');
  await field.fill('placeholder');
  await page.getByRole('button',{name:/Đã có tài khoản/}).click();
  await expect(field).toHaveValue('');
});
