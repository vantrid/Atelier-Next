import {writeFileSync} from 'node:fs';
import {join} from 'node:path';

const folder=process.env.ATELIER_LOAD_MEMORY_DIR;
const entry=(process.argv[1]??'').replaceAll('\\','/');
const role=entry.endsWith('/dist/main.js')?'api':entry.endsWith('/dist/worker.js')?'worker':
  entry.includes('/next/')?'next':null;
if(folder&&role) {
  const sample=()=>{
    const {rss,heapUsed,heapTotal}=process.memoryUsage();
    writeFileSync(join(folder,role+'-'+process.pid+'.json'),JSON.stringify({at:Date.now(),rss,heapUsed,heapTotal}));
  };
  sample();
  setInterval(sample,750).unref();
}
