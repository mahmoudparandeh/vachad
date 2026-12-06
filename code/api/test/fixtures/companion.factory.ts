import type { PrismaService } from '@/prisma/prisma.service';
import { personnelGraph } from './personnel.factory';
import { personInput } from './identity.factory';
import { randomUUID } from 'node:crypto';
import { personnelRow } from './personnel.factory';

export async function companionGraph(prisma: PrismaService) {
  const employment = await personnelGraph(prisma);
  const parent = await prisma.base.personnelProfile.create({ data: employment.input });
  const identity = personInput({
    firstName: `Companion ${randomUUID()}`,
    lastName: `Family ${randomUUID()}`,
    fatherName: 'Companion father',
    gender: 'FEMALE',
  });
  const person = await prisma.base.person.create({
    data: { ...identity, birthDate: new Date('2000-02-29T00:00:00Z') },
  });
  return {
    employment,
    parent,
    person,
    input: { parentId: parent.id, personId: person.id, relationship: 'CHILD' as const },
  };
}

export function companionRow() {
  const profile = personnelRow();
  return {
    id: randomUUID(),
    parentId: profile.id,
    personId: profile.person.id,
    cityId: null,
    relationship: 'CHILD' as const,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
    person: {
      ...profile.person,
      fatherName: null,
      gender: 'FEMALE' as const,
      birthDate: new Date('2000-02-29T00:00:00Z'),
    },
    parent: { id: profile.id, personnelCode: profile.personnelCode, companyId: profile.companyId },
    city: null,
  };
}
