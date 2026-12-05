import { Test } from '@nestjs/testing';
import type { Permission } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { PermissionsService } from './permissions.service';
import {
  permissionBatchFactory,
  permissionResponseFactory,
  permissionRowFactory,
} from '../../../test/fixtures/permission.factory';

async function permissionsHarness(rows: Permission[] = []) {
  const findMany = jest.fn().mockImplementation((args: { skip?: number; take?: number }) => {
    const start = args.skip ?? 0;
    return Promise.resolve(
      rows.slice(start, args.take === undefined ? undefined : start + args.take),
    );
  });
  const moduleRef = await Test.createTestingModule({
    providers: [
      PermissionsService,
      {
        provide: PrismaService,
        useValue: {
          client: { permission: { findMany, count: jest.fn().mockResolvedValue(rows.length) } },
        },
      },
    ],
  }).compile();
  return { moduleRef, findMany, service: moduleRef.get(PermissionsService) };
}

describe('PermissionsService', () => {
  it('returns every permission beyond the old page size as a flat array with unchanged records', async () => {
    const { rows } = permissionBatchFactory();
    const { moduleRef, service } = await permissionsHarness(rows);

    const result = await service.findAll({});

    expect(result).toEqual(rows.map(permissionResponseFactory));
    expect(result).toHaveLength(25);
    expect(result).not.toHaveProperty('items');
    expect(result).not.toHaveProperty('meta');
    await moduleRef.close();
  });

  it('keeps case-insensitive name/slug search, deleted-row exclusion and stable slug ordering', async () => {
    const row = permissionRowFactory();
    const { moduleRef, service, findMany } = await permissionsHarness([row]);

    const result = await service.findAll({ search: row.name });

    expect(findMany).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        OR: [
          { name: { contains: row.name, mode: 'insensitive' } },
          { slug: { contains: row.name, mode: 'insensitive' } },
        ],
      },
      orderBy: { slug: 'asc' },
    });
    expect(result).toEqual([permissionResponseFactory(row)]);
    await moduleRef.close();
  });

  it('returns an empty array when there are no eligible permissions', async () => {
    const { moduleRef, service } = await permissionsHarness();

    expect(await service.findAll({})).toEqual([]);

    await moduleRef.close();
  });
});
