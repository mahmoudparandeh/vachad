import { randomUUID } from 'node:crypto';
import type { PrismaService } from '@/prisma/prisma.service';
import { AuthChallengePurpose, OtpPurpose } from '@/generated/prisma/enums';
import { generateNationalCode, generatePhone } from './auth.helper';

/** Isolated complete graph, independent of managed seed roles and permissions. */
export async function createDomainGraph(prisma: PrismaService) {
  const suffix = randomUUID();
  const role = await prisma.base.role.create({
    data: { name: `Role ${suffix}`, slug: `role-${suffix}` },
  });
  const permission = await prisma.base.permission.create({
    data: { name: `Permission ${suffix}`, slug: `permission-${suffix}` },
  });
  const user = await prisma.base.user.create({
    data: {
      firstName: 'کاربر',
      lastName: 'آزمایشی',
      nationalCode: generateNationalCode(),
      phone: generatePhone(),
      roleId: role.id,
    },
  });
  const rolePermission = await prisma.base.rolePermission.create({
    data: { roleId: role.id, permissionId: permission.id },
  });
  const session = await prisma.base.session.create({ data: { userId: user.id } });
  const refreshToken = await prisma.base.refreshToken.create({
    data: {
      userId: user.id,
      sessionId: session.id,
      familyId: randomUUID(),
      tokenHash: randomUUID(),
      expiresAt: new Date(Date.now() + 600000),
    },
  });
  const otpVerification = await prisma.base.otpVerification.create({
    data: {
      userId: user.id,
      phone: user.phone,
      purpose: OtpPurpose.LOGIN,
      codeHash: randomUUID(),
      expiresAt: new Date(Date.now() + 600000),
    },
  });
  const authChallenge = await prisma.base.authChallenge.create({
    data: {
      userId: user.id,
      purpose: AuthChallengePurpose.FORGOT_PASSWORD,
      tokenHash: randomUUID(),
      expiresAt: new Date(Date.now() + 600000),
    },
  });
  const file = await prisma.base.file.create({
    data: {
      ownerId: user.id,
      filename: `${suffix}.png`,
      originalName: 'avatar.png',
      mimeType: 'image/png',
      extension: 'png',
      storagePath: `private/${suffix}.png`,
      size: 64n,
    },
  });
  return {
    role,
    permission,
    user,
    rolePermission,
    session,
    refreshToken,
    otpVerification,
    authChallenge,
    file,
  };
}
