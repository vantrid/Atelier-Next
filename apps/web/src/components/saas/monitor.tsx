'use client';

import type {DomainView,PlatformSignals,ReadinessStatus,ReleaseObservations} from '@atelier/contracts';
import {number,time} from '@/lib/browser';
import {Data,useResource} from '../resources';

type Monitor={database:string;api:string;schema:string|null;worker:PlatformSignals;domains:DomainView[];
  checkedAt:string;lastBackup:{scope:string;action:string;checkedAt:string;tables:number}|null};
export function SaasMonitor() {
  const resource=useResource<Monitor>('platform/saas/monitor',10000);
  return <section className="panel saas-section"><div className="panel-heading"><div><h2>Tình trạng dịch vụ</h2>
    <p>Dữ liệu từ yêu cầu kiểm tra hiện tại và nhịp worker đã ghi.</p></div>
    <button className="text-button" type="button" onClick={resource.refresh}>Kiểm tra lại</button></div>
    <Data resource={resource} render={row=><><dl className="saas-facts">
      <div><dt>API và PostgreSQL</dt><dd>{row.database==='READY'&&row.api==='READY'?'Vừa kiểm tra thành công':'Suy giảm'}</dd></div>
      <div><dt>Schema</dt><dd className="saas-wrap">{row.schema??'Chưa quan sát'}</dd></div>
      <div><dt>Worker</dt><dd>{row.worker.lastSeen?'Quan sát '+time(row.worker.lastSeen):'Chưa có nhịp gần đây'}</dd></div>
      <div><dt>Công việc trong hàng đợi</dt><dd>{number(row.worker.queued)}</dd></div>
      <div><dt>Tên miền chờ xác minh</dt><dd>{row.domains.filter(domain=>domain.verification==='PENDING'&&!domain.revoked).length}</dd></div>
      <div><dt>Chứng chỉ staging quan sát</dt><dd>{row.domains.filter(domain=>domain.tls==='STAGING').length}</dd></div>
      <div><dt>Bản sao lưu</dt><dd>{row.lastBackup?
        (row.lastBackup.action==='RESTORE'?'Khôi phục · ':'Đã sao lưu · ')+time(row.lastBackup.checkedAt):'Chưa có bản ghi kiểm tra'}</dd></div>
      <div><dt>Kiểm tra lúc</dt><dd>{time(row.checkedAt)}</dd></div>
    </dl></>}/>
  </section>;
}

const readinessLabel:Record<ReadinessStatus,string>={
  PASS:'Đã quan sát',FAIL:'Chưa đạt',BLOCKED:'Đang chờ', 'NOT TESTED':'Chưa kiểm','NOT APPLICABLE':'Không áp dụng',
};
export function ReleaseReadiness() {
  const resource=useResource<ReleaseObservations>('platform/saas/readiness');
  return <section className="panel saas-section" aria-labelledby="release-observations">
    <div className="panel-heading"><div><h2 id="release-observations">Kiểm tra trên cụm đang chạy</h2>
      <p>Trạng thái phát hành cần hồ sơ nghiệm thu và phê duyệt pilot.</p></div>
      <button type="button" className="button secondary" onClick={resource.refresh}>Kiểm tra lại</button></div>
    <Data resource={resource} render={row=><>
      <p className="muted">Môi trường {row.mode} · {time(row.checkedAt)}</p>
      <ul className="saas-list plain-list">{row.items.map(item=><li className="saas-list-row" key={item.id}>
        <div><strong>{item.label}</strong><p>{item.detail}</p></div>
        <span className="status" data-state={item.status}>{readinessLabel[item.status]}</span>
      </li>)}</ul>
    </>}/>
  </section>;
}
