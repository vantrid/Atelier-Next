'use client';

import { useEffect,useState,type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { Address,AddressInput,CartView,DeliveryMethod,OrderView,PaymentMethod,Quote,ShopSettings } from '@atelier/contracts';
import { call,money,time } from '@/lib/browser';
import { Data,Feedback,useAction,useResource } from '@/components/resources';
import { deliveryLabel,Dialog, paymentLabel,Photo,Steps } from './ui';

export function AddressForm({address,saved}:{address?:Address;saved:(value:Address)=>void}) {
  const action=useAction();
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=event.currentTarget;
    const payload=Object.fromEntries(new FormData(form)) as AddressInput;
    void action.run(async()=>{
      const result=await call<Address>('commerce/addresses'+(address?'/'+address.id:''),address?'PUT':'POST',payload);
      if(!address) form.reset();
      saved(result);
    },'Đã lưu địa chỉ nhận hàng.');
  }
  return <form className="form-stack" onSubmit={submit}><div className="form-grid">
    <label>Người nhận<input name="recipient" autoComplete="shipping name" defaultValue={address?.recipient} maxLength={80} required/></label>
    <label>Điện thoại<input name="phone" type="tel" autoComplete="shipping tel" defaultValue={address?.phone} minLength={8} maxLength={18} required/></label>
    <label>Tỉnh hoặc thành phố<input name="city" autoComplete="shipping address-level1" defaultValue={address?.city} maxLength={80} required/></label>
    <label>Phường hoặc xã<input name="ward" autoComplete="shipping address-level3" defaultValue={address?.ward} maxLength={80} required/></label>
    </div><label>Số nhà và đường<input name="street" autoComplete="shipping street-address" defaultValue={address?.street} maxLength={160} required/></label>
    <Feedback notice={action.notice}/><div><button type="submit" className="button" disabled={action.pending}>{address?'Cập nhật địa chỉ':'Lưu địa chỉ'}</button></div>
  </form>;
}
export function AddressBook() {
  const resource=useResource<Address[]>('commerce/addresses');
  const action=useAction();
  return <section className="panel"><div className="panel-heading"><h2>Địa chỉ nhận hàng</h2>
    <Dialog label="Thêm địa chỉ" title="Địa chỉ nhận hàng"><AddressForm saved={resource.refresh}/></Dialog></div>
    <Feedback notice={action.notice}/>
    <Data resource={resource} render={rows=>rows.length?<div className="job-list">{rows.map(item=>
      <article key={item.id}><strong>{item.recipient} · {item.phone}</strong><p>{item.street}, {item.ward}, {item.city}</p>
        <div className="row-wrap"><Dialog label="Sửa địa chỉ" title="Cập nhật địa chỉ"><AddressForm address={item} saved={resource.refresh}/></Dialog>
          <Dialog label="Xóa địa chỉ" title="Xóa địa chỉ đã lưu">
            <p>Địa chỉ trên các đơn đã đặt vẫn giữ theo thông tin khi xác nhận.</p>
            <button className="button" disabled={action.pending} onClick={()=>void action.run(async()=>{
              await call('commerce/addresses/'+item.id,'DELETE');resource.refresh();
            },'Đã xóa địa chỉ.')}>Xác nhận xóa</button><Feedback notice={action.notice}/>
          </Dialog>
        </div></article>)}</div>:<p className="empty">Chưa có địa chỉ nhận hàng.</p>}/>
  </section>;
}

