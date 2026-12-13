import {z} from 'zod';
import {GROQ_MODEL,type GroqSmokeResult,type Input,type groqSmokeInput} from '@atelier/contracts';
import {audit,type Tx} from '../db.js';
import {Failure} from '../errors.js';
import {generate,GatewayFault,type Generation} from './gateway.js';
import {GroqAdapter,GroqFault,groqInputBound,sequentialTools,type GroqResult} from './groq.js';
import {groqEnvironment,recordGroqSmoke,reserveGroq,settleGroq} from './groq-rate.js';

type Authorize=<T>(fn:(db:Tx,actor:{id:string})=>Promise<T>)=>Promise<T>;
type Transaction=<T>(fn:(db:Tx)=>Promise<T>)=>Promise<T>;
const samples={fashion:{sku:'QA-LINEN',name:'Áo linen thử nghiệm',price:490000,available:3},
  beauty:{sku:'QA-SERUM',name:'Tinh chất thử nghiệm',price:390000,available:5}};
const fixtureTool={name:'fixture_catalog',description:'Đọc SKU thử nghiệm theo loại sản phẩm',
  schema:z.strictObject({category:z.enum(['fashion','beauty'])})};
export async function runGroqSmoke(authorize:Authorize,transaction:Transaction,trace:string,
  fixture:Input<typeof groqSmokeInput>['fixture'],signal?:AbortSignal,transport?:typeof fetch):Promise<GroqSmokeResult> {
  const started=performance.now();
  const environment=groqEnvironment();
  if(!environment.egress||!environment.credential)
    throw new Failure(409,'AI_EGRESS_DISABLED','Cần xác nhận Free Plan và cấu hình máy chủ trước khi kiểm tra Groq.');
  const adapter=new GroqAdapter(environment.credential,transport);
  let calls=0;
  let reported=0;
  let usageReported=false;
  let usedTool=false;
  let lastCall:string|null=null;
  const turn=async(spec:Generation)=>{
    const hold=await authorize(async(db,actor)=>{
      if(signal?.aborted||!groqEnvironment().egress||groqEnvironment().credential!==environment.credential)
        throw new GroqFault('AI_CANCELLED');
      const id=await reserveGroq(db,trace,groqInputBound(spec),spec.maxOutput,undefined,transport?'TRANSPORT_FIXTURE':'LIVE_FIXTURE');
      await audit(db,actor.id,id,'ai_groq.fixture_dispatched',trace,'platform');
      return id;
    });
    lastCall=hold;
    calls++;
    let result:GroqResult|null=null;
    let failure:GatewayFault|null=null;
    try {
      result=await generate(adapter,spec,3800) as GroqResult;
      if(result.usage) {reported+=result.usage.input+result.usage.output;usageReported=true;}
      return result;
    } catch(error) {
      failure=error instanceof GatewayFault?error:new GroqFault('AI_UNAVAILABLE',true,true);
      throw failure;
    } finally {await transaction(db=>settleGroq(db,hold,result,failure));}
  };
  const basic:Generation={model:GROQ_MODEL,instructions:'Chỉ trả lời ngắn gọn bằng tiếng Việt với dữ liệu thử nghiệm.',
    input:'Giới thiệu một cửa hàng mẫu trong một câu.',maxOutput:256,signal};
  try {
    // Each turn below goes through GroqAdapter, including the result returned by sequentialTools.
    const result=(fixture==='TOOLS'
      ?await sequentialTools({...basic,input:'Gọi công cụ đọc danh mục thời trang một lần rồi tóm tắt kết quả.',tools:[fixtureTool]},
        turn,async call=>{usedTool=true;return samples[fixtureTool.schema.parse(call.args).category];},1)
      :await turn({...basic,stream:fixture==='STREAM',...(fixture==='STRUCTURED'?
        {schema:z.strictObject({ready:z.boolean()}),input:'Đặt ready thành true.'}:{})})) as GroqResult;
    if(fixture==='TOOLS'&&!usedTool||fixture==='STRUCTURED'&&(result.value as {ready:boolean}).ready!==true)
      throw new GatewayFault('AI_BAD_OUTPUT');
    if(!transport&&lastCall&&groqEnvironment().credential===environment.credential) {
      const id=lastCall;
      await transaction(db=>recordGroqSmoke(db,environment.credential!,fixture,id));
    }
    const {requestLimit,tokenLimit,requestsLeft,tokensLeft}=result.rate;
    return {fixture,source:transport?'TRANSPORT_FIXTURE':'LIVE_FIXTURE',requestedModel:GROQ_MODEL,responseModel:result.responseModel,
      sample:fixture==='TEXT'?Array.from(result.text.replace(/\s+/g,' ').trim()).slice(0,240).join(''):null,
      calls,usedTool,latencyMs:result.latencyMs,elapsedMs:Math.round(performance.now()-started),hasOutput:!!result.text,
      reportedTokens:usageReported?reported:null,rate:{requestLimit,tokenLimit,requestsLeft,tokensLeft}};
  } catch(error) {
    if(error instanceof GatewayFault) throw new Failure(error.code==='AI_RATE_LIMIT'?429:409,error.code,
      error.code==='AI_RATE_LIMIT'?'Groq hiện đạt giới hạn thử nghiệm. Kiểm tra hạn mức trước khi thử lại.':
        'Lần kiểm tra Groq chưa thành công. Xem trạng thái kỹ thuật.');
    throw error;
  }
}
