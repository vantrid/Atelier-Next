'use client';

import {useEffect,useState} from 'react';
import {call} from '@/lib/browser';
import {Feedback,useAction} from '../resources';

export function ActivateOwner() {
  const [code,setCode]=useState<string>();
  const [ready,setReady]=useState(false);
  const action=useAction();
  useEffect(()=>{
    const fragment=location.hash.slice(1);
    if(/^[a-zA-Z0-9_-]{43}$/.test(fragment)) setCode(fragment);
    history.replaceState(null,'',location.pathname);
  },[]);
  if(ready) return <div className="form-stack"><p role="status">Tài khoản chủ shop đã được kích hoạt.</p>
    <a className="button" href="/login?next=/owner">Đăng nhập quản lý cửa hàng</a></div>;
  if(!code) return <p className="notice" role="status">Mở liên kết được cấp riêng khi bàn giao website.</p>;
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    void action.run(async()=>{
      await call('saas/activate-owner','POST',{code,password:data.get('password')});setCode(undefined);setReady(true);
    },'Đã kích hoạt tài khoản.');
  }}>
    <label>Mật khẩu mới<input type="password" name="password" aria-describedby="owner-password-length" autoComplete="new-password"
      minLength={12} maxLength={128} required/></label>
    <p className="muted" id="owner-password-length">Tối thiểu 12 ký tự.</p>
    <Feedback notice={action.notice}/><button className="button" disabled={action.pending}>Kích hoạt tài khoản</button>
  </form>;
}
