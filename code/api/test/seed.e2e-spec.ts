import { execFileSync } from 'node:child_process';
import type { INestApplication } from '@nestjs/common';

import { SUPER_ADMIN_ROLE_SLUG, USER_ROLE_SLUG } from '@common/constants/rbac.constants';
import { UserStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import {
  createTestUser,
  ensureRbac,
  generateNationalCode,
  generatePhone,
} from './fixtures/auth.helper';

function seedEnvironmentFactory(overrides: Record<string, string> = {}) {
  return {
    ...process.env,
    ADMIN_FIRST_NAME: 'مدیر',
    ADMIN_LAST_NAME: 'آزمایشی',
    ADMIN_NATIONAL_CODE: generateNationalCode(),
    ADMIN_PHONE: generatePhone(),
    ADMIN_PASSWORD: 'Seed-test-password-42',
    ...overrides,
  };
}

function runSeed(environment: NodeJS.ProcessEnv) {
  execFileSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'prisma/seed.ts'], {
    env: environment,
    stdio: 'pipe',
    timeout: 20000,
  });
}

describe('Seed identity and credential safeguards (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);
  });
  afterAll(async () => {
    await app.close();
  });

  it('runs twice without duplicating an administrator or overwriting credentials or inactive state', async () => {
    const environment = seedEnvironmentFactory();
    runSeed(environment);
    const created = await prisma.base.user.findUniqueOrThrow({
      where: { nationalCode: environment.ADMIN_NATIONAL_CODE },
    });
    await prisma.base.user.update({
      where: { id: created.id },
      data: { status: UserStatus.INACTIVE },
    });
    const before = await prisma.base.user.findUniqueOrThrow({ where: { id: created.id } });

    runSeed({ ...environment, ADMIN_PASSWORD: 'Changed-environment-password-42' });

    expect(await prisma.base.user.findUniqueOrThrow({ where: { id: created.id } })).toEqual(before);
    expect(
      await prisma.base.user.count({ where: { nationalCode: environment.ADMIN_NATIONAL_CODE } }),
    ).toBe(1);
  });

  it('refuses to promote an existing regular user', async () => {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    const environment = seedEnvironmentFactory({
      ADMIN_NATIONAL_CODE: user.nationalCode,
      ADMIN_PHONE: user.phone,
    });
    expect(() => runSeed(environment)).toThrow();
    expect((await prisma.base.user.findUniqueOrThrow({ where: { id: user.id } })).roleId).toBe(
      user.roleId,
    );
  });

  it('refuses to restore a soft-deleted administrator', async () => {
    const user = await createTestUser(prisma, {
      roleSlug: SUPER_ADMIN_ROLE_SLUG,
      deletedAt: new Date(),
    });
    const environment = seedEnvironmentFactory({
      ADMIN_NATIONAL_CODE: user.nationalCode,
      ADMIN_PHONE: user.phone,
    });
    expect(() => runSeed(environment)).toThrow();
    expect(
      (await prisma.base.user.findUniqueOrThrow({ where: { id: user.id } })).deletedAt,
    ).not.toBeNull();
  });

  it('refuses to claim a reserved national code with a different phone', async () => {
    const user = await createTestUser(prisma, { roleSlug: SUPER_ADMIN_ROLE_SLUG });
    const environment = seedEnvironmentFactory({ ADMIN_NATIONAL_CODE: user.nationalCode });
    expect(() => runSeed(environment)).toThrow();
    expect((await prisma.base.user.findUniqueOrThrow({ where: { id: user.id } })).phone).toBe(
      user.phone,
    );
  });
});
