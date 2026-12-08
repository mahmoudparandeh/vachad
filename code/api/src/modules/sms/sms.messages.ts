export function smsResultMessage(status: string, code: string | null): string {
  const known: Record<string, string> = {
    USER_NOT_FOUND: 'حساب کاربر یا شخص مرتبط یافت نشد یا حذف شده است.',
    USER_INACTIVE: 'حساب گیرنده غیرفعال است.',
    INVALID_PHONE: 'شمارهٔ همراه معتبر برای گیرنده ثبت نشده است.',
    DUPLICATE_PHONE: 'شمارهٔ همراه تکراری این درخواست کنار گذاشته شد.',
    BATCH_DEADLINE: 'مهلت درخواست پیش از ارسال این پیامک تمام شد.',
    NO_PROVIDER: 'ارائه‌دهندهٔ پیامک فعال در دسترس نیست.',
  };
  if (status === 'UNKNOWN' || status === 'SENDING' || status === 'PENDING') return 'پذیرش پیامک قطعی نیست یا پردازش کامل نشده است؛ برای جلوگیری از پیامک تکراری، ارسال خودکار انجام نمی‌شود.';
  if (code && known[code]) return known[code];
  if (status === 'SENT') return 'پیامک توسط درگاه پذیرفته شد؛ تحویل به گوشی تأیید نشده است.';
  return 'درگاه درخواست پیامک را نپذیرفت.';
}
