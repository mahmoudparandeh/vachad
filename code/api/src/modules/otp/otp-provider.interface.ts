import type { OtpPurpose } from '@/generated/prisma/enums';

export const OTP_PROVIDER = Symbol('OTP_PROVIDER');
export const SMS_PROVIDER = Symbol('SMS_PROVIDER');
export interface OtpDelivery {
  phone: string;
  code: string;
  purpose: OtpPurpose;
}
export interface OtpProvider {
  generate(): string;
  send(delivery: OtpDelivery): Promise<void>;
}
export interface SmsProvider {
  send(delivery: OtpDelivery): Promise<void>;
}
