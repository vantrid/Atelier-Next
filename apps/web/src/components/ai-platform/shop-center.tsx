'use client';

import {useState,type FormEvent} from 'react';
import {Activity,ClipboardCheck,Headphones,ListChecks} from 'lucide-react';
import {AGENT_NAMES,type Account,type AiAgentView,type AiNotification,type AiQuota,type AiSettings,type AiUsageRow,
  type AiRuntimeReceipt,type AiWorkflowRow,type AiWorkflowView,type Catalog,type Permission,type Report,type WorkflowApproval,type WorkKind} from '@atelier/contracts';
import {call,money,number,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '@/components/resources';
import {Metric} from '@/components/workspace';
import {Dialog,Timeline} from '@/components/commerce/ui';
import {AgentOptions,AiBadge,label,platformAi,QuotaMeter,ResultSource,Section,shopAi,Subnav,usd,workLabels} from './common';
import {StaffAiInbox} from './chat';
import {KnowledgePanel,SchedulesPanel} from './knowledge-ui';
import {TechnicalSupport} from './support-ui';
import {MarketingCenter,ProductCenter} from './business-ui';
import {BusinessResult,BusinessTasks} from './business-tasks';

const panes=[
  {id:'overview',name:'Tổng quan'},{id:'work',name:'Quy trình'},{id:'knowledge',name:'Tri thức'},
  {id:'schedule',name:'Lịch tự động'},{id:'approval',name:'Phê duyệt AI'},{id:'inbox',name:'Hộp thư AI'},
  {id:'notices',name:'Thông báo AI'},{id:'usage',name:'Mức sử dụng'},{id:'agents',name:'Nhóm AI'},
  {id:'support',name:'Hỗ trợ kỹ thuật'},
  {id:'products',name:'Sản phẩm AI'},{id:'marketing',name:'Marketing'},
  {id:'operations',name:'Vận hành AI'},{id:'owner',name:'Trợ lý chủ shop'},
];
export function ShopAiCenter({actor}:{actor:Account}) {
  const owner=actor.role==='OWNER';
  const allowed=(p:Permission)=>owner||actor.grants.includes(p);
  const available=panes.filter(p=>p.id==='notices'||(p.id==='approval'&&allowed('APPROVE'))||
    (p.id==='inbox'&&allowed('HANDOFF'))||(['overview','work','usage','agents'].includes(p.id)&&allowed('AI_VIEW'))||
    (['knowledge','schedule','support'].includes(p.id)&&owner)||
    (p.id==='products'&&allowed('AI_VIEW')&&(allowed('CATALOG_EDIT')||allowed('APPROVE')))||
    (p.id==='marketing'&&allowed('AI_VIEW')&&allowed('APPROVE'))||
    (p.id==='operations'&&allowed('AI_VIEW')&&allowed('INVENTORY')&&allowed('ORDERS'))||(p.id==='owner'&&owner));
  const [pane,setPane]=useState(available[0]?.id??'notices');
  const [selected,setSelected]=useState<string>();
  const open=(next:string,id?:string)=>{setSelected(id);setPane(next);};
  return <div className="form-stack"><Subnav panes={available} active={pane} change={next=>open(next)} caption="Điều phối AI"/>
    {pane==='overview'&&<ShopAiOverview owner={owner} go={open}/>}
    {pane==='work'&&<WorkflowPanel actor={actor} selected={selected}/>}
    {pane==='knowledge'&&<KnowledgePanel/>}
    {pane==='schedule'&&<SchedulesPanel/>}
    {pane==='approval'&&<ApprovalPanel selected={selected}/>}
    {pane==='inbox'&&<StaffAiInbox initial={selected} actor={actor}/>}
    {pane==='notices'&&<NoticesPanel open={open} routes={new Set(available.map(item=>item.id))}/>}
    {pane==='usage'&&<UsagePanel/>}
    {pane==='agents'&&<AgentsPanel path={shopAi+'/agents'} edit={owner}/>}
    {pane==='support'&&<TechnicalSupport/>}
    {pane==='products'&&<ProductCenter owner={owner} open={id=>open('work',id)}/>}
    {pane==='marketing'&&<MarketingCenter owner={owner} open={id=>open('work',id)}/>}
    {pane==='operations'&&<BusinessTasks actor={actor} open={id=>open('work',id)}/>}
    {pane==='owner'&&<BusinessTasks actor={actor} assistant open={id=>open('work',id)}/>}
  </div>;
}
function ShopAiOverview({owner,go}:{owner:boolean;go:(pane:string)=>void}) {
  const resource=useResource<{counts:{active:number;completed:number;failed:number;handoff:number;approvals:number};quota:AiQuota;settings:AiSettings}>(shopAi+'/overview',5000);
  return <Data resource={resource} render={view=><>
    <div className="metric-grid">
      <Metric title="Đang xử lý" value={view.counts.active} icon={Activity}/>
      <Metric title="Đã hoàn tất" value={view.counts.completed} icon={ListChecks}/>
      <Metric title="Chờ duyệt" value={view.counts.approvals} icon={ClipboardCheck}/>
      <Metric title="Chờ nhân viên" value={view.counts.handoff} icon={Headphones}/>
    </div>
    <Section title="Hạn mức tháng" action={<button className="button secondary" onClick={()=>go('usage')}>Xem mức sử dụng</button>}>
      <QuotaMeter quota={view.quota}/>
      {view.counts.failed>0&&<p className="notice danger">{number(view.counts.failed)} tác vụ cần kiểm tra.</p>}
    </Section>
    {owner&&<Section title="Chính sách cửa hàng" detail="Kích hoạt sự kiện tồn thấp để gửi đề xuất nội bộ.">
      <PolicyForm key={view.settings.version} settings={view.settings} saved={resource.refresh}/>
    </Section>}
  </>}/>;
}
function PolicyForm({settings,saved}:{settings:AiSettings;saved:()=>void}) {
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);
    void action.run(async()=>{
      await call(shopAi+'/settings','PUT',{enabled:data.has('enabled'),inventoryEvents:data.has('inventory'),version:settings.version});saved();
    },'Đã lưu chính sách.');
  }}>
    <label className="radio-row"><input type="checkbox" name="enabled" defaultChecked={settings.enabled}/> Bật trợ lý và quy trình AI</label>
    <label className="radio-row"><input type="checkbox" name="inventory" defaultChecked={settings.inventoryEvents}/> Đề xuất nhập khi tồn xuống thấp</label>
    <Feedback notice={action.notice}/><div><button className="button" disabled={action.pending}>Lưu chính sách AI</button></div>
  </form>;
}
export function AgentsPanel({path,edit}:{path:string;edit:boolean}) {
  const resource=useResource<AiAgentView[]>(path);
  return <Section title="Nhóm nhiệm vụ AI">
    <Data resource={resource} render={rows=><div className="ai-agent-grid">{rows.map(agent=>
      <article className="ai-source form-stack" key={agent.code}><div className="row-between"><h3>{AGENT_NAMES[agent.code]}</h3>
        <span className="status">{agent.enabled?(agent.availability==='CONFIGURED'?'Đã cấu hình':'Đang bật'):'Đã tắt'}</span></div>
        <p>{agent.purpose}</p><p className="muted">Prompt {agent.promptVersion} · Bản cấu hình {agent.version||'mặc định'} · {agent.maxTools} lượt công cụ</p>
        {agent.dailyUnits!==null&&<p className="muted">{number(agent.dailyUnits)} đơn vị mỗi ngày</p>}
        <details><summary>Công cụ và chính sách</summary><ul className="plain-list">{agent.tools.map(tool=><li key={tool}><code>{tool}</code></li>)}</ul>
          <p>{agent.approval==='APPROVAL_REQUIRED'?'Cần phê duyệt':agent.approval==='HUMAN_HANDOFF'?'Có thể chuyển giao':'Tự động trong quyền cấp'}</p></details>
        {edit&&<Dialog label={'Cấu hình '+AGENT_NAMES[agent.code]} title={AGENT_NAMES[agent.code]}>
          <AgentForm key={agent.version} agent={agent} path={path} saved={resource.refresh}/>
        </Dialog>}
      </article>)}</div>}/>
  </Section>;
}
function AgentForm({agent,path,saved}:{agent:AiAgentView;path:string;saved:()=>void}) {
  const action=useAction();
  const platform=path.startsWith(platformAi+'/');
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);
    void action.run(async()=>{
      await call(path+'/'+agent.code.toLowerCase(),'PUT',{enabled:data.has('enabled'),maxTools:Number(data.get('tools')),version:agent.version,
        ...(platform?{dailyUnits:data.get('day')?Number(data.get('day')):null}:{})});saved();
    },'Đã lưu cấu hình.');
  }}>
    <label className="radio-row"><input name="enabled" type="checkbox" defaultChecked={agent.enabled}/> Kích hoạt cấu hình</label>
    <label>Lượt công cụ tối đa<input name="tools" type="number" min={1} max={12} defaultValue={agent.maxTools} required/></label>
    {platform&&<label>Đơn vị mỗi ngày của Agent<input name="day" type="number" min={0} max={160000} defaultValue={agent.dailyUnits??''}/></label>}
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Lưu cấu hình nhóm AI</button>
  </form>;
}
export function UsagePanel({platform=false,shops=[]}:{platform?:boolean;shops?:{id:string;name:string}[]}) {
  const [query,setQuery]=useState('');
  const base=platform?platformAi:shopAi;
  const resource=useResource<AiUsageRow[]|{quota:AiQuota;rows:AiUsageRow[]}>(base+'/usage?'+query);
  return <Section title="Mức sử dụng AI" detail="Đơn vị mô phỏng, token provider và chi phí ước tính được ghi riêng.">
    <form className="commerce-toolbar ai-filters" onSubmit={event=>{
      event.preventDefault();const data=new FormData(event.currentTarget);
      setQuery(new URLSearchParams([...data].flatMap(([key,value])=>typeof value==='string'&&value?[[key,value]]:[])).toString());
    }}>
      {platform&&<label>Cửa hàng<select name="tenant"><option value="">Tất cả</option>{shops.map(shop=><option value={shop.id} key={shop.id}>{shop.name}</option>)}</select></label>}
      <label>Nhóm AI<select name="agent"><option value="">Tất cả</option><AgentOptions/></select></label>
      <label>Provider<input name="provider" placeholder="Mã provider" maxLength={40}/></label>
      <label>ID model<input name="model" placeholder="UUID trong danh mục" maxLength={36}/></label>
      <label>Từ ngày<input type="date" name="from"/></label><label>Đến ngày<input type="date" name="to"/></label>
      <button className="button secondary">Lọc mức sử dụng</button>
    </form>
    <Data resource={resource} render={data=>{
      const rows=Array.isArray(data)?data:data.rows;
      return <>{!Array.isArray(data)&&<QuotaMeter quota={data.quota}/>}
        {rows.length?<div className="table-wrap" tabIndex={0} role="region" aria-label="Bảng mức sử dụng AI"><table>
          <thead><tr>{platform&&<th>Cửa hàng</th>}<th>Nhóm và model</th><th>Kỳ UTC</th><th>Nguồn</th><th>Lượt</th><th>Đơn vị</th><th>Token vào / ra</th><th>Chi phí ước tính</th></tr></thead>
          <tbody>{rows.map((row,index)=><tr key={[row.tenant,row.agent,row.model,row.kind,row.month,index].join('/')}>
            {platform&&<td>{shops.find(shop=>shop.id===row.tenant)?.name??row.tenant}</td>}
            <td>{AGENT_NAMES[row.agent]}<small>{row.provider} · {row.model}</small></td><td>{row.month}</td><td><AiBadge state={row.kind}/></td>
            <td>{number(row.calls)}</td><td>{number(row.units)}</td>
            <td>{row.input===null||row.output===null?'Chưa có số liệu token':number(row.input)+' / '+number(row.output)}</td>
            <td>{row.cost===null?'Chưa có đối soát':usd(row.cost)}</td>
          </tr>)}</tbody></table></div>:<p className="empty">Chưa có bản ghi trong khoảng lọc.</p>}</>;
    }}/>
  </Section>;
}
function WorkForm({saved}:{saved:()=>void}) {
  const catalog=useResource<Catalog>('shop/catalog');
  const [kind,setKind]=useState('REPORT');
  const [productId,setProductId]=useState('');
  const action=useAction();
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();
    void action.run(async()=>{
      await call(shopAi+'/workflows','POST',{kind,key:crypto.randomUUID(),...(kind!=='REPORT'?{productId}:{})});saved();
    },'Đã đưa quy trình vào hàng đợi.');
  }}><label>Loại công việc<select value={kind} onChange={e=>{setKind(e.target.value);setProductId('');}}>
    <option value="REPORT">Tổng hợp kinh doanh</option><option value="PRODUCT">Chuẩn bị đăng sản phẩm</option>
    <option value="MARKETING">Soạn bài Facebook mô phỏng</option>
  </select></label>
    {kind!=='REPORT'&&<Data resource={catalog} render={data=><label>Sản phẩm nguồn<select value={productId} onChange={e=>setProductId(e.target.value)} required>
      <option value="">Chọn sản phẩm</option>{data.products.filter(item=>item.status===(kind==='PRODUCT'?'DRAFT':'PUBLISHED')).map(item=>
        <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>}/>}
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending||kind!=='REPORT'&&!productId}>Tạo quy trình AI</button>
  </form>;
}
export function WorkflowPanel({actor,platform=false,shops=[],selected}:{actor?:Account;platform?:boolean;shops?:{id:string;name:string}[];selected?:string}) {
  const [query,setQuery]=useState('');
  const [detail,setDetail]=useState(selected);
  const resource=useResource<AiWorkflowRow[]>((platform?platformAi:shopAi)+'/workflows?'+query,4000);
  return <Section title={platform?'Giám sát workflow':'Lịch sử quy trình'}
    action={actor?.role==='OWNER'&&<Dialog label="Tạo công việc AI" title="Khởi tạo quy trình" triggerClass="button"><WorkForm saved={resource.refresh}/></Dialog>}>
    {detail&&!platform&&actor?<><div><button className="button secondary" onClick={()=>setDetail(undefined)}>Về danh sách quy trình</button></div>
      <WorkflowDetail id={detail} actor={actor} saved={resource.refresh}/></>:<>
      <form className="commerce-toolbar ai-filters" onSubmit={event=>{
        event.preventDefault();setQuery(new URLSearchParams([...new FormData(event.currentTarget)]
          .flatMap(([key,value])=>typeof value==='string'&&value?[[key,value]]:[])).toString());
      }}>
        {platform&&<label>Cửa hàng<select name="tenant"><option value="">Tất cả</option>{shops.map(shop=><option value={shop.id} key={shop.id}>{shop.name}</option>)}</select></label>}
        <label>Loại việc<select name="kind"><option value="">Tất cả</option>{Object.entries(workLabels).map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>
        <label>Trạng thái<select name="state"><option value="">Tất cả</option>
          {['QUEUED','RUNNING','WAITING_APPROVAL','WAITING_HUMAN','RETRYING','COMPLETED','FAILED','CANCELLED'].map(code=><option value={code} key={code}>{label(code)}</option>)}
        </select></label><button className="button secondary">Lọc quy trình</button>
      </form>
      <Data resource={resource} render={rows=>rows.length?<div className="ai-run-list">{rows.map(row=>
        <article className="ai-run-row" key={row.id}><div>
          {platform?<strong>{workLabels[row.kind]}</strong>:<button className="text-button" onClick={()=>setDetail(row.id)}>{workLabels[row.kind]}</button>}
          <p className="muted">{shops.find(shop=>shop.id===row.tenant)?.name??(row.trigger?label(row.trigger):'')} · {time(row.updatedAt)}</p>
          <code title="Correlation ID">{row.requestId}</code></div>
          <div><AiBadge state={row.state}/><p className="muted">Bước {row.step+1} · Lần thử {row.attempts}</p>
            {row.errorCode&&<p>{label(row.errorCode)}</p>}</div>
        </article>)}</div>:<p className="empty">Chưa có quy trình phù hợp.</p>}/>
    </>}
  </Section>;
}
function WorkflowDetail({id,actor,saved}:{id:string;actor:Account;saved:()=>void}) {
  const resource=useResource<AiWorkflowView>(shopAi+'/workflows/'+id,3500);
  const action=useAction();
  return <Data resource={resource} render={work=>{
    const report=work.result?.report as Report|undefined;
    const suggestion=work.result?.suggestion as {sku:string;productName:string;available:number;quantity:number;supplier:string|null}|undefined;
    return <div className="form-stack"><div className="row-between"><h3>{workLabels[work.kind]}</h3><AiBadge state={work.state}/></div>
      <p className="muted">Mã truy vết <code>{work.requestId}</code>{work.trigger&&' · '+label(work.trigger)}</p>
      {work.errorCode&&<p className="notice">{label(work.errorCode)}</p>}
      {report&&<dl className="report-values">{[
        ['Ngày số liệu',report.from],['Đơn đã tạo',number(report.orders)],['Giá trị đơn',money(report.orderValue)],
        ['Doanh thu',money(report.revenue)],['Chi phí',money(report.expenses)],['Lợi nhuận',report.profit===null?'Chưa đủ dữ liệu':money(report.profit)],
      ].map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}
      {suggestion&&<p className="notice">SKU {suggestion.sku} · {suggestion.productName} · Tồn bán {suggestion.available} · Đề xuất nhập {suggestion.quantity}
        {suggestion.supplier&&' · '+suggestion.supplier}</p>}
      {work.result?.channel==='FACEBOOK_MOCK'&&<p className="notice">Đã ghi chứng từ phát hành Facebook mô phỏng.</p>}
      {work.result?.status==='PUBLISHED'&&<p className="notice">Sản phẩm đã hiển thị trên storefront.</p>}
      {work.result&&(work.result.method==='BACKEND'||!!work.result.runtime)&&<BusinessResult result={work.result}/>}
      <Timeline>{work.timeline.map((item,index)=><li key={index}><div><strong>{label(item.stage)}</strong>
        {item.tool&&<p><code>{item.tool}</code></p>}{item.code&&<p>{label(item.code)}</p>}</div><time>{time(item.at)}</time></li>)}</Timeline>
      {actor.role==='OWNER'&&!['COMPLETED','FAILED','CANCELLED'].includes(work.state)&&<Dialog label="Hủy quy trình" title="Dừng quy trình AI">
        <p>Công việc chờ sẽ dừng. Kết quả đã có chứng từ giữ nguyên.</p>
        <button className="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
          await call(shopAi+'/workflows/'+id+'/cancel','POST',{});resource.refresh();saved();
        },'Đã hủy quy trình.')}>Xác nhận hủy</button><Feedback notice={action.notice}/>
      </Dialog>}
    </div>;
  }}/>;
}
function ApprovalPanel({selected}:{selected?:string}) {
  const resource=useResource<WorkflowApproval[]>(shopAi+'/approvals',3500);
  return <Section title="Phê duyệt quy trình AI" detail="Xem đúng bản nội dung và tác động trước khi quyết định.">
    <Data resource={resource} render={rows=>rows.length?<div className="job-list">{[...rows].sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)).map(item=>
      <article key={item.id}><div className="row-between"><strong>{workLabels[item.kind]}</strong><AiBadge state={item.state}/></div>
        <p>{String((item.snapshot.product as {name?:string})?.name??'Sản phẩm')}</p><p className="muted">Hạn duyệt {time(item.expiresAt)}</p>
        <Dialog label={item.id===selected?'Mở thông báo phê duyệt':'Xem và xử lý'} title={workLabels[item.kind]}>
          <ApprovalDetail item={item} updated={resource.refresh}/>
        </Dialog>
      </article>)}</div>:<p className="empty">Chưa có yêu cầu phê duyệt.</p>}/>
  </Section>;
}
function ApprovalDetail({item,updated}:{item:WorkflowApproval;updated:()=>void}) {
  const action=useAction();
  const proof=item.snapshot.product as {name:string;version:number;variants?:{sku:string;price:number}[]};
  const campaign=item.snapshot.campaign as {title:string;publishAt:string;page:{label:string}}|undefined;
  const source=item.snapshot.source as {receiptId?:string;accepted?:number;goal?:string;imageBrief?:string;
    audiencePlan?:string;optedIn?:number;followUp?:string}|undefined;
  const runtime=item.snapshot.runtime as AiRuntimeReceipt|undefined;
  const draft=item.snapshot.draftProposal as {category:string;attributes:{label:string;value:string}[]}|undefined;
  const [decision,setDecision]=useState('APPROVE');
  function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();const data=new FormData(e.currentTarget);
    void action.run(async()=>{
      await call(shopAi+'/approvals/'+item.id+'/decision','POST',{decision:item.state==='APPROVED'?'REVOKE':decision,
        digest:item.digest,reason:data.get('reason')});updated();
    },'Đã ghi quyết định.');
  }
  return <div className="form-stack"><div className="row-between"><strong>{proof?.name} · bản {proof?.version}</strong><AiBadge state={item.state}/></div>
    <div className="ai-source"><p>{String(item.snapshot.prepared??'')}</p></div><p>{String(item.snapshot.impact??'')}</p>
    {runtime&&<ResultSource source={runtime.source} tools={runtime.tools}/>}
    {draft?.category&&<div><p>Danh mục đề xuất · {draft.category}</p>
      {draft.attributes.length>0&&<dl className="report-values">{draft.attributes.map(attribute=><div key={attribute.label}>
        <dt>{attribute.label}</dt><dd>{attribute.value}</dd></div>)}</dl>}
      <p className="muted">Bước đăng áp dụng mô tả đã duyệt. Tên và thuộc tính đề xuất được lưu trong hồ sơ duyệt.</p></div>}
    {campaign&&<p>{campaign.page.label} · {campaign.title} · Dự kiến {time(campaign.publishAt)}</p>}
    {source?.receiptId&&<p>Phiếu nhận <code>{source.receiptId}</code> · {source.accepted} đơn vị đạt kiểm nhận</p>}
    {source?.goal&&<p>{source.goal}</p>}{source?.imageBrief&&<p>{source.imageBrief}</p>}
    {source?.audiencePlan&&<div><strong>Đề xuất cho chủ shop · {source.optedIn} lượt đồng ý tại lúc lập kế hoạch</strong>
      <p>{source.audiencePlan}</p></div>}
    {source?.followUp&&<p>{source.followUp}</p>}
    <p>Quyền duyệt nội dung · Chi phí dự kiến {usd(Number(item.snapshot.estimatedCostMicros??0))}</p>
    <p className="muted">Dấu vân tay bản duyệt <code>{item.digest.slice(0,12)}</code></p>
    {proof?.variants&&<ul className="plain-list">{proof.variants.map(item=><li key={item.sku}>{item.sku} · {money(item.price)}</li>)}</ul>}
    {item.reason&&<p>{item.reason}</p>}
    {['PENDING','APPROVED'].includes(item.state)&&<form onSubmit={submit} className="form-stack">
      {item.state==='PENDING'&&<label>Quyết định<select value={decision} onChange={e=>setDecision(e.target.value)}>
        <option value="APPROVE">Phê duyệt</option><option value="REJECT">Từ chối</option>
        <option value="CHANGES_REQUESTED">Yêu cầu chỉnh sửa</option><option value="REVOKE">Thu hồi</option>
      </select></label>}
      <label>Lý do quyết định<textarea name="reason" maxLength={300} required/></label>
      <button className="button" disabled={action.pending}>{item.state==='APPROVED'?'Thu hồi trước khi thực thi':'Xác nhận quyết định'}</button>
    </form>}<Feedback notice={action.notice}/>
  </div>;
}
function NoticesPanel({open,routes}:{open:(pane:string,id:string)=>void;routes:Set<string>}) {
  const resource=useResource<AiNotification[]>(shopAi+'/notifications',5000);
  const action=useAction();
  const targets={WORKFLOW:'work',APPROVAL:'approval',CONVERSATION:'inbox',USAGE:'usage'};
  const seen=(id:string)=>call(shopAi+'/notifications/'+id+'/read','POST',{});
  return <Section title="Thông báo nội bộ"><Feedback notice={action.notice}/>
    <Data resource={resource} render={rows=>rows.length?<div className="job-list">{rows.map(row=><article key={row.id}>
      <div className="row-between"><strong>{row.title}</strong><AiBadge state={row.priority}/></div>
      <p className="muted">{time(row.createdAt)} · {row.read?'Đã đọc':'Chưa đọc'}</p>
      <div className="row-wrap">{routes.has(targets[row.resource])&&<button className="text-button" onClick={()=>void action.run(async()=>{
        await seen(row.id);open(targets[row.resource],row.entityId);
      },'Đã mở công việc.')}>Mở công việc</button>}
      {!row.read&&<button className="button secondary" onClick={()=>void action.run(async()=>{await seen(row.id);resource.refresh();},'Đã đánh dấu.')}>Đánh dấu đã đọc</button>}</div>
    </article>)}</div>:<p className="empty">Chưa có thông báo.</p>}/>
  </Section>;
}
