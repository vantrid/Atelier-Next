import {z} from 'zod';
import {setTimeout as wait} from 'node:timers/promises';

export type Driver='MOCK'|'OPENAI'|'GROQ';
export type GatewayCode='AI_UNAVAILABLE'|'AI_TIMEOUT'|'AI_CANCELLED'|'AI_RATE_LIMIT'|'AI_BAD_OUTPUT'|'AI_REFUSED'|'AI_AUTH'|'AI_CIRCUIT_OPEN'
  |'AI_MODEL_UNAVAILABLE'|'AI_EGRESS_DISABLED';
export class GatewayFault extends Error {
  constructor(readonly code:GatewayCode,readonly retryable=false,readonly dispatched=false) {super(code);}
}
export type Usage={input:number;output:number;other:number|null};
const providerUsage=z.object({
  input_tokens:z.number().int().nonnegative(),output_tokens:z.number().int().nonnegative(),
  output_tokens_details:z.object({reasoning_tokens:z.number().int().nonnegative().optional()}).optional(),
});
type Tool={name:string;description:string;schema:z.ZodType};
export type Generation={
  model:string;instructions:string;input:string;maxOutput:number;schema?:z.ZodType;tools?:Tool[];
  mock?:unknown;stream?:boolean;signal?:AbortSignal;onDelta?:(value:string)=>void;messages?:ChatMessage[];
};
export type ChatMessage={role:'user'|'assistant';content:string}|
  {role:'assistant';content:null;tool_calls:{id:string;type:'function';function:{name:string;arguments:string}}[]}|
  {role:'tool';content:string;tool_call_id:string};
export type GenerationResult={text:string;value:unknown;calls:{id:string;name:string;args:unknown}[];
  usage:Usage|null;source:'MOCK'|'PROVIDER';latencyMs:number};
export interface ProviderAdapter {
  readonly driver:Driver;
  generate(spec:Generation,signal:AbortSignal):Promise<GenerationResult>;
}

export function validate(spec:Generation,text:string,calls:GenerationResult['calls']) {
  if(calls.length>3) throw new GatewayFault('AI_BAD_OUTPUT');
  for(const call of calls) {
    const tool=spec.tools?.find(item=>item.name===call.name);
    if(!tool||!tool.schema.safeParse(call.args).success) throw new GatewayFault('AI_BAD_OUTPUT');
  }
  if(!spec.schema||calls.length) return null;
  const value=spec.schema.safeParse(json(text));
  if(!value.success) throw new GatewayFault('AI_BAD_OUTPUT');
  return value.data;
}
export function json(value:string):unknown {
  try {return JSON.parse(value);}
  catch {throw new GatewayFault('AI_BAD_OUTPUT');}
}
export function publicSchema(schema:z.ZodType) {
  const {$schema:_,...shape}=z.toJSONSchema(schema);
  return shape;
}
function readResponse(raw:unknown,spec:Generation,latencyMs:number):GenerationResult {
  const packet=z.object({status:z.string().optional(),output:z.array(z.unknown()).max(40),usage:z.unknown().optional()}).safeParse(raw);
  if(!packet.success||packet.data.status&&packet.data.status!=='completed') throw new GatewayFault('AI_BAD_OUTPUT',false,true);
  const lines:string[]=[];
  const calls:GenerationResult['calls']=[];
  for(const item of packet.data.output) {
    if(!item||typeof item!=='object'||!('type' in item)) continue;
    if(item.type==='function_call') {
      const parsed=z.object({name:z.string(),call_id:z.string(),arguments:z.string().max(12000)}).safeParse(item);
      if(!parsed.success) throw new GatewayFault('AI_BAD_OUTPUT',false,true);
      calls.push({id:parsed.data.call_id,name:parsed.data.name,args:json(parsed.data.arguments)});
    }
    if(item.type==='message'&&'content' in item&&Array.isArray(item.content)) {
      for(const part of item.content) {
        if(part?.type==='refusal') throw new GatewayFault('AI_REFUSED',false,true);
        if(part?.type==='output_text'&&typeof part.text==='string') lines.push(part.text);
      }
    }
  }
  const text=lines.join('\n');
  if((!text&&!calls.length)||text.length>24000) throw new GatewayFault('AI_BAD_OUTPUT',false,true);
  const found=providerUsage.safeParse(packet.data.usage);
  return {text,value:validate(spec,text,calls),calls,source:'PROVIDER',latencyMs,
    usage:found.success?{input:found.data.input_tokens,output:found.data.output_tokens,
      other:found.data.output_tokens_details?.reasoning_tokens??null}:null};
}
export async function readBounded(response:Response,each:(chunk:string)=>void) {
  const reader=response.body?.getReader();
  if(!reader) throw new GatewayFault('AI_BAD_OUTPUT',false,true);
  const decoder=new TextDecoder();
  let bytes=0;
  try {
    while(true) {
      const part=await reader.read();
      if(part.done) {each(decoder.decode());return;}
      bytes+=part.value.byteLength;
      if(bytes>1_000_000) throw new GatewayFault('AI_BAD_OUTPUT',false,true);
      each(decoder.decode(part.value,{stream:true}));
    }
  } finally {await reader.cancel().catch(()=>undefined);reader.releaseLock();}
}
async function streamBody(response:Response,spec:Generation) {
  let buffer='';
  let final:unknown;
  await readBounded(response,chunk=>{
    buffer+=chunk;
    // A CRLF can straddle chunks, so normalize the accumulated text.
    buffer=buffer.replaceAll('\r\n','\n');
    let end=buffer.indexOf('\n\n');
    while(end>=0) {
      const frame=buffer.slice(0,end);
      buffer=buffer.slice(end+2);
      const data=frame.split('\n').filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');
      if(data&&data!=='[DONE]') {
        const event=z.object({type:z.string(),delta:z.string().optional(),response:z.unknown().optional()}).safeParse(json(data));
        if(!event.success) throw new GatewayFault('AI_BAD_OUTPUT',false,true);
        if(event.data.type==='response.completed') final=event.data.response;
        if(event.data.type==='response.failed'||event.data.type==='response.incomplete'||event.data.type==='error')
          throw new GatewayFault('AI_UNAVAILABLE',false,true);
        if(event.data.type==='response.output_text.delta'&&event.data.delta) spec.onDelta?.(event.data.delta);
      }
      end=buffer.indexOf('\n\n');
    }
  });
  if(!final) throw new GatewayFault('AI_UNAVAILABLE',false,true);
  return final;
}

