import { ErrorHandler, Service, signal } from '@angular/core';
import { AppError } from '../api/app-error';

@Service()
export class Diagnostics implements ErrorHandler {
  readonly latest = signal<{ code: string; at: string } | null>(null);
  handleError(error: unknown): void {
    const code = error instanceof AppError ? error.code : 'CLIENT_ERROR';
    this.latest.set({ code, at: new Date().toISOString() });
    // توکن، بدنهٔ پاسخ، هویت، رمز و مقدار خام فرم گزارش نمی‌شوند.
    console.error('[Vachad]', code);
  }
}
