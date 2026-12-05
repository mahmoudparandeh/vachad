import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException } from '@nestjs/common';
import { OtpPurpose } from '@/generated/prisma/enums';
import { HttpSmsProvider, MockOtpProvider, SmsOtpProvider } from './otp.providers';

function config(nodeEnv = 'development', provider = 'mock') {
  return new ConfigService({
    app: { nodeEnv },
    otp: { provider, length: 6, smsProviderUrl: '', smsApiKey: '', smsSender: '' },
  });
}

describe('OTP provider restrictions', () => {
  it('uses the fixed code only with the explicit development adapter', () => {
    expect(new MockOtpProvider(config()).generate()).toBe('123456');
  });
  it.each(['test', 'production'])('rejects the mock provider in %s', (environment) => {
    expect(() => new MockOtpProvider(config(environment))).toThrow(/restricted/);
  });
  it('rejects mock when the selected provider is sms', () => {
    expect(() => new MockOtpProvider(config('development', 'sms'))).toThrow(/restricted/);
  });
  it('fails clearly when real SMS delivery is not configured', async () => {
    await expect(
      new HttpSmsProvider(config('production', 'sms')).send({
        phone: '09121234567',
        code: '654321',
        purpose: OtpPurpose.LOGIN,
      }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
  it('generates random numeric codes for the real adapter', () => {
    const sms = { send: jest.fn() };
    const provider = new SmsOtpProvider(config('production', 'sms'), sms);
    expect(provider.generate()).toMatch(/^\d{6}$/);
  });
});
