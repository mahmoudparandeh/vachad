import { validateEnvironment } from './validation';
import { smsEnvironmentFactory } from '../../test/fixtures/sms.factory';

describe('SMS startup validation', () => {
  it('rejects enabling SMS without an independent content hash key', () => {
    expect(() => validateEnvironment(smsEnvironmentFactory({ SMS_ENABLED: 'true' }))).toThrow(/SMS_CONTENT_HASH_KEY/);
  });
});
