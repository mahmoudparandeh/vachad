import { randomUUID } from 'node:crypto';
import { ReferenceFixture, type ReferenceEnvelope } from './reference.factory';
import type { Company } from '@/generated/prisma/client';

export interface CompanyInput {
  name: string;
  type: 'TYPE_1' | 'TYPE_2' | 'TYPE_3' | 'TYPE_4';
  parentId?: string | null;
  phone?: string | null;
  status?: boolean;
  representatives?: string[];
}

export function companyInput(overrides: Partial<CompanyInput> = {}): CompanyInput {
  return { name: `شرکت ${randomUUID()}`, type: 'TYPE_1', ...overrides };
}

export class CompanyFixture extends ReferenceFixture {
  async company(overrides: Partial<CompanyInput> = {}) {
    const response = await this.post(companyInput(overrides)).expect(201);
    return (response.body as ReferenceEnvelope<CompanyRecord>).data;
  }
  grouped(query: Record<string, unknown> = {}, token = this.token) {
    return this.get('type-based', token).query(query);
  }
}

export interface CompanyBasic {
  id: string;
  name: string;
  type: CompanyInput['type'];
  parentId: string | null;
  phone: string | null;
  status: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}
export interface CompanyRecord extends CompanyBasic {
  parent: CompanyBasic | null;
  representatives: Array<{ id: string; firstName: string; lastName: string }>;
}

export function companyRow(overrides: Partial<CompanyBasic> = {}) {
  return {
    id: randomUUID(),
    name: `شرکت ${randomUUID()}`,
    type: 'TYPE_1' as const,
    parentId: null,
    phone: null,
    status: true,
    createdAt: '2026-12-05T00:00:00Z',
    updatedAt: '2026-12-05T00:00:00Z',
    deletedAt: null,
    ...overrides,
  };
}

export function storedCompany(overrides: Partial<Company> = {}) {
  return {
    ...companyRow(),
    createdAt: new Date('2026-12-05T00:00:00Z'),
    updatedAt: new Date('2026-12-05T00:00:00Z'),
    deletedAt: null,
    ...overrides,
  };
}

export function selectedCompany(overrides: Partial<Company> = {}) {
  return { ...storedCompany(overrides), parent: null, representatives: [] };
}

export function companyRepresentativeRow(companyId: string, userId: string) {
  return {
    id: randomUUID(),
    companyId,
    userId,
    createdAt: new Date('2026-12-05T00:00:00Z'),
    updatedAt: new Date('2026-12-05T00:00:00Z'),
    deletedAt: null,
  };
}
