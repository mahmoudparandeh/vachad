import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SMS_HTTP, unknownSmsResult, type SmsDelivery, type SmsGatewayProvider, type SmsHttp, type SmsProviderResult } from '../sms-provider';
import { messageId, record, transportFailure } from '../sms-http';

@Injectable()
export class KavenegarProvider implements SmsGatewayProvider {
  readonly id = 'kavenegar';
  readonly enabled: boolean;
  constructor(private readonly config: ConfigService, @Inject(SMS_HTTP) private readonly http: SmsHttp) {
    this.enabled = config.getOrThrow<boolean>('sms.kavenegar.enabled');
  }
  async send(delivery: SmsDelivery): Promise<SmsProviderResult> {
    try {
      const settings = this.config.getOrThrow<{ apiKey: string; sender: string }>('sms.kavenegar');
      const response = await this.http.postForm(`https://api.kavenegar.com/v1/${settings.apiKey}/sms/send.json`, { receptor: delivery.phone, message: delivery.message, sender: settings.sender, hide: '1' }, delivery.signal);
      const body = record(response.body);
      const code = record(body?.['return'])?.['status'];
      const entries = body?.['entries'];
      if (code === 200 && response.status === 200 && Array.isArray(entries) && entries.length === 1) {
        const entry = record(entries[0]);
        const id = messageId(entry?.['messageid']);
        if (id && Number.isInteger(entry?.['status']) && (entry?.['receptor'] === undefined || entry['receptor'] === delivery.phone))
          return { status: 'ACCEPTED', failureKind: null, code: null, providerMessageId: id };
      }
      // An error with message entries is contradictory and may represent acceptance.
      if ((!Array.isArray(entries) || entries.length === 0) && Number.isInteger(code)) {
        if (code === 409) return { status: 'RETRYABLE_FAILURE', failureKind: 'API', code: 'KAVENEGAR_409', providerMessageId: null };
        if ([400, 401, 402, 403, 404, 405, 406, 407, 411, 412, 413, 414, 417, 418, 419, 422, 424, 426, 431, 432, 607].includes(code as number))
          return { status: 'PERMANENT_FAILURE', failureKind: 'PERMANENT', code: `KAVENEGAR_${code as number}`, providerMessageId: null };
      }
      return unknownSmsResult();
    } catch (error) { return transportFailure(error, delivery.signal); }
  }
}
