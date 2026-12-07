import type { INestApplication } from '@nestjs/common';
import { PasswordService } from '@modules/auth/password.service';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestUser, createCustomRole } from './auth.helper';
import { randomUUID } from 'node:crypto';

export function roleWrite(overrides: { status?: boolean } = {}) {
  const suffix = randomUUID();
  return { name: `Status role ${suffix}`, slug: `status-${suffix}`, ...overrides };
}

export const ROLE_TEST_PASSWORD = 'Role-selection-test-42';
export async function multiRoleAccount(app: INestApplication, grants: string[][] = [[], []]) {
  const prisma = app.get(PrismaService);
  const roles = await Promise.all(
    grants.map((permissions) => createCustomRole(prisma, permissions)),
  );
  const user = await createTestUser(prisma, { roleSlug: roles[0]!.slug });
  await prisma.base.user.update({
    where: { id: user.id },
    data: { password: await app.get(PasswordService).hash(ROLE_TEST_PASSWORD) },
  });
  for (const role of roles.slice(1))
    await prisma.base.userRole.create({ data: { userId: user.id, roleId: role.id } });
  return {
    user,
    roles,
    credentials: { nationalCode: user.nationalCode, password: ROLE_TEST_PASSWORD },
  };
}
