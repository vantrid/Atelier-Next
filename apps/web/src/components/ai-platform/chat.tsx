'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Bot,Headphones,MessageSquare,ShoppingBag} from 'lucide-react';
import type {Account,ConversationListRow,ConversationMessage,ConversationView,ProductEvidence} from '@atelier/contracts';
import {call,money,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '@/components/resources';
import {Dialog,Photo} from '@/components/commerce/ui';
import {AiBadge,label,ResultSource,Section,shopAi} from './common';

const path=shopAi+'/conversations';
const roleNames={CUSTOMER:'Khách hàng',AI:'Trợ lý AI',HUMAN:'Nhân viên',SYSTEM:'Hệ thống'};
function useUpdates(id:string) {
  const [live,setLive]=useState<ConversationView>();
  const [poll,setPoll]=useState(false);
  const resource=useResource<ConversationView>(path+'/'+id,poll?3500:undefined);
  useEffect(()=>{
    let active=true;
    let windowEnded=false;
    setLive(undefined);
    if(typeof EventSource==='undefined') {setPoll(true);return;}
    const source=new EventSource('/api/'+path+'/'+id+'/events');
    source.addEventListener('snapshot',event=>{
      if(!active) return;
      try {setLive(JSON.parse(event.data));setPoll(false);} catch {setPoll(true);}
    });
    source.addEventListener('session-check',()=>{source.close();setLive(undefined);resource.refresh();setPoll(true);});
    source.addEventListener('window-end',()=>{windowEnded=true;});
    source.onerror=()=>{
      if(active&&!windowEnded) setPoll(true);
      windowEnded=false;
    };
    return ()=>{active=false;source.close();};
  },[id,resource.refresh]);
  const data=live?.id===id&&(!resource.data||live.revision>=resource.data.revision)?live:resource.data;
  return {...resource,data:data?.id===id?data:undefined,poll};
}
function CartControl({id,product}:{id:string;product:ProductEvidence}) {
  const action=useAction();
  const previous=useRef<{quantity:number;key:string}|undefined>(undefined);
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantity=Number(new FormData(event.currentTarget).get('quantity'));
    if(previous.current?.quantity!==quantity) previous.current={quantity,key:crypto.randomUUID()};
    const key=previous.current.key;
    void action.run(async()=>{await call(path+'/'+id+'/cart','POST',{variantId:product.variantId,quantity,key});previous.current=undefined;},
      'Đã cập nhật số lượng trong giỏ.');
  }
  return <form className="ai-chat-cart" onSubmit={submit}>
    <label>Số lượng trong giỏ<input type="number" name="quantity" min={1} max={Math.min(99,product.available)} defaultValue={1} required/></label>
    <button className="button secondary" disabled={action.pending}><ShoppingBag size={16}/> Cập nhật giỏ</button>
    <Feedback notice={action.notice}/>
  </form>;
}
function Messages({entries,id,shopping=false}:{entries:ConversationMessage[];id:string;shopping?:boolean}) {
  const log=useRef<HTMLDivElement>(null);
  const latest=useRef<HTMLElement>(null);
  const latestSeq=entries.at(-1)?.seq;
  useEffect(()=>{
    if(!log.current||!latest.current) return;
    const group=log.current;
    const start=group.scrollTop+latest.current.getBoundingClientRect().top-group.getBoundingClientRect().top;
    group.scrollTop=Math.min(start,group.scrollHeight-group.clientHeight);
  },[latestSeq]);
  return <div ref={log} className="ai-chat-transcript" role="log" aria-label="Tin nhắn hội thoại" aria-live="polite" tabIndex={0}>
    {!entries.length&&<p className="empty">Đặt câu hỏi về sản phẩm hoặc chính sách của cửa hàng.</p>}
    {entries.map(entry=><article key={entry.seq} ref={entry.seq===latestSeq?latest:undefined} className="ai-chat-message" data-author={entry.role}>
      <div className="row-between"><strong>{roleNames[entry.role]}</strong><time dateTime={entry.sentAt}>{time(entry.sentAt)}</time></div>
      <p>{entry.body}</p>
      {entry.resources.source&&<ResultSource source={entry.resources.source} tools={entry.resources.tools}/>}
      {!!entry.resources.products?.length&&<ul className="ai-chat-products">{entry.resources.products.map(product=>
        <li key={product.variantId}><Photo asset={product.assetKey} name={product.name}/>
          <div><a href={'/products/'+product.id}><strong>{product.name}</strong></a>
            <p className="muted">{product.sku} · {money(product.price)} · {product.available?'Còn '+product.available:'Hết hàng'}</p>
            {product.options&&Object.keys(product.options).length>0&&<p className="muted">
              {Object.entries(product.options).map(([key,value])=>key+' '+value).join(' · ')}</p>}
            {shopping&&product.available>0&&<CartControl id={id} product={product}/>}</div></li>)}</ul>}
      {shopping&&entry.resources.checkout&&<p><a className="subtle-link" href="/checkout">Mở trang thanh toán</a></p>}
      {shopping&&entry.resources.orderId&&<p><a className="subtle-link" href={'/orders/'+entry.resources.orderId}>Xem chi tiết đơn và đổi trả</a></p>}
      {!!entry.resources.citations?.length&&<details><summary>Nguồn từ cửa hàng</summary>
        {entry.resources.citations.map(item=><div key={[item.id,item.revision,item.position].join('/')}>
          <strong>{item.title} · bản {item.revision}</strong><p>{item.excerpt}</p></div>)}</details>}
    </article>)}
  </div>;
}
const starterQuestions=['Chính sách đổi trả thế nào?','Cửa hàng giao hàng thế nào?'];
function Composer({send,disabled,hint,suggest=false}:{send:(text:string,key:string)=>Promise<unknown>;disabled:boolean;hint?:string;suggest?:boolean}) {
  const [draft,setDraft]=useState('');
  const action=useAction();
  const last=useRef<{text:string;key:string}|undefined>(undefined);
  const field=useRef<HTMLTextAreaElement>(null);
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text=draft.trim();
    if(!text||disabled||action.pending) return;
    if(last.current?.text!==text) last.current={text,key:crypto.randomUUID()};
    const key=last.current.key;
    void action.run(async()=>{await send(text,key);last.current=undefined;setDraft('');},'Đã gửi.');
  }
  return <form className="ai-chat-composer form-stack" onSubmit={submit}>
    {suggest&&<div className="row-wrap ai-chat-suggestions" aria-label="Gợi ý câu hỏi">
      {starterQuestions.map(question=><button key={question} className="button secondary" type="button" onClick={()=>{
        setDraft(question);field.current?.focus();
      }}>{question}</button>)}
    </div>}
    <label>Tin nhắn<textarea ref={field} value={draft} onChange={event=>setDraft(event.target.value)} maxLength={1000}
      placeholder={hint??'Nhập nội dung cần hỗ trợ'} rows={2} required/></label>
    <button className="button" disabled={disabled||action.pending}>{action.pending?'Đang gửi…':'Gửi tin nhắn'}</button>
    {action.notice?.error?<Feedback notice={action.notice}/>:<span role="status" className="sr-only">{action.notice?.text}</span>}
  </form>;
}
export function ShoppingChat({orderId}:{orderId?:string}) {
  const [selected,setSelected]=useState<string>();
  const list=useResource<ConversationListRow[]>(path);
  const action=useAction();
  return <div className="form-stack ai-shopping-chat">
    <div className="row-between"><p className="muted">Tư vấn thử nghiệm bằng dữ liệu của cửa hàng.</p>
      <button className="button secondary" disabled={action.pending} onClick={()=>void action.run(async()=>{
        const thread=await call<ConversationView>(path,'POST',orderId?{orderId}:{});
        setSelected(thread.id);list.refresh();
      },'Đã mở hội thoại.')}>Hội thoại mới</button></div>
    {action.notice?.error?<Feedback notice={action.notice}/>:<span role="status" className="sr-only">{action.notice?.text}</span>}
    <Data resource={list} render={rows=>rows.length?
      <label>Lịch sử hội thoại<select value={selected??''} onChange={event=>setSelected(event.target.value||undefined)}>
        <option value="">Chọn hội thoại</option>{rows.map(row=><option value={row.id} key={row.id}>{time(row.updatedAt)} · {label(row.state)}</option>)}
      </select></label>:null}/>
    {selected&&<CustomerThread key={selected} id={selected} refreshList={list.refresh} deleted={()=>{setSelected(undefined);list.refresh();}}/>}
    {!selected&&<p className="empty">Mở một hội thoại để hỏi giá, tồn kho hoặc chính sách đổi trả.</p>}
  </div>;
}
function CustomerThread({id,refreshList,deleted}:{id:string;refreshList:()=>void;deleted:()=>void}) {
  const resource=useUpdates(id);
  const action=useAction();
  return <Data resource={resource} render={thread=><div className="form-stack ai-thread">
    <div className="row-between"><AiBadge state={thread.state}/><span className="muted">{thread.assignee??'Cửa hàng'}</span></div>
    <Messages entries={thread.messages} id={id} shopping={thread.state!=='CLOSED'}/>
    {thread.processing&&<p role="status" className="notice">Trợ lý đang kiểm tra dữ liệu cửa hàng.</p>}
    {resource.poll&&<p className="muted" role="status">Đang cập nhật theo từng lượt tải.</p>}
    {thread.state==='WAITING'&&<p className="notice">{thread.reason?label(thread.reason)+'. ':''}Nhân viên sẽ trả lời khi tiếp nhận.</p>}
    {thread.state!=='CLOSED'&&<Composer disabled={thread.processing} suggest={!thread.messages.length} hint="Nhập tên sản phẩm hoặc câu hỏi" send={async(text,key)=>{
      await call(path+'/'+id+'/messages','POST',{text,key});resource.refresh();refreshList();
    }}/>}
    <div className="row-wrap">
      {thread.state==='AI'&&<button className="button secondary" disabled={action.pending} onClick={()=>void action.run(async()=>{
        await call(path+'/'+id+'/actions','POST',{action:'HANDOFF'});resource.refresh();refreshList();
      },'Đã gửi yêu cầu cho cửa hàng.')}><Headphones size={16}/> Chuyển nhân viên</button>}
      {!thread.processing&&<Dialog label="Xóa hội thoại" title="Xóa lịch sử hội thoại">
        <p>Tin nhắn của hội thoại này sẽ được xóa.</p><button className="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
          await call(path+'/'+id,'DELETE');deleted();
        },'Đã xóa.')}>Xác nhận xóa hội thoại</button><Feedback notice={action.notice}/>
      </Dialog>}
    </div><Feedback notice={action.notice}/>
  </div>}/>;
}
export function ShoppingChatLauncher({signedIn,orderId}:{signedIn:boolean;orderId?:string}) {
  const [opened,setOpened]=useState(false);
  if(!signedIn) return <a href="/login?next=/account" className="button secondary"><Bot size={18}/> Đăng nhập để trò chuyện</a>;
  return <Dialog label={<><Bot size={18}/> Trò chuyện AI</>} title="Hội thoại tư vấn" drawer onOpen={()=>setOpened(true)} onDismiss={()=>setOpened(false)}>
    {opened&&<ShoppingChat orderId={orderId}/>}
  </Dialog>;
}

