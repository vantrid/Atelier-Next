import {z} from 'zod';
import {Failure} from '../errors.js';
import {ghnSandboxCancel,ghnSandboxFee,ghnSandboxObservation,ghnSandboxShipment,ghnSandboxTracking,
  vnPaySandboxQuery,vnPaySandboxRefund,vnPaySandboxTransaction} from './sandbox-contracts.js';

type RequestSpec={url:string;method:'GET'|'POST';headers?:Record<string,string>;body?:object};
type Operation='vnpay.query'|'vnpay.refund'|'ghn.fee'|'ghn.create'|'ghn.track'|'ghn.cancel'|'ghn.return';
const providerError=()=>new Failure(502,'SANDBOX_RECONCILE_REQUIRED','Cần xác minh kết quả với nhà cung cấp.');
const ghnData=<T extends z.ZodType>(data:T)=>z.object({code:z.literal(200),data});

/** Callers bind authorization and credentials to the tenant. No default network dependency or automatic retry. */
export function sandboxTransport(send:typeof fetch,allowed:(operation:Operation)=>boolean=()=>false) {
  async function exchange(operation:Operation,spec:RequestSpec):Promise<unknown> {
    if(!allowed(operation)) throw new Failure(403,'SANDBOX_DISABLED','Chưa cấp quyền kết nối thử nghiệm.');
    try {
      const response=await send(spec.url,{method:spec.method,headers:{Accept:'application/json',
        ...(spec.body?{'Content-Type':'application/json'}:{}),...spec.headers},credentials:'omit',
        redirect:'error',signal:AbortSignal.timeout(5000),body:spec.body?JSON.stringify(spec.body):undefined});
      if(!response.ok||!response.body||!response.headers.get('content-type')?.includes('application/json')) {
        await response.body?.cancel();
        throw providerError();
      }
      const stream=response.body.getReader();
      const chunks:Uint8Array[]=[];
      let size=0;
      try {
        for(;;) {
          const {done,value}=await stream.read();
          if(done) break;
          size+=value.byteLength;
          if(size>262144) throw providerError();
          chunks.push(value);
        }
      } finally {await stream.cancel().catch(()=>undefined);}
      return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,size)));
    } catch {throw providerError();}
  }
  function decode<T>(schema:z.ZodType<T>,value:unknown) {
    const result=schema.safeParse(value);
    if(!result.success) throw providerError();
    return result.data;
  }
  return {
    async query(merchant:Parameters<typeof vnPaySandboxQuery>[0],input:Parameters<typeof vnPaySandboxQuery>[1],amountVnd:number) {
      const data=await exchange('vnpay.query',vnPaySandboxQuery(merchant,input));
      return vnPaySandboxTransaction(merchant,data,{command:'querydr',reference:input.reference,amountVnd,type:'01'});
    },
    async refund(merchant:Parameters<typeof vnPaySandboxRefund>[0],input:unknown) {
      const spec=vnPaySandboxRefund(merchant,input);
      const data=await exchange('vnpay.refund',spec);
      return vnPaySandboxTransaction(merchant,data,{command:'refund',reference:spec.body.vnp_TxnRef,
        amountVnd:Number(BigInt(spec.body.vnp_Amount)/100n),type:spec.body.vnp_TransactionType as '02'|'03'});
    },
    async fee(shop:Parameters<typeof ghnSandboxFee>[0],address:unknown,parcel:unknown) {
      const data=await exchange('ghn.fee',ghnSandboxFee(shop,address,parcel));
      return decode(ghnData(z.object({total:z.number().int().nonnegative().max(10_000_000)})),data).data.total;
    },
    async create(shop:Parameters<typeof ghnSandboxShipment>[0],shipment:unknown) {
      const data=await exchange('ghn.create',ghnSandboxShipment(shop,shipment));
      return decode(ghnData(z.object({order_code:z.string().regex(/^[A-Za-z0-9_-]{1,50}$/)})),data).data.order_code;
    },
    async track(shop:Parameters<typeof ghnSandboxTracking>[0],expected:Omit<Parameters<typeof ghnSandboxObservation>[0],'shopId'>) {
      // Webhook payload is a hint to requery the locally stored mapping, never evidence of delivery or COD settlement.
      const data=await exchange('ghn.track',ghnSandboxTracking(shop,expected.orderCode));
      return ghnSandboxObservation({...expected,shopId:shop.id},data);
    },
    async change(shop:Parameters<typeof ghnSandboxCancel>[0],orderCode:string,action:'cancel'|'return') {
      if(!['cancel','return'].includes(action)) throw providerError();
      const data=await exchange(action==='cancel'?'ghn.cancel':'ghn.return',ghnSandboxCancel(shop,orderCode,action));
      const rows=decode(ghnData(z.array(z.object({order_code:z.string(),result:z.boolean()})).length(1)),data).data;
      if(rows[0].order_code!==orderCode) throw providerError();
      return rows[0].result;
    },
  };
}
