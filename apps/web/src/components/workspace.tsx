'use client';

import { useRef, useState, type ReactNode } from 'react';
import { Layers3, ExternalLink, PanelLeftClose, PanelLeftOpen, type LucideIcon } from 'lucide-react';
import type { Account, AuditEvent } from '@atelier/contracts';
import { time } from '@/lib/browser';
import { SignOut } from './login-form';

export type Tab = { id: string; label: string; icon: LucideIcon };
const roles = { PLATFORM_ADMIN:'Quản trị nền tảng', OWNER:'Chủ cửa hàng', STAFF:'Nhân viên', CUSTOMER:'Khách hàng' };
export function Workspace({ name, user, tabs, active, change, children }: {
  name: string; user: Account; tabs: Tab[]; active: string; change: (id: string) => void; children: ReactNode;
}) {
  const [showProfile,setProfile] = useState(false);
  const profile=useRef<HTMLButtonElement>(null);
  const [compact,setCompact] = useState(false);
  const scope = user.role === 'PLATFORM_ADMIN' ? 'Nền tảng' : name;
  return <div className={'workspace workspace-'+user.role.toLowerCase()+(compact?' is-compact':'')}>
    <a className="skip-link" href="#noi-dung">Đến nội dung quản lý</a>
    <aside className="sidebar">
      <a className="workspace-brand" href={user.role === 'PLATFORM_ADMIN' ? '/admin' : '/'}>
        <span className="workspace-mark"><Layers3 size={23}/></span><span><strong>Atelier AI</strong><small>{scope}</small></span>
      </a>
      <nav aria-label="Điều hướng quản lý">{tabs.map(tab =>
        <button key={tab.id} onClick={() => change(tab.id)} aria-current={tab.id===active?'page':undefined} aria-label={tab.label} title={tab.label}>
          <tab.icon size={18}/><span>{tab.label}</span>
        </button>)}</nav>
      <div className="sidebar-foot"><span className="sidebar-mode">Môi trường thử nghiệm</span></div>
    </aside>
    <div className="workspace-main">
      <header className="workspace-top">
        <div className="breadcrumb"><button className="icon-button" type="button" aria-pressed={compact}
          aria-label={compact?'Mở rộng thanh bên':'Thu gọn thanh bên'} onClick={()=>setCompact(!compact)}>
          {compact?<PanelLeftOpen size={17}/>:<PanelLeftClose size={17}/>}</button>
          <span>{scope}</span><span aria-hidden="true">/</span><strong>{tabs.find(tab=>tab.id===active)?.label}</strong></div>
        <div className="row-wrap">
          {user.role !== 'PLATFORM_ADMIN' && <a className="top-store" href="/" aria-label="Xem cửa hàng">Xem cửa hàng <ExternalLink size={14}/></a>}
          <div className="profile-wrap" onBlur={event=>{
            if(!event.currentTarget.contains(event.relatedTarget)) setProfile(false);
          }} onKeyDown={event=>{
            if(showProfile&&event.key==='Escape') {
              event.preventDefault();
              setProfile(false);
              profile.current?.focus();
            }
          }}><button ref={profile} type="button" className="profile-button"
            aria-label={'Tài khoản '+user.name+' · '+roles[user.role]} onClick={() => setProfile(!showProfile)}
            aria-controls={showProfile?'profile-panel':undefined} aria-expanded={showProfile}>
            <span className="avatar">{user.name.charAt(0).toUpperCase()}</span><span className="profile-label"><strong>{user.name}</strong><small>{roles[user.role]}</small></span>
          </button>{showProfile && <div id="profile-panel" className="profile-pop panel"><p>{user.email}</p><SignOut/></div>}</div>
        </div>
      </header>
      <main className="workspace-content" id="noi-dung" tabIndex={-1}>{children}</main>
    </div>
  </div>;
}
export function Metric({title, value, icon: Icon, note}: {title: string; value: string | number; icon: LucideIcon; note?: string}) {
  return <article className="metric"><div className="row-between"><span>{title}</span><span className="icon-square"><Icon size={19}/></span></div>
    <strong>{value}</strong>{note && <small>{note}</small>}</article>;
}
export function Empty({children}: {children: ReactNode}) { return <p className="empty">{children}</p>; }

const events: Record<string,string> = {
  'session.signed_in':'Đăng nhập','session.signed_out':'Đăng xuất','shop.created':'Tạo cửa hàng',
  'shop.settings_changed':'Đổi cấu hình nền tảng','brand.updated':'Đổi thương hiệu','staff.created':'Thêm nhân viên',
  'staff.access_changed':'Cập nhật quyền nhân viên','category.created':'Thêm danh mục',
  'product.draft_created':'Tạo sản phẩm nháp','product.draft_updated':'Sửa sản phẩm nháp',
  'customer.registered':'Đăng ký tài khoản khách','ai.queued':'Xếp hàng tác vụ AI','ai.completed':'Hoàn tất tác vụ AI',
  'ai.waiting_approval':'Tác vụ chờ duyệt','ai.handed_off':'Tác vụ đã chuyển người hỗ trợ','ai.cancelled':'Tác vụ đã dừng',
  'ai.retry_scheduled':'Đã lên lịch thử lại','approval.requested':'Tạo yêu cầu xét duyệt','approval.executed':'Đã duyệt và đăng',
  'approval.stale':'Bản xét duyệt đã cũ','approval.rejected':'Từ chối yêu cầu','approval.expired':'Yêu cầu hết hạn',
  'handoff.opened':'Tạo hộp việc hỗ trợ','handoff.claimed':'Đã tiếp nhận','handoff.resolved':'Đã đóng hộp việc',
  'handoff.returned':'Đã trả về AI',
};
export function AuditList({rows}: {rows: AuditEvent[]}) {
  if (!rows.length) return <Empty>Chưa có hoạt động được ghi nhận.</Empty>;
  return <div className="audit-list">{rows.map(row=><div key={row.id}><span className="audit-dot"/><div>
    <strong>{events[row.event] ?? row.event}</strong><code title={row.entityId}>{row.entityId}</code></div><time>{time(row.createdAt)}</time></div>)}</div>;
}
