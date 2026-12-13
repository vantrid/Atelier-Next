import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstat, mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {isAbsolute, join, relative, resolve} from 'node:path';

const git = (args, options = {}) => execFileSync('git', args, {maxBuffer: 96 * 1024 * 1024, ...options});
const hash = data => createHash('sha256').update(data).digest('hex');
const json = data => JSON.stringify(data, null, 2) + '\n';
const metadata = ['SOURCE_MANIFEST.json', 'RELEASE_MANIFEST.json', 'FILES.txt', 'SHA256SUMS.txt'];
const rootFiles = new Set(['.env.example','.gitattributes','.gitignore','README.md','AGENTS.md','ATELIER_MASTER_REPORT.md','package.json','package-lock.json',
  'playwright.config.ts','tsconfig.base.json','vitest.config.mts']);
const sourceDirectories = new Set(['.github','apps','assets','db','deploy','docs','packages','scripts','tests']);

function assertPath(path) {
  const components = path.split('/');
  if (!path || /[\\:\u0000-\u001f]/.test(path) || isAbsolute(path) ||
    components.some(part => !part || part === '.' || part === '..' ||
      /^(?:\.git|\.atelier|node_modules|\.next|dist|coverage|playwright-report|test-results|pgdata|__pycache__)$/i.test(part)) ||
    /(?:^|\/)(?:\.env(?:$|\.(?!example$))|demo-accounts\.json$|[^/]+\.(?:env|env\.local|atbackup|dump|log|pem|key|pfx|p12|sqlite\d*|tsbuildinfo)$)/i.test(path)) {
    throw new Error('Đường dẫn ngoài phạm vi nguồn: ' + path);
  }
}

function gitSources(commit) {
  const names = new Set();
  const entries = git(['ls-tree','-r','-z',commit]).toString('utf8').split('\0').filter(Boolean).map(row => {
    const match = /^(100644|100755) blob ([a-f0-9]{40,64})\t(.+)$/.exec(row);
    if (!match) throw new Error('Bản nguồn chỉ chứa tệp thường.');
    const [, , blob, path] = match;
    assertPath(path);
    if (!(rootFiles.has(path) || path.includes('/') && sourceDirectories.has(path.split('/')[0])) ||
      names.has(path.toLowerCase())) throw new Error('Kiểm tra phạm vi nguồn: ' + path);
    names.add(path.toLowerCase());
    return {path,blob};
  });

  const unique = [...new Set(entries.map(file => file.blob))];
  const raw = git(['cat-file','--batch'], {input: unique.join('\n') + '\n'});
  let cursor = 0;
  const sources = new Map();
  for (const id of unique) {
    const end = raw.indexOf(10,cursor);
    const [oid,type,length] = raw.subarray(cursor,end).toString('ascii').split(' ');
    if (oid !== id || type !== 'blob' || !/^\d+$/.test(length)) throw new Error('Không đọc được nội dung Git.');
    const size = Number(length);
    const body = raw.subarray(end + 1,end + 1 + size);
    sources.set(id,{body,bytes:size,sha256:hash(body)});
    cursor = end + size + 2;
  }
  return new Map(entries.map(({path,blob}) => [path,{path,blob,...sources.get(blob)}]));
}

async function collectFiles(directory, prefix = '') {
  const paths = [];
  for (const info of await readdir(join(directory,prefix),{withFileTypes:true})) {
    const path = prefix + info.name;
    assertPath(path);
    if (info.isDirectory()) paths.push(...await collectFiles(directory,path + '/'));
    else if (info.isFile()) paths.push(path);
    else throw new Error('Liên kết hoặc tệp đặc biệt ngoài phạm vi: ' + path);
  }
  return paths;
}

async function verify(directory) {
  const inventory = JSON.parse(await readFile(join(directory,'SOURCE_MANIFEST.json'),'utf8'));
  const release = JSON.parse(await readFile(join(directory,'RELEASE_MANIFEST.json'),'utf8'));
  const content = await collectFiles(directory);
  const expected = new Set([...inventory.files.map(file => file.path),...metadata]);
  if (expected.size !== inventory.files.length + metadata.length || content.length !== expected.size ||
      content.some(path => !expected.has(path))) throw new Error('Danh sách tệp đã giải nén khác manifest.');
  for (const file of inventory.files) {
    const data = await readFile(join(directory,file.path));
    if (data.length !== file.bytes || hash(data) !== file.sha256) throw new Error('SHA-256 không khớp: ' + file.path);
  }
  const packageFile = JSON.parse(await readFile(join(directory,'package.json'),'utf8'));
  const lock = JSON.parse(await readFile(join(directory,'package-lock.json'),'utf8'));
  const listed = (await readFile(join(directory,'FILES.txt'),'utf8')).trimEnd().split('\n');
  if (lock.version !== packageFile.version || lock.packages[''].version !== packageFile.version ||
    release.version !== packageFile.version || release.commit !== inventory.commit || release.tree !== inventory.tree ||
    listed.length !== expected.size || new Set(listed).size !== expected.size || listed.some(path => !expected.has(path))) {
    throw new Error('Metadata gói nguồn không khớp.');
  }
  const lines = (await readFile(join(directory,'SHA256SUMS.txt'),'utf8')).trimEnd().split('\n');
  const sums = new Set();
  for (const line of lines) {
    const match = /^([a-f0-9]{64})  (.+)$/.exec(line);
    if (!match || match[2] === 'SHA256SUMS.txt' || sums.has(match[2]) || !expected.has(match[2])) throw new Error('Danh sách checksum không hợp lệ.');
    if (hash(await readFile(join(directory,match[2]))) !== match[1]) throw new Error('Checksum không khớp: ' + match[2]);
    sums.add(match[2]);
  }
  if (sums.size !== expected.size - 1) throw new Error('Danh sách checksum chưa đủ.');
  return {version:release.version,schema:release.schema,commit:release.commit,files:inventory.files.length,verified:true};
}

