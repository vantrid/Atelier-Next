import {execFileSync} from 'node:child_process';
import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';

const patterns={
  provider:/\b(?:gsk_[A-Za-z0-9_-]{24,}|sk-(?:proj-|ant-)?[A-Za-z0-9_-]{24,}|AIza[A-Za-z0-9_-]{35})\b/g,
  session:/(?:atelier_session=|authorization\s*:\s*bearer\s+)[a-z0-9._~-]{32,}/ig,
  gitToken:/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/g,
  pem:/-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----/g,
  database:/postgres(?:ql)?:\/\/[^\s/:'+\x60$\{]+:[^\s/'"+\x60$\{]+@/ig,
};
const eligible=name=>/\.(?:ts|tsx|js|mjs|mts|sql|json|md|txt|csv|yaml|yml|env|toml|css|log|pem|key)$/i.test(name)||
  name.startsWith('.env');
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
for(const [oid,filename] of history) scan('history',filename,git(['cat-file','blob',oid]));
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
console.log(JSON.stringify({workingFiles,commits:revisions.length,historyBlobs:history.size,logFiles,findings}));
if(findings.length) process.exitCode=1;
