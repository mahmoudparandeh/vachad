import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { smsConfiguration } from '@config/sms.configuration';
import { kavenegarResponseFactory, melipayamakResponseFactory, smsDeliveryFactory } from '../../../../test/fixtures/sms.factory';
import { KavenegarProvider } from './kavenegar.provider';
import { MelipayamakProvider } from './melipayamak.provider';
import { SMS_HTTP } from '../sms-provider';

describe('Official SMS adapters', () => {
  it('preserves the full Melipayamak receipt without converting it to a JavaScript number', async () => {
    const postForm = jest.fn().mockResolvedValue({ status: 200, body: melipayamakResponseFactory() });
    const module = await Test.createTestingModule({ providers: [MelipayamakProvider, { provide: ConfigService, useValue: new ConfigService({ sms: smsConfiguration({}) }) }, { provide: SMS_HTTP, useValue: { postForm } }] }).compile();

    const result = await module.get(MelipayamakProvider).send({ ...smsDeliveryFactory(), signal: new AbortController().signal });

    expect(result.status).toBe('ACCEPTED');
    expect(result.providerMessageId).toBe('123456789012345678');
    expect(postForm).toHaveBeenCalledWith('https://rest.payamak-panel.com/api/SendSMS/SendSMS', expect.objectContaining({ to: '09123456789', isflash: 'false' }), expect.any(AbortSignal));
    await module.close();
  });
  it('accepts a Kavenegar queued message only when the provider returns its message id', async () => {
    const postForm = jest.fn().mockResolvedValue({ status: 200, body: kavenegarResponseFactory() });
    const module = await Test.createTestingModule({
      providers: [KavenegarProvider, { provide: ConfigService, useValue: new ConfigService({ sms: smsConfiguration({}) }) }, { provide: SMS_HTTP, useValue: { postForm } }],
    }).compile();
    const delivery = smsDeliveryFactory();

    const result = await module.get(KavenegarProvider).send({ ...delivery, signal: new AbortController().signal });

    expect(result).toEqual({ status: 'ACCEPTED', failureKind: null, code: null, providerMessageId: '8792343' });
    expect(postForm).toHaveBeenCalledWith(expect.stringContaining('/sms/send.json'), expect.objectContaining({ receptor: '09123456789', hide: '1' }), expect.any(AbortSignal));
    await module.close();
  });
});
