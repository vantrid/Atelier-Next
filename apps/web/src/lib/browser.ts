import { type ToolName } from '@atelier/contracts';

export class ApiIssue extends Error {
  constructor(message: string, public code: string) { super(message); }
}
export async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch('/api/' + path, {
    method, cache: 'no-store', credentials: 'same-origin',
    headers: method === 'GET' ? undefined : { 'Content-Type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  });
  const data = await response.json();
  if (!response.ok) throw new ApiIssue(data.message || 'Yêu cầu không thành công.',data.code);
  return data;
}
export function queue<T>(tool: ToolName, input: unknown, idempotencyKey = crypto.randomUUID()) {
  return call<T>('ai/jobs','POST',{tool,input,idempotencyKey});
}
export function message(error: unknown) {
  return error instanceof ApiIssue ? error.message : 'Không kết nối được. Vui lòng thử lại.';
}
export const money = (value: number) => new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(value);
export const number = (value: number) => new Intl.NumberFormat('vi-VN').format(value);
export const time = (value: string) => new Intl.DateTimeFormat('vi-VN',{
  dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh',
}).format(new Date(value));
