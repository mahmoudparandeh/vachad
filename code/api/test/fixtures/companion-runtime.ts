import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { PrismaService } from '@/prisma/prisma.service';
import type { PasswordService } from '@modules/auth/password.service';
import type { CompanionResponseDto } from '@modules/personnel-companions/dto/companion-response.dto';
import type { RuntimeHttp } from './runtime-http';
import { companionGraph } from './companion.factory';
import { referenceInput } from './reference.factory';
import { WEBSITE_PASSWORD } from './identity.factory';

export async function verifyCompanions(
  http: RuntimeHttp,
  prisma: PrismaService,
  token: string,
  passwords: PasswordService,
) {
  const path = '/api/v1/admin/personnel-companions';
  const graph = await companionGraph(prisma);
  const city = await prisma.base.city.create({ data: referenceInput() });
  const role = await prisma.base.role.findUniqueOrThrow({ where: { slug: 'user' } });
  const password = await passwords.hash(WEBSITE_PASSWORD);
  const account = await prisma.base.user.create({
    data: { personId: graph.person.id, roles: { create: { roleId: role.id } }, password },
  });
  const website = await prisma.base.websiteUser.create({
    data: { personId: graph.person.id, password },
  });
  const create = (body: unknown, scenario = 'create companion using existing Person') =>
    http.json<CompanionResponseDto>('POST', path, 201, scenario, { token, body });
  const primary = await create({ ...graph.input, cityId: city.id });
  assert.deepEqual(primary.person, {
    id: graph.person.id,
    firstName: graph.person.firstName,
    lastName: graph.person.lastName,
    nationalCode: graph.person.nationalCode,
    phone: graph.person.phone,
    fatherName: graph.person.fatherName,
    gender: graph.person.gender,
    birthDate: '2000-02-29',
  });
  assert.deepEqual(primary.parent, {
    id: graph.parent.id,
    personnelCode: graph.parent.personnelCode,
    companyId: graph.parent.companyId,
  });
  assert.deepEqual(primary.city, { id: city.id, name: city.name });
  const omitted = await create(
    graph.input,
    'omitted city is null; duplicate same parent/person/relationship is allowed',
  );
  const explicit = await create({ ...graph.input, cityId: null });
  assert.equal(omitted.city, null);
  assert.equal(explicit.cityId, null);
  const other = await companionGraph(prisma);
  const reused = await create({
    ...graph.input,
    parentId: other.parent.id,
    relationship: 'SPOUSE',
  });
  assert.equal(reused.personId, primary.personId);
  const self = await create(
    { ...graph.input, personId: graph.employment.person.id },
    'no invented self-companion restriction',
  );
  assert.equal(self.personId, graph.employment.person.id);
  assert.equal(
    await prisma.base.user.count({ where: { personId: graph.employment.person.id } }),
    0,
  );
  assert.equal(
    await prisma.base.websiteUser.count({ where: { personId: graph.employment.person.id } }),
    0,
  );
  for (const relationship of ['CHILD', 'FATHER', 'MOTHER', 'SPOUSE'] as const)
    assert.equal((await create({ ...other.input, relationship })).relationship, relationship);
  await prisma.base.personnelProfile.update({
    where: { id: other.parent.id },
    data: { status: 'REJECTED', organizationalStatus: 'REJECTED' },
  });
  await create(other.input, 'rejected parent status does not block a companion');
  for (const field of ['parentId', 'personId', 'relationship']) {
    const missing: Record<string, unknown> = { ...graph.input };
    delete missing[field];
    await http.check('POST', path, 400, `missing ${field}`, { token, body: missing });
    for (const method of ['POST', 'PATCH'])
      await http.check(
        method,
        method === 'POST' ? path : `${path}/{id}`,
        400,
        `null ${field} rejected`,
        {
          token,
          params: { id: primary.id },
          body: { ...(method === 'POST' ? graph.input : {}), [field]: null },
        },
      );
  }
  for (const [field, value] of [
    ['relationship', 'BROTHER'],
    ['parentId', 'bad'],
    ['personId', 'bad'],
    ['cityId', 'bad'],
    ['firstName', 'forbidden'],
    ['lastName', 'forbidden'],
    ['nationalCode', graph.person.nationalCode],
    ['phone', graph.person.phone],
    ['fatherName', 'forbidden'],
    ['gender', 'MALE'],
    ['birthDate', '2000-01-01'],
    ['person', graph.person],
  ] as const)
    for (const method of ['POST', 'PATCH'])
      await http.check(
        method,
        method === 'POST' ? path : `${path}/{id}`,
        400,
        `reject invalid/identity ${field}`,
        {
          token,
          params: { id: primary.id },
          body: { ...(method === 'POST' ? graph.input : {}), [field]: value },
        },
      );
  for (const field of ['parentId', 'personId'] as const) {
    for (const method of ['POST', 'PATCH'])
      await http.check(
        method,
        method === 'POST' ? path : `${path}/{id}`,
        method === 'PATCH' && field === 'personId' ? 400 : 404,
        `unknown ${field}; identity rebinding is forbidden`,
        {
          token,
          params: { id: primary.id },
          body: { ...(method === 'POST' ? graph.input : {}), [field]: randomUUID() },
        },
      );
    const deleted = await companionGraph(prisma);
    if (field === 'parentId')
      await prisma.client.personnelProfile.delete({ where: { id: deleted.parent.id } });
    else await prisma.client.person.delete({ where: { id: deleted.person.id } });
    for (const method of ['POST', 'PATCH'])
      await http.check(
        method,
        method === 'POST' ? path : `${path}/{id}`,
        method === 'PATCH' && field === 'personId' ? 400 : 404,
        `deleted ${field}; identity rebinding is forbidden`,
        {
          token,
          params: { id: primary.id },
          body: { ...(method === 'POST' ? deleted.input : {}), [field]: deleted.input[field] },
        },
      );
    if (field === 'parentId')
      await http.check('GET', `${path}/all`, 404, 'all rejects deleted parent', {
        token,
        query: { parentId: deleted.parent.id },
      });
  }
  for (const state of ['missing', 'inactive', 'deleted'] as const) {
    const invalid =
      state === 'missing'
        ? { id: randomUUID() }
        : await prisma.base.city.create({ data: referenceInput({ status: state !== 'inactive' }) });
    if (state === 'deleted') await prisma.client.city.delete({ where: { id: invalid.id } });
    for (const method of ['POST', 'PATCH'])
      await http.check(method, method === 'POST' ? path : `${path}/{id}`, 400, `${state} city`, {
        token,
        params: { id: primary.id },
        body: { ...(method === 'POST' ? graph.input : {}), cityId: invalid.id },
      });
  }
  await http.check(
    'DELETE',
    '/api/v1/admin/cities/{id}',
    409,
    'companion-only city use prevents soft deletion',
    { token, params: { id: city.id } },
  );
  await http.check(
    'PATCH',
    '/api/v1/admin/cities/{id}',
    200,
    'deactivation is allowed and retains companion city',
    { token, params: { id: city.id }, body: { status: false } },
  );
  const detail = await http.json<CompanionResponseDto>(
    'GET',
    `${path}/{id}`,
    200,
    'safe detail with historical inactive city',
    { token, params: { id: primary.id } },
  );
  assert.equal(detail.city?.id, city.id);
  assert.doesNotMatch(JSON.stringify(detail), /password|token|deletedAt|roleId|status/);
  const query = { parentId: graph.parent.id, personId: graph.person.id };
  for (const [field, value] of [
    ['parentId', graph.parent.id],
    ['personId', graph.person.id],
    ['cityId', city.id],
    ['relationship', 'CHILD'],
    ['nationalCode', graph.person.nationalCode],
    ['firstName', graph.person.firstName],
    ['lastName', graph.person.lastName],
  ]) {
    for (const endpoint of [path, `${path}/all`]) {
      const data = await http.json<CompanionResponseDto[] | { items: CompanionResponseDto[] }>(
        'GET',
        endpoint,
        200,
        `companion filter ${field}`,
        { token, query: { ...query, [field!]: value! } },
      );
      const rows = Array.isArray(data) ? data : data.items;
      assert.ok(rows.some((row) => row.id === primary.id));
      assert.ok(rows.every((row) => row.personId === graph.person.id));
    }
  }
  for (const search of [graph.person.nationalCode, graph.person.firstName, graph.person.lastName]) {
    const rows = await http.json<CompanionResponseDto[]>(
      'GET',
      `${path}/all`,
      200,
      'search related Person only',
      { token, query: { parentId: graph.parent.id, search } },
    );
    assert.ok(rows.some((row) => row.id === primary.id));
    assert.ok(rows.every((row) => row.personId === graph.person.id));
  }
  const unrelated = await http.json<CompanionResponseDto[]>(
    'GET',
    `${path}/all`,
    200,
    'parent code is not companion identity search',
    { token, query: { parentId: graph.parent.id, search: graph.parent.personnelCode } },
  );
  assert.equal(unrelated.length, 0);
  const combined = await http.json<{ items: CompanionResponseDto[]; meta: { total: number } }>(
    'GET',
    path,
    200,
    'combined identity and relationship filters with meta',
    {
      token,
      query: {
        ...query,
        cityId: city.id,
        relationship: 'CHILD',
        nationalCode: graph.person.nationalCode,
        firstName: graph.person.firstName,
        lastName: graph.person.lastName,
        limit: 1,
      },
    },
  );
  assert.equal(combined.meta.total, 1);
  assert.equal(combined.items[0]?.id, primary.id);
  for (const sortBy of [
    'createdAt',
    'updatedAt',
    'firstName',
    'lastName',
    'nationalCode',
    'relationship',
  ]) {
    const sorted = await http.json<CompanionResponseDto[]>(
      'GET',
      `${path}/all`,
      200,
      `allowlisted ${sortBy} sort`,
      { token, query: { ...query, sortBy, sortOrder: 'asc' } },
    );
    assert.ok(sorted.length >= 3);
    if (['firstName', 'lastName', 'nationalCode', 'relationship'].includes(sortBy))
      assert.deepEqual(
        sorted.map((row) => row.id),
        sorted.map((row) => row.id).sort(),
      );
  }
  for (const query of [
    {},
    { parentId: 'bad' },
    { parentId: graph.parent.id, page: 1 },
    { parentId: graph.parent.id, limit: 20 },
    { parentId: graph.parent.id, sortBy: 'password' },
    { parentId: graph.parent.id, relationship: 'BROTHER' },
  ])
    await http.check(
      'GET',
      `${path}/all`,
      400,
      'all requires valid parent and rejects invalid/pagination query',
      { token, query },
    );
  await http.check('GET', `${path}/all`, 404, 'unknown parent never lists all parents', {
    token,
    query: { parentId: randomUUID() },
  });
  const batch = await companionGraph(prisma);
  await prisma.base.personnelCompanion.createMany({
    data: Array.from({ length: 105 }, () => batch.input),
  });
  const all = await http.json<CompanionResponseDto[]>(
    'GET',
    `${path}/all`,
    200,
    'all returns 105 companions without silent cap',
    { token, query: { parentId: batch.parent.id } },
  );
  const page = await http.json<{
    items: CompanionResponseDto[];
    meta: { total: number; limit: number };
  }>('GET', path, 200, 'page returns 20 of 105', { token, query: { parentId: batch.parent.id } });
  assert.equal(all.length, 105);
  assert.equal(page.items.length, 20);
  assert.equal(page.meta.total, 105);
  const nextPage = await http.json<{ items: CompanionResponseDto[] }>(
    'GET',
    path,
    200,
    'second companion page',
    { token, query: { parentId: batch.parent.id, page: 2, limit: 20 } },
  );
  assert.equal(nextPage.items[0]?.id, all[20]?.id);
  const patch = (body: unknown) =>
    http.json<CompanionResponseDto>(
      'PATCH',
      `${path}/{id}`,
      200,
      'partial companion relation update',
      { token, params: { id: primary.id }, body },
    );
  assert.equal((await patch({})).cityId, city.id);
  assert.equal((await patch({ cityId: null })).city, null);
  const replacementCity = await prisma.base.city.create({ data: referenceInput() });
  assert.equal((await patch({ cityId: replacementCity.id })).city?.id, replacementCity.id);
  assert.equal((await patch({ parentId: other.parent.id })).parent.id, other.parent.id);
  await http.check(
    'PATCH',
    `${path}/{id}`,
    400,
    'security contract: personId reassignment rejected',
    { token, params: { id: primary.id }, body: { personId: other.person.id } },
  );
  assert.equal((await patch({ relationship: 'MOTHER' })).relationship, 'MOTHER');
  // Parent row lock before city lock is compatible with personnel reference updates.
  const race = await companionGraph(prisma);
  const raceCity = await prisma.base.city.create({ data: referenceInput() });
  await Promise.all([
    http.check('POST', path, 201, 'concurrent companion city assignment', {
      token,
      body: { ...race.input, cityId: raceCity.id },
    }),
    http.check(
      'PATCH',
      '/api/v1/admin/personnel/{id}',
      200,
      'concurrent parent city assignment has consistent lock order',
      { token, params: { id: race.parent.id }, body: { cityId: raceCity.id } },
    ),
  ]);
  const nullable = await companionGraph(prisma);
  await prisma.base.person.update({
    where: { id: nullable.person.id },
    data: { phone: null, fatherName: null, gender: null, birthDate: null },
  });
  const nulls = await create(nullable.input, 'null Person scalar projection');
  assert.equal(nulls.person.birthDate, null);
  assert.equal(nulls.person.gender, null);
  assert.equal(nulls.person.phone, null);
  assert.equal(nulls.person.fatherName, null);
  await http.check('DELETE', `${path}/{id}`, 200, 'soft delete companion only', {
    token,
    params: { id: primary.id },
  });
  assert.ok(
    (await prisma.base.personnelCompanion.findUniqueOrThrow({ where: { id: primary.id } }))
      .deletedAt,
  );
  for (const method of ['GET', 'PATCH', 'DELETE']) {
    await http.check(method, `${path}/{id}`, 404, 'deleted companion remains unavailable', {
      token,
      params: { id: primary.id },
      ...(method === 'PATCH' ? { body: {} } : {}),
    });
    await http.check(method, `${path}/{id}`, 404, 'unknown companion', {
      token,
      params: { id: randomUUID() },
      ...(method === 'PATCH' ? { body: {} } : {}),
    });
    await http.check(method, `${path}/{id}`, 400, 'invalid companion UUID', {
      token,
      params: { id: 'bad' },
      ...(method === 'PATCH' ? { body: {} } : {}),
    });
  }
  assert.deepEqual(
    await prisma.base.person.findUniqueOrThrow({ where: { id: graph.person.id } }),
    graph.person,
  );
  assert.deepEqual(
    await prisma.base.personnelProfile.findUniqueOrThrow({ where: { id: graph.parent.id } }),
    graph.parent,
  );
  assert.deepEqual(
    await prisma.base.user.findUniqueOrThrow({ where: { id: account.id } }),
    account,
  );
  assert.deepEqual(
    await prisma.base.websiteUser.findUniqueOrThrow({ where: { id: website.id } }),
    website,
  );
  const hiddenPerson = await companionGraph(prisma);
  const hidden = await create(hiddenPerson.input);
  await prisma.client.person.delete({ where: { id: hiddenPerson.person.id } });
  await http.check('GET', `${path}/{id}`, 404, 'deleted related Person hides companion', {
    token,
    params: { id: hidden.id },
  });
  assert.equal(
    (
      await http.json<CompanionResponseDto[]>(
        'GET',
        `${path}/all`,
        200,
        'deleted Person excluded from all',
        { token, query: { parentId: hiddenPerson.parent.id } },
      )
    ).length,
    0,
  );
  const hiddenParent = await companionGraph(prisma);
  const child = await create(hiddenParent.input);
  await http.check(
    'DELETE',
    '/api/v1/admin/personnel/{id}',
    200,
    'parent soft delete does not physically cascade companions',
    { token, params: { id: hiddenParent.parent.id } },
  );
  assert.equal(
    (await prisma.base.personnelCompanion.findUniqueOrThrow({ where: { id: child.id } })).deletedAt,
    null,
  );
  await http.check('GET', `${path}/{id}`, 404, 'deleted parent hides companion', {
    token,
    params: { id: child.id },
  });
  await http.check('GET', `${path}/all`, 404, 'all rejects deleted parent', {
    token,
    query: { parentId: hiddenParent.parent.id },
  });
  const legacyCity = await prisma.base.city.create({ data: referenceInput() });
  await prisma.base.personnelCompanion.update({
    where: { id: omitted.id },
    data: { cityId: legacyCity.id },
  });
  await prisma.client.city.delete({ where: { id: legacyCity.id } });
  const historical = await http.json<CompanionResponseDto>(
    'GET',
    `${path}/{id}`,
    200,
    'deleted historical city is null, ID retained',
    { token, params: { id: omitted.id } },
  );
  assert.equal(historical.city, null);
  assert.equal(historical.cityId, legacyCity.id);
  const web = await http.json<{ accessToken: string }>(
    'POST',
    '/api/v1/website/auth/login/password',
    200,
    'existing companion website account remains usable',
    { body: { nationalCode: graph.person.nationalCode, password: WEBSITE_PASSWORD } },
  );
  for (const [method, endpoint] of [
    ['POST', path],
    ['GET', path],
    ['GET', `${path}/all`],
    ['GET', `${path}/{id}`],
    ['PATCH', `${path}/{id}`],
    ['DELETE', `${path}/{id}`],
  ])
    await http.check(method!, endpoint!, 401, 'website cannot access companions', {
      token: web.accessToken,
      params: { id: primary.id },
    });
  await http.check(
    'POST',
    '/api/v1/website/auth/logout',
    200,
    'revoke own companion website fixture session',
    { token: web.accessToken },
  );
  await prisma.base.personnelCompanion.updateMany({
    where: { cityId: city.id },
    data: { deletedAt: new Date() },
  });
  await http.check(
    'DELETE',
    '/api/v1/admin/cities/{id}',
    200,
    'city becomes deletable after its companions are deleted',
    { token, params: { id: city.id } },
  );
}
