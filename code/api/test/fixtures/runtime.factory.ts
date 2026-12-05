import { randomUUID } from 'node:crypto';
import { generateNationalCode, generatePhone } from './auth.helper';
import { createTestUser } from './auth.helper';
import { PNG_BUFFER } from './file.helper';
import type { PrismaService } from '@/prisma/prisma.service';
import type { PasswordService } from '@modules/auth/password.service';

export const RUNTIME_PASSWORD = 'Runtime-fixture-password-42';
export const RUNTIME_NEW_PASSWORD = 'Runtime-fixture-new-password-42';

export async function runtimeAccount(
  prisma: PrismaService,
  passwords: PasswordService,
  roleSlug: string,
) {
  const user = await createTestUser(prisma, { roleSlug });
  await prisma.base.user.update({
    where: { id: user.id },
    data: { password: await passwords.hash(RUNTIME_PASSWORD) },
  });
  return user;
}

export function runtimeUserInput(roleId: string) {
  return {
    firstName: 'Runtime',
    lastName: `Fixture ${randomUUID()}`,
    nationalCode: generateNationalCode(),
    phone: generatePhone(),
    roleId,
  };
}

export function runtimeRoleInput() {
  const slug = `runtime-${randomUUID()}`;
  return { name: slug, slug, description: 'Isolated runtime verification fixture' };
}

export function runtimeUpload(visibility: 'PUBLIC' | 'PRIVATE', valid = true) {
  const form = new FormData();
  form.set('visibility', visibility);
  form.set(
    'file',
    new Blob([valid ? new Uint8Array(PNG_BUFFER) : 'invalid image'], { type: 'image/png' }),
    'runtime-fixture.png',
  );
  return form;
}
