import { randomUUID } from 'node:crypto';
import type { PrismaService } from '@/prisma/prisma.service';
import { personInput, identityCompany } from './identity.factory';
import { storedCompany } from './company.factory';

export async function personnelGraph(prisma: PrismaService) {
  const input = personInput();
  const person = await prisma.base.person.create({ data: { ...input, birthDate: null } });
  const company = await identityCompany(prisma);
  return {
    person,
    company,
    input: { personId: person.id, companyId: company.id, personnelCode: randomUUID() },
  };
}

export function personnelRow() {
  const person = { id: randomUUID(), ...personInput() };
  const company = storedCompany();
  const { firstName, lastName, nationalCode, phone } = person;
  return {
    id: randomUUID(),
    personId: person.id,
    companyId: company.id,
    personnelCode: randomUUID(),
    cityId: null,
    unitId: null,
    positionId: null,
    fieldId: null,
    status: 'UNDER_REVIEW' as const,
    organizationalStatus: 'UNDER_REVIEW' as const,
    createdAt: new Date('2026-12-06T00:00:00Z'),
    updatedAt: new Date('2026-12-06T00:00:00Z'),
    person: { id: person.id, firstName, lastName, nationalCode, phone: phone ?? null },
    company: { id: company.id, name: company.name, type: company.type },
    city: null,
    unit: null,
    position: null,
    field: null,
  };
}
