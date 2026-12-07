import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {shoppingIntent} from '../apps/api/dist/ai-platform/shopping-intent.js';
import {localBase,protectLocalStorage} from './local-db.mjs';

const source=new URL('../tests/fixtures/phase4-agent-evaluation.vi.json',import.meta.url);
const {scenarios}=JSON.parse(await readFile(source,'utf8'));
const options=new Map();
const args=process.argv.slice(2);
const intentOnly=args.includes('--intent-only');
const values=args.filter(arg=>arg!=='--intent-only');
for(let i=0;i<values.length;i+=2) {
  if(!['--agent','--shop','--output','--local-record','--runtime-record'].includes(values[i])||!values[i+1]||values[i+1].startsWith('--'))
    throw new Error('Dùng --agent, --shop và --output để lọc kết quả. Có thể dùng --intent-only.');
  options.set(values[i],values[i+1]);
}
const existing=options.has('--local-record')||options.has('--runtime-record');
if(existing&&(intentOnly||!options.has('--local-record')||!options.has('--runtime-record')))
  throw new Error('Cần cả bản ghi local và transport từ cùng lần kiểm thử.');

async function readEvidence(path) {
  try {
    const result=JSON.parse(await readFile(path,'utf8'));
    if(result.liveRequests!==0||!Array.isArray(result.rows)||new Set(result.rows.map(row=>row.id)).size!==result.rows.length)
      throw new Error('Bản ghi đánh giá local không hợp lệ.');
    return result.rows;
  } catch(error) {
    if(error.code==='ENOENT'&&!existing) return [];
    throw error;
  }
}
let exitCode=0;
let localPath=options.get('--local-record');
let runtimePath=options.get('--runtime-record');
if(!intentOnly&&!existing) {
  await protectLocalStorage();
  const folder=await mkdtemp(join(localBase,'ai-eval-rc2-'));
  localPath=join(folder,'local.json');
  runtimePath=join(folder,'transport.json');
  const child=spawn(process.execPath,['node_modules/vitest/vitest.mjs','run','tests/core/rc2-runtime.test.mjs'],{
    windowsHide:true,stdio:['ignore','inherit','inherit'],env:{...process.env,ATELIER_AI_EGRESS:'disabled',GROQ_API_KEY:undefined,
      ATELIER_RC2_LOCAL_EVIDENCE:localPath,ATELIER_RC2_RUNTIME_EVIDENCE:runtimePath},
  });
  const [status]=await once(child,'exit');
  exitCode=status??1;
}
const localRows=intentOnly?[]:await readEvidence(localPath);
const runtimeRows=intentOnly?[]:await readEvidence(runtimePath);
const local=new Map(localRows.map(row=>[row.id,row]));
if(localRows.some(row=>!scenarios.some(scenario=>scenario.id===row.id&&scenario.shop===row.shop&&scenario.agent===row.agent))||
  runtimeRows.some(row=>!row.id.startsWith('RC2-')||row.layer!=='TRANSPORT_FIXTURE')) throw new Error('Bản ghi không khớp bộ tình huống.');

const includes=row=>(!options.has('--agent')||options.get('--agent')===row.agent)&&(!options.has('--shop')||options.get('--shop')===row.shop);
const previous=scenarios.filter(includes).map(({id,agent,shop,input,expected,evaluate,source:fixture})=>{
  const wanted=evaluate.intent;
  const actualIntent=wanted?Object.fromEntries(Object.keys(wanted).map(key=>[key,shoppingIntent(input)[key]??null])):null;
  const intent=wanted?{status:isDeepStrictEqual(actualIntent,wanted)?'PASS':'FAIL',expected:wanted,actual:actualIntent}:null;
  const report=local.get(id);
  const status=report?.status==='FAIL'||intent?.status==='FAIL'?'FAIL':report?'LOCAL_PASS':intent?'INTENT_ONLY':'NOT TESTED';
  return {id,agent,shop,input,expected,actual:report?.actual??null,criteria:report?.criteria??evaluate.pass,
    source:fixture,tools:report?.tools??[],tokens:null,latencyMs:report?.latencyMs??null,layer:report?.layer??null,
    intent,status,liveStatus:'BLOCKED'};
});
const runtime=runtimeRows.filter(includes);
if(!previous.length&&!runtime.length) throw new Error('Không có tình huống khớp bộ lọc.');
const summary={originalDesigned:scenarios.length,originalSelected:previous.length,
  originalScenariosExecuted:previous.filter(row=>row.layer).length,originalLocalPassed:previous.filter(row=>row.status==='LOCAL_PASS').length,
  intentComparisons:previous.filter(row=>row.intent).length,intentPassed:previous.filter(row=>row.intent?.status==='PASS').length,
  originalIntentOnly:previous.filter(row=>row.status==='INTENT_ONLY').length,
  originalWithoutScenarioExecution:previous.filter(row=>!row.layer).length,
  originalNotTested:previous.filter(row=>row.status==='NOT TESTED').length,
  localLayers:Object.fromEntries([...new Set(previous.flatMap(row=>row.layer?[row.layer]:[]))].sort().map(layer=>
    [layer,previous.filter(row=>row.layer===layer).length])),
  transportScenarios:runtime.length,transportPassed:runtime.filter(row=>row.status==='PASS').length,
  transportRequests:runtime.reduce((sum,row)=>sum+(row.transportCalls??0),0),
  failed:previous.filter(row=>row.status==='FAIL').length+runtime.filter(row=>row.status==='FAIL').length,
  liveRequests:0,liveEvaluation:'BLOCKED',runnerExitCode:exitCode};
const report={summary,rows:[...previous,...runtime]};
if(options.has('--output')) {
  const target=resolve(options.get('--output'));
  await writeFile(target,JSON.stringify(report,null,2)+'\n');
}
console.log(JSON.stringify(summary));
if(summary.failed||exitCode) process.exitCode=1;
