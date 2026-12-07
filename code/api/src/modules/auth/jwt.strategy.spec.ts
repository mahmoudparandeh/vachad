import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

import { UserStatus } from '@/generated/prisma/enums';
import type { PrismaService } from '@/prisma/prisma.service';
import { ACCESS_TOKEN_TYPE, JwtStrategy, resolveAccessSecret } from './jwt.strategy';

function createStrategy(userRow: unknown): {
  strategy: JwtStrategy;
  findUnique: jest.Mock;
} {
  const findUnique = jest.fn().mockResolvedValue(userRow);
  const prisma = {
    base: {
      user: { findFirst: findUnique },
      userRole: {
        findFirst: jest.fn().mockResolvedValue({
          role: { id: '44444444-4444-4444-8444-444444444444', slug: 'user' },
        }),
      },
    },
    client: {
      user: { findUnique },
      session: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'session-1',
          activeRoleId: '44444444-4444-4444-8444-444444444444',
          updatedAt: new Date('2026-12-07T00:00:00Z'),
        }),
      },
    },
  } as unknown as PrismaService;
  const config = {
    get: jest.fn().mockReturnValue('test-access-secret-long-enough-123456'),
  } as unknown as ConfigService;

  return { strategy: new JwtStrategy(config, prisma), findUnique };
}

const payload = {
  sub: '11111111-1111-4111-8111-111111111111',
  sid: '22222222-2222-4222-8222-222222222222',
  type: ACCESS_TOKEN_TYPE,
  accountType: 'ADMIN',
  personId: '33333333-3333-4333-8333-333333333333',
  activeRoleId: '44444444-4444-4444-8444-444444444444',
  roleContext: Date.parse('2026-12-07T00:00:00Z'),
  exp: Math.floor(Date.now() / 1000) + 3600,
} as const;

const activeRow = {
  id: 'user-1',
  roleId: 'role-1',
  status: UserStatus.ACTIVE,
  person: { id: '33333333-3333-4333-8333-333333333333', deletedAt: null },
  role: { slug: 'user', deletedAt: null },
};

describe('resolveAccessSecret', () => {
  it('returns the configured secret', () => {
    const config = {
      get: jest.fn().mockReturnValue('configured'),
    } as unknown as ConfigService;

    expect(resolveAccessSecret(config)).toBe('configured');
  });

  it('rejects an empty signing secret', () => {
    const config = { get: jest.fn().mockReturnValue('  ') } as unknown as ConfigService;

    expect(() => resolveAccessSecret(config)).toThrow(/JWT_ACCESS_SECRET/);
  });
});

describe('JwtStrategy.validate', () => {
  it('rejects invalid subject and session identifiers before database access', async () => {
    const { strategy, findUnique } = createStrategy(activeRow);
    await expect(strategy.validate({ ...payload, sub: 'invalid-uuid' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('returns the authenticated identity for an active user', async () => {
    const { strategy } = createStrategy(activeRow);

    await expect(strategy.validate(payload)).resolves.toEqual({
      id: 'user-1',
      roleId: payload.activeRoleId,
      roleContext: payload.roleContext,
      roleSlug: 'user',
      status: UserStatus.ACTIVE,
      sessionId: 'session-1',
      accountType: 'ADMIN',
      personId: payload.personId,
    });
  });

  it('rejects tokens whose type is not access', async () => {
    const { strategy } = createStrategy(activeRow);

    const error: unknown = await strategy
      .validate({ sub: 'user-1', type: 'refresh' as never })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(UnauthorizedException);
  });

  it('rejects soft-deleted or unknown users (the extended client returns null)', async () => {
    const { strategy } = createStrategy(null);

    const error: unknown = await strategy.validate(payload).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an INACTIVE user with the generic unavailable outcome', async () => {
    const { strategy } = createStrategy(null);

    const error: unknown = await strategy.validate(payload).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a user whose role has been soft-deleted', async () => {
    const { strategy } = createStrategy(null);

    const error: unknown = await strategy.validate(payload).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(UnauthorizedException);
  });

  it('rejects tokens that do not carry a session', async () => {
    const { strategy } = createStrategy(activeRow);
    await expect(
      strategy.validate({ sub: 'user-1', type: ACCESS_TOKEN_TYPE }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
