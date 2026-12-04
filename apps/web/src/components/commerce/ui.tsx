'use client';

import { useId,useRef,type PropsWithChildren,type ReactNode } from 'react';
import { ImageOff,X } from 'lucide-react';

const states:Record<string,string>={
  NEW:'Đơn mới',CONFIRMED:'Đã xác nhận',PREPARING:'Đang chuẩn bị',PACKED:'Đã đóng gói',
  HANDED_OVER:'Đã bàn giao',DISPATCHED:'Đã bàn giao',IN_TRANSIT:'Đang giao',DELIVERED:'Đã giao',
  DELIVERY_FAILED:'Giao thất bại',CANCELLED:'Đã hủy',COMPLETED:'Hoàn thành',
  AWAITING:'Chờ thanh toán',COD_PENDING:'Chờ thu hộ',PAID:'Đã thu tiền',FAILED:'Thất bại',EXPIRED:'Hết hạn',
  PARTIAL_REFUND:'Đã hoàn một phần',REFUNDED:'Đã hoàn tiền',REQUESTED:'Chờ xét duyệt',APPROVED:'Đã duyệt',
  REJECTED:'Đã từ chối',RECEIVED:'Đã nhận',PARTIAL:'Nhận một phần',ORDERED:'Chờ nhận',
  WAITING:'Chờ nhân viên',HUMAN:'Nhân viên đang phụ trách',CLOSED:'Đã đóng',
  DISCONTINUED:'Ngừng bán',PUBLISHED:'Đã đăng',DRAFT:'Bản nháp',PENDING:'Chờ duyệt',RETURNED:'Đã nhận lại hàng',
};
export const labelFor=(value:string)=>states[value]??value;
export const deliveryLabel={MANUAL:'Giao hàng thủ công',GHN_MOCK:'GHN mô phỏng cục bộ'} as const;
export const paymentLabel={COD:'Thanh toán khi nhận hàng (COD)',VNPAY_MOCK:'VNPAY mô phỏng cục bộ'} as const;
export function Badge({state}:{state:string}) {
  const tone=['PAID','DELIVERED','COMPLETED','RECEIVED','PUBLISHED','APPROVED','REFUNDED'].includes(state)?' good':
    ['FAILED','CANCELLED','EXPIRED','DELIVERY_FAILED','REJECTED'].includes(state)?' bad':
      ['NEW','REQUESTED','AWAITING','WAITING','PENDING','PARTIAL'].includes(state)?' attention':'';
  return <span className={'status'+tone}>{labelFor(state)}</span>;
}
export function Dialog({label,title,children,drawer=false,triggerClass='button secondary',onOpen,onDismiss}:PropsWithChildren<{
  label:ReactNode;title:string;drawer?:boolean;triggerClass?:string;onOpen?:()=>void;onDismiss?:()=>void
}>) {
  const element=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const name=useId();
  return <>
    <button ref={trigger} className={triggerClass} type="button" aria-haspopup="dialog" onClick={()=>{onOpen?.();element.current?.showModal();}}>{label}</button>
    <dialog ref={element} className={drawer?'commerce-dialog drawer':'commerce-dialog'} aria-labelledby={name}
      onClose={()=>{trigger.current?.focus();onDismiss?.();}}>
      <div className="dialog-head"><h2 id={name}>{title}</h2><button className="icon-button" type="button" aria-label="Đóng"
        onClick={()=>element.current?.close()}><X size={20}/></button></div>
      <div className="dialog-body">{children}</div>
    </dialog>
  </>;
}
export function Skeleton({label='Đang tải dữ liệu'}:{label?:string}) {
  return <div className="skeleton-group" role="status"><span>{label}</span><i/><i/><i/></div>;
}
export function Photo({name,asset,priority=false,className=''}:{name:string;asset:string|null;priority?:boolean;className?:string}) {
  const img=useRef<HTMLImageElement>(null);
  return <div className={'commerce-photo '+className}>
    {!asset&&<span className="photo-placeholder" role="img" aria-label={'Ảnh của '+name}><ImageOff size={24}/></span>}
    {asset&&<img ref={img} src={'/api/media/'+asset} alt={name} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'}
      onError={event=>{event.currentTarget.classList.add('photo-missing');}}/>}
  </div>;
}
export function Steps({labels,current}:{labels:string[];current:number}) {
  return <ol aria-label="Tiến độ" className="stepper">{labels.map((label,index)=>
    <li key={label} aria-current={current===index?'step':undefined} data-done={index<current}><span>{index+1}</span>{label}</li>)}</ol>;
}
export function Pager({page,pages,change}:{page:number;pages:number;change:(page:number)=>void}) {
  if(pages<=1) return null;
  return <nav className="pager" aria-label="Phân trang">
    <button type="button" className="button secondary" disabled={page<=1} onClick={()=>change(page-1)}>Trang trước</button>
    <span aria-live="polite">Trang {page} / {pages}</span>
    <button type="button" className="button secondary" disabled={page>=pages} onClick={()=>change(page+1)}>Trang sau</button>
  </nav>;
}
export function Timeline({children}:PropsWithChildren) {return <ol className="commerce-timeline">{children}</ol>;}
