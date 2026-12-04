'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Sparkles, Headphones } from 'lucide-react';
import type { DemoJob } from '@atelier/contracts';
import { call, message, money, queue, time } from '@/lib/browser';

export const JOB_STATUS: Record<string, string> = {
  QUEUED:'Đang chờ', RUNNING:'Đang chạy', COMPLETED:'Hoàn tất', WAITING_APPROVAL:'Chờ duyệt',
  HANDED_OFF:'Đã chuyển nhân viên', CANCELLED:'Đã dừng',
  PENDING:'Chờ duyệt', EXECUTED:'Đã đăng', REJECTED:'Đã từ chối', STALE:'Đã có bản mới',
  EXPIRED:'Hết hạn', OPEN:'Chờ tiếp nhận', CLAIMED:'Đang xử lý', RESOLVED:'Đã xử lý', RETURNED:'Trả về AI',
};
export const TOOL_LABELS: Record<string,string> = {
  'catalog.search':'Tìm sản phẩm', 'catalog.proposePublish':'Đề nghị đăng sản phẩm', 'support.request':'Yêu cầu hỗ trợ',
};
export const REASONS: Record<string,string> = {
  QUOTA_EXCEEDED:'Đã hết hạn mức AI trong tháng.', NO_CATALOG_RESULT:'Không tìm thấy sản phẩm phù hợp.',
  WORKER_FAILED:'Tác vụ gặp lỗi khi xử lý.', REQUESTED_HUMAN:'Người dùng yêu cầu nhân viên.',
  DRAFT_UNAVAILABLE:'Bản nháp không khả dụng.', APPROVAL_EXPIRED:'Đã hết thời hạn duyệt.',
  APPROVAL_STALE:'Nội dung đã thay đổi sau khi gửi duyệt.', APPROVAL_REJECTED:'Người duyệt đã từ chối.',
  RETRY_PENDING:'Sẽ tự động thử lại.', PERMISSION_REVOKED:'Quyền thực hiện đã bị thu hồi.',
};

export function Status({ status }: {status: string}) {
  const tone = ['COMPLETED','EXECUTED','RESOLVED','ACTIVE','PUBLISHED'].includes(status) ? 'good' :
    ['HANDED_OFF','WAITING_APPROVAL','PENDING','OPEN','RUNNING'].includes(status) ? 'attention' : '';
  const extra: Record<string,string> = { ACTIVE:'Đang hoạt động',SUSPENDED:'Tạm dừng',PUBLISHED:'Đã đăng',DRAFT:'Bản nháp',DISCONTINUED:'Ngừng bán' };
  return <span className={'status ' + tone}>{JOB_STATUS[status] ?? extra[status] ?? status}</span>;
}

export function JobResult({ job }: {job: DemoJob}) {
  return <div className="job-result">
    <div className="row-wrap"><Status status={job.status}/>{job.errorCode && <span>{REASONS[job.errorCode] ?? 'Tác vụ cần kiểm tra.'}</span>}</div>
    {job.result?.items && <ul className="result-list">{job.result.items.map(item =>
      <li key={item.id}><a href={'/products/'+item.id}><strong>{item.name}</strong></a><span>{money(item.price)} · {item.stock ? 'Còn ' + item.stock : 'Hết hàng'}</span></li>)}</ul>}
    {job.status === 'HANDED_OFF' && <p>Yêu cầu đã vào hàng đợi hỗ trợ của cửa hàng.</p>}
  </div>;
}

export function Assistant({ signedIn, inPortal = false, onQueue }: {signedIn: boolean; inPortal?: boolean; onQueue?: () => void}) {
  const [job,setJob] = useState<DemoJob>();
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const retryKey = useRef<{fingerprint:string; id:string} | null>(null);
  useEffect(() => {
    if (!job || !['QUEUED','RUNNING'].includes(job.status)) return;
    let active = true;
    const id = setTimeout(() => {
      call<DemoJob>('ai/jobs/' + job.id)
        .then(data => { if (active) setJob(data); })
        .catch(problem => { if (active) setError(message(problem)); });
    },750);
    return () => { active = false; clearTimeout(id); };
  },[job]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clicked = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const isHuman = clicked?.value === 'human';
    const text = String(new FormData(event.currentTarget).get('text')).trim();
    if (!text) { setError('Nhập nội dung cần hỗ trợ.'); return; }
    const fingerprint = (isHuman ? 'human:' : 'search:') + text;
    if (retryKey.current?.fingerprint !== fingerprint) retryKey.current = { fingerprint, id: crypto.randomUUID() };
    setError(''); setBusy(true);
    try {
      const next = await queue<DemoJob>(isHuman ? 'support.request' : 'catalog.search',
        isHuman ? {message:text} : {query:text},retryKey.current.id);
      setJob(next);
      retryKey.current = null;
      onQueue?.();
    } catch (problem) { setError(message(problem)); }
    finally { setBusy(false); }
  }

  return <section id={inPortal ? undefined : 'tu-van'} className={inPortal ? 'assistant panel' : 'assistant store-assistant'}>
    <div className="assistant-intro"><span className="icon-square"><Sparkles size={20}/></span><div><h2>{inPortal ? 'Gửi tác vụ AI' : 'Tư vấn sản phẩm'}</h2>
    <p>{inPortal ? 'Bộ xử lý mô phỏng dùng dữ liệu catalog của cửa hàng.' : 'Tìm sản phẩm và kiểm tra giá, tồn kho từ danh mục cửa hàng. Chế độ thử nghiệm.'}</p></div></div>
    {signedIn ? <form className="form-stack" onSubmit={submit}>
      <label>Nội dung tìm kiếm hoặc hỗ trợ<input name="text" required maxLength={120} placeholder="Nhập tên, chất liệu hoặc loại sản phẩm" /></label>
      <div className="row-wrap"><button className="button" disabled={busy} value="search">Tìm với AI</button>
        <button className="button secondary" disabled={busy} value="human"><Headphones size={17}/> Yêu cầu nhân viên</button></div>
    </form> : <a className="button secondary" href="/login">Đăng nhập để được tư vấn</a>}
    {error && <p className="notice danger" role="alert">{error}</p>}
    {job && <div aria-live="polite"><JobResult job={job}/></div>}
  </section>;
}

export function JobRows({ jobs }: {jobs: DemoJob[]}) {
  if (!jobs.length) return <p className="empty">Chưa có tác vụ nào.</p>;
  return <div className="job-list">{jobs.map(job => <article key={job.id}>
    <div className="row-between"><strong>{TOOL_LABELS[job.tool]}</strong><time>{time(job.createdAt)}</time></div>
    <JobResult job={job}/>
  </article>)}</div>;
}
