import {createInterface} from 'node:readline/promises';
export const visible=process.argv.includes('--show');
export async function pause(page,label){
 if(!visible)return;
 const terminal=createInterface({input:process.stdin,output:process.stdout});
 try{
  await page.bringToFront();
  console.log('Dữ liệu mẫu · '+label+' · '+page.url());
  await terminal.question('Nhấn Enter trong cửa sổ này để tiếp tục. ');
 }finally{terminal.close()}
}
