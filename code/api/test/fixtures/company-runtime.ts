import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { PrismaService } from '@/prisma/prisma.service';
import { companyInput, companyRow, type CompanyRecord } from './company.factory';
import type { RuntimeHttp } from './runtime-http';

/** Mutations run only after runtime-api's fail-closed test environment gate. */
export async function verifyCompanies(
  http: RuntimeHttp,
  prisma: PrismaService,
  token: string,
  userIds: string[],
) {
  const path = '/api/v1/admin/companies';
  const prefix = randomUUID();
  const root = await http.json<CompanyRecord>(
    'POST',
    path,
    201,
    'create root with multiple representatives',
    { token, body: companyInput({ name: `${prefix} A`, representatives: userIds }) },
  );
  assert.equal(root.deletedAt, null);
  assert.equal(root.parent, null);
  assert.equal(root.phone, null);
  assert.equal(root.status, true);
  assert.equal(root.representatives.length, userIds.length);
  assert.deepEqual(Object.keys(root.representatives[0]!).sort(), ['firstName', 'id', 'lastName']);
  await http.check('POST', path, 400, 'type two requires parent', {
    token,
    body: companyInput({ type: 'TYPE_2' }),
  });
  await http.check('POST', path, 400, 'root cannot have parent', {
    token,
    body: companyInput({ parentId: root.id }),
  });
  const child = await http.json<CompanyRecord>(
    'POST',
    path,
    201,
    'create child with shared representative',
    {
      token,
      body: companyInput({
        name: `${prefix} B`,
        type: 'TYPE_4',
        parentId: root.id,
        representatives: [userIds[0]!],
      }),
    },
  );
  const grandchild = await http.json<CompanyRecord>(
    'POST',
    path,
    201,
    'no inferred parent type ladder',
    { token, body: companyInput({ name: `${prefix} C`, type: 'TYPE_2', parentId: child.id }) },
  );
  const three = await http.json<CompanyRecord>('POST', path, 201, 'create type three', {
    token,
    body: companyInput({ name: `${prefix} D`, type: 'TYPE_3', parentId: root.id, status: false }),
  });
  const query = { search: prefix, sortBy: 'name', sortOrder: 'asc' };
  const all = await http.json<CompanyRecord[]>(
    'GET',
    `${path}/all`,
    200,
    'flat unpaginated all scalar fields and safe relations',
    { token, query },
  );
  assert.deepEqual(
    all.map((row) => row.id),
    [root.id, child.id, grandchild.id, three.id],
  );
  assert.ok(all.every((row) => !('children' in row)));
  assert.ok(!('parent' in all[2]!.parent!));
  assert.ok(!('representatives' in all[2]!.parent!));
  const grouped = await http.json<Record<string, CompanyRecord[]>>(
    'GET',
    `${path}/type-based`,
    200,
    'four fixed groups share identical all projection',
    { token, query },
  );
  assert.deepEqual(grouped, { '1': [root], '2': [grandchild], '3': [three], '4': [child] });
  assert.deepEqual(
    await http.json('GET', `${path}/type-based`, 200, 'empty matches retain four empty keys', {
      token,
      query: { search: randomUUID() },
    }),
    { '1': [], '2': [], '3': [], '4': [] },
  );
  for (const endpoint of [path, `${path}/all`, `${path}/type-based`]) {
    const filtered = await http.json<unknown>(
      'GET',
      endpoint,
      200,
      'combined type status parent and name filters',
      { token, query: { search: prefix, status: 'false', type: 'TYPE_3', parentId: root.id } },
    );
    if (endpoint === path)
      assert.deepEqual((filtered as { items: CompanyRecord[] }).items, [three]);
    else if (endpoint.endsWith('/all')) assert.deepEqual(filtered, [three]);
    else assert.deepEqual(filtered, { '1': [], '2': [], '3': [three], '4': [] });
  }
  for (const endpoint of [`${path}/all`, `${path}/type-based`]) {
    await http.check('GET', endpoint, 400, 'unpaginated route rejects page and limit', {
      token,
      query: { page: 1, limit: 20 },
    });
    await http.check('GET', endpoint, 400, 'flat route rejects hierarchy', {
      token,
      query: { hierarchical: true },
    });
  }
  const detail = await http.json<CompanyRecord>(
    'GET',
    `${path}/{id}`,
    200,
    'detail includes nonrecursive parent and representatives',
    { token, params: { id: child.id } },
  );
  assert.deepEqual(detail, child);
  await http.check('GET', `${path}/{id}`, 404, 'missing company UUID', {
    token,
    params: { id: randomUUID() },
  });
  await http.check('PATCH', `${path}/{id}`, 400, 'reject descendant cycle', {
    token,
    params: { id: root.id },
    body: { type: 'TYPE_2', parentId: grandchild.id },
  });
  await http.check('PATCH', `${path}/{id}`, 400, 'type change does not silently clear parent', {
    token,
    params: { id: child.id },
    body: { type: 'TYPE_1' },
  });
  const omitted = await http.json<CompanyRecord>(
    'PATCH',
    `${path}/{id}`,
    200,
    'omitted representatives preserve all links',
    { token, params: { id: root.id }, body: { status: false } },
  );
  assert.deepEqual(omitted.representatives, root.representatives);
  await http.check(
    'PATCH',
    `${path}/{id}`,
    400,
    'invalid representative rolls back name and assignments',
    {
      token,
      params: { id: root.id },
      body: { name: 'invalid runtime change', representatives: [randomUUID()] },
    },
  );
  const unchanged = await http.json<CompanyRecord>(
    'GET',
    `${path}/{id}`,
    200,
    'failed replacement leaves company untouched',
    { token, params: { id: root.id } },
  );
  assert.deepEqual(unchanged, omitted);
  const originalLinks = await prisma.base.companyRepresentative.findMany({
    where: { companyId: root.id },
    orderBy: { userId: 'asc' },
  });
  const cleared = await http.json<CompanyRecord>(
    'PATCH',
    `${path}/{id}`,
    200,
    'explicit empty representatives clears links',
    { token, params: { id: root.id }, body: { representatives: [] } },
  );
  assert.deepEqual(cleared.representatives, []);
  await http.check('PATCH', `${path}/{id}`, 200, 'restore existing unique pivot pairs', {
    token,
    params: { id: root.id },
    body: { representatives: userIds },
  });
  const restoredLinks = await prisma.base.companyRepresentative.findMany({
    where: { companyId: root.id },
    orderBy: { userId: 'asc' },
  });
  assert.deepEqual(
    restoredLinks.map((link) => link.id),
    originalLinks.map((link) => link.id),
  );
  assert.ok(restoredLinks.every((link) => link.deletedAt === null));
  const batchPrefix = randomUUID();
  const batch = Array.from({ length: 105 }, (_value, index) =>
    companyRow({ name: `${batchPrefix} ${String(index).padStart(3, '0')}` }),
  );
  await prisma.base.company.createMany({ data: batch });
  const batchQuery = { search: batchPrefix, sortBy: 'name', sortOrder: 'asc' };
  const allBatch = await http.json<CompanyRecord[]>(
    'GET',
    `${path}/all`,
    200,
    'all returns 105 rows without truncation',
    { token, query: batchQuery },
  );
  assert.equal(allBatch.length, 105);
  const groupedBatch = await http.json<Record<string, CompanyRecord[]>>(
    'GET',
    `${path}/type-based`,
    200,
    'type group returns same 105 ordered rows',
    { token, query: batchQuery },
  );
  assert.deepEqual(groupedBatch, { '1': allBatch, '2': [], '3': [], '4': [] });
  const page = await http.json<{ items: CompanyRecord[]; meta: { total: number } }>(
    'GET',
    path,
    200,
    'default page contains 20 with total 105',
    { token, query: batchQuery },
  );
  assert.equal(page.items.length, 20);
  assert.equal(page.meta.total, 105);
  await http.check('DELETE', `${path}/{id}`, 409, 'parent with nondeleted children protected', {
    token,
    params: { id: root.id },
  });
  for (const item of [grandchild, child, three, root]) {
    await http.check('DELETE', `${path}/{id}`, 200, 'soft delete company leaf and links only', {
      token,
      params: { id: item.id },
    });
    await http.check('GET', `${path}/{id}`, 404, 'deleted company hidden', {
      token,
      params: { id: item.id },
    });
  }
  assert.equal(
    await prisma.base.user.count({ where: { id: { in: userIds }, deletedAt: null } }),
    userIds.length,
  );
  assert.equal(
    await prisma.base.companyRepresentative.count({
      where: { companyId: root.id, deletedAt: null },
    }),
    0,
  );
  assert.deepEqual(
    await http.json('GET', `${path}/all`, 200, 'deleted companies excluded from flat all', {
      token,
      query: { search: prefix },
    }),
    [],
  );
  assert.deepEqual(
    await http.json(
      'GET',
      `${path}/type-based`,
      200,
      'deleted companies excluded from all four groups',
      { token, query: { search: prefix } },
    ),
    { '1': [], '2': [], '3': [], '4': [] },
  );
  await prisma.base.company.updateMany({
    where: { id: { in: batch.map((row) => row.id) } },
    data: { deletedAt: new Date() },
  });
}
