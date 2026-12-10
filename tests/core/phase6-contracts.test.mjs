import {expect,test} from 'vitest';
import {createHmac,randomBytes} from 'node:crypto';
import {ghnSandboxCancel,ghnSandboxFee,ghnSandboxObservation,ghnSandboxShipment,ghnSandboxTracking,
  vnPaySandboxNotice,vnPaySandboxPayment,vnPaySandboxQuery,vnPaySandboxRefund} from '../../apps/api/dist/commerce/sandbox-contracts.js';
import {sandboxTransport} from '../../apps/api/dist/commerce/sandbox-transport.js';

const vnpFixture={reference:'AT-2026-QA',amountVnd:510000,createdAt:'20261205120100',
  expiresAt:'20261205121600',ip:'127.0.0.1',orderType:'other'};
const fakeMerchant=()=>({code:'FIXTURE1',secret:randomBytes(32).toString('hex'),returnUrl:'https://shop.example/payment/result'});
test('P6-04 · VNPAY Sandbox contract giữ VND, merchant và tham chiếu giao dịch',()=>{
  const merchant=fakeMerchant();
  const url=new URL(vnPaySandboxPayment(merchant,vnpFixture));
  expect(url.origin).toBe('https://sandbox.vnpayment.vn');
  expect(url.pathname).toBe('/paymentv2/vpcpay.html');
  expect(url.searchParams.get('vnp_Amount')).toBe('51000000');
  expect(url.searchParams.get('vnp_TmnCode')).toBe(merchant.code);
  const query=vnPaySandboxQuery(merchant,{requestId:'FIXTUREQUERY',reference:vnpFixture.reference,
    createdAt:vnpFixture.expiresAt,transactionDate:vnpFixture.createdAt,ip:vnpFixture.ip});
  expect(query.body).toMatchObject({vnp_Command:'querydr',vnp_TmnCode:merchant.code,vnp_TxnRef:vnpFixture.reference});
  expect(query.body.vnp_SecureHash).toMatch(/^[a-f0-9]{128}$/);
  const fields=new URLSearchParams({
    vnp_Amount:'51000000',vnp_ResponseCode:'00',vnp_TmnCode:merchant.code,
    vnp_TransactionNo:'123456',vnp_TransactionStatus:'00',vnp_TxnRef:vnpFixture.reference,
  });
  fields.sort();
  const signed=createHmac('sha512',merchant.secret).update(fields.toString()).digest('hex');
  fields.set('vnp_SecureHash',signed);
  const matched=vnPaySandboxNotice(merchant,fields,vnpFixture);
  expect(matched).toMatchObject({outcome:'SUCCEEDED',providerTransaction:'123456',amountVnd:510000});
  expect(()=>vnPaySandboxNotice(merchant,fields,{...vnpFixture,amountVnd:510001})).toThrow();
  expect(()=>vnPaySandboxNotice(fakeMerchant(),fields,vnpFixture)).toThrow();
});
test('C10-B01 · hoàn Sandbox ký đúng trường, giữ trần số tiền còn có thể hoàn',()=>{
  const merchant=fakeMerchant();
  const payment={requestId:'REFUND2026120801',reference:vnpFixture.reference,providerTransaction:'123456',
    transactionDate:vnpFixture.createdAt,createdAt:vnpFixture.expiresAt,ip:'127.0.0.1',actorReference:'staff.fixture',
    paidVnd:510000,refundableVnd:510000,amountVnd:510000};
  const full=vnPaySandboxRefund(merchant,payment);
  expect(full.body).toMatchObject({vnp_Command:'refund',vnp_TransactionType:'02',vnp_Amount:'51000000',vnp_TmnCode:merchant.code});
  const partial=vnPaySandboxRefund(merchant,{...payment,requestId:'REFUND2026120802',refundableVnd:100000,amountVnd:100000});
  expect(partial.body).toMatchObject({vnp_TransactionType:'03',vnp_Amount:'10000000'});
  const fields=['REFUND2026120802','2.1.0','refund',merchant.code,'03',vnpFixture.reference,'10000000','123456',
    payment.transactionDate,'staff.fixture',payment.createdAt,'127.0.0.1','Hoan tien '+vnpFixture.reference];
  expect(partial.body.vnp_SecureHash).toBe(createHmac('sha512',merchant.secret).update(fields.join('|')).digest('hex'));
  expect(()=>vnPaySandboxRefund(merchant,{...payment,refundableVnd:100000})).toThrow();
  expect(()=>vnPaySandboxRefund(merchant,{...payment,requestId:'R'.repeat(33)})).toThrow();
});
test('P6-05 · GHN staging contract hỗ trợ địa chỉ hai cấp và phân biệt thu COD với đối soát',()=>{
  const shop={id:1911,token:randomBytes(32).toString('hex')};
  const size={weight:500,length:24,width:18,height:18};
  const fee=ghnSandboxFee(shop,{system:'TWO_LEVEL',wardId:12001,address:'10 Đường Mẫu, phường Mẫu'},size);
  expect(new URL(fee.url).origin).toBe('https://dev-online-gateway.ghn.vn');
  expect(fee.headers.ShopId).toBe('1911');
  expect(fee.body).toMatchObject({to_ward_id_v2:12001,is_new_to_address:true,service_type_id:2,weight:500});
  expect(fee.body).not.toHaveProperty('to_district_id');
  expect(ghnSandboxFee(shop,{system:'LEGACY',districtId:12,wardCode:'QA15'},size).body).toMatchObject({to_district_id:12,to_ward_code:'QA15'});
  expect(new URL(ghnSandboxTracking(shop,'QAORD1').url).searchParams.get('order_code')).toBe('QAORD1');
  const packing=ghnSandboxShipment(shop,{clientCode:'QA-123',recipient:'Khách fixture',phone:'0900000000',
    address:'10 Đường Mẫu',ward:'Phường Mẫu',province:'TP. Hồ Chí Minh',location:'TWO_LEVEL',
    contents:'Đồ gia dụng mẫu',payer:'CUSTOMER',codVnd:125000,size});
  expect(packing.body).toMatchObject({client_order_code:'QA-123',cod_amount:125000,is_new_to_address:true,payment_type_id:2});
  expect(ghnSandboxCancel(shop,'QAORD1').body).toEqual({order_codes:['QAORD1']});
  const shipment={shopId:shop.id,orderCode:'QAORD1',clientCode:'QA-123',codVnd:125000};
  const answer={code:200,data:{shop_id:shop.id,order_code:shipment.orderCode,client_order_code:shipment.clientCode,
    status:'delivered',cod_amount:shipment.codVnd,is_cod_collected:true,is_cod_transferred:false}};
  expect(ghnSandboxObservation(shipment,answer)).toMatchObject({status:'DELIVERED',collected:true,transferred:false});
  expect(()=>ghnSandboxObservation({...shipment,shopId:1912},answer)).toThrow();
});

