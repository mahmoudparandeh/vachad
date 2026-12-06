import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '@/prisma/prisma.service';
import { CitiesService } from '@modules/cities/cities.service';
import { UnitsService } from '@modules/units/units.service';
import { PositionsService } from '@modules/positions/positions.service';
import { FieldsService } from '@modules/fields/fields.service';
import { referenceInput, referenceRow } from '../../../test/fixtures/reference.factory';

const services = [
  [CitiesService, 'city'],
  [UnitsService, 'unit'],
  [PositionsService, 'position'],
  [FieldsService, 'field'],
] as const;

async function referenceHarness(
  Service:
    typeof CitiesService | typeof UnitsService | typeof PositionsService | typeof FieldsService,
  model: string,
) {
  const delegate = {
    create: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn().mockResolvedValue(0),
    update: jest.fn(),
  };
  const base = {
    [model]: delegate,
    personnelProfile: { count: jest.fn().mockResolvedValue(0) },
    personnelCompanion: { count: jest.fn().mockResolvedValue(0) },
    $queryRaw: jest.fn().mockResolvedValue([]),
    $transaction: jest.fn(),
  };
  base.$transaction.mockImplementation((work: (tx: typeof base) => unknown) => work(base));
  const module = await Test.createTestingModule({
    providers: [Service, { provide: PrismaService, useValue: { base } }],
  }).compile();
  return { service: module.get(Service), delegate, base };
}

describe.each(services)('%s reference service', (Service, model) => {
  it('returns only public record fields and ISO timestamps', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const row = referenceRow();
    delegate.findUnique.mockResolvedValue(row);
    const result = await service.findOne(row.id);
    expect(result).toMatchObject({
      id: row.id,
      name: row.name,
      status: true,
      parentId: null,
      createdAt: row.createdAt.toISOString(),
    });
    expect(result).not.toHaveProperty('deletedAt');
  });

  it('creates an inactive root with normalized name', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const input = referenceInput({ status: false });
    const row = referenceRow({ name: input.name, status: false });
    delegate.create.mockResolvedValue(row);
    const result = await service.create({ ...input, name: ` ${input.name} ` });
    expect(result).toMatchObject({ name: input.name, parentId: null, status: false });
  });

  it('rejects an absent parent before writing a record', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    delegate.findUnique.mockResolvedValue(null);
    await expect(
      service.create(referenceInput({ parentId: referenceRow().id })),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(delegate.create).not.toHaveBeenCalled();
  });

  it('rejects creating an active child under an inactive parent', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const parent = referenceRow({ status: false });
    delegate.findUnique.mockResolvedValue(parent);
    await expect(service.create(referenceInput({ parentId: parent.id }))).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rejects an absent record on detail, update and deletion', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const id = referenceRow().id;
    delegate.findUnique.mockResolvedValue(null);
    await expect(service.findOne(id)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.update(id, { status: false })).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove(id)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects self-parenting without updating the row', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const row = referenceRow();
    delegate.findUnique.mockResolvedValue(row);
    await expect(service.update(row.id, { parentId: row.id })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(delegate.update).not.toHaveBeenCalled();
  });

  it('rejects parent deactivation while any active child remains', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const row = referenceRow();
    delegate.findUnique.mockResolvedValue(row);
    delegate.count.mockResolvedValue(1);
    await expect(service.update(row.id, { status: false })).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(delegate.update).not.toHaveBeenCalled();
  });

  it('rejects parent deletion while a nondeleted child remains', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const row = referenceRow();
    delegate.findUnique.mockResolvedValue(row);
    delegate.count.mockResolvedValue(1);
    await expect(service.remove(row.id)).rejects.toBeInstanceOf(ConflictException);
    expect(delegate.update).not.toHaveBeenCalled();
  });

  it('updates an existing leaf without losing its parent or explicit false status', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const row = referenceRow({ status: false });
    delegate.findUnique.mockResolvedValue(row);
    delegate.update.mockResolvedValue(row);
    expect(await service.update(row.id, { status: false })).toMatchObject({
      id: row.id,
      status: false,
      parentId: null,
    });
  });

  it('soft deletes a leaf rather than deleting its retained row', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const row = referenceRow();
    delegate.findUnique.mockResolvedValue(row);
    delegate.update.mockResolvedValue(row);
    await service.remove(row.id);
    expect(delegate.update).toHaveBeenCalledWith({
      where: { id: row.id, deletedAt: null },
      data: { deletedAt: expect.any(Date) as unknown },
    });
  });

  it('prevents deleting a reference assigned to nondeleted personnel', async () => {
    const { service, delegate, base } = await referenceHarness(Service, model);
    const row = referenceRow();
    delegate.findUnique.mockResolvedValue(row);
    base.personnelProfile.count.mockResolvedValue(1);
    await expect(service.remove(row.id)).rejects.toBeInstanceOf(ConflictException);
    expect(delegate.update).not.toHaveBeenCalled();
  });

  it('returns paginated records and the matching total using only two data queries', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const row = referenceRow();
    delegate.count.mockResolvedValue(5);
    delegate.findMany.mockResolvedValue([row]);
    const result = await service.findAll({ page: 2, limit: 1 });
    expect(result).toMatchObject({
      items: [{ id: row.id }],
      meta: { page: 2, limit: 1, total: 5, totalPages: 5 },
    });
    expect(delegate.count).toHaveBeenCalledTimes(1);
    expect(delegate.findMany).toHaveBeenCalledTimes(1);
  });

  it('returns all records beyond page limits with one data query and no pagination', async () => {
    const { service, delegate } = await referenceHarness(Service, model);
    const rows = Array.from({ length: 105 }, () => referenceRow());
    delegate.findMany.mockResolvedValue(rows);
    const result = await service.all({ hierarchical: true });
    expect(result.items).toHaveLength(105);
    expect(result).not.toHaveProperty('meta');
    expect(delegate.findMany).toHaveBeenCalledTimes(1);
    const args = (delegate.findMany.mock.calls as unknown[][])[0]?.[0];
    expect(args).not.toHaveProperty('take');
    expect(args).not.toHaveProperty('skip');
    expect(delegate.count).not.toHaveBeenCalled();
  });
});
