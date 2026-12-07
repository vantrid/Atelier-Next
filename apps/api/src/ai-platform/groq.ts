import {z} from 'zod';
import {GROQ_MODEL} from '@atelier/contracts';
import {GatewayFault,json,publicSchema,readBounded,validate,
  type ChatMessage,type GatewayCode,type Generation,type GenerationResult,type ProviderAdapter,type Usage} from './gateway.js';

export const GROQ_ENDPOINT='https://api.groq.com/openai/v1/chat/completions';
const safeId=z.string().regex(/^[A-Za-z0-9_-]{1,120}$/);
const wireCall=z.object({id:safeId,type:z.literal('function'),function:z.object({
  name:z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),arguments:z.string().max(5000),
})});
const usageSchema=z.object({
  prompt_tokens:z.number().int().min(0).max(200000),
  completion_tokens:z.number().int().min(0).max(65000),
  completion_tokens_details:z.object({reasoning_tokens:z.number().int().nonnegative().optional()}).optional(),
});
export type RateObservation={
  requestLimit?:number;tokenLimit?:number;requestsLeft?:number;tokensLeft?:number;
  requestReset?:number;tokenReset?:number;retryAfter?:number;
};
export type GroqResult=GenerationResult&{rate:RateObservation;providerRequestId:string|null;responseModel:string|null};
export class GroqFault extends GatewayFault {
  constructor(code:GatewayCode,retryable=false,dispatched=false,readonly rate:RateObservation={}) {
    super(code,retryable,dispatched);
  }
}
function headerInt(headers:Headers,name:string) {
  const value=headers.get(name);
  return value&&/^\d{1,8}$/.test(value)?Number(value):undefined;
}
function resetSeconds(value:string|null) {
  if(!value||!/^(\d+\.?\d*(h|m|s|ms))+$/.test(value)) return undefined;
  const units={h:3600,m:60,s:1,ms:0.001};
  const seconds=Array.from(value.matchAll(/(\d+\.?\d*)(ms|h|m|s)/g))
    .reduce((total,[,size,unit])=>total+Number(size)*units[unit as keyof typeof units],0);
  return Math.min(86400,Math.ceil(seconds));
}
export function readGroqHeaders(headers:Headers):RateObservation {
  const retry=headers.get('retry-after');
  const byDate=retry&&/[A-Za-z]/.test(retry)?Math.ceil((Date.parse(retry)-Date.now())/1000):NaN;
  const delay=headerInt(headers,'retry-after')??(Number.isFinite(byDate)?Math.max(0,byDate):undefined);
  return {
    requestLimit:headerInt(headers,'x-ratelimit-limit-requests'),tokenLimit:headerInt(headers,'x-ratelimit-limit-tokens'),
    requestsLeft:headerInt(headers,'x-ratelimit-remaining-requests'),tokensLeft:headerInt(headers,'x-ratelimit-remaining-tokens'),
    requestReset:resetSeconds(headers.get('x-ratelimit-reset-requests')),tokenReset:resetSeconds(headers.get('x-ratelimit-reset-tokens')),
    retryAfter:delay===undefined?undefined:Math.min(86400,delay),
  };
}
function usage(raw:unknown):Usage|null {
  const found=usageSchema.safeParse(raw);
  if(!found.success) return null;
  const {prompt_tokens:input,completion_tokens:output,completion_tokens_details:details}=found.data;
  return {input,output,other:details?.reasoning_tokens===undefined?null:Math.min(output,details.reasoning_tokens)};
}
function serializableMessages(spec:Generation) {
  return [{role:'system',content:spec.instructions},...(spec.messages??[{role:'user',content:spec.input}])];
}
export function groqInputBound(spec:Generation) {
  const tools=spec.tools?.map(tool=>({name:tool.name,description:tool.description,schema:publicSchema(tool.schema)}));
  return Buffer.byteLength(JSON.stringify({messages:serializableMessages(spec),tools,schema:spec.schema&&publicSchema(spec.schema)}),'utf8')+120;
}
function responseFrom(raw:unknown,spec:Generation) {
  const parsed=z.object({id:safeId.optional(),model:z.literal(GROQ_MODEL).optional(),
    x_groq:z.object({id:safeId.optional()}).optional(),usage:z.unknown().optional(),
    choices:z.array(z.object({finish_reason:z.enum(['stop','tool_calls','length','content_filter']),
      message:z.object({content:z.string().max(12000).nullish(),refusal:z.string().nullish(),
        tool_calls:z.array(wireCall).max(1).optional()})})).length(1)}).parse(raw);
  const [{finish_reason:finish,message}]=parsed.choices;
  if(message.refusal||finish==='content_filter') throw new GatewayFault('AI_REFUSED');
  const calls=(message.tool_calls??[]).map(item=>({id:item.id,name:item.function.name,args:json(item.function.arguments)}));
  const content=message.content??'';
  if(finish==='length'||(finish==='tool_calls')!==!!calls.length||(!content&&!calls.length)) throw new GatewayFault('AI_BAD_OUTPUT');
  if(/<\/?(?:think|reasoning)\b/i.test(content)) throw new GatewayFault('AI_BAD_OUTPUT');
  return {text:content,value:validate(spec,content,calls),calls,usage:usage(parsed.usage),
    providerRequestId:parsed.x_groq?.id??parsed.id??null,responseModel:parsed.model??null};
}
async function readStream(response:Response,spec:Generation) {
  const fragment=z.object({id:safeId.optional(),model:z.literal(GROQ_MODEL).optional(),usage:z.unknown().optional(),
    x_groq:z.object({id:safeId.optional(),usage:z.unknown().optional()}).optional(),
    choices:z.array(z.object({finish_reason:z.string().nullish(),delta:z.object({content:z.string().nullish(),
      tool_calls:z.array(z.object({index:z.literal(0),id:safeId.optional(),function:z.object({
        name:z.string().optional(),arguments:z.string().optional(),
      }).optional()})).max(1).optional()}).optional()})).max(1).optional()});
  let buffer='',content='',id='',name='',args='',finish='';
  let packetId:string|undefined,groqId:string|undefined,responseModel:string|undefined,seenUsage:unknown;
  let done=false;
  await readBounded(response,chunk=>{
    buffer=(buffer+chunk).replaceAll('\r\n','\n');
    let end=buffer.indexOf('\n\n');
    while(end>=0) {
      const data=buffer.slice(0,end).split('\n').filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');
      buffer=buffer.slice(end+2);end=buffer.indexOf('\n\n');
      if(!data) continue;
      if(done) throw new GatewayFault('AI_BAD_OUTPUT');
      if(data==='[DONE]') {done=true;continue;}
      const item=fragment.parse(json(data));
      const choice=item.choices?.[0];
      const call=choice?.delta?.tool_calls?.[0];
      if(call?.id&&id&&call.id!==id) throw new GatewayFault('AI_BAD_OUTPUT');
      id=call?.id??id;name+=call?.function?.name??'';args+=call?.function?.arguments??'';
      const delta=choice?.delta?.content??'';
      content+=delta;
      if(delta&&!content.includes('<')&&!spec.tools?.length) spec.onDelta?.(delta);
      finish=choice?.finish_reason??finish;
      packetId=item.id??packetId;groqId=item.x_groq?.id??groqId;
      responseModel=item.model??responseModel;
      seenUsage=item.usage??item.x_groq?.usage??seenUsage;
    }
  });
  if(!done||buffer.trim()||!finish) throw new GatewayFault('AI_UNAVAILABLE',true);
  return {id:packetId,model:responseModel,x_groq:{id:groqId},usage:seenUsage,choices:[{finish_reason:finish,message:{content,
    tool_calls:id||name||args?[{id,type:'function',function:{name,arguments:args}}]:[]}}]};
}
export class GroqAdapter implements ProviderAdapter {
  readonly driver='GROQ' as const;
  constructor(private readonly credential:string,private readonly transport:typeof fetch=fetch) {}
  async generate(spec:Generation,signal:AbortSignal):Promise<GroqResult> {
    const start=performance.now();
    if(!this.credential) throw new GroqFault('AI_AUTH');
    if(spec.model!==GROQ_MODEL||!Number.isInteger(spec.maxOutput)||spec.maxOutput<1||spec.maxOutput>1024||
      groqInputBound(spec)>6000||(spec.schema&&(spec.stream||spec.tools?.length))) throw new GroqFault('AI_BAD_OUTPUT');
    let rate:RateObservation={};
    try {
      const response=await this.transport(GROQ_ENDPOINT,{method:'POST',redirect:'error',signal,cache:'no-store',
        headers:{authorization:'Bearer '+this.credential,'content-type':'application/json'},
        body:JSON.stringify({model:spec.model,messages:serializableMessages(spec),stream:spec.stream??false,
          max_completion_tokens:spec.maxOutput,reasoning_effort:'low',include_reasoning:false,service_tier:'on_demand',
          ...(spec.schema?{response_format:{type:'json_schema',json_schema:{name:'atelier_result',strict:true,schema:publicSchema(spec.schema)}}}:{}),
          ...(spec.tools?.length?{parallel_tool_calls:false,tool_choice:'auto',tools:spec.tools.map(tool=>({
            type:'function',function:{name:tool.name,description:tool.description,parameters:publicSchema(tool.schema)},
          }))}:{}),
        }),
      });
      rate=readGroqHeaders(response.headers);
      if(!response.ok) {
        await response.body?.cancel().catch(()=>undefined);
        if(response.status===429) throw new GroqFault('AI_RATE_LIMIT',true,true,rate);
        if(response.status===401||response.status===403) throw new GroqFault('AI_AUTH',false,true,rate);
        if(response.status===404) throw new GroqFault('AI_MODEL_UNAVAILABLE',false,true,rate);
        if(response.status>=500) throw new GroqFault('AI_UNAVAILABLE',true,true,rate);
        throw new GroqFault('AI_BAD_OUTPUT',false,true,rate);
      }
      if(spec.stream&&!response.headers.get('content-type')?.includes('text/event-stream')) {
        await response.body?.cancel().catch(()=>undefined);
        throw new GroqFault('AI_BAD_OUTPUT');
      }
      let raw:unknown;
      if(spec.stream) raw=await readStream(response,spec);
      else {
        let body='';
        await readBounded(response,chunk=>{body+=chunk;});
        raw=json(body);
      }
      const output=responseFrom(raw,spec);
      return {...output,source:'PROVIDER',rate,latencyMs:Math.round(performance.now()-start)};
    } catch(error) {
      if(signal.aborted) throw new GroqFault(spec.signal?.aborted?'AI_CANCELLED':'AI_TIMEOUT',!spec.signal?.aborted,true,rate);
      if(error instanceof GatewayFault) throw new GroqFault(error.code,error.retryable,true,rate);
      if(error instanceof z.ZodError) throw new GroqFault('AI_BAD_OUTPUT',false,true,rate);
      throw new GroqFault('AI_UNAVAILABLE',true,true,rate);
    }
  }
}

