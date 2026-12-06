import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { PersonService } from '@modules/persons/person.service';
import { PersonnelCompanionsService } from './personnel-companions.service';
import { companionRow } from '../../../test/fixtures/companion.factory';

async function harness() {
  const delegate = {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const parent = { findUnique: jest.fn().mockResolvedValue({ id: companionRow().parentId }) };
  const base = {
    personnelCompanion: delegate,
    personnelProfile: parent,
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
  };
  base.$transaction.mockImplementation((work: (tx: typeof base) => unknown) => work(base));
  const module = await Test.createTestingModule({
    providers: [
      PersonnelCompanionsService,
      { provide: PrismaService, useValue: { base } },
      { provide: PersonService, useValue: {} },
    ],
  }).compile();
  return { delegate, parent, service: module.get(PersonnelCompanionsService) };
}
describe('PersonnelCompanionsService', () => {
  it('projects date-only Person data and hides a historical deleted city without erasing its ID', async () => {
    const { delegate, service } = await harness();
    const row = companionRow();
    delegate.findUnique.mockResolvedValue({
      ...row,
      cityId: row.id,
      city: { id: row.id, name: 'Historical', deletedAt: new Date() },
    });
    expect(await service.findOne(row.id)).toMatchObject({
      cityId: row.id,
      city: null,
      person: { birthDate: '2000-02-29' },
    });
  });
  it('returns all 105 matches without pagination and rejects an absent parent first', async () => {
    const { delegate, parent, service } = await harness();
    const row = companionRow();
    delegate.findMany.mockResolvedValue(Array.from({ length: 105 }, companionRow));
    expect(await service.all({ parentId: row.parentId })).toHaveLength(105);
    const args = (delegate.findMany.mock.calls as unknown[][])[0]?.[0];
    expect(args).not.toHaveProperty('take');
    expect(args).not.toHaveProperty('skip');
    expect(delegate.findMany).toHaveBeenCalledTimes(1);
    expect(delegate.count).not.toHaveBeenCalled();
    parent.findUnique.mockResolvedValue(null);
    await expect(service.all({ parentId: row.parentId })).rejects.toBeInstanceOf(NotFoundException);
    expect(delegate.findMany).toHaveBeenCalledTimes(1);
  });
  it('writes only an explicitly cleared city without changing identity or parent', async () => {
    const { delegate, service } = await harness();
    const row = companionRow();
    delegate.findUnique.mockResolvedValue(row);
    await service.update(row.id, { cityId: null });
    expect(delegate.update).toHaveBeenCalledWith({
      where: { id: row.id, deletedAt: null },
      data: { cityId: null },
    });
  });
  it('soft deletes only the companion row', async () => {
    const { delegate, service } = await harness();
    const row = companionRow();
    delegate.findUnique.mockResolvedValue(row);
    await service.remove(row.id);
    expect(delegate.update).toHaveBeenCalledWith({
      where: { id: row.id, deletedAt: null },
      data: { deletedAt: expect.any(Date) as unknown },
    });
  });
});
