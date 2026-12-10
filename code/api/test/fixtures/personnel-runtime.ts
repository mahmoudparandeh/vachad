import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { PrismaService } from '@/prisma/prisma.service';
import type { PersonnelResponseDto } from '@modules/personnel/dto/personnel-response.dto';
import type { PasswordService } from '@modules/auth/password.service';
import type { RuntimeHttp } from './runtime-http';
import { personnelGraph } from './personnel.factory';
import { referenceInput } from './reference.factory';
import { identityCompany, WEBSITE_PASSWORD } from './identity.factory';

/** Real HTTP acceptance matrix, shared by integration tests and the compiled-app harness. */
export async function verifyPersonnel(
  http: RuntimeHttp,
  prisma: PrismaService,
  token: string,
  passwords: PasswordService,
) {
  const path = '/api/v1/admin/personnel';
  const graph = await personnelGraph(prisma);
  const beforePerson = await prisma.base.person.findUniqueOrThrow({
    where: { id: graph.person.id },
  });
  const beforeCompany = await prisma.base.company.findUniqueOrThrow({
    where: { id: graph.company.id },
  });
  const refs = {
    city: await prisma.base.city.create({ data: referenceInput() }),
    unit: await prisma.base.unit.create({ data: referenceInput() }),
    position: await prisma.base.position.create({ data: referenceInput() }),
    field: await prisma.base.field.create({ data: referenceInput() }),
  };
  const refIds = {
    cityId: refs.city.id,
    unitId: refs.unit.id,
    positionId: refs.position.id,
    fieldId: refs.field.id,
  };
  const create = (
    body: unknown,
    expected = 201,
    scenario = 'create existing identity employment',
  ) => http.json<PersonnelResponseDto>('POST', path, expected, scenario, { token, body });
  const defaults = await create({
    ...graph.input,
    personnelCode: ` ${graph.input.personnelCode} `,
  });
  assert.equal(defaults.personnelCode, graph.input.personnelCode);
  assert.equal(defaults.status, 'UNDER_REVIEW');
  assert.equal(defaults.organizationalStatus, 'UNDER_REVIEW');
  assert.equal(defaults.city, null);
  assert.equal(defaults.unit, null);
  assert.equal(defaults.position, null);
  assert.equal(defaults.field, null);
  assert.deepEqual(defaults.person, {
    fatherName: graph.person.fatherName,
    gender: graph.person.gender,
    birthDate: graph.person.birthDate?.toISOString().slice(0, 10) ?? null,
    id: graph.person.id,
    firstName: graph.person.firstName,
    lastName: graph.person.lastName,
    nationalCode: graph.person.nationalCode,
    phone: graph.person.phone,
  });
  assert.deepEqual(defaults.company, {
    id: graph.company.id,
    name: graph.company.name,
    type: graph.company.type,
  });
  const full = await create({
    ...graph.input,
    personnelCode: randomUUID(),
    ...refIds,
    status: 'APPROVED',
    organizationalStatus: 'REJECTED',
  });
  for (const [model, row] of Object.entries(refs))
    assert.deepEqual(full[model as keyof typeof refs], { id: row.id, name: row.name });
  const explicit = await create({
    ...graph.input,
    personnelCode: randomUUID(),
    cityId: null,
    unitId: null,
    positionId: null,
    fieldId: null,
  });
  assert.equal(explicit.cityId, null);
  await http.check('POST', path, 409, 'duplicate company/code', { token, body: graph.input });
  const otherCompany = await identityCompany(prisma);
  const other = await create({ ...graph.input, companyId: otherCompany.id });
  assert.equal(other.personId, defaults.personId);
  // Existing person is allowed several employments even in the same company.
  assert.equal(full.personId, defaults.personId);
  const inactiveCompany = await identityCompany(prisma);
  await prisma.base.company.update({ where: { id: inactiveCompany.id }, data: { status: false } });
  const inactive = await create({ ...graph.input, companyId: inactiveCompany.id });
  assert.equal(inactive.companyId, inactiveCompany.id);

  for (const field of [
    'personId',
    'companyId',
    'personnelCode',
    'status',
    'organizationalStatus',
  ]) {
    await http.check('POST', path, 400, `null ${field} rejected`, {
      token,
      body: { ...graph.input, personnelCode: randomUUID(), [field]: null },
    });
    await http.check('PATCH', `${path}/{id}`, 400, `PATCH null ${field} rejected`, {
      token,
      params: { id: full.id },
      body: { [field]: null },
    });
  }
  for (const [field, value] of [
    ['status', 'ACTIVE'],
    ['organizationalStatus', 'pending'],
    ['cityId', 'bad'],
    ['personnelCode', ' '],
    ['personnelCode', 'x'.repeat(51)],
    ['firstName', 'forbidden'],
    ['person', graph.person],
    ['unknown', true],
  ] as const)
    await http.check('POST', path, 400, `invalid ${field}`, {
      token,
      body: { ...graph.input, personnelCode: randomUUID(), [field]: value },
    });
  for (const field of ['personId', 'companyId', 'personnelCode']) {
    const body: Record<string, unknown> = { ...graph.input };
    delete body[field];
    await http.check('POST', path, 400, `missing required ${field}`, { token, body });
  }
  for (const field of [
    'personId',
    'firstName',
    'lastName',
    'nationalCode',
    'phone',
    'fatherName',
    'birthDate',
    'gender',
  ])
    await http.check('PATCH', `${path}/{id}`, 400, `identity ${field} is immutable`, {
      token,
      params: { id: full.id },
      body: { [field]: graph.person.id },
    });
  for (const [field, expected] of [
    ['personId', 404],
    ['companyId', 400],
  ] as const) {
    await http.check('POST', path, expected, `unknown ${field}`, {
      token,
      body: { ...graph.input, [field]: randomUUID() },
    });
    const deleted = await personnelGraph(prisma);
    if (field === 'personId')
      await prisma.client.person.delete({ where: { id: deleted.person.id } });
    else await prisma.client.company.delete({ where: { id: deleted.company.id } });
    await http.check('POST', path, expected, `deleted ${field}`, { token, body: deleted.input });
  }
  await http.check('PATCH', `${path}/{id}`, 400, 'unknown target company', {
    token,
    params: { id: full.id },
    body: { companyId: randomUUID() },
  });
  const deletedCompany = await identityCompany(prisma);
  await prisma.client.company.delete({ where: { id: deletedCompany.id } });
  await http.check('PATCH', `${path}/{id}`, 400, 'deleted target company', {
    token,
    params: { id: full.id },
    body: { companyId: deletedCompany.id },
  });
  for (const [model, resource] of [
    ['city', 'cities'],
    ['unit', 'units'],
    ['position', 'positions'],
    ['field', 'fields'],
  ] as const) {
    const delegate = prisma.base[model] as PrismaService['base']['city'];
    for (const state of ['missing', 'inactive', 'deleted'] as const) {
      const ref =
        state === 'missing'
          ? { id: randomUUID() }
          : await delegate.create({ data: referenceInput({ status: state !== 'inactive' }) });
      if (state === 'deleted')
        await delegate.update({ where: { id: ref.id }, data: { deletedAt: new Date() } });
      const data = { [`${model}Id`]: ref.id };
      await http.check('POST', path, 400, `${state} ${model} assignment`, {
        token,
        body: { ...graph.input, personnelCode: randomUUID(), ...data },
      });
      await http.check('PATCH', `${path}/{id}`, 400, `PATCH ${state} ${model}`, {
        token,
        params: { id: full.id },
        body: data,
      });
    }
    await http.check(
      'DELETE',
      `/api/v1/admin/${resource}/{id}`,
      409,
      'personnel in-use reference guard',
      { token, params: { id: refs[model].id } },
    );
    await http.check(
      'PATCH',
      `/api/v1/admin/${resource}/{id}`,
      200,
      'reference deactivation preserves historical link',
      { token, params: { id: refs[model].id }, body: { status: false } },
    );
    const historical = await http.json<PersonnelResponseDto>(
      'GET',
      `${path}/{id}`,
      200,
      'inactive historical reference is retained',
      { token, params: { id: full.id } },
    );
    assert.equal(historical[model]?.id, refs[model].id);
  }
  const filters: Array<[string, string]> = [
    ['personId', graph.person.id],
    ['companyId', graph.company.id],
    ['personnelCode', full.personnelCode],
    ['nationalCode', graph.person.nationalCode],
    ['firstName', graph.person.firstName],
    ['lastName', graph.person.lastName],
    ...Object.entries(refIds),
    ['status', 'APPROVED'],
    ['organizationalStatus', 'REJECTED'],
  ];
  for (const [field, value] of filters) {
    for (const endpoint of [path, `${path}/all`]) {
      const result = await http.json<{ items: PersonnelResponseDto[] } | PersonnelResponseDto[]>(
        'GET',
        endpoint,
        200,
        `filter ${field}`,
        { token, query: { personId: graph.person.id, [field]: value } },
      );
      const rows = Array.isArray(result) ? result : result.items;
      assert.ok(
        rows.some((row) => row.id === full.id),
        `filter ${field}`,
      );
      if (
        field in refIds ||
        ['companyId', 'personnelCode', 'status', 'organizationalStatus'].includes(field)
      )
        assert.ok(rows.every((row) => row[field as keyof PersonnelResponseDto] === value));
    }
  }
  for (const search of [
    graph.person.nationalCode,
    graph.person.firstName,
    graph.person.lastName,
    full.personnelCode,
  ]) {
    const found = await http.json<PersonnelResponseDto[]>(
      'GET',
      `${path}/all`,
      200,
      'relationship-aware identity/code search',
      { token, query: { search, personId: graph.person.id } },
    );
    assert.ok(found.some((row) => row.id === full.id));
  }
  const combined = await http.json<{ items: PersonnelResponseDto[]; meta: { total: number } }>(
    'GET',
    path,
    200,
    'combined filters and pagination meta',
    {
      token,
      query: {
        ...refIds,
        personId: graph.person.id,
        status: 'APPROVED',
        organizationalStatus: 'REJECTED',
        nationalCode: graph.person.nationalCode,
        firstName: graph.person.firstName,
        lastName: graph.person.lastName,
        companyId: graph.company.id,
        personnelCode: full.personnelCode,
        limit: 1,
      },
    },
  );
  assert.equal(combined.meta.total, 1);
  assert.equal(combined.items[0]?.id, full.id);
  for (const sortBy of [
    'firstName',
    'lastName',
    'nationalCode',
    'personnelCode',
    'createdAt',
    'updatedAt',
  ]) {
    const rows = await http.json<PersonnelResponseDto[]>(
      'GET',
      `${path}/all`,
      200,
      `stable ${sortBy} sorting`,
      { token, query: { personId: graph.person.id, sortBy, sortOrder: 'asc' } },
    );
    const values = rows.map((row) =>
      ['firstName', 'lastName', 'nationalCode'].includes(sortBy)
        ? row.person[sortBy as 'firstName']
        : row[sortBy as 'personnelCode'],
    );
    assert.deepEqual(values, [...values].sort());
  }
  for (const query of [
    { sortBy: 'password' },
    { sortOrder: 'random' },
    { status: 'ACTIVE' },
    { cityId: 'bad' },
    { page: 0 },
    { limit: 101 },
  ])
    await http.check('GET', path, 400, 'invalid query allowlist/enum/pagination', { token, query });
  await http.check('GET', `${path}/all`, 400, 'all rejects page/limit', {
    token,
    query: { page: 1, limit: 20 },
  });

  const prefix = randomUUID();
  await prisma.base.personnelProfile.createMany({
    data: Array.from({ length: 105 }, (_, i) => ({
      ...graph.input,
      personnelCode: `${prefix}-${String(i).padStart(3, '0')}`,
    })),
  });
  const all = await http.json<PersonnelResponseDto[]>(
    'GET',
    `${path}/all`,
    200,
    'all returns 105 rows without silent cap',
    { token, query: { search: prefix, sortBy: 'personnelCode', sortOrder: 'asc' } },
  );
  const paged = await http.json<{
    items: PersonnelResponseDto[];
    meta: { total: number; page: number; limit: number };
  }>('GET', path, 200, 'default page is 20 of 105', {
    token,
    query: { search: prefix, sortBy: 'personnelCode', sortOrder: 'asc' },
  });
  assert.equal(all.length, 105);
  assert.equal(paged.items.length, 20);
  assert.equal(paged.meta.total, 105);
  const second = await http.json<{ items: PersonnelResponseDto[] }>(
    'GET',
    path,
    200,
    'second page uses deterministic offset',
    {
      token,
      query: { search: prefix, page: 2, limit: 20, sortBy: 'personnelCode', sortOrder: 'asc' },
    },
  );
  assert.equal(second.items[0]?.id, all[20]?.id);

  const patch = (body: unknown) =>
    http.json<PersonnelResponseDto>('PATCH', `${path}/{id}`, 200, 'independent partial change', {
      token,
      params: { id: full.id },
      body,
    });
  const same = await patch({});
  assert.equal(same.organizationalStatus, 'REJECTED');
  assert.equal(same.cityId, full.cityId);
  const changed = await patch({ status: 'REJECTED' });
  assert.equal(changed.organizationalStatus, 'REJECTED');
  const org = await patch({ organizationalStatus: 'APPROVED' });
  assert.equal(org.status, 'REJECTED');
  const cleared = await patch({ cityId: null, unitId: null, positionId: null, fieldId: null });
  assert.equal(cleared.city, null);
  assert.equal(cleared.unitId, null);
  assert.equal(cleared.positionId, null);
  assert.equal(cleared.fieldId, null);
  const target = await create({
    ...graph.input,
    personnelCode: full.personnelCode,
    companyId: otherCompany.id,
  });
  await http.check(
    'PATCH',
    `${path}/{id}`,
    409,
    'company-only update checks effective code uniqueness',
    { token, params: { id: full.id }, body: { companyId: target.companyId } },
  );
  const moveCompany = await identityCompany(prisma);
  const moved = await patch({ companyId: moveCompany.id, personnelCode: ' MOVED ' });
  assert.equal(moved.personnelCode, 'MOVED');
  assert.equal(moved.companyId, moveCompany.id);
  // Race requests go through actual HTTP; uniqueness comes from the composite DB constraint.
  const race = { ...graph.input, personnelCode: randomUUID() };
  const raceResponses = await Promise.all([
    fetch(`${http.baseUrl}${path}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(race),
    }),
    fetch(`${http.baseUrl}${path}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(race),
    }),
  ]);
  assert.deepEqual(raceResponses.map((r) => r.status).sort(), [201, 409]);
  const raceRows = await Promise.all([
    create({ ...graph.input, personnelCode: randomUUID() }),
    create({ ...graph.input, personnelCode: randomUUID() }),
  ]);
  const raceCode = randomUUID();
  const updates = await Promise.all(
    raceRows.map((row) =>
      fetch(`${http.baseUrl}${path}/${row.id}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ personnelCode: raceCode }),
      }),
    ),
  );
  assert.deepEqual(updates.map((r) => r.status).sort(), [200, 409]);
  for (const method of ['GET', 'PATCH', 'DELETE']) {
    await http.check(method, `${path}/{id}`, 404, 'missing profile', {
      token,
      params: { id: randomUUID() },
      ...(method === 'PATCH' ? { body: {} } : {}),
    });
    await http.check(method, `${path}/{id}`, 400, 'invalid profile UUID', {
      token,
      params: { id: 'bad' },
      ...(method === 'PATCH' ? { body: {} } : {}),
    });
  }
  const detail = await http.json<PersonnelResponseDto>(
    'GET',
    `${path}/{id}`,
    200,
    'safe detail projection',
    { token, params: { id: defaults.id } },
  );
  assert.doesNotMatch(JSON.stringify(detail), /password|token|deletedAt|roleId/);
  await http.check('DELETE', `${path}/{id}`, 200, 'soft delete employment only', {
    token,
    params: { id: defaults.id },
  });
  assert.ok(
    (await prisma.base.personnelProfile.findUniqueOrThrow({ where: { id: defaults.id } }))
      .deletedAt,
  );
  for (const method of ['GET', 'PATCH', 'DELETE'])
    await http.check(method, `${path}/{id}`, 404, 'deleted profile remains unavailable', {
      token,
      params: { id: defaults.id },
      ...(method === 'PATCH' ? { body: {} } : {}),
    });
  await http.check('POST', path, 409, 'deleted code remains reserved', {
    token,
    body: graph.input,
  });
  assert.deepEqual(
    await prisma.base.person.findUniqueOrThrow({ where: { id: graph.person.id } }),
    beforePerson,
  );
  assert.deepEqual(
    await prisma.base.company.findUniqueOrThrow({ where: { id: graph.company.id } }),
    beforeCompany,
  );
  const hidden = await personnelGraph(prisma);
  const hiddenProfile = await create(hidden.input);
  await prisma.client.person.delete({ where: { id: hidden.person.id } });
  await http.check('GET', `${path}/{id}`, 404, 'deleted nested person hides profile', {
    token,
    params: { id: hiddenProfile.id },
  });
  const hiddenList = await http.json<PersonnelResponseDto[]>(
    'GET',
    `${path}/all`,
    200,
    'deleted nested person excluded from collections',
    { token, query: { personId: hidden.person.id } },
  );
  assert.equal(hiddenList.length, 0);
  const hiddenCompany = await personnelGraph(prisma);
  const hiddenCompanyProfile = await create(hiddenCompany.input);
  await prisma.client.company.delete({ where: { id: hiddenCompany.company.id } });
  await http.check('GET', `${path}/{id}`, 404, 'deleted nested company hides profile', {
    token,
    params: { id: hiddenCompanyProfile.id },
  });
  // Model historical bad data directly only in isolated fixtures; safe mapper must not leak it.
  const oldCity = await prisma.base.city.create({ data: referenceInput() });
  await prisma.base.personnelProfile.update({
    where: { id: full.id },
    data: { cityId: oldCity.id },
  });
  await prisma.client.city.delete({ where: { id: oldCity.id } });
  const historical = await http.json<PersonnelResponseDto>(
    'GET',
    `${path}/{id}`,
    200,
    'deleted historical reference is null, stored ID retained',
    { token, params: { id: full.id } },
  );
  assert.equal(historical.city, null);
  assert.equal(historical.cityId, oldCity.id);
  const website = await personnelGraph(prisma);
  await prisma.base.websiteUser.create({
    data: { personId: website.person.id, password: await passwords.hash(WEBSITE_PASSWORD) },
  });
  const web = await http.json<{ accessToken: string }>(
    'POST',
    '/api/v1/website/auth/login/password',
    200,
    'website fixture session',
    { body: { nationalCode: website.person.nationalCode, password: WEBSITE_PASSWORD } },
  );
  for (const [method, endpoint] of [
    ['POST', path],
    ['GET', path],
    ['GET', `${path}/all`],
    ['GET', `${path}/{id}`],
    ['PATCH', `${path}/{id}`],
    ['DELETE', `${path}/{id}`],
  ]) {
    await http.check(method!, endpoint!, 401, 'website context denied personnel access', {
      token: web.accessToken,
      params: { id: full.id },
    });
    await http.check(method!, endpoint!, 401, 'unauthenticated personnel access denied', {
      params: { id: full.id },
    });
  }
  await http.check(
    'POST',
    '/api/v1/website/auth/logout',
    200,
    'revoke own website fixture session',
    { token: web.accessToken },
  );
  await prisma.base.personnelProfile.updateMany({
    where: { personId: graph.person.id, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  for (const [model, resource] of [
    ['city', 'cities'],
    ['unit', 'units'],
    ['position', 'positions'],
    ['field', 'fields'],
  ] as const) {
    await http.check(
      'DELETE',
      `/api/v1/admin/${resource}/{id}`,
      200,
      'reference no longer used by nondeleted personnel',
      { token, params: { id: refs[model].id } },
    );
  }
}
