import { execFileSync } from 'node:child_process';
import type { INestApplication } from '@nestjs/common';

import { SUPER_ADMIN_ROLE_SLUG, USER_ROLE_SLUG } from '@common/constants/rbac.constants';
import { UserStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import {
  expectedReferenceSeedInputs,
  expectedReferenceSeedNames,
} from './fixtures/reference-seed.factory';
import { expectedCompanySeed } from './fixtures/company-seed.factory';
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
    const created = await prisma.base.user.findFirstOrThrow({
      where: { person: { nationalCode: environment.ADMIN_NATIONAL_CODE } },
    });
    await prisma.base.user.update({
      where: { id: created.id },
      data: { status: UserStatus.INACTIVE },
    });
    const before = await prisma.base.user.findUniqueOrThrow({ where: { id: created.id } });

    runSeed({ ...environment, ADMIN_PASSWORD: 'Changed-environment-password-42' });

    expect(await prisma.base.user.findUniqueOrThrow({ where: { id: created.id } })).toEqual(before);
    expect(
      await prisma.base.user.count({
        where: { person: { nationalCode: environment.ADMIN_NATIONAL_CODE } },
      }),
    ).toBe(1);
  });

  it('refuses to promote an existing regular user', async () => {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    const environment = seedEnvironmentFactory({
      ADMIN_NATIONAL_CODE: user.nationalCode,
      ADMIN_PHONE: user.phone,
    });
    expect(() => runSeed(environment)).toThrow();
    expect(
      (await prisma.base.userRole.findMany({ where: { userId: user.id, deletedAt: null } })).map(
        (link) => link.roleId,
      ),
    ).toEqual([user.roleId]);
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
    expect(
      (
        await prisma.base.user.findUniqueOrThrow({
          where: { id: user.id },
          include: { person: true },
        })
      ).person?.phone,
    ).toBe(user.phone);
  });

  it.each(['city', 'field', 'unit', 'position'] as const)(
    'seeds every supplied %s name as an active root using the existing whitespace policy',
    async (model) => {
      runSeed(seedEnvironmentFactory({ ADMIN_PASSWORD: '' }));
      const names = expectedReferenceSeedNames(model);
      const rows = await (prisma.base[model] as PrismaService['base']['city']).findMany({
        where: { parentId: null, name: { in: names } },
      });

      expect(rows.map((row) => row.name).sort()).toEqual(names);
      expect(
        rows.map(({ parentId, status, deletedAt }) => ({ parentId, status, deletedAt })),
      ).toEqual(names.map(() => ({ parentId: null, status: true, deletedAt: null })));
      expect(expectedReferenceSeedInputs[model]).toHaveLength(
        { city: 25, field: 18, unit: 25, position: 3 }[model],
      );
    },
  );

  it('seeds all 43 exact company names through the standard entrypoint', async () => {
    runSeed(seedEnvironmentFactory({ ADMIN_PASSWORD: '' }));
    const names = expectedCompanySeed.map(([, name]) => name).sort();
    const companies = await prisma.base.company.findMany({ where: { name: { in: names } } });
    expect(companies.map((company) => company.name).sort()).toEqual(names);
    expect(companies.filter((company) => company.type === 'TYPE_1')).toHaveLength(13);
    expect(companies.filter((company) => company.type === 'TYPE_2')).toHaveLength(30);
  });
});
