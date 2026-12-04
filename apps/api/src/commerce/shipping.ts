import type { DeliveryMethod, ShopSettings } from '@atelier/contracts';
import { conflict, Failure } from '../errors.js';

type ShippingAdapter = {enabled:(config:ShopSettings)=>boolean;fee:(config:ShopSettings)=>number;tracking:(orderId:string,input?:string)=>string};

export const SHIPPING_ADAPTERS:Record<DeliveryMethod,ShippingAdapter> = {
  MANUAL:{enabled:c=>c.manualShipping,fee:c=>c.manualFee,tracking:(_id,input)=>{
    if(!input) throw new Failure(400,'TRACKING_REQUIRED','Nhập mã vận đơn thủ công.');
    return input;
  }},
  GHN_MOCK:{enabled:c=>c.ghnMock&&['local','staging'].includes(process.env.ATELIER_MODE??''),fee:c=>c.ghnFee,tracking:id=>'GHN-DEMO-'+id.slice(0,12).toUpperCase()},
};

export function shippingFee(config:ShopSettings,delivery:DeliveryMethod) {
  const adapter=SHIPPING_ADAPTERS[delivery];
  if(!adapter.enabled(config)) throw conflict('Phương thức giao hàng đã thay đổi. Vui lòng chọn lại.');
  return adapter.fee(config);
}