async function pack(revision, destination, resultPath) {
  if (!revision || revision.startsWith('-') || !destination || !resultPath) throw new Error('Cần ref, thư mục đích mới và JSON kết quả kiểm thử.');
  const commit = git(['rev-parse','--verify',revision + '^{commit}']).toString().trim();
  const tree = git(['rev-parse',commit + '^{tree}']).toString().trim();
  const sources = gitSources(commit);
  const pkg = JSON.parse(sources.get('package.json').body.toString());
  const lock = JSON.parse(sources.get('package-lock.json').body.toString());
  if (pkg.version !== lock.version || pkg.version !== lock.packages[''].version) throw new Error('Version package và lockfile không khớp.');
  const required = ['apps/api/src/saas/controller.ts','packages/contracts/src/index.ts','apps/web/src/app/page.tsx',
    'tests/e2e/phase5.spec.ts','tests/core/phase5-infra.test.mjs','docs/saas/00_SAAS_OVERVIEW.md','scripts/staging-smoke.mjs','scripts/backup.mjs'];
  if (required.some(path => !sources.has(path))) throw new Error('Thiếu tệp bắt buộc của Giai đoạn 5.');
  const migrations = [...sources.values()].filter(file => /^db\/migrations\/\d{3}_.*\.sql$/.test(file.path));
  if (migrations.length < 16 || migrations.some((file,index) => Number(file.path.slice(14,17)) !== index+1))
    throw new Error('Chuỗi migration thiếu hoặc không liên tục.');
  const verification = JSON.parse(await readFile(resultPath,'utf8'));
  if (verification.tree !== tree || verification.build !== 'PASS' ||
    !Number.isSafeInteger(verification.vitest) || verification.vitest < 66 ||
    !Number.isSafeInteger(verification.playwrightEdge) || verification.playwrightEdge < 27 ||
    verification.staging !== 'PASS' || verification.docs !== 'PASS' || verification.credentials !== 'PASS') {
    throw new Error('Bằng chứng build, kiểm thử hoặc tree không khớp với nguồn đóng gói.');
  }
  const out = resolve(destination);
  await mkdir(out,{recursive:false});
  const files = [...sources.values()].map(({path,bytes,sha256,blob})=>({path,bytes,sha256,blob}));
  const schema = migrations.at(-1).path.split('/').at(-1);
  await writeFile(join(out,metadata[0]),json({commit,tree,files}));
  await writeFile(join(out,metadata[1]),json({version:pkg.version,schema,commit,tree,createdAt:new Date().toISOString(),
    sourceFileCount:files.length,scope:'local and loopback staging',verification,
    migrations:migrations.map(({path,sha256})=>({path,sha256}))}));
  await writeFile(join(out,metadata[2]),[...sources.keys(),...metadata].sort().join('\n')+'\n');
  const hashes = files.map(file=>file.sha256 + '  ' + file.path);
  for (const path of metadata.slice(0,3)) hashes.push(hash(await readFile(join(out,path))) + '  ' + path);
  await writeFile(join(out,metadata[3]),hashes.join('\n')+'\n');
  const archive = 'ATELIER-' + pkg.version + '-source.zip';
  git(['-c','core.autocrlf=false','-c','core.eol=lf','archive','--format=zip','--output='+join(out,archive),
    ...metadata.map(path=>'--add-file='+join(out,path)),commit]);
  if (!(await lstat(join(out,archive))).isFile()) throw new Error('Không tạo được ZIP.');
  const sha256 = hash(await readFile(join(out,archive)));
  await writeFile(join(out,'ARCHIVE_SHA256.txt'),sha256+'  '+archive+'\n');
  return {archive:relative(process.cwd(),join(out,archive)),version:pkg.version,schema,commit,sha256,files:files.length};
}

const [arg,destination,results] = process.argv.slice(2);
try {
  console.log(JSON.stringify(arg === '--verify' ? await verify(resolve(destination)) : await pack(arg,destination,results)));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Kiểm tra gói nguồn thất bại.');
  process.exitCode = 1;
}
