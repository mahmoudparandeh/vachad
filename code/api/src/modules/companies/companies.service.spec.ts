import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '@/prisma/prisma.service';
import { CompaniesService } from './companies.service';
import {
  companyInput,
  companyRow,
  selectedCompany,
  storedCompany,
} from '../../../test/fixtures/company.factory';

async function harness() {
  const company = {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn().mockResolvedValue(0),
    create: jest.fn(),
    update: jest.fn(),
  };
  const companyRepresentative = { updateMany: jest.fn(), upsert: jest.fn() };
  const user = { count: jest.fn() };
  const base = {
    company,
    companyRepresentative,
    user,
    $queryRaw: jest.fn().mockResolvedValue([]),
    $transaction: jest.fn(),
  };
  base.$transaction.mockImplementation((work: (tx: typeof base) => unknown) => work(base));
  const module = await Test.createTestingModule({
    providers: [CompaniesService, { provide: PrismaService, useValue: { base } }],
  }).compile();
  return { service: module.get(CompaniesService), company, companyRepresentative, base, user };
}

describe('CompaniesService', () => {
  it('returns all four empty groups when the database has no companies', async () => {
    const { service, company } = await harness();
    company.findMany.mockResolvedValue([]);
    expect(await service.typeBased({})).toEqual({ '1': [], '2': [], '3': [], '4': [] });
    expect(company.findMany).toHaveBeenCalledTimes(1);
  });

  it('groups the same unpaginated ordered collection with one batched relation read', async () => {
    const { service, company } = await harness();
    const rows = Array.from({ length: 105 }, () => selectedCompany());
    company.findMany.mockResolvedValue(rows);
    const result = await service.typeBased({ status: false, type: 'TYPE_1' });
    expect(result['1']).toHaveLength(105);
    expect(result['1'].map((row) => row.id)).toEqual(rows.map((row) => row.id));
    expect(result['2']).toEqual([]);
    expect(company.findMany).toHaveBeenCalledTimes(1);
    const args = (company.findMany.mock.calls as unknown[][])[0]?.[0];
    expect(args).not.toHaveProperty('take');
    expect(args).not.toHaveProperty('skip');
    expect(args).toMatchObject({
      where: { status: false, type: 'TYPE_1', deletedAt: null },
    });
    expect(company.count).not.toHaveBeenCalled();
  });

  it('returns a flat array with all scalars and ISO timestamps', async () => {
    const { service, company } = await harness();
    const row = selectedCompany();
    company.findMany.mockResolvedValue([row]);
    expect(await service.all({})).toEqual([
      { ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() },
    ]);
  });

  it('hides a retained deleted parent without recursively expanding it', async () => {
    const { service, company } = await harness();
    const parent = storedCompany({ deletedAt: new Date() });
    const row = { ...selectedCompany({ type: 'TYPE_2', parentId: parent.id }), parent };
    company.findUnique.mockResolvedValue(row);
    expect(await service.findOne(row.id)).toMatchObject({ parent: null, parentId: parent.id });
  });

  it('keeps page count and returned rows in a single snapshot', async () => {
    const { service, company } = await harness();
    const row = selectedCompany();
    company.count.mockResolvedValue(105);
    company.findMany.mockResolvedValue([row]);
    expect(await service.findAll({ page: 2, limit: 1 })).toMatchObject({
      items: [{ id: row.id }],
      meta: { total: 105, page: 2, limit: 1 },
    });
  });

  it.each(['findOne', 'update', 'remove'] as const)(
    'rejects missing companies in %s',
    async (operation) => {
      const { service, company } = await harness();
      company.findUnique.mockResolvedValue(null);
      const id = companyRow().id;
      const calls = {
        findOne: () => service.findOne(id),
        update: () => service.update(id, {}),
        remove: () => service.remove(id),
      };
      await expect(calls[operation]()).rejects.toBeInstanceOf(NotFoundException);
    },
  );

  it('validates an invalid effective relationship even when PATCH omits both fields', async () => {
    const { service, company } = await harness();
    const row = selectedCompany({ type: 'TYPE_2' });
    company.findUnique.mockResolvedValue(row);
    await expect(service.update(row.id, {})).rejects.toBeInstanceOf(BadRequestException);
    expect(company.update).not.toHaveBeenCalled();
  });

  it('does not silently clear an existing parent when changing type', async () => {
    const { service, company } = await harness();
    const row = selectedCompany({ type: 'TYPE_2', parentId: companyRow().id });
    company.findUnique.mockResolvedValue(row);
    await expect(service.update(row.id, { type: 'TYPE_1' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(company.update).not.toHaveBeenCalled();
  });

  it('preserves all links on omitted representatives', async () => {
    const { service, company, companyRepresentative } = await harness();
    const row = selectedCompany();
    company.findUnique.mockResolvedValue(row);
    expect(await service.update(row.id, { status: false })).toMatchObject({ id: row.id });
    expect(companyRepresentative.updateMany).not.toHaveBeenCalled();
    expect(companyRepresentative.upsert).not.toHaveBeenCalled();
  });

  it('clears links on an explicit empty representatives array', async () => {
    const { service, company, companyRepresentative } = await harness();
    const row = selectedCompany();
    company.findUnique.mockResolvedValue(row);
    await service.update(row.id, { representatives: [] });
    expect(companyRepresentative.updateMany).toHaveBeenCalledWith({
      where: { companyId: row.id, deletedAt: null, userId: { notIn: [] } },
      data: { deletedAt: expect.any(Date) as unknown },
    });
  });

  it('rejects invalid representatives before writing the company', async () => {
    const { service, company, user } = await harness();
    user.count.mockResolvedValue(0);
    await expect(
      service.create(companyInput({ representatives: [companyRow().id] })),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(company.create).not.toHaveBeenCalled();
  });

  it('rejects deleting a parent before touching links or company', async () => {
    const { service, company, companyRepresentative } = await harness();
    const row = selectedCompany();
    company.findUnique.mockResolvedValue(row);
    company.count.mockResolvedValue(1);
    await expect(service.remove(row.id)).rejects.toBeInstanceOf(ConflictException);
    expect(companyRepresentative.updateMany).not.toHaveBeenCalled();
    expect(company.update).not.toHaveBeenCalled();
  });
});
