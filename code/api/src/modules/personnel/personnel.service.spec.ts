import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { PersonService } from '@modules/persons/person.service';
import { PersonnelService } from './personnel.service';
import { personnelRow } from '../../../test/fixtures/personnel.factory';

async function harness() {
  const profile = {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    create: jest.fn(),
  };
  const base = { personnelProfile: profile, $queryRaw: jest.fn(), $transaction: jest.fn() };
  base.$transaction.mockImplementation((work: (tx: typeof base) => unknown) => work(base));
  const module = await Test.createTestingModule({
    providers: [
      PersonnelService,
      { provide: PrismaService, useValue: { base } },
      { provide: PersonService, useValue: {} },
    ],
  }).compile();
  return { profile, base, service: module.get(PersonnelService) };
}
describe('PersonnelService', () => {
  it('returns the authorized identity subset and hides a retained deleted reference', async () => {
    const { profile, service } = await harness();
    const row = personnelRow();
    profile.findUnique.mockResolvedValue({
      ...row,
      cityId: row.id,
      city: { id: row.id, name: 'Historical', deletedAt: new Date() },
    });
    expect(await service.findOne(row.id)).toMatchObject({
      cityId: row.id,
      city: null,
      person: row.person,
    });
  });
  it('returns all matches in one query without a hidden cap', async () => {
    const { profile, service } = await harness();
    profile.findMany.mockResolvedValue(Array.from({ length: 105 }, personnelRow));
    expect(await service.all({})).toHaveLength(105);
    expect(profile.count).not.toHaveBeenCalled();
    expect(profile.findMany).toHaveBeenCalledTimes(1);
    const args = (profile.findMany.mock.calls as unknown[][])[0]?.[0];
    expect(args).not.toHaveProperty('take');
    expect(args).not.toHaveProperty('skip');
  });
  it('returns count and page from one snapshot with relation-aware filtering and stable name sorting', async () => {
    const { profile, service } = await harness();
    const row = personnelRow();
    profile.count.mockResolvedValue(21);
    profile.findMany.mockResolvedValue([row]);
    expect(
      await service.findAll({
        firstName: row.person.firstName,
        page: 2,
        limit: 1,
        sortBy: 'firstName',
        sortOrder: 'asc',
      }),
    ).toMatchObject({ items: [{ id: row.id }], meta: { total: 21, page: 2, limit: 1 } });
    expect(profile.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ person: { firstName: 'asc' } }, { id: 'asc' }],
        where: expect.objectContaining({
          person: {
            deletedAt: null,
            firstName: { contains: row.person.firstName, mode: 'insensitive' },
          },
        }) as unknown,
      }),
    );
  });
  it('preserves omitted fields and writes only the explicitly cleared reference and changed status', async () => {
    const { profile, service } = await harness();
    const row = personnelRow();
    profile.findUnique.mockResolvedValue(row);
    await service.update(row.id, { cityId: null, status: 'APPROVED' });
    expect(profile.update).toHaveBeenCalledWith({
      where: { id: row.id, deletedAt: null },
      data: { cityId: null, status: 'APPROVED' },
    });
  });
  it('translates the database uniqueness race into the standard conflict', async () => {
    const { profile, service } = await harness();
    const row = personnelRow();
    profile.findUnique.mockResolvedValue(row);
    profile.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('unique', {
        code: 'P2002',
        clientVersion: '7.10.1',
      }),
    );
    await expect(
      service.update(row.id, { personnelCode: row.personnelCode }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
  it('never updates a deleted or invisible profile', async () => {
    const { profile, service } = await harness();
    profile.findUnique.mockResolvedValue(null);
    await expect(service.update(personnelRow().id, {})).rejects.toBeInstanceOf(NotFoundException);
    expect(profile.update).not.toHaveBeenCalled();
  });
});
