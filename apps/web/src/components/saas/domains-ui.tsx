'use client';

import {useState} from 'react';
import type {DomainChallenge,DomainView,ShopSummary} from '@atelier/contracts';
import {call,time} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '../resources';
import {Dialog} from '../commerce/ui';
import {Empty} from '../workspace';

const base='platform/saas/domains';
const dnsLabel:Record<string,string>={MATCH:'TXT trùng khớp',MISSING:'Chưa thấy TXT',MISMATCH:'TXT sai giá trị',
  UNAVAILABLE:'Resolver chưa trả kết quả',EXPIRED:'Mã hết hạn',REVOKED:'Đã thu hồi'};
type DomainAnswer={domain:DomainView|null;challenge:DomainChallenge|null};
export function DnsInstructions({challenge}:{challenge:DomainChallenge}) {
  return <div className="notice saas-dns" role="status"><strong>Thêm bản ghi TXT tại nhà cung cấp DNS</strong>
    <dl><dt>Tên bản ghi</dt><dd><code>{challenge.name}</code></dd><dt>Giá trị</dt><dd><code>{challenge.value}</code></dd>
      <dt>Hiệu lực đến</dt><dd>{time(challenge.expiresAt)}</dd></dl>
    <p>Sau khi DNS cập nhật, chọn Kiểm tra TXT. Giữ bản ghi để kiểm tra lại quyền kiểm soát.</p>
  </div>;
}
export function DomainCenter({shops,changed}:{shops:ShopSummary[];changed:()=>void}) {
  const resource=useResource<DomainView[]>(base);
  const [search,setSearch]=useState('');
  const [challenge,setChallenge]=useState<DomainChallenge|null>(null);
  const action=useAction();
  return <section className="panel saas-section">
    <div className="panel-heading"><div><h2>Domain Registry</h2><p>Xác minh quyền kiểm soát trước khi dùng tên miền riêng.</p></div>
      <Dialog label="Thêm tên miền" title="Thêm tên miền riêng">
        <form className="form-stack" onSubmit={event=>{
          event.preventDefault();const form=new FormData(event.currentTarget);
          void action.run(async()=>{
            const result=await call<DomainAnswer>(base,'POST',{tenantId:form.get('tenant'),host:form.get('host')});
            setChallenge(result.challenge);resource.refresh();
          },'Đã tạo bản ghi xác minh.');
        }}><label>Cửa hàng<select name="tenant" required><option value="">Chọn cửa hàng</option>
          {shops.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
          <label>Tên miền<input required name="host" placeholder="cuahang.example" maxLength={253}/></label>
          <Feedback notice={action.notice}/>
          {challenge&&<DnsInstructions challenge={challenge}/>}
          <button className="button" disabled={action.pending}>Tạo mã TXT</button>
        </form>
      </Dialog>
    </div>
    <label>Tìm trong tên miền và cửa hàng<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Ví dụ nep.localhost"/></label>
    <Feedback notice={action.notice}/>
    <Data resource={resource} render={rows=>{
      const filtered=rows.filter(row=>(row.host+' '+row.shop).toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi').trim()));
      return filtered.length?<div className="table-wrap" role="region" tabIndex={0} aria-label="Bảng tên miền">
        <table className="saas-table"><thead><tr><th>Tên miền</th><th>Quyền kiểm soát</th><th>TLS</th><th>Lần kiểm gần nhất</th><th>Thao tác</th></tr></thead>
          <tbody>{filtered.map(row=><tr key={row.id}>
            <td><strong>{row.host}</strong><small>{row.shop} · {row.primary?'Tên miền chính':row.kind==='CUSTOM'?'Tên miền phụ':'Truy cập nội bộ'}</small></td>
            <td><span className="saas-status">{row.revoked?'Đã thu hồi':row.verification==='VERIFIED'?'Đã xác minh':row.kind==='LOCAL'?'Cục bộ':'Chờ TXT'}</span>
              {row.dnsResult&&<small>{dnsLabel[row.dnsResult]}</small>}</td>
            <td>{row.tls==='STAGING'?'TLS staging':row.tls==='LOCAL_ONLY'?'Hostname local':row.tls==='VERIFIED'?'Đã kiểm tra':'Chưa kiểm tra'}
              {row.tlsExpiresAt&&<small>{time(row.tlsExpiresAt)}</small>}</td>
            <td>{row.checkedAt?time(row.checkedAt):'Chưa kiểm tra'}</td>
            <td>{row.kind==='CUSTOM'?<Dialog label={'Kiểm tra '+row.host} title={'Quản lý '+row.host}>
              <div className="form-stack"><p>{row.revoked?'Liên kết đang bị thu hồi.':'Kiểm tra bản ghi TXT tại resolver đã cấu hình.'}</p>
                {challenge?.name.endsWith('.'+row.host)&&<DnsInstructions challenge={challenge}/>}
                <div className="row-wrap">{[
                  {action:'VERIFY',label:'Kiểm tra TXT',visible:!row.revoked},
                  {action:'REISSUE',label:'Tạo mã TXT mới',visible:true},
                  {action:'PRIMARY',label:'Đặt làm tên miền chính',visible:row.verification==='VERIFIED'&&!row.primary},
                  {action:'REVOKE',label:'Thu hồi',visible:!row.revoked},
                  {action:'REMOVE',label:'Gỡ khỏi registry',visible:row.revoked},
                ].filter(item=>item.visible).map(item=><button key={item.action} className="button secondary" type="button" disabled={action.pending}
                  onClick={()=>void action.run(async()=>{
                    const result=await call<DomainAnswer>(base+'/'+row.id+'/action','POST',{version:row.version,action:item.action});
                    if(result.challenge) setChallenge(result.challenge);
                    resource.refresh();changed();
                  },'Đã cập nhật tên miền.')}>{item.label}</button>)}</div><Feedback notice={action.notice}/>
              </div></Dialog>:<span className="muted">Hostname dịch vụ</span>}</td>
          </tr>)}</tbody>
        </table></div>:<Empty>Không tìm thấy tên miền phù hợp.</Empty>;
    }}/>
  </section>;
}
