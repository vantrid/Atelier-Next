import {isDeepStrictEqual} from 'node:util';
import {readFile,writeFile} from 'node:fs/promises';
import {shoppingIntent} from '../apps/api/dist/ai-platform/shopping-intent.js';

const source=new URL('../tests/fixtures/phase4-agent-evaluation.vi.json',import.meta.url);
const {scenarios}=JSON.parse(await readFile(source,'utf8'));
const args=process.argv.slice(2);
const options={};
for(let i=0;i<args.length;i+=2) {
  if(!['--agent','--shop','--output'].includes(args[i])||!args[i+1]||args[i+1].startsWith('--'))
    throw new Error('Cách dùng: npm run evaluate:ai -- [--agent SHOPPING] [--shop nep] [--output path.json]');
  options[args[i]]=args[i+1];
}
const matches=scenarios.filter(row=>(!options['--agent']||options['--agent']===row.agent)&&(!options['--shop']||options['--shop']===row.shop));
if(!matches.length) throw new Error('Không có tình huống khớp bộ lọc.');
const rows=matches.map(({id,agent,shop,input,evaluate})=>{
  const expected=evaluate.intent??null;
  if(!expected) return {id,agent,shop,status:'NOT TESTED',mode:null,evidenceGroup:evaluate.proofGroup};
  const intent=shoppingIntent(input);
  const actual=Object.fromEntries(Object.keys(expected).map(key=>[key,intent[key]??null]));
  const passed=isDeepStrictEqual(actual,expected);
  return {id,agent,shop,status:passed?'PASS':'FAIL',mode:'DETERMINISTIC_INTENT',expected,actual,evidenceGroup:evaluate.proofGroup};
});
const summary={designed:scenarios.length,selected:rows.length,executed:rows.filter(row=>row.mode).length,
  passed:rows.filter(row=>row.status==='PASS').length,failed:rows.filter(row=>row.status==='FAIL').length,
  notTested:rows.filter(row=>row.status==='NOT TESTED').length,liveRequests:0};
if(options['--output']) await writeFile(options['--output'],JSON.stringify({summary,rows},null,2)+'\n');
console.log(JSON.stringify(summary));
if(summary.failed) process.exitCode=1;
