import {createHmac,timingSafeEqual} from 'node:crypto';
import type {Input,PaymentMethod,ShopSettings,paymentNotice} from '@atelier/contracts';

type Notice=Input<typeof paymentNotice>;
type Unsigned=Omit<Notice,'signature'>;
function sign(fields:Unsigned,secret:string) {
  const data=[fields.amount,fields.eventId,fields.merchant,fields.outcome,fields.reference]
    .map(value=>encodeURIComponent(String(value))).join('&');
  return createHmac('sha512',secret).update(data).digest('hex');
}
export const vnPayMock={
  sign,
  build(merchantCode:string,reference:string,vnd:number,outcome:Notice['outcome'],secret:string):Notice {
    const fields={merchant:merchantCode,reference,amount:vnd*100,eventId:reference+'-'+outcome,outcome};
    return {...fields,signature:sign(fields,secret)};
  },
  verifies(input:Notice,secret:string) {
    return timingSafeEqual(Buffer.from(input.signature,'hex'),Buffer.from(sign(input,secret),'hex'));
  },
};

type PaymentProviderAdapter={
  enabled:(config:ShopSettings)=>boolean;
  initialStatus:'COD_PENDING'|'AWAITING';
  reservationMinutes:number;
  collectOnDelivery:boolean;
  callback?:typeof vnPayMock;
};
export const PAYMENT_ADAPTERS={
  COD:{enabled:config=>config.cod,initialStatus:'COD_PENDING',reservationMinutes:1440,collectOnDelivery:true},
  VNPAY_MOCK:{enabled:config=>config.onlineMock&&['local','staging'].includes(process.env.ATELIER_MODE??''),initialStatus:'AWAITING',
    reservationMinutes:15,collectOnDelivery:false,callback:vnPayMock},
} satisfies Record<PaymentMethod,PaymentProviderAdapter>;
