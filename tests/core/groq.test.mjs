import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { expect,test,vi } from 'vitest';
import { z } from 'zod';
import { GROQ_MODEL } from '@atelier/contracts';
import { GroqAdapter,GROQ_ENDPOINT,sequentialTools } from '../../apps/api/dist/ai-platform/groq.js';
import { generate } from '../../apps/api/dist/ai-platform/gateway.js';

const fixture=JSON.parse(await readFile(new URL('../fixtures/groq-transport.json',import.meta.url),'utf8'));
const spec={model:GROQ_MODEL,instructions:'Use approved inventory.',input:'Tư vấn một sản phẩm thử nghiệm.',maxOutput:256};
const tool={name:'lookup',description:'Read fixture availability',schema:z.strictObject({category:z.enum(['fashion','beauty'])})};
const transport=(body,status=200)=>vi.fn(async()=>Response.json(body,{status,headers:fixture.headers}));
const adapter=fetch=>new GroqAdapter('transport-fixture-only',fetch);

test('G4-G1 · phương thức, endpoint, metadata usage và ẩn reasoning',async()=>{
  const send=transport({...fixture.text,model:GROQ_MODEL});
  const result=await generate(adapter(send),spec);
  const [url,init]=send.mock.calls[0];
  const body=JSON.parse(init.body);
  expect({url,method:init.method,redirect:init.redirect}).toEqual({url:GROQ_ENDPOINT,method:'POST',redirect:'error'});
  expect(body).toMatchObject({model:GROQ_MODEL,reasoning_effort:'low',include_reasoning:false,service_tier:'on_demand',max_completion_tokens:256});
  expect(body).not.toHaveProperty('store');
  expect(result).toMatchObject({text:'Xin chào cửa hàng mẫu.',usage:{input:23,output:14,other:6},providerRequestId:'req_fixture_text',responseModel:GROQ_MODEL,
    rate:{requestLimit:900,tokenLimit:4500,requestsLeft:7,tokensLeft:350,requestReset:180,tokenReset:8}});
  expect(JSON.stringify(result)).not.toContain('EXCLUDE_REASONING_FIXTURE');
  await expect(generate(adapter(transport({...fixture.text,model:'another-model'})),spec)).rejects.toMatchObject({code:'AI_BAD_OUTPUT'});
});

test('G4-G2 · tuần tự gửi kết quả tool và kiểm hợp đồng',async()=>{
  const send=vi.fn().mockResolvedValueOnce(Response.json(fixture.tool)).mockResolvedValueOnce(Response.json(fixture.text));
  const invoke=vi.fn(async()=>({sku:'QA-LINEN',price:300000}));
  await sequentialTools({...spec,tools:[tool]},item=>generate(adapter(send),item),invoke,1);
  expect(invoke).toHaveBeenCalledOnce();
  const continuation=JSON.parse(send.mock.calls[1][1].body);
  expect(continuation.parallel_tool_calls).toBe(false);
  expect(continuation.messages.at(-1)).toEqual({role:'tool',tool_call_id:'call_fixture_1',content:'{"sku":"QA-LINEN","price":300000}'});
  for(const mutate of [
    call=>{call.function.name='unexpected_tool';},
    call=>{call.function.arguments='{"category":"fashion","tenant":"other-shop"}';},
  ]) {
    const invalid=structuredClone(fixture.tool);
    mutate(invalid.choices[0].message.tool_calls[0]);
    await expect(generate(adapter(transport(invalid)),{...spec,tools:[tool]})).rejects.toMatchObject({code:'AI_BAD_OUTPUT'});
  }
});

test('G4-G3 · JSON Schema riêng, Zod kiểm lại và trần model',async()=>{
  const schema=z.strictObject({ready:z.boolean()});
  const body=structuredClone(fixture.text);
  body.choices[0].message.content='{"ready":true}';
  const send=transport(body);
  expect((await generate(adapter(send),{...spec,schema})).value).toEqual({ready:true});
  expect(JSON.parse(send.mock.calls[0][1].body).response_format).toMatchObject({type:'json_schema',json_schema:{strict:true}});
  await expect(generate(adapter(transport(fixture.text)),{...spec,schema})).rejects.toMatchObject({code:'AI_BAD_OUTPUT'});
  for(const patch of [{schema,stream:true},{schema,tools:[tool]},{model:'another-model'}]){
    const denied=transport(body);
    await expect(generate(adapter(denied),{...spec,...patch})).rejects.toMatchObject({code:'AI_BAD_OUTPUT',dispatched:false});
    expect(denied).not.toHaveBeenCalled();
  }
});

test('G4-G4 · SSE ghép frame, bỏ reasoning, giữ usage cuối và bác stream đứt',async()=>{
  const sequence=[
    {model:GROQ_MODEL,choices:[{delta:{content:'Xin ',reasoning:'DROP_FIELD'}}]},
    {choices:[{delta:{content:'chào'},finish_reason:'stop'}],x_groq:{id:'req_sse',usage:{prompt_tokens:16,completion_tokens:4}}},
  ].map(value=>'data: '+JSON.stringify(value)+'\r\n\r\n').join('');
  const send=(done=true)=>async()=>new Response(sequence+(done?'data: [DONE]\r\n\r\n':''),{headers:{'content-type':'text/event-stream'}});
  const delta=vi.fn();
  const result=await generate(adapter(send()),{...spec,stream:true,onDelta:delta});
  expect(result).toMatchObject({text:'Xin chào',usage:{input:16,output:4,other:null},responseModel:GROQ_MODEL});
  expect(delta).toHaveBeenCalledWith('Xin ');
  await expect(generate(adapter(send(false)),{...spec,stream:true})).rejects.toMatchObject({code:'AI_UNAVAILABLE',dispatched:true});
});

test.each([[401,'AI_AUTH',false],[403,'AI_AUTH',false],[404,'AI_MODEL_UNAVAILABLE',false],
  [429,'AI_RATE_LIMIT',true],[503,'AI_UNAVAILABLE',true]])('G4-G5 · HTTP %i chuẩn hóa thành %s',async(status,code,retryable)=>{
  const send=vi.fn(async()=>new Response('internal provider detail',{status,headers:{'retry-after':'12'}}));
  await expect(generate(adapter(send),spec)).rejects.toMatchObject({code,retryable,dispatched:true,rate:{retryAfter:12}});
  expect(send).toHaveBeenCalledOnce();
});

test('G4-G6 · hủy và timeout giới hạn thời gian transport',async()=>{
  const send=vi.fn(async(_,init)=>{await delay(100,undefined,{signal:init.signal});return Response.json(fixture.text);});
  await expect(generate(adapter(send),spec,15)).rejects.toMatchObject({code:'AI_TIMEOUT'});
  const controller=new AbortController();
  const pending=generate(adapter(send),{...spec,signal:controller.signal});
  controller.abort();
  await expect(pending).rejects.toMatchObject({code:'AI_CANCELLED'});
});
