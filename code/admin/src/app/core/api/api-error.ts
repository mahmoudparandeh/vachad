import { HttpErrorResponse } from '@angular/common/http';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly fields: Readonly<Record<string, string>> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function mapApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!(error instanceof HttpErrorResponse)) {
    return new ApiError('خطای پیش‌بینی‌نشده رخ داد. دوباره تلاش کنید.', 0, 'UNEXPECTED');
  }
  const payload: unknown = error.error;
  const code = record(payload) && typeof payload['code'] === 'string' ? payload['code'] : 'HTTP_ERROR';
  const statusMessages: Readonly<Record<number, string>> = {
    0: 'ارتباط با سرور برقرار نشد. اتصال شبکه را بررسی و دوباره تلاش کنید.',
    400: 'اطلاعات واردشده معتبر نیست. فیلدهای فرم را بررسی کنید.',
    401: 'نشست یا اطلاعات ورود معتبر نیست. دوباره وارد شوید.',
    403: 'نقش فعال شما اجازه انجام این عملیات را ندارد.',
    404: 'اطلاعات درخواستی پیدا نشد یا دیگر در دسترس نیست.',
    409: 'این اطلاعات با رکورد دیگری یا وضعیت فعلی تعارض دارد.',
    413: 'حجم فایل بیشتر از حد مجاز است.',
    422: 'اطلاعات واردشده معتبر نیست. فیلدهای فرم را بررسی کنید.',
    429: 'تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.',
  };
  const codeMessages: Readonly<Record<string, string>> = {
    NO_USABLE_ROLES: 'هیچ نقش قابل استفاده‌ای برای حساب شما وجود ندارد. با مدیر سامانه تماس بگیرید.',
    ROLE_SELECTION_REQUIRED: 'برای ادامه، نقش فعال خود را انتخاب کنید.',
    ROLE_NOT_ASSIGNED: 'این نقش دیگر در دسترس نیست؛ نقش دیگری انتخاب کنید.',
    LAST_ACTIVE_SUPER_ADMIN: 'غیرفعال‌کردن آخرین نقش مدیر ارشد فعال مجاز نیست.',
    INVALID_CREDENTIALS: 'کد ملی یا رمز عبور صحیح نیست.',
    INVALID_OTP: 'کد تأیید معتبر نیست یا منقضی شده است.',
    INVALID_CHALLENGE: 'مهلت این مرحله به پایان رسیده است. از ابتدا تلاش کنید.',
  };
  const message = codeMessages[code] ?? statusMessages[error.status] ?? 'سرور در دسترس نیست. کمی بعد دوباره تلاش کنید.';
  const fields: Record<string, string> = {};
  if (record(payload) && Array.isArray(payload['errors'])) {
    for (const detail of payload['errors']) {
      if (record(detail) && typeof detail['field'] === 'string') {
        fields[detail['field']] = 'مقدار این فیلد معتبر نیست؛ قالب و محدودیت آن را بررسی کنید.';
      }
    }
  }
  return new ApiError(message, error.status, code, fields);
}
