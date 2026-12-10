import { randomBytes, randomInt } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import { AuthService } from '@modules/auth/auth.service';
import { OtpPurpose } from '@/generated/prisma/enums';
import { testOtp } from './otp.helper';
import type { Server } from 'node:http';
import request from 'supertest';

import { PERMISSION_DEFINITIONS, ROLE_DEFINITIONS } from '@common/constants/rbac.constants';
import { UserStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';

/** Creates the seeded vocabulary (idempotent) for the disposable test DB. */
export async function ensureRbac(prisma: PrismaService): Promise<void> {
  for (const definition of PERMISSION_DEFINITIONS) {
    await prisma.base.permission.upsert({
      where: { slug: definition.slug },
      create: {
        slug: definition.slug,
        name: definition.name,
        description: definition.description,
      },
      update: { name: definition.name, description: definition.description, deletedAt: null },
    });
  }

  for (const definition of ROLE_DEFINITIONS) {
    const role = await prisma.base.role.upsert({
      where: { slug: definition.slug },
      create: {
        slug: definition.slug,
        name: definition.name,
        description: definition.description,
      },
      update: { name: definition.name, description: definition.description, deletedAt: null },
    });

    const permissions = await prisma.base.permission.findMany({
      where: { slug: { in: [...definition.permissionSlugs] } },
      select: { id: true },
    });

    for (const permission of permissions) {
      await prisma.base.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId: permission.id },
        },
        create: { roleId: role.id, permissionId: permission.id },
        update: { deletedAt: null },
      });
    }

    // Keep system roles identical to the definitions, like the seed does.
    await prisma.base.rolePermission.deleteMany({
      where: {
        roleId: role.id,
        permissionId: { notIn: permissions.map((permission) => permission.id) },
      },
    });
  }
}

/** Random 10-digit national code with a valid checksum. */
export function generateNationalCode(): string {
  const digits = Array.from({ length: 9 }, () => randomInt(0, 10));
  // Avoid the all-equal codes rejected by the validator.
  if (digits.every((digit) => digit === digits[0])) {
    digits[0] = 1;
  }

  const sum = digits.reduce((total, digit, index) => total + digit * (10 - index), 0);
  const remainder = sum % 11;
  const checkDigit = remainder < 2 ? remainder : 11 - remainder;
  return `${digits.join('')}${checkDigit}`;
}

/** Random `09xxxxxxxxx` mobile number. */
export function generatePhone(): string {
  return `09${String(randomInt(100_000_000, 999_999_999))}`;
}

export async function createCustomRole(
  prisma: PrismaService,
  permissionSlugs: string[],
): Promise<{ id: string; slug: string }> {
  const suffix = randomBytes(4).toString('hex');
  const role = await prisma.base.role.create({
    data: {
      name: `Test Role ${suffix}`,
      slug: `test-role-${suffix}`,
    },
    select: { id: true, slug: true },
  });

  const permissions = await prisma.base.permission.findMany({
    where: { slug: { in: permissionSlugs } },
    select: { id: true },
  });

  for (const permission of permissions) {
    await prisma.base.rolePermission.create({
      data: { roleId: role.id, permissionId: permission.id },
    });
  }

  return role;
}

interface CreateTestUserOptions {
  roleSlug: string;
  status?: UserStatus;
  deletedAt?: Date;
  nationalCode?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
}

export async function createTestUser(
  prisma: PrismaService,
  options: CreateTestUserOptions,
): Promise<{ id: string; nationalCode: string; phone: string; roleId: string }> {
  const role = await prisma.base.role.findUnique({
    where: { slug: options.roleSlug },
    select: { id: true },
  });

  if (!role) {
    throw new Error(`role ${options.roleSlug} is not seeded; call ensureRbac first`);
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const nationalCode = options.nationalCode ?? generateNationalCode();
      const phone = options.phone ?? generatePhone();
      const user = await prisma.base.user.create({
        data: {
          person: {
            create: {
              firstName: options.firstName ?? 'کاربر',
              lastName: options.lastName ?? 'آزمایشی',
              nationalCode,
              phone,
            },
          },
          roles: { create: { roleId: role.id } },
          status: options.status ?? UserStatus.ACTIVE,
          ...(options.deletedAt ? { deletedAt: options.deletedAt } : {}),
        },
        select: { id: true },
      });
      return { ...user, nationalCode, phone, roleId: role.id };
    } catch (error) {
      if (attempt === 4) {
        throw error;
      }
    }
  }

  throw new Error('unreachable');
}

export async function signAccessToken(app: INestApplication, userId: string): Promise<string> {
  const user = await app.get(PrismaService).base.user.findUniqueOrThrow({
    where: { id: userId },
    include: { person: true, roles: { where: { deletedAt: null, role: { deletedAt: null } } } },
  });
  const auth = app.get(AuthService);
  if (!user.person?.phone || !user.roles[0])
    throw new Error('Active test identity and assigned role required');
  // Fixtures use the real primary proof and mandatory selection flow.
  const { PasswordService } = await import('@modules/auth/password.service');
  const fixturePassword = 'Fixture-role-password-42';
  const usePassword =
    !user.password || (await app.get(PasswordService).verify(fixturePassword, user.password));
  if (!user.password)
    await app.get(PrismaService).base.user.update({
      where: { id: userId },
      data: { password: await app.get(PasswordService).hash(fixturePassword) },
    });
  if (!usePassword) await auth.requestOtp(user.person.nationalCode, OtpPurpose.LOGIN);
  const primary = usePassword
    ? await auth.loginPassword(user.person.nationalCode, fixturePassword)
    : await auth.verifyOtp(
        user.person.nationalCode,
        testOtp.codeFor(user.person.phone),
        OtpPurpose.LOGIN,
      );
  if (!primary || !('selectionToken' in primary))
    throw new Error('Mandatory fixture role selection missing');
  return (await auth.selectRole(primary.selectionToken, user.roles[0].roleId)).accessToken;
}

export function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

export async function completeAdminRole(
  app: INestApplication,
  data: unknown,
  selectedRoleId?: string,
) {
  const selection = data as {
    requiresRoleSelection: boolean;
    selectionToken: string;
    roles: Array<{ id: string }>;
  };
  if (selection.requiresRoleSelection !== true || !selection.selectionToken || !selection.roles[0])
    throw new Error('Expected restricted admin role-selection response');
  const response = await request(app.getHttpServer() as Server)
    .post('/api/v1/admin/auth/select-role')
    .send({
      selectionToken: selection.selectionToken,
      roleId: selectedRoleId ?? selection.roles[0].id,
    })
    .expect(200);
  return (response.body as { data: { accessToken: string; refreshToken: string } }).data;
}
