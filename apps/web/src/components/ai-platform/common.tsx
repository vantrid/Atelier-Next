'use client';

import type {ReactNode} from 'react';
import {AGENT_NAMES,type AiQuota,type AiResultSource,type AiRuntimeReceipt,type WorkKind} from '@atelier/contracts';
import {number} from '@/lib/browser';

export const shopAi='ai-center';
export const platformAi='platform/ai-center';
export const workLabels:Record<WorkKind,string>={CHAT:'Tư vấn khách',RESTOCK:'Đề xuất nhập hàng',REPORT:'Báo cáo kinh doanh',
  PRODUCT:'Duyệt đăng sản phẩm',MARKETING:'Bản nháp Facebook',OPERATIONS:'Kiểm tra vận hành',SUPPLIER:'Phân tích nhập hàng',
  OWNER:'Tổng hợp cho chủ shop'};
const states:Record<string,string>={
  QUEUED:'Trong hàng đợi',RUNNING:'Đang xử lý',RETRYING:'Chờ thử lại',WAITING_APPROVAL:'Chờ duyệt',
  WAITING_HUMAN:'Chờ nhân viên',COMPLETED:'Hoàn tất',FAILED:'Thất bại',CANCELLED:'Đã hủy',AI:'Trợ lý AI',
  WAITING:'Chờ tiếp nhận',HUMAN:'Nhân viên đang xử lý',CLOSED:'Đã đóng',PENDING:'Chờ duyệt',APPROVED:'Đã duyệt',
  EXECUTED:'Đã thực thi',STALE:'Dữ liệu nguồn đã đổi',EXPIRED:'Hết hạn',REVOKED:'Đã thu hồi',REJECTED:'Đã từ chối',
  CHANGES_REQUESTED:'Cần chỉnh sửa',ACTIVE:'Đang sử dụng',DRAFT:'Bản nháp',ARCHIVED:'Đã ngừng sử dụng',
  READY:'Sẵn sàng',ERROR:'Có lỗi',OPEN:'Tạm ngắt',UNKNOWN:'Chưa xác định',MOCK:'Mô phỏng',REPORTED:'Provider báo cáo',FIXTURE:'Thử trên fixture',
  RELEASED:'Đã giải phóng',INFO:'Thông tin',IMPORTANT:'Quan trọng',URGENT:'Khẩn',USER:'Người dùng',EVENT:'Sự kiện',SCHEDULE:'Theo lịch',
  TOOL_OK:'Đã chạy công cụ',PROVIDER_REQUEST:'Gọi provider',SCHEDULED:'Đã lên lịch',DISABLED:'Đã tắt',
  GROQ_FIXTURE_REQUEST:'Lượt Groq cho dữ liệu mẫu',GROQ_FIXTURE_VALIDATED:'Đã kiểm căn cứ RC.1',
  GROQ_RUNTIME_VALIDATED:'Đã kiểm kết quả điều phối',MOCK_REQUEST:'Gateway mô phỏng',
};
const codes:Record<string,string>={
  QUOTA_EXCEEDED:'Hạn mức hoặc ngân sách đã hết',AI_DISABLED:'AI đang tạm dừng',NO_RELIABLE_DATA:'Thiếu thông tin tin cậy',
  AI_UNAVAILABLE:'Provider chưa khả dụng',AI_RATE_LIMIT:'Provider đạt giới hạn tốc độ',AI_CIRCUIT_OPEN:'Provider đang tạm ngắt',
  AI_MODEL_UNAVAILABLE:'Model chưa khả dụng',AI_AUTH:'Credential không hợp lệ',AI_EGRESS_DISABLED:'Egress đang bị chặn',
  REQUESTED_HUMAN:'Khách yêu cầu nhân viên',AI_TIMEOUT:'Hết thời gian phản hồi',PERMISSION_REVOKED:'Quyền đã bị thu hồi',
  SOURCE_CHANGED:'Dữ liệu nguồn đã thay đổi',APPROVAL_STALE:'Bản đã duyệt đã thay đổi',APPROVAL_EXPIRED:'Hết hạn phê duyệt',
  APPROVAL_REVOKED:'Yêu cầu đã thu hồi',CONVERSATION_CHANGED:'Hội thoại đã chuyển trạng thái',
  ACTION_NOT_ALLOWED:'Thao tác nằm ngoài quyền của trợ lý',AI_REVIEW_NEEDED:'Cần người phụ trách kiểm tra kết quả AI',
  AI_FIXTURE_OUT_OF_SCOPE:'Ngoài bộ dữ liệu mẫu được duyệt',AI_UNGROUNDED:'Kết quả thiếu căn cứ đã xác minh',
  AI_BAD_OUTPUT:'Phản hồi sai hợp đồng',AI_REFUSED:'Model không trả kết quả',TOOL_LIMIT:'Đã hết lượt gọi công cụ',
  SELECT_1:'Chọn công cụ',SELECT_2:'Chọn công cụ tiếp theo',COMPOSE:'Tổng hợp kết quả theo schema',
};
export const label=(value:string)=>states[value]??codes[value]??value;
const resultSources:Record<AiResultSource,string>={BACKEND:'Dữ liệu nghiệp vụ · xử lý xác định',
  GROQ_FIXTURE:'Kiểm căn cứ bằng fixture RC.1',GROQ_TRANSPORT:'Groq · transport fixture',GROQ_LIVE_FIXTURE:'Groq thật · dữ liệu mẫu'};