test('B1-03 · transport VNPAY kiểm chữ ký và kết quả; egress mặc định đóng',async()=>{
  const merchant=fakeMerchant();
  const query={reference:vnpFixture.reference,requestId:'QAQUERY',createdAt:vnpFixture.expiresAt,
    transactionDate:vnpFixture.createdAt,ip:vnpFixture.ip};
  const refund={...query,requestId:'QAREFUND',providerTransaction:'123456',actorReference:'staff.fixture',
    amountVnd:100000,paidVnd:510000,refundableVnd:100000};
  let calls=0,suppressSuccess=false;
  const wire=async(url,options)=>{
    calls++;
    expect(url).toBe('https://sandbox.vnpayment.vn/merchant_webapi/api/transaction');
    expect(options).toMatchObject({method:'POST',redirect:'error',credentials:'omit'});
    const req=JSON.parse(options.body);
    const isQuery=req.vnp_Command==='querydr';
    const amount=isQuery?'51000000':'10000000';
    const transactionType=isQuery?'01':'03';
    const code=suppressSuccess?'01':'00';
    const hash=['FIXREPLY',req.vnp_Command,code,'Result',merchant.code,req.vnp_TxnRef,amount,'NCB',
      query.createdAt,'123456',transactionType,'00',req.vnp_OrderInfo,...(isQuery?['','']:[])].join('|');
    return Response.json({vnp_ResponseId:'FIXREPLY',vnp_Command:req.vnp_Command,vnp_ResponseCode:code,vnp_Message:'Result',
      vnp_TmnCode:merchant.code,vnp_TxnRef:req.vnp_TxnRef,vnp_Amount:amount,vnp_BankCode:'NCB',vnp_PayDate:query.createdAt,
      vnp_TransactionNo:'123456',vnp_TransactionType:transactionType,vnp_TransactionStatus:'00',vnp_OrderInfo:req.vnp_OrderInfo,
      vnp_SecureHash:createHmac('sha512',merchant.secret).update(hash).digest('hex')});
  };
  await expect(sandboxTransport(wire).query(merchant,query,510000)).rejects.toMatchObject({code:'SANDBOX_DISABLED'});
  expect(calls).toBe(0);
  const transport=sandboxTransport(wire,()=>true);
  await expect(transport.query(merchant,query,510000)).resolves.toMatchObject({outcome:'SUCCEEDED'});
  await expect(transport.query(merchant,query,510001)).rejects.toMatchObject({code:'SANDBOX_CONTRACT_INVALID'});
  await expect(transport.query(fakeMerchant(),query,510000)).rejects.toMatchObject({code:'SANDBOX_CONTRACT_INVALID'});
  await expect(transport.refund(merchant,refund)).resolves.toMatchObject({outcome:'SUCCEEDED'});
  suppressSuccess=true;
  await expect(transport.refund(merchant,refund)).resolves.toMatchObject({outcome:'UNCERTAIN'});
  expect(calls).toBe(5);
});

