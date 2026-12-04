import {readFile} from 'node:fs/promises';
import {expect,test} from 'vitest';
import {agentCode} from '@atelier/contracts';
import {shoppingIntent} from '../../apps/api/dist/ai-platform/shopping-intent.js';

const {scenarios}=JSON.parse(await readFile(new URL('../fixtures/phase4-agent-evaluation.vi.json',import.meta.url),'utf8'));
test('A4-E1 · 128 tình huống có nguồn, kỳ vọng và phân bổ theo Agent/tenant',()=>{
  const buckets=new Map();
  expect(scenarios.length).toBeGreaterThanOrEqual(120);
  expect(new Set(scenarios.map(row=>row.id)).size).toBe(scenarios.length);
  for(const item of scenarios) {
    expect(agentCode.safeParse(item.agent).success,item.id).toBe(true);
    expect(item.industry).toBe({nep:'fashion',moc:'beauty'}[item.shop]);
    expect(item).toMatchObject({input:expect.any(String),source:{fixture:'scripts/fixtures.mjs',setup:expect.any(String),
      services:expect.any(String)},expected:expect.any(String),evaluate:{pass:expect.any(String),proofGroup:expect.any(String)}});
    const key=item.agent+'/'+item.shop;
    buckets.set(key,(buckets.get(key)??0)+1);
  }
  expect(buckets.size).toBe(16);
  expect([...buckets.values()].every(size=>size>=7)).toBe(true);
});
test('A4-E2 · 14 ý định tiếng Việt được đối chiếu với kỳ vọng của bộ đánh giá',()=>{
  const routed=scenarios.filter(row=>row.evaluate.intent);
  expect(routed).toHaveLength(14);
  for(const item of routed) expect(shoppingIntent(item.input),item.id).toMatchObject(item.evaluate.intent);
});
