import type { PrismaService } from '@/prisma/prisma.service';
import type { PersonInput } from '@modules/persons/person.service';
import { generateNationalCode, generatePhone } from './auth.helper';
export function personInput(overrides: Partial<PersonInput> = {}): PersonInput {
  return {
    firstName: 'Identity',
    lastName: 'Fixture',
    nationalCode: generateNationalCode(),
    phone: generatePhone(),
    ...overrides,
  };
}
export async function identityCompany(prisma: PrismaService) {
  return prisma.base.company.create({
    data: { name: `Identity ${generateNationalCode()}`, type: 'TYPE_1' },
  });
}
export const ADMIN_PASSWORD = 'Independent-admin-password-42';
export const WEBSITE_PASSWORD = 'Independent-website-password-42';