export async function sequentialTools(spec:Generation,turn:(spec:Generation)=>Promise<GenerationResult>,
  execute:(call:GenerationResult['calls'][number])=>Promise<unknown>,limit=4,conclude?:()=>Promise<GenerationResult>) {
  const messages:ChatMessage[]=[...(spec.messages??[{role:'user',content:spec.input} as const])];
  const used=new Set<string>();
  const max=Math.min(4,Math.max(0,Math.floor(limit)));
  for(let step=0;step<=max;step++) {
    const output=await turn({...spec,messages});
    if(!output.calls.length) return conclude?conclude():output;
    if(output.calls.length!==1||step>=max) throw new GatewayFault('AI_BAD_OUTPUT');
    const [call]=output.calls;
    if(used.has(call.id)||!spec.tools?.some(tool=>tool.name===call.name&&tool.schema.safeParse(call.args).success))
      throw new GatewayFault('AI_BAD_OUTPUT');
    used.add(call.id);
    const result=JSON.stringify(await execute(call));
    if(!result||Buffer.byteLength(result,'utf8')>1500) throw new GatewayFault('AI_BAD_OUTPUT');
    messages.push({role:'assistant',content:null,tool_calls:[{id:call.id,type:'function',
      function:{name:call.name,arguments:JSON.stringify(call.args)}}]},{role:'tool',tool_call_id:call.id,content:result});
    if(conclude&&used.size===max) return conclude();
  }
  throw new GatewayFault('AI_BAD_OUTPUT');
}
