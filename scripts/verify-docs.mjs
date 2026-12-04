import { access, readFile, readdir } from 'node:fs/promises';

const root = new URL('../',import.meta.url);
const docs = new URL('docs/',root);
const files = await readdir(docs);
for (let number=0; number<20; number++) {
  const prefix = String(number).padStart(2,'0')+'_';
  if (!files.some(name=>name.startsWith(prefix))) throw new Error('Thiếu tài liệu ' + prefix);
}
const diagrams = (await readdir(new URL('diagrams/',docs))).filter(name=>name.endsWith('.md'));
if (diagrams.length < 11) {
  throw new Error('Thiếu sơ đồ thiết kế.');
}
const uiFiles = await readdir(new URL('ui-ux/',docs));
for (let number=0; number<19; number++) {
  const prefix = String(number).padStart(2,'0')+'_';
  if (!uiFiles.some(name=>name.startsWith(prefix)&&name.endsWith('.md'))) throw new Error('Thiếu tài liệu UI/UX ' + prefix);
}
const aiFiles = await readdir(new URL('ai/',docs));
for (let number=0; number<20; number++) {
  const prefix = String(number).padStart(2,'0')+'_';
  if (!aiFiles.some(name=>name.startsWith(prefix)&&name.endsWith('.md'))) throw new Error('Thiếu tài liệu AI ' + prefix);
}
const agentFiles=await readdir(new URL('ai-agents/',docs));
for(let number=0;number<17;number++) {
  const prefix=String(number).padStart(2,'0')+'_';
  if(!agentFiles.some(name=>name.startsWith(prefix)&&name.endsWith('.md'))) throw new Error('Thiếu hồ sơ Agent '+prefix);
}
for(const file of ['GROQ_INTEGRATION_RESEARCH','GROQ_PROVIDER_ADAPTER','GROQ_FREE_TIER_POLICY','GROQ_GLOBAL_RATE_LIMIT',
  'GROQ_TOKEN_OPTIMIZATION','GROQ_ERROR_HANDLING','GROQ_LIVE_SMOKE_TEST','CONVERSATION_RETENTION_POLICY']) {
  if(!agentFiles.includes(file+'.md')) throw new Error('Thiếu hồ sơ '+file);
}
const saasFiles=await readdir(new URL('saas/',docs));
for(let number=0;number<22;number++) {
  const prefix=String(number).padStart(2,'0')+'_';
  if(!saasFiles.some(name=>name.startsWith(prefix)&&name.endsWith('.md'))) throw new Error('Thiếu hồ sơ SaaS '+prefix);
}
for (const phase of ['02','03','04','05']) {
  for (const name of ['IMPLEMENTATION','TEST','ACCEPTANCE','REMAINING_ISSUES']) {
    const suffix = name==='REMAINING_ISSUES' ? name : name+'_REPORT';
    await access(new URL('PHASE_'+phase+'_'+suffix+'.md',docs));
  }
}
const csv = (await readFile(new URL('19_REQUIREMENTS_TRACEABILITY.csv',docs),'utf8')).replace(/^\uFEFF/,'').trimEnd();
const records = csv.split(/\r?\n/).map(line=>{
  const fields = [...line.matchAll(/(?:^|,)"((?:[^"]|"")*)"/g)].map(match=>match[1].replaceAll('""','"'));
  if (fields.map(value=>'"'+value.replaceAll('"','""')+'"').join(',')!==line) throw new Error('Sai định dạng CSV.');
  return fields;
});
const [header,...rows] = records;
const ids = new Set();
const references = new Set();
for (const [id,need,source,phase,status,design,code,test] of rows) {
  if (!/^[A-Z][A-Z0-9]{1,3}-\d{2,3}$/.test(id) || ids.has(id) || !need || !source || !phase || !status || !design) {
    throw new Error('Dòng định danh hoặc tài liệu không hợp lệ ' + id);
  }
  ids.add(id);
  for (const path of [design,code,test].flatMap(field=>field.split(' | ')).filter(path=>/^(docs|db|apps|packages|scripts|tests)\//.test(path))) references.add(path);
}
if (header.length!==8 || rows.some(row=>row.length!==8)) throw new Error('Ma trận phải có đúng tám cột.');
for (const path of references) await access(new URL(path,root)).catch(()=>{throw new Error('Liên kết thiếu ' + path);});
const required = (await readFile(new URL('01_BUSINESS_REQUIREMENTS.md',docs),'utf8'))
  .split(/\r?\n/).flatMap(line=>line.match(/^\| ([A-Z]{2,4}-\d{2}) \|/)?.[1] ?? []);
for (const id of required) if (!ids.has(id)) throw new Error('Thiếu yêu cầu nghiệp vụ ' + id);
console.log('Đã kiểm ' + ids.size + ' mã, ' + required.length + ' nhóm nghiệp vụ, ' + references.size + ' đường dẫn, ' + diagrams.length +
  ' sơ đồ, 19 hồ sơ UI/UX, 20 hồ sơ AI, 25 tài liệu Agent/Groq và 22 hồ sơ SaaS.');
