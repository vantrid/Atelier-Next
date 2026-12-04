import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import type { Response } from 'express';
import type { z } from 'zod';

export class Failure extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
export const missing = () => new Failure(404, 'NOT_FOUND', 'Không tìm thấy tài nguyên.');
export const denied = () => new Failure(403, 'FORBIDDEN', 'Tài khoản chưa được cấp quyền cho thao tác này.');
export const unauthenticated = () => new Failure(401, 'SIGN_IN_REQUIRED', 'Vui lòng đăng nhập.');
export const conflict = (message: string) => new Failure(409, 'CONFLICT', message);
export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map(issue => String(issue.path[0] ?? 'dữ liệu')))];
    throw new Failure(400, 'INVALID_INPUT', 'Kiểm tra dữ liệu tại ' + fields.join(', ') + '.');
  }
  return result.data;
}

@Catch()
export class ApiErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) return;
    const requestId = res.locals.requestId as string;
    let failure: Failure;
    const pgCode = (error as { code?: string } | null)?.code;
    if (error instanceof Failure) failure = error;
    else if (pgCode === '23505') failure = conflict('Dữ liệu này đã tồn tại.');
    else if (pgCode === '23503') failure = conflict('Tài nguyên liên quan không còn khả dụng.');
    else if (error instanceof HttpException) {
      const status = error.getStatus();
      failure = new Failure(status, 'HTTP_ERROR', status === 404 ? 'Không tìm thấy đường dẫn.' : 'Không thể xử lý yêu cầu.');
    } else failure = new Failure(500, 'INTERNAL_ERROR', 'Hệ thống gặp lỗi. Vui lòng thử lại.');
    if (failure.status >= 500) console.error(JSON.stringify({ event: 'api.error', requestId, code: failure.code }));
    res.status(failure.status).json({ code: failure.code, message: failure.message, requestId });
  }
}