test('B2-03 · GHN transport đối chiếu mã, trạng thái giao và COD qua truy vấn staging',async()=>{
  const shop={id:812,token:randomBytes(24).toString('hex')};
  const expected={orderCode:'QATEST',clientCode:'DAY001',codVnd:125000};
  let status='delivery_fail',collected=false,transferred=false,shopId=shop.id,fail=false;
  const actions=[];
  const transport=sandboxTransport(async(url,options)=>{
    const endpoint=new URL(url);
    expect(endpoint.origin).toBe('https://dev-online-gateway.ghn.vn');
    expect(options.headers.ShopId).toBe('812');
    const action=endpoint.pathname.split('/').at(-1);
    actions.push(action);
    if(fail) return Response.json({code:502},{status:502});
    if(action==='fee') return Response.json({code:200,data:{total:15000}});
    if(action==='create') {
      expect(JSON.parse(options.body)).toMatchObject({cod_amount:expected.codVnd,client_order_code:expected.clientCode});
      return Response.json({code:200,data:{order_code:expected.orderCode}});
    }
    if(action==='detail') {
      expect(options.method).toBe('GET');
      expect(endpoint.searchParams.get('order_code')).toBe(expected.orderCode);
      return Response.json({code:200,data:{shop_id:shopId,order_code:expected.orderCode,client_order_code:expected.clientCode,
        status,cod_amount:expected.codVnd,is_cod_collected:collected,is_cod_transferred:transferred}});
    }
    return Response.json({code:200,data:[{order_code:expected.orderCode,result:action==='return'}]});
  },()=>true);
  const size={weight:500,length:24,width:18,height:18};
  expect(await transport.fee(shop,{system:'TWO_LEVEL',wardId:12001,address:'10 Đường Mẫu, phường Mẫu'},size)).toBe(15000);
  expect(await transport.create(shop,{clientCode:expected.clientCode,recipient:'Khách fixture',phone:'0900000000',
    address:'10 Đường Mẫu',ward:'Phường Mẫu',province:'TP. Hồ Chí Minh',location:'TWO_LEVEL',
    contents:'Đồ gia dụng mẫu',payer:'CUSTOMER',codVnd:expected.codVnd,size})).toBe(expected.orderCode);
  expect(await transport.track(shop,expected)).toMatchObject({status:'FAILED',collected:false,transferred:false});
  expect(await transport.change(shop,expected.orderCode,'cancel')).toBe(false);
  expect(await transport.change(shop,expected.orderCode,'return')).toBe(true);
  status='delivered';collected=true;transferred=true;
  expect(await transport.track(shop,expected)).toMatchObject({status:'DELIVERED',collected:true,transferred:true});
  shopId=813;
  await expect(transport.track(shop,expected)).rejects.toMatchObject({code:'SANDBOX_CONTRACT_INVALID'});
  fail=true;
  await expect(transport.change(shop,expected.orderCode,'return')).rejects.toMatchObject({code:'SANDBOX_RECONCILE_REQUIRED'});
  expect(actions).toEqual(['fee','create','detail','cancel','return','detail','detail','return']);
});
