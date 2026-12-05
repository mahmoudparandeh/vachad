import { ConfigService } from '@nestjs/config';
import { PasswordService } from './password.service';

function service() {
  return new PasswordService(
    new ConfigService({ jwt: { passwordHashRounds: 4, passwordMinLength: 10 } }),
  );
}

describe('PasswordService', () => {
  it('rejects passwords beyond 72 UTF-8 bytes instead of silently truncating', async () => {
    await expect(service().hash('آ'.repeat(37))).rejects.toThrow();
  });
  it('honours the configured minimum', async () => {
    await expect(service().hash('123456789')).rejects.toThrow();
  });
  it('hashes and verifies valid passwords without storing plaintext', async () => {
    const password = 'Valid-test-password';
    const hashed = await service().hash(password);
    expect(hashed).not.toContain(password);
    await expect(service().verify(password, hashed)).resolves.toBe(true);
    await expect(service().verify('Wrong-password', hashed)).resolves.toBe(false);
  });
});
