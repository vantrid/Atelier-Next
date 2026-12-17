// Offline, read-only verification of the integration evidence and the latest chapter.
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
import {verifyBuild} from './build-proof.mjs';
const dir=realpathSync('.atelier/integration-lab');
const manifest=JSON.parse(readFileSync('docs/completion/evidence/integration-lab.json'));
const report=readFileSync('ATELIER_FASHION_INTEGRATION_ANALYSIS.md','utf8');
const chapter=report.split(/^## Chương \d+\./m).at(-1);
const sha=x=>createHash('sha256').update(x).digest('hex');
const csv=readFileSync('docs/completion/MASTER_CHECKLIST.csv');
assert.equal(sha(csv),manifest.masterCsv);
function read(path){
 const p=realpathSync(resolve(dir,path));
 assert(p.startsWith(dir+sep));
 return readFileSync(p);
}
for(const [path,sum] of Object.entries(manifest.sha256))assert.equal(sha(read(path)),sum,path);
for(const [path,sum] of Object.entries(manifest.history.at(-1).sha256)){
 const where=manifest.archivedPaths[path]??path;
 assert.equal(sha(read(where)),sum,where);
}
// Pin the pre-tracking run to its intact onboarding copy, with an explicit file diff.
const initial=manifest.beforeTracking;
if(initial){
 const snapshot=verifyBuild(resolve(dir,initial.folder),false);
 assert.equal(snapshot.sum,initial.build);
 const before=JSON.parse(read(initial.folder+'build.json')),after=JSON.parse(read('m2/.atelier/integration-lab/build.json'));
 assert.deepEqual(before,JSON.parse(read('gate50/before-orders.json')));
 assert.deepEqual(Object.keys(before.files).sort(),Object.keys(after.files).sort());
 assert.deepEqual(Object.keys(before.files).filter(p=>before.files[p]!==after.files[p]).sort(),
  ['fashion/server/commerce-lab.mjs','fashion/src/pages/Shipping.tsx','fashion/src/pages/Store.tsx']);
 assert.notEqual(initial.build,manifest.build);
}
for(const [key,p] of Object.entries(manifest.currentEvidence)){
 assert(manifest.sha256[p],key);
 const evidence=JSON.parse(read(p));
 if(evidence.build)assert.equal(evidence.build,initial?.cases.includes(key)?initial.build:manifest.build,p);
 if(evidence.fixture)assert.equal(evidence.fixture,manifest.fixtures[p],p);
}
const rows=chapter.split(/\r?\n/).filter(l=>/^\| (T|DM|SEC|IT)\d\d /.test(l)).map(l=>l.slice(2,-2).split(' | '));
assert.equal(new Set(rows.map(r=>r[0])).size,140);
assert.equal(rows.length,140);
const original=report.split('## Chương 29.')[1].split('## Chương 30.')[0].split(/\r?\n/);
const lines=report.split(/\r?\n/);
for(const [prefix,total] of Object.entries({T:71,IT:32,DM:22,SEC:15})){
 const map=manifest.reports[prefix],counts={};
 assert.equal(Object.keys(map).length,total);
 for(let i=1;i<=total;i++){
  const id=prefix+String(i).padStart(2,'0'),row=rows.find(x=>x[0]===id);
  assert(row,id);
  assert.equal(row.length,9,id);
  assert(row[5]&&row[8],id);
  assert.equal(row[4],map[id],id);
  assert.equal(row[3],manifest.history.at(-1).reports[prefix][id],id);
  if(prefix==='T')assert(original.some(l=>l.startsWith('| '+id+' | '+row[2]+' | ')),id);
  else assert.equal(row[1],lines.find(l=>l.startsWith('| '+id+' | ')).slice(2,-2).split(' | ').slice(1).join(' • '),id);
  counts[map[id]]=(counts[map[id]]??0)+1;
 }
 assert.deepEqual(counts,manifest.counts[prefix]);
}
for(const base of ['', 'm2/.atelier/integration-lab/']){
 const {files,sum}=verifyBuild(resolve(dir,base),Boolean(base));
 assert.equal(sum,manifest.manifests[base+'build.json'].sum);
 assert.equal(sum,base?manifest.build:manifest.history.at(-1).manifests['build.json'].sum);
 assert.equal(files,manifest.manifests[base+'build.json'].files);
 assert.equal(JSON.parse(read(base+'session.json')).running,false);
}
for(const key of manifest.suite.cases)assert(manifest.currentEvidence[key],key);
if(manifest.chapter===50){
 const proof=k=>JSON.parse(read(manifest.currentEvidence[k]));
 const checks=(k,name)=>proof(k).checks.find(x=>x.check===name)?.detail;
 assert.equal(proof('M').migrations.length,27);
 assert.equal(proof('M').site.state,'READ_ONLY');
 assert.deepEqual(proof('M').queue,[{state:'ACK',n:proof('M').site.watermark}]);
 assert.equal(proof('O').blocked.length,12);
 assert(proof('PRE').checks.some(x=>x.check==='ON13.expired+modified-preview'));
 assert.deepEqual(checks('PRE','ON07.signed').write,['content']);
 assert.equal(checks('PRE','ON18.synthetic.owner+staff+scope+guide').site,checks('ON','IT03.filter+pause+roles+resume+audit').site);
 assert.equal(checks('ON','ON18.synthetic.owner+staff+scope+guide').userAcceptance,false);
 assert.equal(checks('ON','IT22.content.detach'),'DETACHED');
 assert.equal(checks('Y','T14.import+provision+native-product').linkedWrites,0);
 assert.equal(checks('V','T47.epoch+failed-delivery').reason,'AUTHORITY');
 assert.equal(checks('ID','IT08.DM11').disabledLogin,401);
 const c=proof('C'),j=proof('J');
 for(const key of ['C','C0']){
  const x=proof(key);
  assert.equal(x.build,manifest.build);
  assert.equal(x.browser.conflictingReplay,409);
  assert.deepEqual(x.browser.reviewReasons,['QUOTE_CHANGED','QUOTE_EXPIRED']);
  assert.equal(x.browser.quotes,3);
  assert.equal(x.browser.commits,1);
  assert.equal(x.browser.recovered,1);
  assert.equal(x.myOrders.wrongGuest,403);
  assert.equal(x.myOrders.unknownOrder,404);
  assert.deepEqual(x.staffAccess,{
   order:x.browser.order,at:'CONFIRMED',grantRemoved:403,sessionRevoked:401,writeDenied:401,packer:200,
   permissions:{
    INVENTORY:{inventory:200,threads:403,order:403,finance:403,confirm:403},
    HANDOFF:{inventory:403,threads:200,order:403,finance:403,confirm:403},
    ORDERS:{inventory:403,threads:403,order:200,finance:403}
   }
  });
  assert.equal(x.shippingHistory.order,x.browser.order);
  assert.deepEqual(x.shippingHistory.events.map(e=>e.status),['HANDED_OVER','IN_TRANSIT','DELIVERED','COMPLETED']);
  assert.deepEqual(x.myOrders.views.map(v=>v.status),['NEW',...x.staffSale.guestSaw,...x.shippingHistory.events.map(e=>e.status)]);
  assert.deepEqual(x.myOrders.views.map(v=>v.shipping),['waiting','waiting','waiting','packed','dispatched','dispatched','delivered','delivered']);
  for(const {status} of x.shippingHistory.events)assert(manifest.sha256['gate47/'+x.database+'-checkout/guest-'+status+'.png']);
  assert.equal(x.staffSale.order,x.browser.order);
  assert.equal(x.reflected.id,x.browser.order);
  assert(x.nextDeniedAfterReturn&&x.reverse.independentServer);
 }
 assert.equal(c.unified.orders,10);
 assert.equal(proof('X').database,c.database);
 for(const key of manifest.suite.cases)assert.equal(proof(key).build,manifest.build);
 assert.equal(manifest.suite.build,manifest.build);
 for(const key of manifest.tracking.cases)assert.equal(proof(key).build,manifest.build);
 for(const key of ['IT05','IT14'])assert.equal(manifest.reports.IT[key],'PASS FIXTURE');
 for(const [k,p] of Object.entries(manifest.currentEvidence))
  assert(chapter.includes('| '+k+' | '+p+' | '+manifest.sha256[p]+' |'),k);
 const runs=proof('L').checks.filter(x=>x.check.startsWith('adapter.'));
 assert.equal(runs.length,6);
 for(const {detail} of runs)assert.equal(detail.errors,0);
 assert.equal(proof('L').checks.find(x=>x.check==='queue+resources').detail.queue.pending,'0');
 assert(c.nextDeniedAfterReturn&&c.reverse.independentServer&&c.reverse.sameSource&&c.reverse.failedImportStayedFrozen);
 assert.equal(c.staffSale.order,c.browser.order);
 assert.deepEqual(c.orderHistory.events.map(r=>r.status),c.staffSale.guestSaw);
 assert.equal(c.requote.staleCommits,0);
 assert.equal(c.codCheck.recorded,1);
 assert.equal(c.settlement.conflictingAfterReopen,'CONFLICT');
 assert.equal(j.reports.length,1);
 assert.equal(j.reports[0].source,'UNIFIED');
 assert.equal(j.reports[0].documents,c.unified.orders);
 assert.equal(j.reports[0].totals.codRecorded,c.unified.cod);
 assert.equal(j.reports[0].totals.refunds,c.unified.refunded);
 assert.equal(j.reports[0].totals.profit,null);
 assert.equal(proof('Q').returnRounds.cases.length,2);
 for(const k of ['WB','WP']){
  const x=proof(k);
  assert.equal(x.combined.agents.length,8);
  assert(x.combined.sameTransaction&&x.portal.complete&&x.fashionChat.followUpWithoutBot);
  assert.equal(Number(x.quota.cost),0);
 }
 assert.equal(manifest.reports.SEC.SEC15,'BLOCKED');
 assert.equal(manifest.gates.D09,'BLOCKED');
 const pass=rows.filter(r=>r[4]==='PASS FIXTURE');
 const added=pass.filter(r=>r[3]!==r[4]).map(r=>r[0]);
 assert.deepEqual(added,manifest.newPass);
 const master=readFileSync('ATELIER_MASTER_REPORT.md','utf8').split('### Bàn giao tích hợp Fashion').at(-1);
 for(const s of [chapter,master]){
  assert(s.includes(pass.length+'/140 PASS FIXTURE'));
  assert(s.includes(Object.keys(manifest.sha256).length+' SHA-256'));
  assert(s.includes(added.join(', ')));
 }
}
if(manifest.chapter===51){
 const proof=k=>JSON.parse(read(manifest.currentEvidence[k]));
 assert.equal(manifest.history.at(-1).chapter,50);
 assert.equal(proof('M').migrations.length,28);
 assert.equal(proof('M').site.state,'READ_ONLY');
 assert.deepEqual(proof('M').queue,[{state:'ACK',n:proof('M').site.watermark}]);
 assert(proof('M').scopes.every(x=>x.authority==='FASHION'));
 assert.equal(proof('O').blocked.length,12);
 for(const [k,p] of Object.entries(manifest.currentEvidence))
  assert(chapter.includes('| '+k+' | '+p+' | '+manifest.sha256[p]+' |'),k);
 for(const [key,plan] of [['C','business'],['P','professional']]){
  const x=proof(key);
  assert.equal(x.agentScope.plan,plan);
  assert.equal(x.agentScope.persistent,false);
  assert.equal(x.combined.agents.length,8);
  assert.equal(x.combined.order,x.browser.order);
  assert.equal(x.browser.order,x.staffSale.order);
  assert.equal(x.myOrders.views.length,8);
  assert.equal(x.browser.recovered,1);
  assert.deepEqual(x.browser.reviewReasons,['QUOTE_CHANGED','QUOTE_EXPIRED']);
  assert.equal(x.portal.runs.find(r=>r.kind==='MARKETING').state,key==='P'?'WAITING_APPROVAL':'DENIED_PLAN');
  assert(x.fashionChat.followUpWithoutBot&&x.inbox.complete&&x.portal.complete);
  assert.equal(x.streamRecovery.sameKeyRuns,1);
  assert.equal(x.mockQuota.usageRows,1);
  assert.equal(Number(x.quota.cost),0);
  assert.equal(x.purchase.skus,4);
  assert.equal(x.purchase.receipts,1);
  assert.equal(x.baskets.customers,2);
  assert.equal(x.baskets.replay,409);
  assert.deepEqual(x.baskets.over40,[422,422]);
  assert(x.chatCart.reopened&&x.chatCart.separate&&x.chatCart.committed);
  assert.equal(x.quoteBoundary.mapped,40);
  assert.equal(x.quoteBoundary.replaced-x.quoteBoundary.old,1000);
  assert.equal(x.quoteBoundary.stale,'QUOTE_CHANGED');
  assert.deepEqual(new Set(x.baskets.orders),new Set(x.delta.orders.map(o=>o.id)));
  assert.equal(x.delta.lines,4);
  assert.equal(x.delta.refunds,2);
  assert(x.delta.balances.every(b=>b.reserved===0));
  assert.equal(x.historyActions.events.length,7);
  assert.equal(x.settlement.conflictingAfterReopen,'CONFLICT');
  assert(x.settlement.unsettledBlocked&&x.settlement.badSignerRejected);
  assert.deepEqual(x.drain,{epoch:3,blocked:true,missingDenied:true,oldDenied:true,lateDenied:true});
  assert.equal(x.reverse.orders,4);
  assert(x.reverse.independentServer&&x.reverse.writerTransferred&&x.nextDeniedAfterReturn);
  assert(x.reverse.sameSource&&x.reverse.failedImportStayedFrozen&&x.unified.sameFile);
  assert.equal(x.reverse.replayInserted,0);
  assert.equal(x.unified.orders,12);
  const [j]=proof('J'+key).reports;
  assert.equal(proof('X'+key).database,x.database);
  assert.equal(j.documents,12);
  assert.equal(j.totals.codRecorded,x.unified.cod);
  assert.equal(j.totals.refunds,x.unified.refunded);
  assert.equal(j.totals.prepaidNext,x.delta.prepaid);
  assert.equal(j.totals.saasIncluded,false);
  assert.equal(j.totals.profit,null);
 }
 assert.equal(proof('AI').tenants.length,2);
 for(const t of proof('AI').tenants){
  assert(t.publicReply&&t.publicContexts>0);
  assert.equal(t.foreignSku,404);
  assert.equal(t.blocked.tool_calls,0);
  assert.equal(t.blocked.error_code,'ACTION_NOT_ALLOWED');
 }
 for(const key of ['L1','L2','L3']){
  const checks=proof(key).checks;
  const runs=checks.filter(x=>x.check.startsWith('adapter.'));
  assert.equal(runs.length,6);
  assert(runs.every(x=>x.detail.errors===0));
  assert.equal(checks.find(x=>x.check==='queue+resources').detail.queue.pending,'0');
 }
 for(const k of ['M3','M4','D09'])assert.equal(manifest.gates[k],'BLOCKED');
 assert.equal(manifest.reports.SEC.SEC15,'BLOCKED');
 assert.equal(proof('E').currentAdvisoryFeed,false);
 const pass=rows.filter(r=>r[4]==='PASS FIXTURE');
 assert.deepEqual(pass.filter(r=>r[3]!==r[4]).map(r=>r[0]),manifest.newPass);
 for(const s of [chapter,readFileSync('ATELIER_MASTER_REPORT.md','utf8').split('### Bàn giao tích hợp Fashion').at(-1)]){
  assert(s.includes(pass.length+'/140 PASS FIXTURE'));
  assert(s.includes(Object.keys(manifest.sha256).length+' SHA-256'));
  assert(s.includes(manifest.newPass.join(', ')));
 }
}
for(const [path,entry] of Object.entries(manifest.regression)){
 assert(manifest.sha256[path],path);
 assert.equal(entry.failed,0);
 const log=read(path).toString('utf16le');
 assert(log.includes(entry.passed+' passed')||log.includes('pass '+entry.passed),path);
}
console.log(JSON.stringify({records:rows.length,checksums:Object.keys(manifest.sha256).length,counts:manifest.counts}));
