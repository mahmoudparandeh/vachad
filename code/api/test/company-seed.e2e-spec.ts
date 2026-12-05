import type { INestApplication } from '@nestjs/common';
import { Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { COMPANY_SEED_DATA, seedCompanyData } from '@/scripts/company-data.seed';
import { isValidIranianPhone } from '@common/utils/phone';
import { createTestApp } from './create-test-app';
import {
  companySeedCase,
  companySeedDatasetCase,
  expectedCompanySeed,
} from './fixtures/company-seed.factory';
import { companyRepresentativeRow, companyRow } from './fixtures/company.factory';
import { createTestUser, ensureRbac } from './fixtures/auth.helper';

describe('Company seed identity, topology and preservation (isolated database)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);
  });
  afterAll(async () => {
    await app.close();
  });
  const runSeed = (inputs: Parameters<typeof seedCompanyData>[1]) =>
    prisma.base.$transaction((tx) => seedCompanyData(tx, inputs), {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      timeout: 30000,
    });

  it('preserves every exact supplied name and legacy topology key without persisting legacy IDs', () => {
    expect(COMPANY_SEED_DATA).toEqual(expectedCompanySeed);
    expect(COMPANY_SEED_DATA).toHaveLength(43);
    expect(COMPANY_SEED_DATA.filter(([, , parent]) => parent === null)).toHaveLength(13);
    expect(COMPANY_SEED_DATA.filter(([, , parent]) => parent !== null)).toHaveLength(30);
  });

  it('inserts all 43 new UUIDs with 13 roots, 30 correctly linked children and valid generated phones once', async () => {
    const { prefix, inputs } = companySeedDatasetCase();
    const report = await runSeed([...inputs].reverse());
    const before = await prisma.base.company.findMany({
      where: { name: { startsWith: prefix } },
      orderBy: { id: 'asc' },
    });
    expect(report).toMatchObject({ raw: 43, inserted: 43, existing: [], deleted: [], skipped: [] });
    expect(before).toHaveLength(43);
    expect(
      before.filter((company) => company.type === 'TYPE_1' && company.parentId === null),
    ).toHaveLength(13);
    expect(
      before.filter((company) => company.type === 'TYPE_2' && company.parentId !== null),
    ).toHaveLength(30);
    expect(
      before.every(
        (company) =>
          company.status &&
          company.deletedAt === null &&
          /^09\d{9}$/.test(company.phone!) &&
          isValidIranianPhone(company.phone!),
      ),
    ).toBe(true);
    expect(before.every((company) => /^[0-9a-f-]{36}$/.test(company.id))).toBe(true);
    const expectedParentNames = new Map(inputs.map(([id, name]) => [id, name]));
    const companyIdsByName = new Map(before.map((company) => [company.name, company.id]));
    expect(
      before
        .map((company) => ({ name: company.name, parentId: company.parentId }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    ).toEqual(
      inputs
        .map(([, name, parent]) => ({
          name,
          parentId: parent === null ? null : companyIdsByName.get(expectedParentNames.get(parent)!),
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    );
    expect(
      await prisma.base.companyRepresentative.count({
        where: { companyId: { in: before.map((company) => company.id) } },
      }),
    ).toBe(0);
    const rerun = await runSeed(inputs);
    expect(rerun).toMatchObject({ inserted: 0, deleted: [], skipped: [] });
    expect(rerun.existing).toHaveLength(43);
    expect(
      await prisma.base.company.findMany({
        where: { name: { startsWith: prefix } },
        orderBy: { id: 'asc' },
      }),
    ).toEqual(before);
  });

  it('preserves inactive existing values, phones, timestamps, representatives and unrelated data', async () => {
    const { prefix, inputs } = companySeedCase();
    const root = companyRow({ name: inputs[0]![1], status: false, phone: '09120000001' });
    const unrelated = companyRow();
    await prisma.base.company.createMany({ data: [root, unrelated] });
    const user = await createTestUser(prisma, { roleSlug: 'user' });
    await prisma.base.companyRepresentative.create({
      data: companyRepresentativeRow(root.id, user.id),
    });
    const before = await prisma.base.company.findMany({
      where: { id: { in: [root.id, unrelated.id] } },
      orderBy: { id: 'asc' },
    });
    const links = await prisma.base.companyRepresentative.findMany({ orderBy: { id: 'asc' } });
    const users = await prisma.base.user.findMany({ orderBy: { id: 'asc' } });
    expect(await runSeed(inputs)).toMatchObject({ inserted: 1, existing: [root.name] });
    const allBeforeRerun = await prisma.base.company.findMany({ orderBy: { id: 'asc' } });
    await runSeed(inputs);
    expect(await prisma.base.company.findMany({ orderBy: { id: 'asc' } })).toEqual(allBeforeRerun);
    expect(
      await prisma.base.company.findMany({
        where: { id: { in: [root.id, unrelated.id] } },
        orderBy: { id: 'asc' },
      }),
    ).toEqual(before);
    expect(await prisma.base.companyRepresentative.findMany({ orderBy: { id: 'asc' } })).toEqual(
      links,
    );
    expect(await prisma.base.user.findMany({ orderBy: { id: 'asc' } })).toEqual(users);
    expect(await prisma.base.company.count({ where: { name: { startsWith: prefix } } })).toBe(2);
  });

  it('does not restore deleted parents or insert their children', async () => {
    const { prefix, inputs } = companySeedCase();
    const root = companyRow({ name: inputs[0]![1], deletedAt: '2026-12-05T00:00:00Z' });
    await prisma.base.company.create({ data: root });
    const before = await prisma.base.company.findUniqueOrThrow({ where: { id: root.id } });
    expect(await runSeed(inputs)).toEqual({
      raw: 2,
      inserted: 0,
      existing: [],
      deleted: [root.name],
      skipped: [{ name: inputs[1]![1], reason: 'PARENT_UNAVAILABLE' }],
    });
    await runSeed(inputs);
    expect(await prisma.base.company.findMany({ where: { name: { startsWith: prefix } } })).toEqual(
      [before],
    );
  });

  it('reserves deleted children without restoring, duplicating or updating them', async () => {
    const { prefix, inputs } = companySeedCase();
    await runSeed(inputs);
    const child = await prisma.base.company.findFirstOrThrow({ where: { name: inputs[1]![1] } });
    await prisma.base.company.update({
      where: { id: child.id },
      data: { deletedAt: new Date(), status: false },
    });
    const before = await prisma.base.company.findMany({
      where: { name: { startsWith: prefix } },
      orderBy: { id: 'asc' },
    });
    const report = await runSeed(inputs);
    expect(report).toMatchObject({ inserted: 0, deleted: [child.name], skipped: [] });
    expect(
      await prisma.base.company.findMany({
        where: { name: { startsWith: prefix } },
        orderBy: { id: 'asc' },
      }),
    ).toEqual(before);
  });

  it('reports ambiguous matching parents and skips children without choosing or modifying a row', async () => {
    const { prefix, inputs } = companySeedCase();
    await prisma.base.company.createMany({
      data: [companyRow({ name: inputs[0]![1] }), companyRow({ name: inputs[0]![1] })],
    });
    const before = await prisma.base.company.findMany({
      where: { name: { startsWith: prefix } },
      orderBy: { id: 'asc' },
    });
    expect(await runSeed(inputs)).toMatchObject({
      inserted: 0,
      existing: [],
      skipped: [
        { name: inputs[0]![1], reason: 'AMBIGUOUS_NAME' },
        { name: inputs[1]![1], reason: 'PARENT_UNAVAILABLE' },
      ],
    });
    expect(
      await prisma.base.company.findMany({
        where: { name: { startsWith: prefix } },
        orderBy: { id: 'asc' },
      }),
    ).toEqual(before);
  });

  it('does not duplicate or reparent a same-name company with a different type or parent', async () => {
    const { prefix, inputs } = companySeedCase();
    const parent = await prisma.base.company.create({ data: companyRow() });
    await prisma.base.company.create({
      data: companyRow({ name: inputs[0]![1], type: 'TYPE_3', parentId: parent.id }),
    });
    const before = await prisma.base.company.findMany({ where: { name: { startsWith: prefix } } });
    expect(await runSeed(inputs)).toMatchObject({
      inserted: 0,
      skipped: [
        { name: inputs[0]![1], reason: 'RELATIONSHIP_MISMATCH' },
        { name: inputs[1]![1], reason: 'PARENT_UNAVAILABLE' },
      ],
    });
    expect(await prisma.base.company.findMany({ where: { name: { startsWith: prefix } } })).toEqual(
      before,
    );
  });

  it('skips a missing legacy parent rather than inventing an orphan company', async () => {
    const { inputs } = companySeedCase();
    expect(await runSeed([inputs[1]!])).toMatchObject({
      inserted: 0,
      skipped: [{ name: inputs[1]![1], reason: 'PARENT_UNAVAILABLE' }],
    });
    expect(await prisma.base.company.count({ where: { name: inputs[1]![1] } })).toBe(0);
  });

  it('matches established normalized names without changing the existing exact text or phone', async () => {
    const { inputs } = companySeedCase();
    const root = await prisma.base.company.create({
      data: companyRow({
        name: `  ${inputs[0]![1].toUpperCase().replace(' ', '  ')}  `,
        phone: null,
      }),
    });
    expect(await runSeed(inputs)).toMatchObject({ inserted: 1, existing: [inputs[0]![1]] });
    expect(await prisma.base.company.findUniqueOrThrow({ where: { id: root.id } })).toEqual(root);
  });

  it('serializes simultaneous seeds using the same company mutation lock', async () => {
    const { prefix, inputs } = companySeedCase();
    const reports = await Promise.all([runSeed(inputs), runSeed(inputs)]);
    expect(reports.map((report) => report.inserted).sort()).toEqual([0, 2]);
    expect(reports.map((report) => report.existing.length).sort()).toEqual([0, 2]);
    expect(await prisma.base.company.count({ where: { name: { startsWith: prefix } } })).toBe(2);
  });
});
