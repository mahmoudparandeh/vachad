import { randomUUID } from 'node:crypto';
import type { Person } from '@/generated/prisma/client';
import { personInput } from './identity.factory';

export function storedPerson(overrides: Partial<Person> = {}): Person {
  return {
    id: randomUUID(),
    ...personInput(),
    phone: null,
    fatherName: null,
    gender: null,
    birthDate: null,
    createdAt: new Date('2026-12-06T00:00:00Z'),
    updatedAt: new Date('2026-12-06T00:00:00Z'),
    deletedAt: null,
    ...overrides,
  };
}