const toolNames:Record<string,string>={search_products:'Tìm danh mục',check_stock:'Kiểm giá và tồn SKU',search_policy:'Đọc chính sách',
  read_order:'Tra cứu đơn',read_cart:'Đọc giỏ',read_product:'Đọc hồ sơ sản phẩm',read_operations:'Đọc vận hành',
  read_stock:'Đọc tồn kho',read_supplier:'Phân tích nguồn cung',read_finance:'Đọc báo cáo tài chính',read_activity:'Đọc trạng thái công việc'};
export function ResultSource({source,tools=[]}:{source:AiResultSource;tools?:string[]}) {
  return <small className="muted">{resultSources[source]}{tools.length>0?' · '+tools.map(tool=>toolNames[tool]??tool).join(', '):''}</small>;
}
export function RuntimeSummary({receipt}:{receipt:AiRuntimeReceipt}) {
  return <div className="ai-source"><ResultSource source={receipt.source} tools={receipt.tools}/>
    <p>{receipt.recommendation}</p></div>;
}
export function AiBadge({state}:{state:string}) {
  const tone=['COMPLETED','APPROVED','EXECUTED','READY','ACTIVE'].includes(state)?'good':
    ['FAILED','ERROR','URGENT','REVOKED','STALE'].includes(state)?'bad':
    ['WAITING','WAITING_APPROVAL','WAITING_HUMAN','RETRYING','PENDING','IMPORTANT','OPEN'].includes(state)?'attention':'';
  return <span className={'status '+tone}>{label(state)}</span>;
}
export type Pane={id:string;name:string};
export function Subnav({panes,active,change,caption}:{panes:Pane[];active:string;change:(id:string)=>void;caption:string}) {
  return <nav className="section-tabs ai-subnav" aria-label={caption}>{panes.map(pane=>
    <button key={pane.id} type="button" aria-current={pane.id===active?'page':undefined} onClick={()=>change(pane.id)}>{pane.name}</button>)}</nav>;
}
export function Section({title,detail,action,children}:{title:string;detail?:string;action?:ReactNode;children:ReactNode}) {
  return <section className="panel form-stack"><div className="panel-heading ai-title"><div><h2>{title}</h2>{detail&&<p>{detail}</p>}</div>{action}</div>{children}</section>;
}
export function QuotaMeter({quota}:{quota:AiQuota}) {
  const total=quota.used+quota.reserved;
  return <div className="form-stack"><div className="row-between"><strong>{number(quota.used)} / {number(quota.limit)} đơn vị</strong>
    <span className="muted">{number(quota.reserved)} đang giữ</span></div>
    <progress aria-label="Hạn mức AI" max={quota.limit||1} value={Math.min(quota.limit,total)}/>
    {quota.costLimit>0&&<p className="muted">Ước tính {usd(quota.cost)} · đang giữ {usd(quota.costReserved)} · trần {usd(quota.costLimit)}</p>}</div>;
}
export const usd=(micros:number)=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'USD',maximumFractionDigits:6}).format(micros/1e6);
export function AgentOptions() {
  return <>{Object.entries(AGENT_NAMES).map(([code,name])=><option value={code} key={code}>{name}</option>)}</>;
}
