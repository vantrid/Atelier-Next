'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { call, message } from '@/lib/browser';
import { Skeleton } from './commerce/ui';

export function useResource<T>(path: string, interval?: number) {
  const [data,setData] = useState<T>();
  const [error,setError] = useState('');
  const [version,update] = useState(0);
  useEffect(() => {
    let mounted = true;
    let running = false;
    const load = async () => {
      if (running) return;
      running = true;
      try {
        const next = await call<T>(path);
        if (mounted) { setData(next); setError(''); }
      } catch (problem) {
        if (mounted) setError(message(problem));
      } finally { running = false; }
    };
    void load();
    const timer = interval ? setInterval(load,interval) : undefined;
    return () => { mounted = false; clearInterval(timer); };
  },[path,interval,version]);
  return { data, error, refresh: useCallback(() => update(v=>v+1),[]) };
}
export function Data<T>({ resource, render }: {resource: ReturnType<typeof useResource<T>>; render: (data:T)=>ReactNode}) {
  if (resource.error) return <div className="notice danger" role="alert">{resource.error} <button className="text-button" onClick={resource.refresh}>Thử lại</button></div>;
  if (resource.data === undefined) return <Skeleton/>;
  return <>{render(resource.data)}</>;
}
export function useAction() {
  const [pending,setPending] = useState(false);
  const [notice,setNotice] = useState<{error:boolean; text:string}>();
  async function run(work: () => Promise<void>, success: string) {
    setPending(true); setNotice(undefined);
    try { await work(); setNotice({error:false,text:success}); }
    catch (problem) { setNotice({error:true,text:message(problem)}); }
    finally { setPending(false); }
  }
  return { pending, notice, run };
}
export function Feedback({notice}: {notice?: {error:boolean; text:string}}) {
  return notice ? <p className={'notice' + (notice.error ? ' danger' : '')} role={notice.error?'alert':'status'}>{notice.text}</p> : null;
}
