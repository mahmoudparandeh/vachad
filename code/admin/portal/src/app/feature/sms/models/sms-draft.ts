import type { SmsLogQuery, SmsRequest } from '../../../core/sms/sms-api';

export interface SmsDraft {
  users: string;
  message: string;
  accountType: NonNullable<SmsRequest['accountType']>;
  category: SmsRequest['category'];
}
export interface SmsLogFilters {
  category: NonNullable<NonNullable<SmsLogQuery>['category']> | null;
  status: NonNullable<NonNullable<SmsLogQuery>['status']> | null;
}
