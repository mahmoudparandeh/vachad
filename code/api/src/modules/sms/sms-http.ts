import { Injectable } from '@nestjs/common';
import { unknownSmsResult, type SmsHttp, type SmsProviderResult } from './sms-provider';

export function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export function messageId(value: unknown): string | null {
  if (typeof value === 'number' && (!Number.isSafeInteger(value) || value < 1)) return null;
  return (typeof value === 'string' || typeof value === 'number') && /^[1-9]\d{0,29}$/.test(String(value)) ? String(value) : null;
}

/** Only connection establishment failures are proven to precede request acceptance. */
export function transportFailure(error: unknown, signal: AbortSignal): SmsProviderResult {
  const outer = record(error);
  const code = record(outer?.['cause'])?.['code'] ?? outer?.['code'];
  if (signal.aborted || outer?.['name'] === 'TimeoutError' || outer?.['name'] === 'AbortError') return unknownSmsResult('TIMEOUT');
  if (typeof code === 'string' && ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'UND_ERR_CONNECT_TIMEOUT'].includes(code))
    return { status: 'RETRYABLE_FAILURE', failureKind: 'NETWORK', code: 'CONNECTION_NOT_ESTABLISHED', providerMessageId: null };
  return unknownSmsResult('NETWORK');
}

@Injectable()
export class FetchSmsHttp implements SmsHttp {
  async postForm(url: string, fields: Record<string, string>, signal: AbortSignal) {
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields).toString(), signal, redirect: 'error' });
    // No retry in transport. Neither HTTP status alone nor an unparseable body proves rejection.
    const text = await response.text();
    let body: unknown = text;
    try { body = JSON.parse(text) as unknown; } catch { /* Provider may return a plain receipt or numeric rejection code. */ }
    return { status: response.status, body };
  }
}
