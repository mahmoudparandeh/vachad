import { randomInt } from 'node:crypto';
import { Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OtpConfig } from '@config/configuration';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import {
  SMS_PROVIDER,
  type OtpDelivery,
  type OtpProvider,
  type SmsProvider,
} from './otp-provider.interface';

@Injectable()
export class MockOtpProvider implements OtpProvider {
  constructor(config: ConfigService) {
    if (
      config.get<string>('app.nodeEnv') !== 'development' ||
      config.get<string>('otp.provider') !== 'mock'
    ) {
      throw new Error('MockOtpProvider is restricted to development with OTP_PROVIDER=mock');
    }
  }
  generate() {
    return '123456';
  }
  async send(_delivery: OtpDelivery): Promise<void> {
    /* Explicit development adapter; never logs OTP. */
  }
}

@Injectable()
export class SmsOtpProvider implements OtpProvider {
  constructor(
    private readonly config: ConfigService,
    @Inject(SMS_PROVIDER) private readonly sms: SmsProvider,
  ) {}
  generate() {
    return String(randomInt(0, 10 ** this.config.getOrThrow<number>('otp.length'))).padStart(
      this.config.getOrThrow<number>('otp.length'),
      '0',
    );
  }
  send(delivery: OtpDelivery) {
    return this.sms.send(delivery);
  }
}

/** Contract for a configured HTTPS SMS gateway: POST {phone,code,purpose,sender}, {accepted:true}. */
@Injectable()
export class HttpSmsProvider implements SmsProvider {
  constructor(private readonly config: ConfigService) {}
  async send(delivery: OtpDelivery): Promise<void> {
    const otp = this.config.getOrThrow<OtpConfig>('otp');
    if (!otp.smsProviderUrl || !otp.smsApiKey || !otp.smsSender) throw this.unavailable();
    try {
      const response = await fetch(otp.smsProviderUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${otp.smsApiKey}` },
        body: JSON.stringify({ ...delivery, sender: otp.smsSender }),
        signal: AbortSignal.timeout(5000),
        redirect: 'error',
      });
      const result: unknown = response.ok ? await response.json() : null;
      if (
        !result ||
        typeof result !== 'object' ||
        !('accepted' in result) ||
        result.accepted !== true
      )
        throw this.unavailable();
    } catch {
      throw this.unavailable();
    }
  }
  private unavailable() {
    return new ServiceUnavailableException({
      code: ERROR_CODES.SERVICE_UNAVAILABLE,
      message: MESSAGES.SMS_UNAVAILABLE,
    });
  }
}
