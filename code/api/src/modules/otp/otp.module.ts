import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OTP_PROVIDER, SMS_PROVIDER } from './otp-provider.interface';
import { HttpSmsProvider, MockOtpProvider, SmsOtpProvider } from './otp.providers';
import { OtpService } from './otp.service';

@Module({
  providers: [
    OtpService,
    HttpSmsProvider,
    SmsOtpProvider,
    { provide: SMS_PROVIDER, useExisting: HttpSmsProvider },
    {
      provide: OTP_PROVIDER,
      inject: [ConfigService, SmsOtpProvider],
      useFactory: (config: ConfigService, sms: SmsOtpProvider) =>
        config.get<string>('otp.provider') === 'mock' ? new MockOtpProvider(config) : sms,
    },
  ],
  exports: [OtpService],
})
export class OtpModule {}
