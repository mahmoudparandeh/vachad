import { inject, Service } from '@angular/core';
import { Gateway } from '../api/gateway';
import type {
  SendSmsDto,
  SmsSendResultDto,
  SmsLogResponseDto,
  GetApiV1AdminSmsLogsData,
} from '../api/generated';
export type SmsRequest = SendSmsDto;
export type SmsResult = SmsSendResultDto;
export type SmsLog = SmsLogResponseDto;
export type SmsLogQuery = GetApiV1AdminSmsLogsData['query'];
@Service()
export class SmsApi {
  private readonly gateway = inject(Gateway);
  async send(body: SmsRequest, key: string) {
    const response = await this.gateway.call('postApiV1AdminSmsSend', {
      body,
      headers: { 'Idempotency-Key': key },
    });
    return response.data;
  }
  async logs(query: SmsLogQuery) {
    const response = await this.gateway.call('getApiV1AdminSmsLogs', { query });
    return response.data;
  }
}
