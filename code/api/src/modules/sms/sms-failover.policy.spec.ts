import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { smsConfiguration } from '@config/sms.configuration';
import { SmsFailoverPolicy } from './sms-failover.policy';
import { SmsProviderRegistry } from './sms-provider.registry';
import { KavenegarProvider } from './providers/kavenegar.provider';
import { MelipayamakProvider } from './providers/melipayamak.provider';
import { SMS_HTTP, SMS_PROVIDERS } from './sms-provider';
import { kavenegarResponseFactory, melipayamakResponseFactory, smsDeliveryFactory } from '../../../test/fixtures/sms.factory';

describe('SMS failover policy', () => {
  it('moves to the next enabled provider after a documented maintenance rejection', async () => {
    const settings = smsConfiguration({ SMS_KAVENEGAR_ENABLED: 'true', SMS_MELIPAYAMAK_ENABLED: 'true', SMS_FAILOVER_ENABLED: 'true' });
    settings.enabled = true;
    const postForm = jest.fn().mockResolvedValueOnce({ status: 409, body: kavenegarResponseFactory(409) }).mockResolvedValueOnce({ status: 200, body: melipayamakResponseFactory() });
    const module = await Test.createTestingModule({ providers: [SmsFailoverPolicy, SmsProviderRegistry, KavenegarProvider, MelipayamakProvider, { provide: ConfigService, useValue: new ConfigService({ sms: settings }) }, { provide: SMS_HTTP, useValue: { postForm } }, { provide: SMS_PROVIDERS, inject: [KavenegarProvider, MelipayamakProvider], useFactory: (first: KavenegarProvider, second: MelipayamakProvider) => [first, second] }] }).compile();
    const observer = { started: jest.fn().mockResolvedValue(undefined), finished: jest.fn().mockResolvedValue(undefined) };
    const delivery = smsDeliveryFactory();

    const result = await module.get(SmsFailoverPolicy).send(delivery.phone, delivery.message, Date.now() + 10000, observer);

    expect(result.status).toBe('SENT');
    expect(postForm).toHaveBeenCalledTimes(2);
    await module.close();
  });
});
