import type { INestApplication } from '@nestjs/common';
import { Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { seedReferenceData } from '@/scripts/reference-data.seed';
import { createTestApp } from './create-test-app';
import {
  referenceSeedCaseFactory,
  referenceSeedPreservationFactory,
} from './fixtures/reference-seed.factory';

describe('Reference seed preservation (dedicated database)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await app.close();
  });

  const runSeed = (inputs: Parameters<typeof seedReferenceData>[1]) =>
    prisma.base.$transaction((tx) => seedReferenceData(tx, inputs), {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      timeout: 30000,
    });

  it.each(['city', 'unit', 'position', 'field'] as const)(
    'creates a UUID/current-time active %s root and leaves every value unchanged on rerun',
    async (model) => {
      const { inputs } = referenceSeedCaseFactory();
      const base = prisma.base[model] as PrismaService['base']['city'];
      const startedAt = new Date();

      const reports = await runSeed(inputs);
      const before = await base.findFirstOrThrow({ where: { name: inputs[model][0]! } });
      const rerunReports = await runSeed(inputs);

      expect(before).toMatchObject({ parentId: null, status: true, deletedAt: null });
      expect(before.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
      expect(before.createdAt.getTime()).toBeGreaterThanOrEqual(startedAt.getTime());
      expect(before.updatedAt.getTime()).toBeGreaterThanOrEqual(startedAt.getTime());
      expect(reports.find((report) => report.model === model)).toMatchObject({
        raw: 1,
        unique: 1,
        inserted: 1,
        existing: [],
        deleted: [],
        duplicates: [],
      });
      expect(rerunReports.find((report) => report.model === model)).toMatchObject({
        inserted: 0,
        existing: [before.name],
        deleted: [],
      });
      expect(await base.findMany({ where: { name: before.name } })).toEqual([before]);
    },
  );

  it.each(['city', 'unit', 'position', 'field'] as const)(
    'preserves normalized inactive/deleted %s roots, children and unrelated rows',
    async (model) => {
      const fixture = referenceSeedPreservationFactory(model);
      const { inputs, existing, deleted, parent, child, unrelated } = fixture;
      const base = prisma.base[model] as PrismaService['base']['city'];
      await base.createMany({ data: [existing, deleted, parent, unrelated] });
      await base.create({ data: child });
      const ids = [existing.id, deleted.id, parent.id, child.id, unrelated.id];
      const before = await base.findMany({ where: { id: { in: ids } }, orderBy: { id: 'asc' } });

      const reports = await runSeed(inputs);
      const allBeforeRerun = await base.findMany({ orderBy: { id: 'asc' } });
      await runSeed(inputs);

      expect(reports.find((report) => report.model === model)).toEqual({
        model,
        raw: 4,
        unique: 3,
        inserted: 1,
        existing: [existing.name],
        deleted: [deleted.name],
        duplicates: [{ name: inputs[model][1], duplicateOf: inputs[model][0] }],
      });
      expect(await base.findMany({ where: { id: { in: ids } }, orderBy: { id: 'asc' } })).toEqual(
        before,
      );
      expect(await base.findMany({ orderBy: { id: 'asc' } })).toEqual(allBeforeRerun);
      expect(await base.findMany({ where: { name: child.name, parentId: null } })).toEqual([
        expect.objectContaining({ status: true, parentId: null, deletedAt: null }),
      ]);
    },
  );

  it('serializes concurrent seeds and reports one insertion per normalized root', async () => {
    const { inputs } = referenceSeedCaseFactory();

    const results = await Promise.all([runSeed(inputs), runSeed(inputs)]);

    expect(results.flat().reduce((count, report) => count + report.inserted, 0)).toBe(4);
    expect(results.flat().reduce((count, report) => count + report.existing.length, 0)).toBe(4);
    expect(await prisma.base.city.count({ where: { name: inputs.city[0]! } })).toBe(1);
    expect(await prisma.base.unit.count({ where: { name: inputs.unit[0]! } })).toBe(1);
    expect(await prisma.base.position.count({ where: { name: inputs.position[0]! } })).toBe(1);
    expect(await prisma.base.field.count({ where: { name: inputs.field[0]! } })).toBe(1);
  });

  it('stores current instants even when the database session starts in the Tehran timezone', async () => {
    const { inputs } = referenceSeedCaseFactory();

    const timestamps = await prisma.base.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT set_config('TimeZone', 'Asia/Tehran', true)`;
      await seedReferenceData(tx, inputs);
      return tx.$queryRaw<Array<{ current: boolean }>>`
        SELECT created_at BETWEEN CURRENT_TIMESTAMP - INTERVAL '1 second' AND clock_timestamp() + INTERVAL '1 second'
          AND updated_at BETWEEN CURRENT_TIMESTAMP - INTERVAL '1 second' AND clock_timestamp() + INTERVAL '1 second' AS current
        FROM cities WHERE name = ${inputs.city[0]!} AND parent_id IS NULL
      `;
    });

    expect(timestamps).toEqual([{ current: true }]);
  });
});