export function StaffAiInbox({actor,initial}:{actor:Account;initial?:string}) {
  const resource=useResource<ConversationListRow[]>(path,4000);
  const [active,setActive]=useState(initial);
  return <Section title="Hộp thư AI" detail="Tiếp nhận hội thoại và xem lại ngữ cảnh trước khi trả lời.">
    <div className="inbox-grid ai-inbox-grid">
      <div className={'thread-list'+(active?' active-thread':'')}><Data resource={resource} render={rows=>rows.length?
        rows.map(row=><button key={row.id} aria-current={row.id===active?'true':undefined} onClick={()=>setActive(row.id)}>
          <strong>{row.customer}</strong><span>{row.assignee??'Chưa phân công'}</span><AiBadge state={row.state}/></button>):
        <p className="empty">Chưa có hội thoại chuyển giao.</p>}/></div>
      {active?<StaffThread key={active} id={active} actor={actor} refreshList={resource.refresh} back={()=>{setActive(undefined);resource.refresh();}}/>:
        <div className="empty"><MessageSquare size={18}/> Chọn hội thoại trong hàng đợi.</div>}
    </div>
  </Section>;
}
function StaffThread({id,actor,back,refreshList}:{id:string;actor:Account;back:()=>void;refreshList:()=>void}) {
  const resource=useUpdates(id);
  const people=useResource<{id:string;name:string}[]>(shopAi+'/assignees');
  const action=useAction();
  const perform=(command:string,assignee?:string,leave=false)=>void action.run(async()=>{
    await call(path+'/'+id+'/actions','POST',{action:command,assignee});
    refreshList();
    if(leave) back();else resource.refresh();
  },'Đã cập nhật hội thoại.');
  return <Data resource={resource} render={thread=><>
    <div className="thread-content">
      <button className="button secondary thread-back" onClick={back}>Về hộp thư</button>
      <div className="row-between"><h3>{thread.customer}</h3><AiBadge state={thread.state}/></div>
      <Messages entries={thread.messages} id={id}/>
      {thread.state==='WAITING'&&<button className="button" disabled={action.pending} onClick={()=>perform('CLAIM')}>Tiếp nhận hội thoại AI</button>}
      {thread.state==='HUMAN'&&thread.assignedTo===actor.id&&<Composer disabled={false} send={async(text,key)=>{
        await call(path+'/'+id+'/actions','POST',{action:'REPLY',text,key});resource.refresh();
      }}/>}
      <Feedback notice={action.notice}/>
    </div>
    <aside className="thread-meta"><h3>Ngữ cảnh</h3>
      <dl><dt>Người phụ trách</dt><dd>{thread.assignee??'Chưa phân công'}</dd>
        {thread.reason&&<><dt>Lý do chuyển giao</dt><dd>{label(thread.reason)}</dd></>}
        {thread.summary&&<><dt>Tóm tắt</dt><dd>{thread.summary}</dd></>}
        {thread.orderId&&<><dt>Mã tham chiếu đơn</dt><dd>{thread.orderId}</dd></>}
      </dl>
      {thread.state==='HUMAN'&&(thread.assignedTo===actor.id||actor.role==='OWNER')&&<>
        <Data resource={people} render={rows=><form className="form-stack" onSubmit={event=>{
          event.preventDefault();perform('TRANSFER',String(new FormData(event.currentTarget).get('id')),true);
        }}><label>Chuyển người phụ trách<select name="id" required><option value="">Chọn người nhận</option>
          {rows.filter(row=>row.id!==thread.assignedTo).map(row=><option key={row.id} value={row.id}>{row.name}</option>)}
        </select></label><button className="button secondary" disabled={action.pending}>Phân công lại</button></form>}/>
        <button className="button secondary" disabled={action.pending} onClick={()=>perform('RETURN',undefined,true)}>Bàn giao lại AI</button>
        <button className="button secondary" disabled={action.pending} onClick={()=>perform('CLOSE')}>Đóng hội thoại</button>
      </>}
    </aside>
  </>}/>;
}
