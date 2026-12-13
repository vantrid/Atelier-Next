'use client';

import { useState, type FormEvent } from 'react';
import type { Account } from '@atelier/contracts';
import { call, message } from '@/lib/browser';

function destination(role: Account['role']) {
  return role === 'PLATFORM_ADMIN' ? '/admin' : role === 'OWNER' ? '/owner' : role === 'STAFF' ? '/staff' : '/account';
}

export function LoginForm({ registration,onward }: { registration: boolean;onward?:string }) {
  const [register,setRegister] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    const form = event.currentTarget;
    const data = new FormData(form);
    const credentials = {email:data.get('email'),password:data.get('password')};
    try {
      if (register) {
        await call('auth/register','POST',{name:data.get('name'),...credentials});
        (form.elements.namedItem('password') as HTMLInputElement).value = '';
        setRegister(false);
        setNotice('Tài khoản đã được tạo. Bạn có thể đăng nhập.');
      } else {
        const data = await call<{account:Account}>('auth/login','POST',credentials);
        window.location.assign(data.account.role==='CUSTOMER'&&onward?onward:destination(data.account.role));
      }
    } catch (problem) { setError(message(problem)); }
    finally { setBusy(false); }
  }
  return <>
    <form className="form-stack" onSubmit={submit} aria-busy={busy}>
      {register && <label>Họ và tên<input name="name" maxLength={80} autoComplete="name" required /></label>}
      <label>Email<input aria-label="Email" name="email" type="email" placeholder="email@vidu.vn" autoComplete="username" maxLength={254} required /></label>
      <label>Mật khẩu<input aria-label="Mật khẩu" name="password" type="password" key={register?'new':'existing'}
        aria-describedby={register?'password-length':undefined} autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 12 : 1} maxLength={128} required /></label>
      {register&&<small id="password-length">Dùng từ 12 đến 128 ký tự.</small>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice danger" role="alert">{error}</p>}
      <button type="submit" className="button" disabled={busy}>{busy ? 'Đang xử lý…' : register ? 'Tạo tài khoản khách' : 'Đăng nhập'}</button>
    </form>
    {registration && <button className="text-button login-toggle" disabled={busy} type="button" onClick={() => {setRegister(!register);setError('');setNotice('');}}>{register ? 'Đã có tài khoản? Đăng nhập' : 'Tạo tài khoản khách hàng'}</button>}
  </>;
}

export function SignOut() {
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  return <div><button type="button" className="button secondary" disabled={busy} onClick={async () => {
    setBusy(true);
    try { await call('auth/logout','POST'); window.location.assign('/login'); }
    catch (problem) { setError(message(problem)); setBusy(false); }
  }}>Đăng xuất</button>{error && <p role="alert" className="notice danger">{error}</p>}</div>;
}
