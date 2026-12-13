import {execFileSync} from 'node:child_process';
import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';

const patterns={
  provider:/\b(?:gsk_[A-Za-z0-9_-]{20,}|sk-(?:proj-|ant-)?[A-Za-z0-9_-]{24,}|AIza[A-Za-z0-9_-]{35})\b/g,
  assignment:/^[ \t]*(?:export[ \t]+)?(?:GROQ_API_KEY|GHN_TOKEN|VNPAY_(?:HASH_)?SECRET|ATELIER_(?:BACKUP_KEY|INGRESS_SECRET|EDGE_SECRET)|(?:DB_|PG)?PASSWORD)[ \t]*=[ \t]*["']?[A-Za-z0-9_./+=@!-]{8,}/gim,
  session:/(?:atelier_session=|authorization\s*:\s*bearer\s+)[a-z0-9._~-]{32,}/ig,
  gitToken:/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/g,
  pem:/-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----/g,
  database:/postgres(?:ql)?:\/\/[^\s/:'+\x60$\{]+:[^\s/'"+\x60$\{]+@/ig,
};
const eligible=name=>/\.(?:ts|tsx|js|mjs|mts|sql|json|md|txt|csv|yaml|yml|env|toml|css|log|pem|key)$/i.test(name)||
  /(?:^|\/)(?:\.env(?:\.|$)|[^/]+\.example$)/i.test(name);
const git=args=>execFileSync('git',args,{maxBuffer:32*1024*1024});
const findings=[];
function scan(origin,name,buffer) {
  const text=buffer[0]===255&&buffer[1]===254?buffer.toString('utf16le'):buffer.toString('utf8');
  for(const [kind,pattern] of Object.entries(patterns)) {
    const count=[...text.matchAll(pattern)].length;
    if(count) findings.push({origin,name,kind,count});
  }
}
let workingFiles=0;
const working=new Set(git(['ls-files','--cached','--others','--exclude-standard','-z']).toString().split('\0').filter(Boolean));
for(const name of [...working].filter(eligible)) {
  const body=await readFile(name).catch(error=>{if(error.code!=='ENOENT') throw error;return null;});
  if(body) {scan('worktree',name,body);workingFiles++;}
}
const revisions=git(['rev-list','--all']).toString().trim().split(/\s+/).filter(Boolean);
const history=new Map();
for(const revision of revisions) for(const row of git(['ls-tree','-r','-z',revision]).toString().split('\0')) {
  const match=row.match(/^\d+ blob ([a-f0-9]+)\t(.+)$/);
  if(match&&eligible(match[2])) history.set(match[1],match[2]);
}
const indexed=new Map();
for(const row of git(['ls-files','--stage','-z']).toString().split('\0')) {
  const match=row.match(/^\d+ ([a-f0-9]+) \d\t(.+)$/);
  if(match&&eligible(match[2])&&!history.has(match[1])) indexed.set(match[1],match[2]);
}
// Read by byte length (including UTF-8/UTF-16), without spawning one process per blob.
const blobs=[...history,...indexed];
for(let start=0;start<blobs.length;start+=64) {
  const batch=blobs.slice(start,start+64);
  const data=execFileSync('git',['cat-file','--batch'],{input:batch.map(([id])=>id+'\n').join(''),maxBuffer:64*1024*1024});
  let cursor=0;
  for(const [id,filename] of batch) {
    const end=data.indexOf(10,cursor);
    const [oid,kind,length]=data.subarray(cursor,end).toString('ascii').split(' ');
    const next=end+1+Number(length);
    if(end<0||id!==oid||kind!=='blob'||data[next]!==10) throw new Error('Không thể kiểm tra Git blob '+id);
    scan(history.has(id)?'history':'index',filename,data.subarray(end+1,next));
    cursor=next+1;
  }
}
let logFiles=0;
async function scanLogs(path,depth=0) {
  const files=await readdir(path,{withFileTypes:true}).catch(error=>{if(error.code!=='ENOENT') throw error;return [];});
  for(const item of files) {
    const filename=join(path,item.name);
    if(item.isDirectory()&&depth<2) await scanLogs(filename,depth+1);
    else if(item.isFile()&&(/\.log$/i.test(item.name)||item.name==='error-context.md')) {
      scan('log',filename,await readFile(filename));logFiles++;
    }
  }
}
const privateEntries=await readdir('.atelier',{withFileTypes:true}).catch(error=>{if(error.code!=='ENOENT') throw error;return [];});
for(const item of privateEntries) if(item.isDirectory()&&/^(?:phase(?:[2-5]-backup|6-\d{8})|rc2-\d{8})-/.test(item.name))
  await scanLogs(join('.atelier',item.name));
await scanLogs('test-results');
console.log(JSON.stringify({workingFiles,commits:revisions.length,historyBlobs:history.size,newIndexBlobs:indexed.size,logFiles,findings}));
if(findings.length) process.exitCode=1;
