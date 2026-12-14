import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {join} from 'node:path';
import sharp from 'sharp';
import {expect} from '@playwright/test';

export async function exercise({owner,staff,admin,store,browser,catalog,mark,out,accounts,control,settled,current,database}){
 const v=current;
 const token=()=>({epoch:v().epoch,digest:v().digest});
 const run=async(change,error)=>{
  const dto={...token(),change};
  const result=await owner.api('studio',dto,error);
  if(!error){assert.equal(result.metrics.pending,1);await settled('ACTIVE')}
 };
 const shop=await browser.newPage({baseURL:store});
 shop.setDefaultTimeout(9000);
 const request=async(path,body,status=200)=>{
  const response=await shop.request.fetch(store+'/api/'+path,{method:body?'POST':'GET',headers:{'x-atelier-client':'1',origin:store},data:body});
  assert.equal(response.status(),status,path+' '+response.status());
  return response;
 };
 await request('login',accounts.fashion);
 if(v().state==='READ_ONLY'){await control('lock');await settled('ACTIVE')}
 await control('sync');
 const studio=()=>v().snapshot.studio;
 // A failed run may leave a draft. Only retire this test's own fixture records.
 for(const d of studio().drafts)if(d.design.sku.startsWith('M2-'))await run({op:'DISCARD',id:d.design.id});
 for(const p of v().snapshot.items)if(p.sku.startsWith('M2-'))await run({op:'ARCHIVE',id:p.id});
 const source=await catalog(),initial=studio(),code=randomUUID().slice(0,6),sku='M2-'+code;
 const group='Vải '+code;
 if(process.argv.includes('forms')){
  const ui=owner.page;
  await ui.reload();
  const press=name=>ui.getByRole('button',{name,exact:true}).click();
  await press('Tạo sản phẩm');
  const title='Mẫu biểu '+code;
  for(const [label,value] of [['Tên mẫu',title],['SKU sản phẩm',sku+'-UI'],['Mô tả mẫu','Bản nháp trên trình duyệt'],['Mã biến thể',sku+'-UI-M'],['Màu','Kem'],['Cỡ','M']]){
   await ui.getByLabel(label,{exact:true}).fill(value);
  }
  await press('Thêm ảnh vào album');
  await ui.getByLabel('Màu liên kết',{exact:true}).fill('Kem');
  await press('Kiểm tra và lưu nháp');
  const article=ui.getByRole('article').filter({hasText:title});
  await expect(article).toBeVisible({timeout:15000});
  await settled('ACTIVE');
  const saved=studio().drafts.find(x=>x.design.name===title);
  assert.equal(saved.design.variants[0].sku,sku+'-UI-M');
  assert(!saved.offer);
  assert.deepEqual(await catalog(),source);
  ui.once('dialog',dialog=>dialog.accept());
  await article.getByRole('button',{name:'Bỏ bản nháp'}).click();
  await expect(article).toHaveCount(0,{timeout:15000});
  await settled('ACTIVE');
  assert(!studio().drafts.some(x=>x.design.id===saved.design.id));
  mark('owner.ui.create+variant+album+draft+discard');
 }
 const groups=[group,...initial.groups.filter(x=>x!==group)];
 await run({op:'GROUPS',groups:[...groups,group]},409);
 await run({op:'GROUPS',groups:[group]},409);
 await staff.api('studio',{...token(),change:{op:'GROUPS',groups}},403);
 await run({op:'GROUPS',groups});
 const profile={logo:'/products/demo/bag.webp',tagline:'Bộ sưu tập thử '+code,about:'Gió & nắng <b>mẫu</b>',contact:'Quầy thử',showContact:true};
 await run({op:'PROFILE',profile});
 const bytes=await sharp({create:{width:440,height:620,channels:3,background:'#284760'}}).png().toBuffer();
 const upload={...token(),data:bytes.toString('base64'),mime:'image/png'};
 await staff.api('asset',upload,403);
 await owner.api('asset',{...upload,mime:'image/jpeg'},409);
 await owner.api('asset',{...upload,data:'AAAA'},409);
 const image=await owner.api('asset',upload);
 assert.equal(image.width,440);
 const options=['Xanh','Kem'].flatMap(color=>['M','L'].map(size=>({id:randomUUID(),sku:sku+'-'+color+'-'+size,size,color})));
 const id=randomUUID();
 const design={id,sku,name:'Áo thử '+code,description:'Vải <strong>nhẹ</strong> & thoáng',category:group,variants:options,
  photos:[{url:image.url,alt:'Xanh <em>biển</em>',color:'Xanh'},{url:'/products/demo/shirt.webp',alt:'Sơ mi kem',color:'Kem'}]};
 for(const bad of [{sku:source[0].sku},{variants:[...options,options[0]]},{photos:[design.photos[0]]},{photos:[{...design.photos[1],url:'/products/demo/missing.webp'}]}])
  await run({op:'DRAFT',design:{...design,...bad}},409);
 await run({op:'DRAFT',design:{...design,price:1}},400);
 await run({op:'DRAFT',design});
 await run({op:'PUBLISH',id},409);
 await admin.api('control',{action:'release',...token()},409);
 assert.deepEqual(await catalog(),source);
 mark('draft.price-blocked+inventory-owner+validation');
 const offer=(await (await request('manage/lab-offers')).json()).find(x=>x.id===id);
 assert.equal(offer.variants.length,4);
 const offerBody={id,version:offer.version,price:420000,lines:options.map((x,i)=>({id:x.id,stock:i+1}))};
 await request('manage/lab-offers',{...offerBody,version:randomUUID()},409);
 if(process.argv.includes('forms')){
  await shop.route('**/*',r=>new URL(r.request().url()).origin===store?r.continue():r.abort());
  await shop.goto('/app/settings');
  await shop.getByRole('button',{name:'Tải lại bản nháp'}).click();
  const form=shop.locator('form').filter({hasText:design.name});
  await form.locator('input[name="price"]').fill('420000');
  for(const line of offerBody.lines)await form.locator('input[name="'+line.id+'"]').fill(String(line.stock));
  await form.getByRole('button',{name:'Xác nhận giá và tồn mẫu'}).click();
  await expect(form.getByText('Đã có dữ liệu bán hàng.')).toBeVisible();
  assert.equal((await (await request('manage/lab-offers')).json()).find(x=>x.id===id).ready,true);
  mark('fashion.ui.offer+four-stocks');
 }else await request('manage/lab-offers',offerBody);
 await request('manage/lab-offers',offerBody,409);
 await run({op:'PUBLISH',id},409);
 await control('sync');
 assert.equal(studio().drafts.find(d=>d.design.id===id).offer.price,420000);
 await owner.page.reload();
 const article=owner.page.getByRole('article').filter({hasText:design.name});
 owner.page.once('dialog',dialog=>dialog.accept());
 await article.getByRole('button',{name:'Duyệt và công bố'}).click();
 await expect(owner.page.getByRole('heading',{name:design.name,exact:true})).toBeVisible({timeout:15000});
 await settled('ACTIVE');
 const item=async()=> (await catalog()).find(p=>p.id===id);
 const live=await item();
 assert.equal(live.price,420000);
 assert.deepEqual(live.variants,options.map((x,i)=>({...x,stock:i+1})));
 assert.equal(live.images.length,2);
 const file=await shop.request.get(store+image.url);
 assert.equal(file.status(),200);
 assert.equal(createHash('sha256').update(await file.body()).digest('hex'),image.sha);
 const thumb=await shop.request.get(store+live.images[0].thumbnail);
 assert.equal(thumb.status(),200);
 assert((await sharp(await thumb.body()).metadata()).width<=256);
 await database.query('BEGIN');
 try{
  await database.query("SELECT set_config('atelier.tenant_id',$1,true)",[v().tenant]);
  const mapped=await database.query("SELECT target_id FROM external_ids WHERE source_id=ANY($1)",[[id,...options.map(x=>x.id)]]);
  assert.equal(new Set(mapped.rows.map(row=>row.target_id)).size,5);
 }finally{await database.query('ROLLBACK')}
 mark('published.4variants.assets.mapping',{sha:image.sha,stock:live.variants.map(x=>x.stock),price:live.price});
 const client=await browser.newPage({reducedMotion:'reduce'});
 client.setDefaultTimeout(9000);
 await client.route('**/*',r=>new URL(r.request().url()).origin===store?r.continue():r.abort());
 await client.goto(store+'/shop');
 await expect(client.getByText(profile.tagline,{exact:true})).toBeVisible();
 await expect(client.getByText(profile.about,{exact:true})).toBeVisible();
 await client.getByRole('button',{name:group,exact:true}).click();
 await client.getByRole('button',{name:'Xem '+design.name,exact:true}).click();
 await expect(client.getByRole('dialog')).toBeVisible();
 assert(client.url().includes(id));
 await client.goBack();
 await expect(client.getByRole('dialog')).toHaveCount(0);
 await client.goForward();
 await expect(client.getByRole('dialog')).toBeVisible();
 await client.reload();
 await expect(client.getByText(design.description,{exact:true})).toBeVisible();
 await client.getByRole('radio',{name:'M · Kem',exact:true}).check();
 await expect(client.locator('.gallery-main')).toHaveAttribute('alt','Sơ mi kem');
 await client.getByRole('radio',{name:'L · Xanh',exact:true}).check();
 await expect(client.locator('.gallery-main')).toHaveAttribute('alt',design.photos[0].alt);
 for(const width of [360,375,390,768,1024,1280,1440,1920]){
  for(const page of [client,owner.page]){
   await page.setViewportSize({width,height:900});
   await page.keyboard.press('Tab');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&!!document.activeElement),'width '+width+' '+page.url());
  }
  if([375,1440].includes(width))await client.screenshot({path:join(out,'color-'+width+'.png')});
 }
 await client.getByRole('button',{name:'Thêm vào giỏ',exact:true}).click();
 await client.keyboard.press('Escape');
 await client.goto(store+'/cart');
 await expect(client.locator('.cart-row')).toHaveCount(1);
 mark('responsive+color+deep-link+cart+text');
 await run({op:'GROUPS',groups:initial.groups},409);
 await run({op:'DRAFT',design:{...design,variants:options.slice(1)}},409);
 const changed={...design,name:design.name+' mới',photos:[...design.photos].reverse(),category:initial.groups[0]};
 await run({op:'DRAFT',design:changed});
 await run({op:'PUBLISH',id});
 const revised=await item();
 assert.equal(revised.name,changed.name);assert.equal(revised.image,changed.photos[0].url);
 assert.equal(revised.price,live.price);assert.deepEqual(revised.variants,live.variants);
 await run({op:'ARCHIVE',id});
 assert(!await item());
 await run({op:'RESTORE',id});
 assert.equal((await item()).sku,sku);
 await run({op:'ARCHIVE',id});
 await run({op:'GROUPS',groups:initial.groups});
 await run({op:'PROFILE',profile:initial.profile});
 const old=token();
 await control('release');await settled('READ_ONLY');
 await owner.api('studio',{...old,change:{op:'RESTORE',id}},409);
 assert.deepEqual(await catalog(),source);
 mark('archive+restore+price-and-stock+release');
}
