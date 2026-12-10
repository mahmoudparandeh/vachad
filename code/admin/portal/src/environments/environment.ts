import type { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: true,
  // پیش از ساخت انتشار، مبدأ واقعی بک‌اند را بدون مسیر /api/v1 وارد کنید.
  apiBaseUrl: '',
};
