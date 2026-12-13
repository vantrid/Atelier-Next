import { access, readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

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
const parseCsv = text=>text.split(/\r?\n/).map(line=>{
  const fields = [...line.matchAll(/(?:^|,)"((?:[^"]|"")*)"/g)].map(match=>match[1].replaceAll('""','"'));
  if (fields.map(value=>'"'+value.replaceAll('"','""')+'"').join(',')!==line) throw new Error('Sai định dạng CSV.');
  return fields;
});
const records=parseCsv(csv);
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
const releaseFiles=await readdir(new URL('release/',docs));
const rc2=['AI_RUNTIME_AUDIT','AI_CAPABILITY_MATRIX','AI_IMPLEMENTATION_REPORT','AI_EVALUATION_REPORT','AI_LIVE_SETUP',
  'TEST_REPORT','ACCEPTANCE_REPORT','REMAINING_ISSUES'];
const candidateVersion=JSON.parse(await readFile(new URL('package.json',root),'utf8')).version;
const needsRc2=['0.6.0-rc.2','0.6.0-rc.3'].includes(candidateVersion);
if(needsRc2) for(const name of rc2) {
  if(!releaseFiles.includes('RC2_'+name+'.md')) throw new Error('Thiếu hồ sơ RC.2 '+name);
}
const releaseCheck=process.argv.includes('--release')||candidateVersion==='1.0.0';
if(candidateVersion==='0.6.0-rc.3'||releaseCheck) {
  const directory=new URL('completion/',docs);
  const completion=await readdir(directory);
  for(let number=0;number<=18;number++) {
    const prefix=String(number).padStart(2,'0')+'_';
    if(!completion.some(name=>name.startsWith(prefix)&&name.endsWith('.md'))) throw new Error('Thiếu hồ sơ hoàn thiện '+prefix);
  }
  const bytes=await readFile(new URL('MASTER_CHECKLIST.csv',directory));
  if(!bytes.subarray(0,3).equals(Buffer.from([0xef,0xbb,0xbf]))) throw new Error('Checklist cần UTF-8 BOM để mở bằng Excel.');
  const source=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  if(/\uFFFD|\?{2,}|\?(?=\p{L})/u.test(source)) throw new Error('Checklist có ký tự thay thế. Kiểm tra encoding trước khi đóng gói.');
  const [fields,...work]=parseCsv(source.trimEnd());
  const statuses=['PASS','FAIL','BLOCKED','NOT TESTED','NOT APPLICABLE'];
  if(fields.join('|')!=='ID|Giai đoạn|Nội dung|Ưu tiên|Trạng thái|Phụ thuộc|Tệp mã nguồn|Kiểm thử|Bằng chứng|Kết quả|Người chịu trách nhiệm|Công việc tiếp theo'||
    work.some(row=>row.length!==12||!statuses.includes(row[4]))||
    new Set(work.map(row=>row[0])).size!==work.length||
    !['A','B','C','D','E','F'].every(stage=>work.some(row=>row[1]===stage))) throw new Error('Checklist hoàn thiện không hợp lệ.');
  for(const row of work) for(const field of [row[6],row[7],row[8]]) {
    for(const path of field.split(' | ').filter(Boolean)) await access(new URL(path,root));
  }
  const requiredIds='A1:4 A2:4 A3:2 A4:2 B1:5 B2:5 B3:4 C1:3 C2:1 C3:4 D1:3 D2:3 D3:4 D4:4 E1:2 E2:3 E3:1 F1:1 F2:1 F3:2 F4:1 F5:3';
  for(const group of requiredIds.split(' ')) {
    const [prefix,count]=group.split(':');
    for(let i=1;i<=Number(count);i++) {
      const id=prefix+'-'+String(i).padStart(2,'0');
      const row=work.find(item=>item[0]===id);
      if(!row||row[1]!==prefix[0]||!row[8]||!row[9]||!row[10]||!row[11]) throw new Error('Thiếu ID hoặc bằng chứng '+id);
    }
  }
  console.log(JSON.stringify({tasks:work.length,status:Object.fromEntries(statuses.map(s=>[s,work.filter(row=>row[4]===s).length]))}));
  const report=new TextDecoder('utf-8',{fatal:true}).decode(await readFile(new URL('ATELIER_MASTER_REPORT.md',root)));
  const chapters=[...report.matchAll(/^## Chương (\d{2})\. /gm)];
  if(chapters.length!==30||chapters.some((match,i)=>Number(match[1])!==i+1)||report.includes('\uFFFD')||
    !report.includes('**CHỜ CHỦ NỀN TẢNG TRẢI NGHIỆM, CHỈNH SỬA VÀ RA LỆNH PHÁT HÀNH.**'))
    throw new Error('Kiểm tra 30 chương, UTF-8 và trạng thái chờ trong hồ sơ tổng hợp.');
  const chapter=report.slice(chapters[21].index,chapters[22].index);
  const published=chapter.split(/\r?\n/).filter(line=>/^\| [A-F]\d+-\d+ \|/.test(line));
  if(published.length!==work.length) throw new Error('Số công việc chương 22 khác CSV.');
  for(const task of work) {
    const cells=[0,1,2,4,3,5,10,8,11].map(index=>task[index].replaceAll('|','&#124;'));
    if(!published.includes('| '+cells.join(' | ')+' |')) throw new Error('Hồ sơ chưa đồng bộ '+task[0]);
  }
  for(const status of statuses) {
    if(!chapter.includes('| '+status+' | '+work.filter(row=>row[4]===status).length+' |'))
      throw new Error('Kiểm tra số liệu chương 22 cho '+status);
  }
  const proof=JSON.parse(await readFile(new URL('evidence/local-021.json',directory),'utf8'));
  const series=proof.load.sustainedSse.flatMap(round=>round.streams);
  const http=proof.load.stages.reduce((sum,stage)=>sum+stage.requests,0);
  const rate=(100*work.filter(row=>row[4]==='PASS').length/work.length).toFixed(2).replace('.',',')+'%';
  if(!chapter.includes(work.length+' ID duy nhất')||!chapter.includes('Tỷ lệ đạt '+rate)||
    !report.includes(proof.ref)||!report.includes(proof.version)||!report.includes(http.toLocaleString('vi-VN')+' HTTP')||
    !report.includes(series.length+' kết nối theo '+proof.load.sustainedSse.length+' vòng')||
    series.some(stream=>!stream.heartbeats)||proof.load.liveRequests!==0||
    proof.vitest.some(row=>row[2]!=='passed')||proof.ai.some(row=>row[2]!=='PASS')||
    !report.includes(proof.vitest.length+' ca Vitest')||!report.includes(proof.edge.length+' ca trình duyệt')||
    !report.includes(proof.ai.length+' tình huống đánh giá AI'))
    throw new Error('Kiểm tra số liệu CSV và hồ sơ kiểm thử schema 021.');
  for(const {name,sha256} of proof.catalog.migrations) {
    const sql=await readFile(new URL('db/migrations/'+name,root),'utf8');
    if(createHash('sha256').update(sql.replaceAll('\r\n','\n')).digest('hex')!==sha256||!report.includes(sha256))
      throw new Error('Sai checksum migration '+name);
  }
  for(const [,link] of report.matchAll(/\]\(([^)]+)\)/g)) {
    if(link.startsWith('#')) {
      if(!report.includes('id="'+link.slice(1)+'"')) throw new Error('Thiếu mục '+link);
    } else if(!link.startsWith('https://')&&!link.startsWith('http://')) await access(new URL(link,root));
  }
  if(releaseCheck) {
    const open=work.filter(row=>row[4]!=='PASS'&&!(row[0]==='F5-03'&&row[4]==='NOT APPLICABLE'));
    console.log(JSON.stringify({scope:'checklist',open:open.map(row=>row[0]),ready:open.length===0}));
    if(open.length) process.exitCode=1;
  }
}
for(let number=0;number<=22;number++) {
  const prefix=String(number).padStart(2,'0')+'_';
  if(!releaseFiles.some(name=>name.startsWith(prefix))) throw new Error('Thiếu hồ sơ phát hành '+prefix);
}
for(const name of ['PROJECT_REPORT','ARCHITECTURE','DATABASE_DESIGN','API_CATALOG','BUSINESS_RULES','PERMISSION_MATRIX',
  'AI_AGENT_CATALOG','SCREEN_INVENTORY','TEST_REPORT','ACCEPTANCE_REPORT','REMAINING_ISSUES']) {
  await access(new URL('FINAL_'+name+'.md',docs));
}
for(const name of ['CUSTOMER','STAFF','SHOP_OWNER','PLATFORM_ADMIN','AI_CONFIGURATION','DEPLOYMENT','TROUBLESHOOTING']) {
  await access(new URL('manual/'+name+(name==='TROUBLESHOOTING'?'':'_GUIDE')+'.md',docs));
}
const finalMatrix=(await readFile(new URL('release/22_FINAL_TRACEABILITY.csv',docs),'utf8')).replace(/^\uFEFF/,'').trimEnd();
const [finalHeader,...finalRows]=parseCsv(finalMatrix);
if(finalHeader.length!==15||finalRows.some(row=>row.length!==15)||
  finalRows.filter(row=>/^PV-\d{2}$/.test(row[0])).length!==20||
  finalRows.filter(row=>/^REL-\d{2}$/.test(row[0])).length!==17||
  new Set(finalRows.map(row=>row[0])).size!==finalRows.length) throw new Error('Ma trận nghiệm thu cuối không đầy đủ hoặc trùng mã.');
for(const row of finalRows) {
  if(row[0].startsWith('REL-')&&!['PASS','FAIL','BLOCKED','NOT TESTED','NOT APPLICABLE'].includes(row[10]))
    throw new Error('Trạng thái phát hành không hợp lệ '+row[0]);
  for(const target of [row[4],row[9]]) if(target) await access(new URL(target,root));
}
console.log('Đã kiểm ' + ids.size + ' mã, ' + required.length + ' nhóm nghiệp vụ, ' + references.size + ' đường dẫn, ' + diagrams.length +
  ' sơ đồ, 19 hồ sơ UI/UX, 20 hồ sơ AI, 25 tài liệu Agent/Groq, 22 hồ sơ SaaS và 23 mục hồ sơ phát hành. '+
  finalRows.length+' dòng kiểm tầm nhìn và mức sẵn sàng.'+(needsRc2?' Đủ '+rc2.length+' báo cáo RC.2.':'')+
  (candidateVersion==='0.6.0-rc.3'?' Đủ hồ sơ A–F và checklist RC.3.':''));
