import {normalizeSearch} from './knowledge.js';

export function shoppingIntent(note:string) {
  const plain=note.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d');
  const normalized=normalizeSearch(note);
  const budget=plain.match(/\b(?:duoi|toi da|khong qua|ngan sach(?: la)?)\s+(\d+(?:(?:[., ]\d{3})+|[.,]\d{1,2})?)\s*(trieu|tr\b|nghin|ngan|k\b|vnd|dong)?/);
  const unit=budget?.[2];
  const multiplier=unit==='trieu'||unit==='tr'?1000000:unit==='k'||unit==='nghin'||unit==='ngan'?1000:1;
  const amount=budget?Math.floor(Number(multiplier===1?budget[1].replace(/[., ]/g,''):budget[1].replace(',','.'))*multiplier):0;
  const maxPrice=Number.isSafeInteger(amount)&&amount>0&&amount<=1000000000?amount:undefined;
  const size=normalized.match(/\b(?:size|kich co)\s+(xs|s|m|l|xl|xxl|[0-9]{2})\b/)?.[1];
  const compare=/\b(so sanh|khac nhau|hai lua chon)\b/.test(normalized);
  const order=/\b(don hang|don cua|van don|giao toi dau|trang thai don)\b/.test(normalized);
  const policy=/\b(chinh sach|doi tra|tra hang|doi size|hoan tien|van chuyen|giao hang|thanh toan|bao hanh)\b/.test(normalized);
  const checkout=/\b(thanh toan|checkout|bao gia|dat hang)\b/.test(normalized)&&!order&&!/\b(chinh sach|phuong thuc)\b/.test(normalized);
  const medical=/\b(chan doan|tri benh|tri mun|dieu tri|thuoc|di ung nang)\b/.test(normalized);
  const source=budget?plain.replace(budget[0],' '):plain;
  const query=source.replace(/\b(?:mot bo|di choi|cho minh|giup minh|so sanh|kich co|size)\b/g,' ').trim().slice(0,180);
  return {normalized,query,maxPrice,size,compare,order,policy,checkout,medical,
    agent:((order||policy||medical||/\b(khieu nai|tranh chap)\b/.test(normalized))&&!checkout?'SUPPORT':'SHOPPING') as 'SUPPORT'|'SHOPPING'};
}
