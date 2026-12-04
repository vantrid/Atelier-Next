import {randomUUID} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
import {test,expect} from 'vitest';
import {z} from 'zod';
import {GatewayFault,generate,generateWithFallback,MockProvider,OpenAIAdapter} from '../../apps/api/dist/ai-platform/gateway.js';

const schema=z.strictObject({outcome:z.enum(['SUMMARY_READY','REVIEW_NEEDED'])});
const spec={model:'fixture-model',instructions:'Tổng hợp số liệu nội bộ.',input:'Dữ liệu tổng hợp mô phỏng.',
  maxOutput:48,schema,mock:{outcome:'SUMMARY_READY'}};
const result={status:'completed',output:[{type:'message',content:[{type:'output_text',text:'{"outcome":"SUMMARY_READY"}'}]}],
  usage:{input_tokens:28,output_tokens:9,output_tokens_details:{reasoning_tokens:4}}};
function fixtureFetch(packet,status=200) {
  return async()=>Response.json(packet,{status});
}

test('A3-G1 · OpenAI Responses chuẩn hóa output, usage và contract HTTP trong transport cô lập',async()=>{
  let request;
  const adapter=new OpenAIAdapter(randomUUID(),async(url,config)=>{
    request={url,method:config.method,redirect:config.redirect,bearer:config.headers.authorization.startsWith('Bearer '),body:JSON.parse(config.body)};
    return Response.json(result);
  });
  const reply=await generate(adapter,spec);
  expect(request).toMatchObject({url:'https://api.openai.com/v1/responses',method:'POST',redirect:'error',bearer:true,
    body:{model:spec.model,store:false,max_output_tokens:48,text:{format:{type:'json_schema',strict:true}}}});
  expect(reply).toMatchObject({source:'PROVIDER',value:{outcome:'SUMMARY_READY'},usage:{input:28,output:9,other:4}});
  const noUsage=await generate(new OpenAIAdapter(randomUUID(),fixtureFetch({...result,usage:null})),spec);
  expect(noUsage.usage).toBeNull();
});

test('A3-G2 · stream SSE theo chunk, không thực thi tool từ đối số chưa hoàn chỉnh',async()=>{
  const delta='{"outcome":';
  const frameA='event: response.output_text.delta\r\ndata: '+JSON.stringify({type:'response.output_text.delta',delta})+'\r\n\r\n';
  const frameB='event: response.completed\r\ndata: '+JSON.stringify({type:'response.completed',response:result})+'\r\n\r\n';
  const stream=()=>new ReadableStream({start(controller){
    for(const chunk of [frameA.slice(0,-1),frameA.slice(-1),frameB.slice(0,44),frameB.slice(44)]) {
      controller.enqueue(new TextEncoder().encode(chunk));
    }
    controller.close();
  }});
  const deltas=[];
  const mocked=new OpenAIAdapter(randomUUID(),async()=>new Response(stream(),{headers:{'content-type':'text/event-stream'}}));
  expect((await generate(mocked,{...spec,stream:true,onDelta:chunk=>deltas.push(chunk)})).value).toEqual({outcome:'SUMMARY_READY'});
  expect(deltas).toEqual([delta]);
  const broken=new OpenAIAdapter(randomUUID(),async()=>new Response(frameA,{headers:{'content-type':'text/event-stream'}}));
  await expect(generate(broken,{...spec,stream:true})).rejects.toMatchObject({code:'AI_UNAVAILABLE',dispatched:true});
});

test('A3-G3 · chuẩn hóa timeout, hủy và giới hạn tốc độ',async()=>{
  const slow=new OpenAIAdapter(randomUUID(),async(_url,init)=>{
    await wait(40,undefined,{signal:init.signal});
    return Response.json(result);
  });
  await expect(generate(slow,spec,10)).rejects.toMatchObject({code:'AI_TIMEOUT',retryable:true});
  const controller=new AbortController();
  controller.abort();
  await expect(generate(slow,{...spec,signal:controller.signal})).rejects.toMatchObject({code:'AI_CANCELLED',retryable:false});
  await expect(generate(new OpenAIAdapter(randomUUID(),fixtureFetch({},429)),spec)).rejects.toMatchObject({code:'AI_RATE_LIMIT',retryable:true});
  await expect(generate(new OpenAIAdapter(randomUUID(),fixtureFetch({},503)),spec)).rejects.toMatchObject({code:'AI_UNAVAILABLE',retryable:true});
});

test('A3-G4 · khóa tool ngoài schema và Structured Output sai',async()=>{
  const tool={name:'lookup',description:'Đọc catalog',schema:z.strictObject({sku:z.string()})};
  const output=packet=>({...result,output:[{type:'function_call',call_id:'fixture-call',...packet}]});
  const bad=output({name:'system_shell',arguments:'{}'});
  await expect(generate(new OpenAIAdapter(randomUUID(),fixtureFetch(bad)),{...spec,tools:[tool]}))
    .rejects.toMatchObject({code:'AI_BAD_OUTPUT'});
  const wrongArgs=output({name:'lookup',arguments:'{"sku":"AA","tenant":"untrusted"}'});
  await expect(generate(new OpenAIAdapter(randomUUID(),fixtureFetch(wrongArgs)),{...spec,tools:[tool]}))
    .rejects.toMatchObject({code:'AI_BAD_OUTPUT'});
  const right=output({name:'lookup',arguments:'{"sku":"AA"}'});
  expect((await generate(new OpenAIAdapter(randomUUID(),fixtureFetch(right)),{...spec,tools:[tool]})).calls[0].args).toEqual({sku:'AA'});
  const invalid={...result,output:[{type:'message',content:[{type:'output_text',text:'{"outcome":"unsupported"}'}]}]};
  await expect(generate(new OpenAIAdapter(randomUUID(),fixtureFetch(invalid)),spec)).rejects.toMatchObject({code:'AI_BAD_OUTPUT'});
});

test('A3-G5 · fallback cần chính sách cho phép, mock không tạo token provider',async()=>{
  const blocked=async()=>{throw new GatewayFault('AI_RATE_LIMIT',true);};
  let called=0;
  const fallback=()=>{called++;return generate(new MockProvider(),spec);};
  await expect(generateWithFallback(blocked,fallback,false)).rejects.toMatchObject({code:'AI_RATE_LIMIT'});
  expect(called).toBe(0);
  expect(await generateWithFallback(blocked,fallback,true)).toMatchObject({source:'MOCK',usage:null,value:spec.mock});
  expect(called).toBe(1);
});
