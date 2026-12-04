'use client';

import {useState} from 'react';
import type {Account,Catalog,Supplier,SupplierIntake} from '@atelier/contracts';
import {call,money} from '@/lib/browser';
import {Data,Feedback,useAction,useResource} from '../resources';
import {Dialog} from '../commerce/ui';
import {Empty} from '../workspace';

const path='commerce/manage/intakes';
const kinds={EXISTING:'Nhập thêm SKU',NEW_VARIANT:'Biến thể mới',NEW_PRODUCT:'Sản phẩm mới'};
export function SupplierIntakeCenter({actor}:{actor:Account}) {
  const entries=useResource<SupplierIntake[]>(path);
  const suppliers=useResource<Supplier[]>('commerce/manage/suppliers');
  const catalog=useResource<Catalog>('shop/catalog');
  const action=useAction();
  const [key,setKey]=useState(()=>crypto.randomUUID());
  const can=(grant:Account['grants'][number])=>actor.role==='OWNER'||actor.grants.includes(grant);
  return <section className="panel saas-section">
    <div className="panel-heading"><div><h2>Tiếp nhận SKU từ nhà cung cấp</h2>
      <p>Đối chiếu nguồn, tạo hồ sơ kiểm tra và giữ tồn kho theo phiếu nhận hàng.</p></div>
      {can('PURCHASE')&&can('CATALOG_EDIT')&&<Dialog label="Chuẩn bị SKU nhập mới" title="Hồ sơ từ nhà cung cấp" drawer>
        <Data resource={suppliers} render={vendors=><Data resource={catalog} render={data=><form className="form-stack" onSubmit={event=>{
          event.preventDefault();const form=event.currentTarget;const values=new FormData(form);
          void action.run(async()=>{
            const sale=String(values.get('price')??'');
            await call(path,'POST',{key,supplierId:values.get('supplier'),vendorSku:values.get('vendorSku'),sku:values.get('sku'),
              name:values.get('name'),description:values.get('description'),sourceRef:values.get('document'),
              price:sale?Number(sale):null,unitCost:Number(values.get('cost')),productId:values.get('product')||null,
              categoryId:values.get('category')||null,options:values.get('attributeKey')&&values.get('attributeValue')?
                {[String(values.get('attributeKey'))]:String(values.get('attributeValue'))}:{}});
            form.reset();setKey(crypto.randomUUID());entries.refresh();
          },'Hồ sơ đã vào hàng chờ kiểm tra.');
        }}>
          <label>Nhà cung cấp<select name="supplier" required><option value="">Chọn nhà cung cấp</option>{vendors.filter(vendor=>vendor.active).map(vendor=>
            <option value={vendor.id} key={vendor.id}>{vendor.name}</option>)}</select></label>
          <label>Mã tài liệu nguồn<input name="document" maxLength={120} required/></label>
          <div className="form-grid"><label>SKU nhà cung cấp<input name="vendorSku" required maxLength={60}/></label>
            <label>SKU của shop<input name="sku" required maxLength={40} pattern="[0-9A-Za-z_\-]+"/></label>
            <label>Giá nhập VND<input name="cost" type="number" min={0} max={1e9} required/></label>
            <label>Giá bán SKU mới VND<input name="price" type="number" min={0} max={1e9}/></label></div>
          <label>Sản phẩm cha nếu bổ sung biến thể<select name="product"><option value="">Không chọn</option>
            {data.products.filter(row=>row.status!=='DISCONTINUED').map(row=><option value={row.id} key={row.id}>{row.name}</option>)}</select></label>
          <div className="form-grid"><label>Mã thuộc tính biến thể<input name="attributeKey" maxLength={32}/></label>
            <label>Giá trị đã xác minh<input name="attributeValue" maxLength={80}/></label></div>
          <label>Danh mục cho sản phẩm mới<select name="category"><option value="">Không chọn</option>
            {data.categories.map(row=><option value={row.id} key={row.id}>{row.name}</option>)}</select></label>
          <label>Tên sản phẩm mới<input name="name" maxLength={100}/></label>
          <label>Mô tả theo hồ sơ nguồn<textarea name="description" maxLength={1000}/></label>
          <button className="button" disabled={action.pending}>Chuẩn bị hồ sơ</button><Feedback notice={action.notice}/>
        </form>}/>}/>
      </Dialog>}
    </div>
    <Feedback notice={action.notice}/>
    <Data resource={entries} render={rows=>rows.length?<div className="saas-list">{rows.map(row=><article className="saas-list-row" key={row.id}>
      <div><strong>{row.input.sku}</strong><small>{row.input.sourceRef} · {kinds[row.kind]}</small></div>
      <span className="saas-status">{row.state==='APPROVED'?'Đã duyệt':row.state==='REJECTED'?'Đã từ chối':'Chờ kiểm tra'}</span>
      <Dialog label={'Chi tiết SKU '+row.input.sku} title={'Hồ sơ SKU '+row.input.sku}>
        <dl className="saas-facts"><div><dt>Nguồn</dt><dd>{row.input.sourceRef}</dd></div><div><dt>Loại hồ sơ</dt><dd>{kinds[row.kind]}</dd></div>
          <div><dt>Giá nhập</dt><dd>{money(row.input.unitCost)}</dd></div><div><dt>Giá bán đề nghị</dt><dd>{row.input.price===null?'Giữ giá hiện tại':money(row.input.price)}</dd></div></dl>
        {row.input.description&&<p>{row.input.description}</p>}
        {row.reason&&<p>{row.reason}</p>}
        {row.state==='REVIEW'&&can('APPROVE')&&can('CATALOG_EDIT')&&can('PURCHASE')&&<form className="form-stack" onSubmit={event=>{
          event.preventDefault();const values=new FormData(event.currentTarget);
          const button=(event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
          void action.run(async()=>{await call(path+'/'+row.id+'/review','POST',
            {version:row.version,digest:row.digest,decision:button.value,reason:values.get('reason')});entries.refresh();},'Đã xử lý hồ sơ SKU.');
        }}><label>Lý do kiểm tra<textarea name="reason" maxLength={300} required/></label>
          <div className="row-wrap"><button className="button secondary" value="REJECT" disabled={action.pending}>Từ chối</button>
            <button className="button" value="APPROVE" disabled={action.pending}>Duyệt hồ sơ SKU</button></div>
          <Feedback notice={action.notice}/></form>}
      </Dialog>
    </article>)}</div>:<Empty>Chưa có hồ sơ SKU chờ kiểm tra.</Empty>}/>
  </section>;
}
