import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SMS_HTTP, unknownSmsResult, type SmsDelivery, type SmsGatewayProvider, type SmsHttp, type SmsProviderResult } from '../sms-provider';
import { messageId, record, transportFailure } from '../sms-http';

@Injectable()
export class MelipayamakProvider implements SmsGatewayProvider {
  readonly id = 'melipayamak';
  readonly enabled: boolean;
  constructor(private readonly config: ConfigService, @Inject(SMS_HTTP) private readonly http: SmsHttp) {
    this.enabled = config.getOrThrow<boolean>('sms.melipayamak.enabled');
  }
  async send(delivery: SmsDelivery): Promise<SmsProviderResult> {
    try {
      const settings = this.config.getOrThrow<{ username: string; password: string; sender: string }>('sms.melipayamak');
      const response = await this.http.postForm('https://rest.payamak-panel.com/api/SendSMS/SendSMS', { username: settings.username, password: settings.password, from: settings.sender, to: delivery.phone, text: delivery.message, isflash: 'false' }, delivery.signal);
      if (typeof response.body === 'string' && /^\d{10,30}$/.test(response.body))
        return { status: 'ACCEPTED', failureKind: null, code: null, providerMessageId: response.body };
      const body = record(response.body);
      const value = body?.['Value'] ?? (typeof response.body === 'string' ? response.body : undefined);
      const id = messageId(value);
      if (response.status === 200 && body?.['RetStatus'] === 1 && id && id.length >= 10)
        return { status: 'ACCEPTED', failureKind: null, code: null, providerMessageId: id };
      // Small values are documented rejection codes, never receipts. Do not infer
      // success from RetStatus=1 alone (it may only describe successful API execution).
      const code = typeof value === 'string' && /^-?\d{1,3}$/.test(value) ? Number(value) : typeof value === 'number' && Number.isSafeInteger(value) ? value : null;
      if (response.status === 200 && Number.isInteger(body?.['RetStatus']) && code !== null) {
        if (code === 6) return { status: 'RETRYABLE_FAILURE', failureKind: 'API', code: 'MELIPAYAMAK_6', providerMessageId: null };
        if ([-110, -109, -108, 0, 2, 3, 4, 5, 7, 9, 10, 11, 12, 14, 15, 16, 17, 18, 35].includes(code))
          return { status: 'PERMANENT_FAILURE', failureKind: 'PERMANENT', code: `MELIPAYAMAK_${code}`, providerMessageId: null };
      }
      return unknownSmsResult();
    } catch (error) { return transportFailure(error, delivery.signal); }
  }
}
