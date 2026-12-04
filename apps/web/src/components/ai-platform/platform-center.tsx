'use client';

import {useState,type FormEvent} from 'react';
import {Activity,Building2,Layers,TriangleAlert} from 'lucide-react';
import {AGENT_NAMES,type AiModelView,type AiProviderView,type AiRouteView,type AiSettings,type AuditEvent,type PlatformSignals,
  type ShopSummary} from '@atelier/contracts';
import {call,number,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '@/components/resources';
import {AuditList,Metric} from '@/components/workspace';
import {Dialog} from '@/components/commerce/ui';
import {AiBadge,platformAi,Section,Subnav} from './common';
import {AgentsPanel,UsagePanel,WorkflowPanel} from './shop-center';
import {TechnicalSupport} from './support-ui';
import {GroqPanel} from './groq-ui';

const panes=[
  {id:'summary',name:'Tổng quan AI'},{id:'groq',name:'Groq Free Plan'},{id:'providers',name:'Provider'},{id:'models',name:'Model'},
  {id:'agents',name:'Agent và chính sách'},{id:'usage',name:'Mức sử dụng'},{id:'jobs',name:'Giám sát workflow'},{id:'audit',name:'Nhật ký AI'},
  {id:'support',name:'Hỗ trợ kỹ thuật'},
];
export function PlatformAiCenter({shops}:{shops:ShopSummary[]}) {
  const [active,setActive]=useState('summary');
  return <div className="form-stack"><Subnav caption="Điều khiển AI nền tảng" panes={panes} active={active} change={setActive}/>
    {active==='summary'&&<Overview/>}{active==='providers'&&<ProvidersPanel/>}{active==='models'&&<ModelsPanel/>}
    {active==='groq'&&<GroqPanel/>}
    {active==='agents'&&<TenantAgents shops={shops}/>}
    {active==='usage'&&<UsagePanel platform shops={shops}/>}
    {active==='jobs'&&<WorkflowPanel platform shops={shops}/>}
    {active==='audit'&&<PlatformAiAudit/>}
    {active==='support'&&<TechnicalSupport platform shops={shops}/>}
  </div>;
}
function Overview() {
  const source=useResource<{workflows:{shops:number;total:number;completed:number;failed:number;queued:number;running:number;
    handoff:number;approvals:number};worker:PlatformSignals;providers:AiProviderView[];models:AiModelView[]}>(platformAi+'/overview',5000);
  return <Data resource={source} render={data=><>
    <div className="metric-grid"><Metric title="Shop có workflow" value={data.workflows.shops} icon={Building2}/>
      <Metric title="Tổng workflow" value={data.workflows.total} icon={Layers}/>
      <Metric title="Trong hàng đợi" value={data.workflows.queued} icon={Activity}/>
      <Metric title="Thất bại" value={data.workflows.failed} icon={TriangleAlert}/></div>
    <Section title="Nhịp xử lý">
      <dl className="report-values">{Object.entries({'Đang chạy':data.workflows.running,'Hoàn tất':data.workflows.completed,
        'Chờ duyệt':data.workflows.approvals,'Chờ nhân viên':data.workflows.handoff}).map(([name,value])=>
        <div key={name}><dt>{name}</dt><dd>{number(value)}</dd></div>)}</dl>
      <p>{data.worker.lastSeen?'Worker quan sát lúc '+time(data.worker.lastSeen):'Chưa thấy nhịp worker trong khoảng quan sát.'}</p>
    </Section>
    <Section title="Sức khỏe model" detail="Số liệu cập nhật từ lần gọi hoặc kiểm tra adapter gần nhất.">
      <div className="job-list">{data.models.map(model=><article key={model.id}><div className="row-between">
        <strong>{model.name}</strong><AiBadge state={model.health}/></div>
        <p>{model.providerKey} · {model.latencyMs===null?'Chưa đo độ trễ':model.latencyMs+' ms'}</p></article>)}</div>
    </Section>
  </>}/>;
}
export function ProvidersPanel() {
  const base=platformAi+'/providers';
  const resource=useResource<AiProviderView[]>(base);
  return <Section title="Nhà cung cấp AI" detail="Kết nối sử dụng endpoint do máy chủ quản lý."
    action={<Dialog label="Thêm provider" title="Đăng ký provider" triggerClass="button"><ProviderForm saved={resource.refresh}/></Dialog>}>
    <Data resource={resource} render={rows=><div className="ai-agent-grid">{rows.map(row=><article key={row.key} className="ai-source form-stack">
      <div className="row-between"><h3>{row.name}</h3><span className="status">{row.enabled?'Đang bật':'Đã tắt'}</span></div>
      <p>{row.driver==='MOCK'?'Chạy trong tiến trình worker':row.driver==='GROQ'?'api.groq.com · Chat Completions':'api.openai.com/v1/responses · Tạm dừng'}</p>
      <p>{row.credential==='NOT_REQUIRED'?'Không dùng credential':row.credential==='CONFIGURED'?'Đã có credential phía máy chủ':
        row.driver==='GROQ'?'Chưa cấu hình khóa Groq':'Thiếu credential phía máy chủ'}</p>
      <p className="muted">Bản {row.version} · {time(row.updatedAt)}</p>
      {row.driver!=='GROQ'&&<Dialog label={'Cấu hình '+row.name} title={row.name}><ProviderForm key={row.version} initial={row} saved={resource.refresh}/></Dialog>}
    </article>)}</div>}/>
  </Section>;
}
function ProviderForm({initial,saved}:{initial?:AiProviderView;saved:()=>void}) {
  const action=useAction();
  const [driver,setDriver]=useState(initial?.driver??'OPENAI');
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);
    void action.run(async()=>{await call(platformAi+'/providers','PUT',{key:initial?.key??data.get('key'),name:data.get('name'),driver,
      enabled:data.has('enabled'),secretRef:String(data.get('secretRef')??'').trim()||null,version:initial?.version??null});saved();},'Đã lưu provider.');
  }}>
    {!initial&&<label>Mã provider<input name="key" pattern="[a-z][a-z0-9-]{1,39}" required/></label>}
    <label>Tên hiển thị<input name="name" maxLength={80} defaultValue={initial?.name} required/></label>
    <label>Driver<select value={driver} disabled={!!initial} onChange={e=>setDriver(e.target.value as typeof driver)}>
      <option value="MOCK">Mock cục bộ</option><option value="OPENAI">OpenAI Responses</option></select></label>
    {driver==='OPENAI'&&<label>Tên biến môi trường tham chiếu<input name="secretRef" pattern="ATELIER_AI_KEY_[A-Z0-9_]{1,42}"
      placeholder="ATELIER_AI_KEY_SHOP" maxLength={57} autoComplete="off"/></label>}
    <label className="radio-row"><input name="enabled" type="checkbox" defaultChecked={initial?.enabled??false}/> Bật provider</label>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu provider</button>
  </form>;
}
const capabilities={TEXT:'Văn bản',STRUCTURED:'Dữ liệu có schema',TOOLS:'Gọi công cụ',STREAM:'Streaming',EMBEDDINGS:'Embedding'};
function ModelsPanel() {
  const base=platformAi+'/models';
  const resource=useResource<AiModelView[]>(base,6500);
  const providers=useResource<AiProviderView[]>(platformAi+'/providers');
  const routes=useResource<AiRouteView[]>(platformAi+'/model-routes');
  return <div className="form-stack"><Section title="Danh mục model"
    action={<Dialog label="Thêm model" title="Đăng ký model" triggerClass="button"><ModelForm saved={resource.refresh} providers={providers.data??[]}/></Dialog>}>
    <Data resource={resource} render={rows=>rows.length?<div className="ai-agent-grid">{rows.map(row=><article className="ai-source form-stack" key={row.id}>
      <div className="row-between"><h3>{row.name}</h3><AiBadge state={row.health}/></div>
      <code>{row.providerKey} · {row.modelId}</code><p>{row.enabled?'Đang bật':'Đã tắt'} · {number(row.contextTokens)} context · {number(row.outputTokens)} đầu ra</p>
      <p className="muted">{row.capabilities.map(cap=>capabilities[cap as keyof typeof capabilities]).join(' · ')} · Bảng giá {row.priceVersion}</p>
      <div className="row-wrap">{row.providerKey!=='groq'&&<Dialog label={'Sửa '+row.name} title={row.name}>
        <ModelForm key={row.version} model={row} providers={providers.data??[]} saved={resource.refresh}/>
      </Dialog>}
      {providers.data?.find(provider=>provider.key===row.providerKey)?.driver==='MOCK'&&<Probe id={row.id} saved={resource.refresh}/>}</div>
    </article>)}</div>:<p className="empty">Chưa có model.</p>}/>
  </Section>
  <Section title="Phân công model theo nhiệm vụ">
    <Data resource={routes} render={rows=><div className="job-list">{rows.map(row=><article key={row.purpose}>
      <div className="row-between"><strong>{AGENT_NAMES[row.purpose]}</strong><Dialog label={'Phân công '+AGENT_NAMES[row.purpose]} title="Chọn model cho nhiệm vụ">
        <RouteForm key={row.version} route={row} models={(resource.data??[]).filter(model=>
          providers.data?.some(provider=>provider.key===model.providerKey&&provider.driver==='MOCK'))} saved={routes.refresh}/></Dialog></div>
      <p>{resource.data?.find(model=>model.id===row.modelId)?.name??'Đang tải model'}
        {row.fallbackId&&' · Dự phòng '+(resource.data?.find(model=>model.id===row.fallbackId)?.name??'')}</p>
    </article>)}</div>}/>
  </Section></div>;
}
function Probe({id,saved}:{id:string;saved:()=>void}) {
  const action=useAction();
  return <><button className="button secondary" disabled={action.pending} onClick={()=>void action.run(async()=>{
    await call(platformAi+'/models/'+id+'/probe','POST',{});saved();
  },'Adapter mock phản hồi thành công.')}>Kiểm tra mock</button><Feedback notice={action.notice}/></>;
}
function ModelForm({model,providers,saved}:{model?:AiModelView;providers:AiProviderView[];saved:()=>void}) {
  const action=useAction();
  function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();const data=new FormData(event.currentTarget);
    void action.run(async()=>{await call(platformAi+'/models'+(model?'/'+model.id:''),model?'PUT':'POST',{
      providerKey:model?.providerKey??data.get('provider'),modelId:model?.modelId??data.get('modelId'),name:data.get('name'),
      enabled:data.has('enabled'),contextTokens:Number(data.get('context')),outputTokens:Number(data.get('output')),
      rpm:Number(data.get('rpm')),inputPrice:Number(data.get('input')),outputPrice:Number(data.get('price')),
      capabilities:data.getAll('capability'),version:model?.version??null,
    });saved();},'Đã lưu model.');
  }
  return <form className="form-stack" onSubmit={save}>
    {!model&&<div className="form-grid"><label>Provider<select name="provider" required><option value="">Chọn provider</option>
      {providers.map(row=><option key={row.key} value={row.key}>{row.name}</option>)}</select></label>
      <label>Model ID<input name="modelId" maxLength={100} required/></label></div>}
    <label>Tên hiển thị<input name="name" maxLength={80} defaultValue={model?.name} required/></label>
    <fieldset><legend>Khả năng đã xác minh</legend><div className="check-grid">{Object.entries(capabilities).map(([code,name])=>
      <label key={code}><input type="checkbox" name="capability" value={code} defaultChecked={model?.capabilities.includes(code as AiModelView['capabilities'][number])??code==='TEXT'}/>{name}</label>)}</div></fieldset>
    <div className="form-grid"><label>Context token<input name="context" type="number" min={128} max={2000000} defaultValue={model?.contextTokens??8192} required/></label>
      <label>Đầu ra tối đa<input name="output" type="number" min={1} max={8192} defaultValue={model?.outputTokens??512} required/></label>
      <label>Yêu cầu mỗi phút<input name="rpm" type="number" min={1} max={10000} defaultValue={model?.rpm??30} required/></label>
      <label>Giá đầu vào (micro USD / triệu token)<input name="input" type="number" min={0} defaultValue={model?.inputPrice??0} required/></label>
      <label>Giá đầu ra (micro USD / triệu token)<input name="price" type="number" min={0} defaultValue={model?.outputPrice??0} required/></label></div>
    <label className="radio-row"><input type="checkbox" name="enabled" defaultChecked={model?.enabled??false}/> Bật model</label>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu model</button>
  </form>;
}
function RouteForm({route,models,saved}:{route:AiRouteView;models:AiModelView[];saved:()=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);
    void action.run(async()=>{await call(platformAi+'/model-routes/'+route.purpose.toLowerCase(),'PUT',{
      modelId:data.get('model'),fallbackId:data.get('fallback')||null,version:route.version,
    });saved();},'Đã lưu phân công.');
  }}>
    <label>Model chính<select name="model" defaultValue={route.modelId} required>{models.map(model=><option value={model.id} key={model.id}>{model.name}</option>)}</select></label>
    <label>Model dự phòng<select name="fallback" defaultValue={route.fallbackId??''}><option value="">Tắt dự phòng</option>
      {models.map(model=><option value={model.id} key={model.id}>{model.name}</option>)}</select></label>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu phân công</button>
  </form>;
}
function TenantAgents({shops}:{shops:ShopSummary[]}) {
  const [tenant,setTenant]=useState(shops[0]?.id??'');
  return <div className="form-stack"><Section title="Điều phối theo cửa hàng"><label>Cửa hàng
    <select value={tenant} onChange={e=>setTenant(e.target.value)}>{shops.map(shop=><option key={shop.id} value={shop.id}>{shop.name}</option>)}</select>
  </label></Section>{tenant&&<TenantAccess key={tenant} tenant={tenant}/>}</div>;
}
function TenantAccess({tenant}:{tenant:string}) {
  const path=platformAi+'/shops/'+tenant;
  const resource=useResource<AiSettings>(path+'/policy');
  return <><Section title="Giới hạn điều phối AI"><Data resource={resource} render={policy=>
    <PlatformPolicyForm key={policy.version} path={path+'/policy'} policy={policy} saved={resource.refresh}/>}/></Section>
    <AgentsPanel path={path+'/agents'} edit/>
  </>;
}
function PlatformPolicyForm({path,policy,saved}:{path:string;policy:AiSettings;saved:()=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);
    void action.run(async()=>{await call(path,'PUT',{enabled:data.has('enabled'),liveAggregates:false,fallback:false,costLimit:0,
      dailyUnits:data.get('daily')?Number(data.get('daily')):null,concurrency:Number(data.get('concurrency')),
      retention:Number(data.get('retention')),version:policy.version});saved();},'Đã lưu chính sách nền tảng.');
  }}>
    <label className="radio-row"><input name="enabled" type="checkbox" defaultChecked={policy.enabled}/> Cho phép shop dùng AI</label>
    <p className="muted">Ngân sách 0 ₫ · Groq giới hạn ở smoke test fixture.</p>
    <div className="form-grid"><label>Đơn vị mỗi ngày<input name="daily" type="number" min={0} max={160000} defaultValue={policy.dailyUnits??''}/></label>
      <label>Số workflow đồng thời<input name="concurrency" type="number" min={1} max={8} defaultValue={policy.concurrency} required/></label>
      <label>Ngày lưu hội thoại mới<input name="retention" type="number" min={7} max={30} defaultValue={Math.min(30,policy.retention)} required/></label></div>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu giới hạn AI</button>
  </form>;
}
function PlatformAiAudit() {
  const resource=useResource<AuditEvent[]>('platform/audit');
  return <Section title="Nhật ký vận hành AI"><Data resource={resource} render={rows=><AuditList rows={rows.filter(row=>row.event.startsWith('ai_'))}/>}/></Section>;
}
