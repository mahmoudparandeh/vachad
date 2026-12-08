export const SMS_PROVIDERS = Symbol('SMS_PROVIDERS');
export const SMS_HTTP = Symbol('SMS_HTTP');

export type SmsFailureKind = 'API' | 'NETWORK' | 'TIMEOUT' | 'PERMANENT' | 'AMBIGUOUS';
export type SmsAttemptState = 'ACCEPTED' | 'RETRYABLE_FAILURE' | 'PERMANENT_FAILURE' | 'UNKNOWN';

export interface SmsProviderResult {
  status: SmsAttemptState;
  failureKind: SmsFailureKind | null;
  code: string | null;
  providerMessageId: string | null;
}

export interface SmsDelivery {
  phone: string;
  message: string;
  signal: AbortSignal;
}

/** Providers must never log input, raw responses, URLs, or transport exceptions. */
export interface SmsGatewayProvider {
  readonly id: string;
  readonly enabled: boolean;
  send(delivery: SmsDelivery): Promise<SmsProviderResult>;
}

export interface SmsHttp {
  postForm(url: string, fields: Record<string, string>, signal: AbortSignal): Promise<{ status: number; body: unknown }>;
}

export function unknownSmsResult(kind: SmsFailureKind = 'AMBIGUOUS'): SmsProviderResult {
  return { status: 'UNKNOWN', failureKind: kind, code: kind === 'TIMEOUT' ? 'TIMEOUT' : 'ACCEPTANCE_UNKNOWN', providerMessageId: null };
}
