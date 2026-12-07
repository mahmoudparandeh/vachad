import type { ResetStep, Step } from './auth-flow.model';

export const FEATURES = [
  'ورود با رمز عبور یا کد یک‌بار مصرف',
  'بازیابی رمز عبور با تایید شماره موبایل',
  'احراز هویت بر پایه کد ملی',
];

export const TITLES: Record<Step, string> = {
  identify: 'ورود به حساب کاربری',
  password: 'رمز عبور',
  'otp-request': 'ورود با کد یک‌بار مصرف',
  'otp-code': 'کد تایید',
};

export const SUBTITLES: Record<Step, string> = {
  identify: 'برای ادامه، کد ملی خود را وارد کنید.',
  password: 'رمز عبور حساب خود را وارد کنید.',
  'otp-request': 'کد تایید به شماره موبایل ثبت‌شده برای این کد ملی ارسال می‌شود.',
  'otp-code': 'کد ارسال‌شده به موبایل خود را وارد کنید.',
};

export const RESET_TITLES: Record<ResetStep, string> = {
  request: 'بازیابی رمز عبور',
  reset: 'تعیین رمز عبور جدید',
};

export const RESET_SUBTITLES: Record<ResetStep, string> = {
  request: 'کد ملی خود را وارد کنید تا کد تایید به موبایل شما ارسال شود.',
  reset: 'کد تایید را وارد کنید و رمز عبور جدید خود را تعیین کنید.',
};

export const RESET_STEP_NUMBER: Record<ResetStep, number> = { request: 1, reset: 2 };