export function CartPanel() {
  const resource=useResource<CartView>('commerce/cart');
  const action=useAction();
  function update(id:string,quantity:number) {
    void action.run(async()=>{await call('commerce/cart','PUT',{variantId:id,quantity});resource.refresh();},'Đã cập nhật giỏ hàng.');
  }
  return <Data resource={resource} render={cart=>cart.lines.length?<div className="checkout-grid">
    <section className="panel cart-list"><h2>Sản phẩm trong giỏ</h2><Feedback notice={action.notice}/>
      {cart.lines.map(item=><article className="cart-row" key={item.id}>
        <Photo name={item.name} asset={item.assetKey}/>
        <div><a href={'/products/'+item.productId}><strong>{item.name}</strong></a>
          <p className="muted">{Object.values(item.options).join(' · ')||item.sku}</p><p>{money(item.price)}</p>
          {item.savedPrice!==item.price&&<p className="notice">Giá đã cập nhật từ {money(item.savedPrice)}.</p>}
          {(!item.sellable||item.available<item.quantity)&&<p className="notice danger">Kiểm lại số lượng có thể bán trước khi thanh toán.</p>}
        </div>
        <form className="cart-update" onSubmit={event=>{event.preventDefault();update(item.id,Number(new FormData(event.currentTarget).get('quantity')));}}>
          <label>Số lượng<input name="quantity" key={item.quantity} type="number" min={1} max={99} defaultValue={item.quantity} required/></label>
          <button className="text-button" disabled={action.pending}>Cập nhật</button>
          <button className="text-button" type="button" disabled={action.pending} onClick={()=>update(item.id,0)}>Xóa</button>
        </form>
      </article>)}</section>
    <aside className="panel totals"><h2>Tóm tắt giỏ hàng</h2><div className="row-between"><span>Tạm tính</span><strong>{money(cart.subtotal)}</strong></div>
      <p>Phí giao hàng sẽ hiển thị trong báo giá.</p><a className="button" href="/checkout">Tiến hành thanh toán</a>
      <a className="text-button" href="/products">Tiếp tục mua sắm</a></aside>
    </div>:<div className="panel"><h2>Giỏ hàng đang trống</h2><p>Chọn sản phẩm và biến thể từ danh mục cửa hàng.</p><a href="/products" className="button">Xem sản phẩm</a></div>}/>;
}

