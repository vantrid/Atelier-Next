'use client';

import {useState} from 'react';
import {AGENT_NAMES,type GroqLimitView,type GroqSmokeResult} from '@atelier/contracts';
import {Activity,Clock3,Gauge,ShieldCheck} from 'lucide-react';
import {call,number,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '@/components/resources';
import {Dialog} from '@/components/commerce/ui';
import {Metric} from '@/components/workspace';
import {label,platformAi,Section,usd} from './common';

const path=platformAi+'/groq';
const dimensions=[
  {key:'rpm',label:'Yêu cầu mỗi phút',icon:Activity}, {key:'rpd',label:'Yêu cầu trong 24 giờ',icon:Clock3},
  {key:'tpm',label:'Token mỗi phút',icon:Gauge}, {key:'tpd',label:'Token trong 24 giờ',icon:ShieldCheck},
] as const;
export function GroqPanel() {
  const status=useResource<GroqLimitView>(path,8000);
  return <Data resource={status} render={data=><div className="form-stack">
    <Section title="Groq Free Plan" detail={data.model} action={<Dialog label="Xác nhận điều kiện thử nghiệm" title="Cấp phép thử Groq"
      triggerClass="button"><GroqApproval key={data.version} data={data} saved={status.refresh}/></Dialog>}>
      <div className="report-values">
        <div><span>Free Plan</span><strong>{data.enabled&&data.approvedUntil&&Date.parse(data.approvedUntil)>Date.now()?
          'Xác nhận đến '+time(data.approvedUntil):'Chờ xác nhận'}</strong></div>
        <div><span>Credential</span><strong>{data.credentialConfigured?'Đã có phía máy chủ':'Chưa cấu hình phía máy chủ'}</strong></div>
        <div><span>Egress</span><strong>{data.workflowAvailable?(data.fixtureMode==='RUNTIME'?'Cho phép điều phối dữ liệu mẫu':'Cho phép kiểm căn cứ fixture'):
          data.canProbe?'Cho phép smoke fixture':data.configuredEgress?'Đang chặn theo chính sách':'Đang tắt'}</strong></div>
        <div><span>Smoke đầy đủ với credential hiện tại</span><strong>{data.smokeVerified?'Đã ghi nhận đủ bốn kiểu':'Chờ kết quả Groq thật'}</strong></div>
        <div><span>Ngân sách</span><strong>{number(data.admittedBudgetVnd)} ₫</strong></div>
        <div><span>Chi phí đối soát</span><strong>Chưa có dữ liệu</strong></div>
        <div><span>Ước tính theo giá tham chiếu</span><strong>{data.referenceEstimateMicrosUsd===null?'Chưa có usage báo cáo':usd(data.referenceEstimateMicrosUsd)}</strong></div>
      </div>
    </Section>
    <div className="metric-grid">{dimensions.map(item=><Metric key={item.key} title={item.label}
      value={number(data.usage[item.key])+' / '+number(data.limits[item.key])} icon={item.icon}/>)}</div>
    <Section title="Kiểm tra kết nối" detail="Mỗi lần kiểm chỉ dùng dữ liệu thử nghiệm đã định nghĩa.">
      <dl className="report-values">
        <div><dt>Sức khỏe</dt><dd>{data.health?label(data.health):data.liveResponses?'Đã có phản hồi Groq thật':'Chưa ghi nhận Groq thật'}</dd></div>
        <div><dt>Phản hồi Groq thật với dữ liệu mẫu trong 24 giờ</dt><dd>{number(data.liveResponses)}</dd></div>
        <div><dt>Phản hồi transport fixture trong 24 giờ</dt><dd>{number(data.transportResponses)}</dd></div>
        <div><dt>Đã báo usage</dt><dd>{data.usage.reported}</dd></div>
        <div><dt>Usage chưa xác định</dt><dd>{data.usage.unknown}</dd></div>
        <div><dt>Lỗi giới hạn</dt><dd>{data.usage.rateErrors}</dd></div>
        <div><dt>Đang thực hiện</dt><dd>{data.usage.inFlight} / {data.limits.concurrent}</dd></div>
        <div><dt>Lượt smoke còn lại</dt><dd>{data.remainingSmokeRequests}</dd></div>
        {data.workflowAgent&&<div><dt>Lượt workflow còn lại</dt><dd>{data.remainingWorkflowRequests} · {AGENT_NAMES[data.workflowAgent]}</dd></div>}
      </dl>
      {data.blockedUntil&&<p className="notice">Tạm hoãn đến {time(data.blockedUntil)}.</p>}
      <GroqProbe available={data.canProbe} saved={status.refresh}/>
    </Section>
  </div>}/>;
}
function GroqApproval({data,saved}:{data:GroqLimitView;saved:()=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const form=new FormData(event.currentTarget);
    void action.run(async()=>{
      const counts=Object.fromEntries(dimensions.map(item=>[item.key,Number(form.get(item.key))]));
      const split=(key:string)=>form.get(key)?Number(form.get(key)):null;
      await call(path,'PUT',{enabled:true,version:data.version,freePlan:true,fixturesOnly:true,reference:form.get('reference'),
        ...counts,itpm:split('itpm'),otpm:split('otpm'),approvedCalls:Number(form.get('approvedCalls')),
        ...(data.fixtureTenant?{workflowAgent:form.get('workflowAgent')}:{}),
        dataControls:form.has('controls'),processingRegion:form.has('controls'),
        ...(data.fixtureMode==='RUNTIME'?{evaluationApproved:form.has('evaluationApproved')}:{})});saved();
    },'Đã lưu xác nhận trong một giờ.');
  }}>
    <p>Đối chiếu Free Plan và giới hạn trong Groq Console. Nhập mã xác nhận nội bộ.</p>
    <label>Mã xác nhận<input name="reference" minLength={4} required maxLength={64}/></label>
    {data.fixtureTenant&&<label>Agent cần thử<select name="workflowAgent">
      {Object.entries(AGENT_NAMES).map(([code,name])=><option key={code} value={code}>{name}</option>)}
    </select></label>}
    <div className="form-grid">{dimensions.map(item=><label key={item.key}>{item.label} theo Console
      <input name={item.key} type="number" min={1} max={{rpm:30,rpd:1000,tpm:8000,tpd:200000}[item.key]} required/></label>)}
      <label>ITPM theo Console<input name="itpm" type="number" min={1} max={8000}/></label>
      <label>OTPM theo Console<input name="otpm" type="number" min={1} max={8000}/></label>
      <label>Số lượt được cấp<input name="approvedCalls" type="number" min={1} max={data.fixtureMode==='RUNTIME'?3:10}
        defaultValue={data.fixtureMode==='RUNTIME'?3:10} required/></label>
    </div>
    <label className="radio-row"><input type="checkbox" required/> Tôi đã xác minh tổ chức đang dùng Free Plan.</label>
    <label className="radio-row"><input type="checkbox" name="controls" required/> Tôi đã xác nhận Data Controls, vùng xử lý và số lượt thử với dữ liệu fixture.</label>
    {data.fixtureMode==='RUNTIME'&&<label className="radio-row"><input type="checkbox" name="evaluationApproved" required/>
      Tôi phê duyệt riêng đợt điều phối bằng dữ liệu mẫu.</label>}
    {data.fixtureMode==='RUNTIME'&&!data.smokeVerified&&<p role="status" className="notice">Hoàn tất smoke Groq thật ở đủ bốn kiểu trước khi cấp lượt cho điều phối.</p>}
    <div className="row-wrap"><button className="button" disabled={action.pending||data.fixtureMode==='RUNTIME'&&!data.smokeVerified}>Lưu xác nhận</button>
    {data.enabled&&<button type="button" className="button secondary" disabled={action.pending} onClick={()=>void action.run(async()=>{
      await call(path,'PUT',{enabled:false,version:data.version});saved();
    },'Đã tắt Groq.')}>Tắt Groq</button>}</div>
    <Feedback notice={action.notice}/>
  </form>;
}
function GroqProbe({available,saved}:{available:boolean;saved:()=>void}) {
  const action=useAction();
  const [result,setResult]=useState<GroqSmokeResult|null>(null);
  return <><form className="form-grid" onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);
    setResult(null);
    void action.run(async()=>{
      try {setResult(await call<GroqSmokeResult>(path+'/probe','POST',{fixture:data.get('fixture'),acknowledge:true}));}
      finally {saved();}
    },'Groq đã phản hồi dữ liệu thử nghiệm.');
  }}>
    <label>Kiểu thử<select name="fixture"><option value="TEXT">Văn bản</option><option value="TOOLS">Công cụ tuần tự</option>
      <option value="STRUCTURED">JSON theo schema</option><option value="STREAM">Streaming</option></select></label>
    <button className="button secondary" disabled={!available||action.pending}>{action.pending?'Đang thử…':'Kiểm tra Groq bằng fixture'}</button>
    <Feedback notice={action.notice}/>
  </form>{result&&<div className="notice" role="status">
    <p><strong>{result.source==='LIVE_FIXTURE'?'Groq thật · dữ liệu mẫu':'Groq · transport fixture'}</strong></p>
    <p>Model gửi đi {result.requestedModel} · Model phản hồi {result.responseModel??'Provider chưa báo'}</p>
    <p>{number(result.calls)} lượt · {result.reportedTokens===null?'Chưa có usage':number(result.reportedTokens)+' token được báo'}
      {' · '}{number(result.elapsedMs)} ms tổng · {number(result.latencyMs)} ms lượt cuối</p>
    {result.sample&&<p>{result.sample}</p>}
  </div>}</>;
}
