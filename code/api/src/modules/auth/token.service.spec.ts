import { randomUUID } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import type { PrismaService } from '@/prisma/prisma.service';
import { TokenService } from './token.service';
import type { ChallengeService } from './challenge.service';

function tokenPayload(overrides: Record<string, unknown> = {}) {
  return {
    sub: randomUUID(),
    sid: randomUUID(),
    jti: randomUUID(),
    personId: randomUUID(),
    accountType: 'ADMIN',
    type: 'refresh',
    exp: Math.floor(Date.now() / 1000) + 900,
    ...overrides,
  };
}
function harness(payload: unknown) {
  const transaction = jest.fn();
  const config = {
    getOrThrow: jest
      .fn()
      .mockReturnValue({ refreshSecret: 'fixture-secret', refreshExpiresIn: '7d' }),
  };
  const jwt = { verifyAsync: jest.fn().mockResolvedValue(payload) };
  return {
    transaction,
    service: new TokenService(
      config as unknown as ConfigService,
      jwt as unknown as JwtService,
      { base: { $transaction: transaction } } as unknown as PrismaService,
      {} as ChallengeService,
    ),
  };
}
describe('refresh claim validation', () => {
  it.each(['sub', 'sid', 'jti', 'personId'])(
    'rejects a non-string %s before any database work',
    async (field) => {
      const { transaction, service } = harness(tokenPayload({ [field]: [randomUUID()] }));
      await expect(service.refresh('signed-fixture')).rejects.toBeInstanceOf(UnauthorizedException);
      expect(transaction).not.toHaveBeenCalled();
    },
  );
  it('rejects a website refresh at the admin entry point', async () => {
    const { transaction, service } = harness(tokenPayload({ accountType: 'WEBSITE' }));
    await expect(service.refresh('signed-fixture', 'ADMIN')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(transaction).not.toHaveBeenCalled();
  });
});
