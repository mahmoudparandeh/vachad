import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';
import type { AppEnvironment } from '../../../environments/environment.model';
import { AppError } from './app-error';

export const API_ENVIRONMENT = new InjectionToken<AppEnvironment>('API_ENVIRONMENT', {
  providedIn: 'root',
  factory: () => environment,
});

export function apiBaseUrl(config: AppEnvironment): string {
  try {
    const url = new URL(config.apiBaseUrl);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.pathname !== '/' || url.search || url.hash || url.username || url.password
    ) throw new Error('INVALID_API_ORIGIN');
    return url.origin;
  } catch {
    throw new AppError('API_CONFIGURATION_ERROR', 0, 'نشانی سرویس تنظیم نشده یا معتبر نیست؛ با پشتیبان سامانه تماس بگیرید.');
  }
}