export class OpenAIAdapter implements ProviderAdapter {
  readonly driver='OPENAI' as const;
  constructor(private readonly credential:string,private readonly transport:typeof fetch=fetch) {}
  async generate(spec:Generation,signal:AbortSignal):Promise<GenerationResult> {
    const start=performance.now();
    if(!this.credential) throw new GatewayFault('AI_AUTH');
    try {
      const response=await this.transport('https://api.openai.com/v1/responses',{
        method:'POST',redirect:'error',signal,cache:'no-store',
        headers:{authorization:'Bearer '+this.credential,'content-type':'application/json'},
        body:JSON.stringify({
          model:spec.model,instructions:spec.instructions,input:spec.input,
          max_output_tokens:spec.maxOutput,store:false,stream:spec.stream??false,
          ...(spec.schema?{text:{format:{type:'json_schema',name:'atelier_result',strict:true,schema:publicSchema(spec.schema)}}}:{}),
          ...(spec.tools?.length?{parallel_tool_calls:false,tools:spec.tools.map(tool=>({
            type:'function',name:tool.name,description:tool.description,parameters:publicSchema(tool.schema),strict:true,
          }))}:{}),
        }),
      });
      if(!response.ok) {
        await response.body?.cancel().catch(()=>undefined);
        if(response.status===429) throw new GatewayFault('AI_RATE_LIMIT',true,true);
        if(response.status===401||response.status===403) throw new GatewayFault('AI_AUTH',false,true);
        if(response.status>=500) throw new GatewayFault('AI_UNAVAILABLE',true,true);
        throw new GatewayFault('AI_BAD_OUTPUT',false,true);
      }
      if(spec.stream&&!response.headers.get('content-type')?.includes('text/event-stream')) {
        await response.body?.cancel().catch(()=>undefined);
        throw new GatewayFault('AI_BAD_OUTPUT',false,true);
      }
      let raw:unknown;
      if(spec.stream) raw=await streamBody(response,spec);
      else {
        let body='';
        await readBounded(response,chunk=>{body+=chunk;});
        raw=json(body);
      }
      return readResponse(raw,spec,Math.round(performance.now()-start));
    } catch (error) {
      if(signal.aborted) throw new GatewayFault(spec.signal?.aborted?'AI_CANCELLED':'AI_TIMEOUT',!spec.signal?.aborted,true);
      if(error instanceof GatewayFault) throw new GatewayFault(error.code,error.retryable,true);
      throw new GatewayFault('AI_UNAVAILABLE',true,true);
    }
  }
}
export class MockProvider implements ProviderAdapter {
  readonly driver='MOCK' as const;
  constructor(private readonly delayMs=0) {}
  async generate(spec:Generation,signal:AbortSignal):Promise<GenerationResult> {
    if(signal.aborted) throw new GatewayFault('AI_CANCELLED');
    const start=performance.now();
    if(this.delayMs>0) await wait(this.delayMs,undefined,{signal});
    const text=typeof spec.mock==='string'?spec.mock:JSON.stringify(spec.mock??{});
    const value=validate(spec,text,[]);
    if(spec.stream) for(const chunk of text.match(/.{1,28}/gs)??[]) spec.onDelta?.(chunk);
    return {text,value,calls:[],usage:null,source:'MOCK',latencyMs:Math.round(performance.now()-start)};
  }
}
export async function generate(adapter:ProviderAdapter,spec:Generation,timeoutMs=6000) {
  if(spec.signal?.aborted) throw new GatewayFault('AI_CANCELLED');
  const timeout=AbortSignal.timeout(timeoutMs);
  const signal=spec.signal?AbortSignal.any([spec.signal,timeout]):timeout;
  let abort=()=>{};
  const deadline=new Promise<never>((_,reject)=>{
    abort=()=>reject(new GatewayFault(spec.signal?.aborted?'AI_CANCELLED':'AI_TIMEOUT',!spec.signal?.aborted,adapter.driver!=='MOCK'));
    signal.addEventListener('abort',abort,{once:true});
  });
  try {return await Promise.race([adapter.generate(spec,signal),deadline]);}
  finally {signal.removeEventListener('abort',abort);}
}
export async function generateWithFallback(
  primary:()=>Promise<GenerationResult>,fallback:(()=>Promise<GenerationResult>)|undefined,allowsFallback:boolean,
) {
  try {return await primary();}
  catch(error) {
    if(!allowsFallback||!fallback||!(error instanceof GatewayFault)||!error.retryable||error.code==='AI_CANCELLED') throw error;
    return fallback();
  }
}