const storageKey='atelier-checkout-pending-v2';
type Pending={quoteId:string;key:string};
function storedPending():Pending|null {
  try {
    const value=JSON.parse(sessionStorage.getItem(storageKey)??'null');
    return value&&typeof value.quoteId==='string'&&typeof value.key==='string'?value:null;
  } catch {return null;}
}
function persist(value:Pending|null) {
  try {if(value) sessionStorage.setItem(storageKey,JSON.stringify(value));else sessionStorage.removeItem(storageKey);}
  catch { /* Storage can be disabled. The in-memory request key remains available. */ }
}
export function CheckoutPanel({options}:{options:ShopSettings}) {
  const address=useResource<Address[]>('commerce/addresses');
  const cart=useResource<CartView>('commerce/cart');
  const [addressId,setAddress]=useState('');
  const [delivery,setDelivery]=useState<DeliveryMethod|''>('');
  const [payment,setPayment]=useState<PaymentMethod|''>('');
  const [quote,setQuote]=useState<Quote>();
  const [pending,setPending]=useState<Pending|null>(null);
  const action=useAction();
  const router=useRouter();
  useEffect(()=>setPending(storedPending()),[]);
  function resolved(order:OrderView) {persist(null);setPending(null);router.push('/orders/'+order.id);}
  function getQuote(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async()=>setQuote(await call<Quote>('commerce/quotes','POST',{addressId,delivery,payment})),'Đã tính tổng đơn.');
  }
  function confirm() {
    if(!quote) return;
    const next=pending?.quoteId===quote.id?pending:{quoteId:quote.id,key:crypto.randomUUID()};
    persist(next);setPending(next);
    void action.run(async()=>{
      try {resolved(await call<OrderView>('commerce/checkout','POST',next));}
      catch (original) {
        try {resolved(await call<OrderView>('commerce/recovery?key='+encodeURIComponent(next.key)));}
        catch {throw original;}
      }
    },'Đã xác nhận đơn hàng.');
  }
  return <>
    <Steps labels={['Giao nhận và thanh toán','Xem lại và xác nhận']} current={quote?1:0}/>
    {pending&&<div className="notice recover-box"><span>Đã gửi một lần xác nhận. Có thể tra cứu nếu mất kết nối.</span>
      <button className="text-button" disabled={action.pending} onClick={()=>void action.run(
        async()=>resolved(await call<OrderView>('commerce/recovery?key='+encodeURIComponent(pending.key))),'Đã tìm thấy đơn.')}>Tra cứu kết quả</button></div>}
    <Feedback notice={action.notice}/>
    <Data resource={cart} render={current=>current.lines.length||quote?<div className="checkout-grid">
      <div className="checkout-form">
        {!quote?<section className="panel"><div className="panel-heading"><h2>Địa chỉ nhận hàng</h2>
          <Dialog label="Thêm địa chỉ" title="Địa chỉ nhận hàng"><AddressForm saved={item=>{setAddress(item.id);address.refresh();}}/></Dialog></div>
          <form className="form-stack" onSubmit={getQuote}>
            <Data resource={address} render={rows=>rows.length?<label>Chọn địa chỉ<select required value={addressId} onChange={e=>setAddress(e.target.value)}>
              <option value="">Chọn địa chỉ đã lưu</option>{rows.map(item=><option key={item.id} value={item.id}>{item.recipient} · {item.street}, {item.city}</option>)}</select></label>:
              <p className="empty">Thêm địa chỉ để tính phí giao hàng.</p>}/>
            <fieldset><legend>Phương thức giao hàng</legend>
              {options.manualShipping&&<label className="radio-row"><input type="radio" name="delivery" required checked={delivery==='MANUAL'}
                onChange={()=>setDelivery('MANUAL')}/>{deliveryLabel.MANUAL} · {money(options.manualFee)}</label>}
              {options.ghnMock&&<label className="radio-row"><input type="radio" name="delivery" required checked={delivery==='GHN_MOCK'}
                onChange={()=>setDelivery('GHN_MOCK')}/>{deliveryLabel.GHN_MOCK} · {money(options.ghnFee)}</label>}
              {!options.manualShipping&&!options.ghnMock&&<p className="notice">Cửa hàng chưa có phương thức giao hàng đang hoạt động.</p>}
            </fieldset>
            <fieldset><legend>Phương thức thanh toán</legend>
              {options.cod&&<label className="radio-row"><input type="radio" name="payment" required checked={payment==='COD'}
                onChange={()=>setPayment('COD')}/>{paymentLabel.COD}</label>}
              {options.onlineMock&&<label className="radio-row"><input type="radio" name="payment" required checked={payment==='VNPAY_MOCK'}
                onChange={()=>setPayment('VNPAY_MOCK')}/>{paymentLabel.VNPAY_MOCK}</label>}
              {!options.cod&&!options.onlineMock&&<p className="notice">Cửa hàng chưa có phương thức thanh toán đang hoạt động.</p>}
            </fieldset>
            <div><button className="button" disabled={action.pending||!addressId||!delivery||!payment}>Tính tổng đơn</button></div>
          </form>
        </section>:<section className="panel form-stack"><h2>Kiểm tra và xác nhận đơn</h2>
          <p><strong>Người nhận</strong> · {quote.address.recipient} · {quote.address.phone}</p>
          <p>{quote.address.street}, {quote.address.ward}, {quote.address.city}</p>
          <p>{deliveryLabel[quote.delivery]} · {paymentLabel[quote.payment]}</p>
          <p className="muted">Báo giá có hiệu lực đến {time(quote.expiresAt)}.</p>
        </section>}
      </div>
      <aside className="panel totals"><h2>Tóm tắt đơn</h2>{(quote?.cart??current).lines.map(line=><div key={line.id} className="row-between">
        <span>{line.name} × {line.quantity}</span><strong>{money(line.lineTotal)}</strong></div>)}
        <div className="row-between"><span>Phí giao hàng</span><strong>{quote?money(quote.fee):'Chờ báo giá'}</strong></div>
        <div className="row-between total-due"><span>{quote?'Tổng thanh toán':'Tạm tính'}</span><strong>{money(quote?.total??current.subtotal)}</strong></div>
      </aside>{quote&&<div className="row-wrap checkout-confirm">
        <button className="button secondary" type="button" disabled={action.pending} onClick={()=>setQuote(undefined)}>Sửa lựa chọn</button>
        <button className="button" disabled={action.pending} onClick={confirm}>{action.pending?'Đang xác nhận…':'Xác nhận đặt hàng'}</button>
      </div>}</div>:<div className="panel"><h2>Giỏ hàng đang trống</h2><a href="/products" className="text-button">Xem danh mục</a></div>}/>
  </>;
}
