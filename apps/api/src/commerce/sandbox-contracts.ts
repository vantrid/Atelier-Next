import {createHmac,timingSafeEqual} from 'node:crypto';
import {isIP} from 'node:net';
import {z} from 'zod';
import {Failure} from '../errors.js';

const paymentPage='https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const transactionApi='https://sandbox.vnpayment.vn/merchant_webapi/api/transaction';
const shippingApi='https://dev-online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/';
const wireDate=z.string().regex(/^\d{14}$/);
const compactId=z.string().regex(/^[A-Za-z0-9_-]{1,50}$/);
const merchantCode=z.string().regex(/^[A-Z0-9]{8}$/);
const transactionNo=z.string().regex(/^[1-9]\d{0,14}$/);
const vnpRequestId=z.string().regex(/^[A-Za-z0-9]{1,32}$/);
const dong=z.number().int().nonnegative().max(9_999_999_999);
const ghnCod=z.number().int().min(0).max(50_000_000);
const percent=(text:string)=>encodeURIComponent(text).replace(/[!'()*~]/g,char=>'%'+char.charCodeAt(0).toString(16).toUpperCase()).replaceAll('%20','+');
const encoded=(fields:Record<string,string>)=>Object.keys(fields).sort().map(key=>percent(key)+'='+percent(fields[key])).join('&');
const sign=(text:string,secret:string)=>createHmac('sha512',secret).update(text).digest('hex');
const invalid=()=>new Failure(400,'SANDBOX_CONTRACT_INVALID','Dữ liệu tích hợp thử nghiệm không đúng hợp đồng.');
type Merchant={code:string;secret:string;returnUrl:string};
type Pay={reference:string;amountVnd:number;createdAt:string;expiresAt:string;ip:string;orderType:string};
function verifiedMerchant(input:Merchant) {
  if(!merchantCode.safeParse(input.code).success||input.secret.length<16) throw invalid();
  let url:URL;
  try {url=new URL(input.returnUrl);} catch {throw invalid();}
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash) throw invalid();
  return url.toString();
}

/** Builds an instruction for a Sandbox merchant. Callers must supply a tenant-owned, verified return URL. */
export function vnPaySandboxPayment(merchant:Merchant,payment:Pay) {
  const returnUrl=verifiedMerchant(merchant);
  if(!compactId.safeParse(payment.reference).success||!dong.safeParse(payment.amountVnd).success||
    payment.amountVnd<5000||!wireDate.safeParse(payment.createdAt).success||!wireDate.safeParse(payment.expiresAt).success||
    payment.createdAt>=payment.expiresAt||!isIP(payment.ip)||!/^[a-z0-9]{1,20}$/.test(payment.orderType)) throw invalid();
  const query=encoded({vnp_Version:'2.1.0',vnp_Command:'pay',vnp_TmnCode:merchant.code,vnp_Amount:String(BigInt(payment.amountVnd)*100n),
    vnp_CreateDate:payment.createdAt,vnp_ExpireDate:payment.expiresAt,vnp_Locale:'vn',vnp_CurrCode:'VND',
    vnp_IpAddr:payment.ip,vnp_TxnRef:payment.reference,vnp_OrderInfo:'Thanh toan don '+payment.reference,
    vnp_OrderType:payment.orderType,vnp_ReturnUrl:returnUrl});
  return paymentPage+'?'+query+'&vnp_SecureHash='+sign(query,merchant.secret);
}

const ipnReply=z.object({vnp_TmnCode:merchantCode,vnp_TxnRef:compactId,vnp_Amount:z.string().regex(/^\d{1,12}$/),
  vnp_ResponseCode:z.string().regex(/^\d{2}$/),vnp_TransactionStatus:z.string().regex(/^\d{2}$/),
  vnp_TransactionNo:z.string().regex(/^\d{1,15}$/)});
export function vnPaySandboxNotice(merchant:Merchant,query:URLSearchParams,order:{reference:string;amountVnd:number}) {
  verifiedMerchant(merchant);
  const values:Record<string,string>=Object.create(null);
  for(const [key,value] of query) {
    if(!/^vnp_[A-Za-z]{1,40}$/.test(key)||value.length>1024||Object.hasOwn(values,key)||Object.keys(values).length>=30) throw invalid();
    values[key]=value;
  }
  const signature=values.vnp_SecureHash;
  delete values.vnp_SecureHash;
  delete values.vnp_SecureHashType;
  if(!signature||!(/^[a-f0-9]{128}$/i.test(signature))||
    !timingSafeEqual(Buffer.from(signature,'hex'),Buffer.from(sign(encoded(values),merchant.secret),'hex'))) throw invalid();
  const parsed=ipnReply.safeParse(values);
  if(!parsed.success||!dong.safeParse(order.amountVnd).success||parsed.data.vnp_TmnCode!==merchant.code||
    parsed.data.vnp_TxnRef!==order.reference||BigInt(parsed.data.vnp_Amount)!==BigInt(order.amountVnd)*100n) throw invalid();
  const packet=parsed.data;
  const captured=packet.vnp_ResponseCode==='00'&&packet.vnp_TransactionStatus==='00'&&packet.vnp_TransactionNo!=='0';
  return {reference:order.reference,amountVnd:order.amountVnd,providerTransaction:packet.vnp_TransactionNo,
    outcome:captured?'SUCCEEDED':'UNCERTAIN',requiresReconciliation:!captured} as const;
}

/** ReturnUrl is only a display route. These instructions are for a server-side transport approved later. */
export function vnPaySandboxQuery(merchant:Merchant,input:{requestId:string;reference:string;transactionDate:string;createdAt:string;ip:string}) {
  verifiedMerchant(merchant);
  if(!vnpRequestId.safeParse(input.requestId).success||!compactId.safeParse(input.reference).success||
    !wireDate.safeParse(input.transactionDate).success||!wireDate.safeParse(input.createdAt).success||!isIP(input.ip)) throw invalid();
  const body={vnp_RequestId:input.requestId,vnp_Version:'2.1.0',vnp_Command:'querydr',vnp_TmnCode:merchant.code,
    vnp_TxnRef:input.reference,vnp_OrderInfo:'Doi soat '+input.reference,vnp_TransactionDate:input.transactionDate,
    vnp_CreateDate:input.createdAt,vnp_IpAddr:input.ip};
  const checksum=[body.vnp_RequestId,body.vnp_Version,body.vnp_Command,body.vnp_TmnCode,
    body.vnp_TxnRef,body.vnp_TransactionDate,body.vnp_CreateDate,body.vnp_IpAddr,body.vnp_OrderInfo].join('|');
  return {url:transactionApi,method:'POST',body:{...body,vnp_SecureHash:sign(checksum,merchant.secret)}} as const;
}

const refundRequest=z.strictObject({
  requestId:vnpRequestId,reference:compactId,providerTransaction:transactionNo,transactionDate:wireDate,createdAt:wireDate,
  actorReference:z.string().regex(/^[A-Za-z0-9@.]{1,80}$/),ip:z.string(),amountVnd:dong,paidVnd:dong,refundableVnd:dong,
}).refine(value=>value.amountVnd>0&&value.amountVnd<=value.refundableVnd&&value.refundableVnd<=value.paidVnd&&
  isIP(value.ip)!==0&&value.createdAt>=value.transactionDate);

/** Prepare a Sandbox request from an approved refund and a server-side settlement snapshot. */
export function vnPaySandboxRefund(merchant:Merchant,input:unknown) {
  verifiedMerchant(merchant);
  const parsed=refundRequest.safeParse(input);
  if(!parsed.success) throw invalid();
  const value=parsed.data;
  const body={vnp_RequestId:value.requestId,vnp_Version:'2.1.0',vnp_Command:'refund',vnp_TmnCode:merchant.code,
    vnp_TransactionType:value.amountVnd===value.paidVnd?'02':'03',vnp_TxnRef:value.reference,
    vnp_Amount:String(BigInt(value.amountVnd)*100n),vnp_TransactionNo:value.providerTransaction,
    vnp_TransactionDate:value.transactionDate,vnp_CreateBy:value.actorReference,vnp_CreateDate:value.createdAt,
    vnp_IpAddr:value.ip,vnp_OrderInfo:'Hoan tien '+value.reference};
  const checksum=[body.vnp_RequestId,body.vnp_Version,body.vnp_Command,body.vnp_TmnCode,body.vnp_TransactionType,
    body.vnp_TxnRef,body.vnp_Amount,body.vnp_TransactionNo,body.vnp_TransactionDate,body.vnp_CreateBy,
    body.vnp_CreateDate,body.vnp_IpAddr,body.vnp_OrderInfo].join('|');
  return {url:transactionApi,method:'POST',body:{...body,vnp_SecureHash:sign(checksum,merchant.secret)}} as const;
}

const replyFields=['vnp_ResponseId','vnp_Command','vnp_ResponseCode','vnp_Message','vnp_TmnCode','vnp_TxnRef',
  'vnp_Amount','vnp_BankCode','vnp_PayDate','vnp_TransactionNo','vnp_TransactionType','vnp_TransactionStatus','vnp_OrderInfo'] as const;
const replyOptional=z.string().max(1024).optional();
const transactionReply=z.object({
  vnp_ResponseId:compactId,vnp_Command:z.enum(['querydr','refund']),vnp_ResponseCode:z.string().regex(/^\d{2}$/),
  vnp_Message:z.string().max(1024),vnp_TmnCode:merchantCode,vnp_TxnRef:compactId,vnp_Amount:z.string().regex(/^\d{1,12}$/),
  vnp_BankCode:replyOptional,vnp_PayDate:replyOptional,vnp_TransactionNo:replyOptional,
  vnp_TransactionType:z.enum(['01','02','03']),vnp_TransactionStatus:z.string().regex(/^\d{2}$/),
  vnp_OrderInfo:replyOptional,vnp_PromotionCode:replyOptional,vnp_PromotionAmount:replyOptional,
  vnp_SecureHash:z.string().regex(/^[a-f\d]{128}$/i),
});
export function vnPaySandboxTransaction(merchant:Merchant,response:unknown,expected:{
  command:'querydr'|'refund';reference:string;amountVnd:number;type:'01'|'02'|'03';providerTransaction?:string;
}) {
  verifiedMerchant(merchant);
  const parsed=transactionReply.safeParse(response);
  if(!parsed.success||!dong.safeParse(expected.amountVnd).success) throw invalid();
  const row=parsed.data;
  const checksum=replyFields.map(field=>row[field]??'');
  if(expected.command==='querydr') checksum.push(row.vnp_PromotionCode??'',row.vnp_PromotionAmount??'');
  if(!timingSafeEqual(Buffer.from(row.vnp_SecureHash,'hex'),Buffer.from(sign(checksum.join('|'),merchant.secret),'hex'))||
    row.vnp_Command!==expected.command||row.vnp_TmnCode!==merchant.code||row.vnp_TxnRef!==expected.reference||
    BigInt(row.vnp_Amount)!==BigInt(expected.amountVnd)*100n||row.vnp_TransactionType!==expected.type||
    (expected.providerTransaction&&row.vnp_TransactionNo!==expected.providerTransaction)) throw invalid();
  return {responseId:row.vnp_ResponseId,providerTransaction:row.vnp_TransactionNo??null,
    outcome:row.vnp_ResponseCode==='00'&&row.vnp_TransactionStatus==='00'&&transactionNo.safeParse(row.vnp_TransactionNo).success
      ?'SUCCEEDED':'UNCERTAIN'} as const;
}

const ghnFeeInput=z.discriminatedUnion('system',[
  z.strictObject({system:z.literal('TWO_LEVEL'),wardId:z.number().int().positive(),address:z.string().trim().min(8).max(400)}),
  z.strictObject({system:z.literal('LEGACY'),districtId:z.number().int().positive(),wardCode:z.string().regex(/^[A-Z0-9]{1,15}$/)}),
]);
const parcel=z.strictObject({weight:z.number().int().min(1).max(19_999),length:z.number().int().min(1).max(200),
  width:z.number().int().min(1).max(200),height:z.number().int().min(1).max(200)});
function ghnHeaders(shop:{id:number;token:string}) {
  if(!Number.isSafeInteger(shop.id)||shop.id<=0||!/^[A-Za-z0-9_-]{16,200}$/.test(shop.token)) throw invalid();
  return {Token:shop.token,ShopId:String(shop.id),'Content-Type':'application/json'};
}
export function ghnSandboxFee(shop:{id:number;token:string},data:unknown,packageSize:unknown) {
  const address=ghnFeeInput.parse(data);
  const box=parcel.parse(packageSize);
  const target=address.system==='TWO_LEVEL'
    ?{is_new_to_address:true,to_ward_id_v2:address.wardId,to_address_v2:address.address}
    :{is_new_to_address:false,to_district_id:address.districtId,to_ward_code:address.wardCode};
  return {url:shippingApi+'fee',method:'POST',headers:ghnHeaders(shop),body:{...target,...box,service_type_id:2}} as const;
}
export function ghnSandboxTracking(shop:{id:number;token:string},orderCode:string) {
  if(!compactId.safeParse(orderCode).success) throw invalid();
  return {url:shippingApi+'detail?'+new URLSearchParams({order_code:orderCode}),method:'GET',headers:ghnHeaders(shop)} as const;
}
const shipmentInput=z.strictObject({
  clientCode:compactId,recipient:z.string().trim().min(2).max(100),phone:z.string().regex(/^\+?\d{9,13}$/),
  address:z.string().trim().min(8).max(400),ward:z.string().trim().min(2).max(100),
  province:z.string().trim().min(2).max(100),district:z.string().trim().min(2).max(100).optional(),
  location:z.enum(['TWO_LEVEL','LEGACY']),contents:z.string().trim().min(2).max(200),
  payer:z.enum(['SHOP','CUSTOMER']),codVnd:ghnCod,size:parcel,
}).refine(value=>value.location==='LEGACY'?!!value.district:!value.district);
/** Produce a staging request after a staff dispatch decision. No network operation is performed here. */
export function ghnSandboxShipment(shop:{id:number;token:string},value:unknown) {
  const input=shipmentInput.parse(value);
  return {url:shippingApi+'create',method:'POST',headers:ghnHeaders(shop),body:{
    client_order_code:input.clientCode,to_name:input.recipient,to_phone:input.phone,to_address:input.address,
    to_ward_name:input.ward,to_province_name:input.province,is_new_to_address:input.location==='TWO_LEVEL',
    ...(input.district?{to_district_name:input.district}:{}),
    payment_type_id:input.payer==='SHOP'?1:2,required_note:'KHONGCHOXEMHANG',cod_amount:input.codVnd,
    service_type_id:2,content:input.contents,...input.size,
  }} as const;
}
export function ghnSandboxCancel(shop:{id:number;token:string},orderCode:string,action:'cancel'|'return'='cancel') {
  if(!compactId.safeParse(orderCode).success) throw invalid();
  return {url:'https://dev-online-gateway.ghn.vn/shiip/public-api/v2/switch-status/'+action,
    method:'POST',headers:ghnHeaders(shop),body:{order_codes:[orderCode]}} as const;
}
const deliveryPacket=z.object({code:z.literal(200),data:z.object({shop_id:z.number().int().positive(),
  order_code:compactId,client_order_code:compactId,status:z.string().max(50),cod_amount:ghnCod,
  is_cod_collected:z.boolean(),is_cod_transferred:z.boolean()})});
const mapped={
  ready_to_pick:'READY',picking:'READY',picked:'DISPATCHED',delivering:'IN_TRANSIT',delivered:'DELIVERED',
  delivery_fail:'FAILED',waiting_to_return:'RETURNING',return:'RETURNING',returning:'RETURNING',returned:'RETURNED',cancel:'CANCELLED',
} as const;
/** Normalize a trusted tracking response. Unverified callbacks should only trigger a tracking request. */
export function ghnSandboxObservation(match:{shopId:number;orderCode:string;clientCode:string;codVnd:number},response:unknown) {
  const parsed=deliveryPacket.safeParse(response);
  if(!parsed.success) throw invalid();
  const data=parsed.data.data;
  if(data.shop_id!==match.shopId||data.order_code!==match.orderCode||data.client_order_code!==match.clientCode||
    data.cod_amount!==match.codVnd||(data.is_cod_transferred&&!data.is_cod_collected)) throw invalid();
  const status=Object.hasOwn(mapped,data.status)?mapped[data.status as keyof typeof mapped]:'REVIEW';
  return {status,orderCode:data.order_code,codVnd:data.cod_amount,collected:data.is_cod_collected,transferred:data.is_cod_transferred};
}
