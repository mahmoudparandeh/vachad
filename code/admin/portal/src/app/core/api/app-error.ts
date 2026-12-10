import type { ApiErrorDetailDto } from './generated';
import { isRecord } from './schema-tools';

export class AppError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
    readonly fields: readonly ApiErrorDetailDto[] = [],
  ) {
    super(message);
  }
}

export function appError(error: unknown, status = 0): AppError {
  if (error instanceof AppError) return error;
  const body = isRecord(error) ? error : {};
  const code = typeof body['code'] === 'string' ? body['code'] : 'UNEXPECTED_ERROR';
  const messages: Record<number, string> = {
    0: 'ارتباط با سرویس برقرار نشد. اتصال خود را بررسی و دوباره تلاش کنید.',
    400: 'اطلاعات واردشده معتبر نیست. فیلدهای فرم را بررسی کنید.',
    401: 'اطلاعات ورود یا اعتبار نشست پذیرفته نشد. دوباره وارد شوید.',
    403: 'نقش فعال شما اجازهٔ انجام این عملیات را ندارد.',
    404: 'رکورد پیدا نشد یا حذف شده است.',
    409: 'این تغییر با اطلاعات موجود تداخل دارد. وابستگی‌ها یا مقادیر تکراری را بررسی کنید.',
    413: 'حجم فایل بیش از حد مجاز سرویس است.',
    429: 'درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.',
    500: 'سرویس با خطا روبه‌رو شد. کمی بعد دوباره تلاش کنید.',
    503: 'سرویس موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.',
  };
  const fields: ApiErrorDetailDto[] = [];
  if (Array.isArray(body['errors']))
    for (const detail of body['errors'])
      if (isRecord(detail) && typeof detail['field'] === 'string')
        fields.push({ field: detail['field'], message: 'این مقدار از سوی سرویس پذیرفته نشد.' });
  return new AppError(
    code,
    status,
    messages[status] ?? 'عملیات انجام نشد. دوباره تلاش کنید.',
    fields,
  );
}
