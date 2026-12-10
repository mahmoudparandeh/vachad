import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { PrismaService } from '@/prisma/prisma.service';
import type { PasswordService } from '@modules/auth/password.service';
import type { PersonResponseDto } from '@modules/persons/dto/person-response.dto';
import type { RuntimeHttp } from './runtime-http';
import { createCustomRole, createTestUser } from './auth.helper';
import { companionGraph } from './companion.factory';
import { personInput, WEBSITE_PASSWORD } from './identity.factory';
import { referenceInput } from './reference.factory';
import { runtimeUpload } from './runtime.factory';
import { selectRuntimeRole } from './role-auth-runtime';

interface RecordResponse {
  id: string;
  personId?: string;
  person: PersonResponseDto;
  updatedAt: string;
}
interface Tokens {
  accessToken: string;
}

/** Shared HTTP acceptance matrix for the source integration app and fresh compiled runtime. */
export async function verifyUnifiedPersons(
  http: RuntimeHttp,
  prisma: PrismaService,
  token: string,
  passwords: PasswordService,
) {
  const graph = await companionGraph(prisma);
  const role = await prisma.base.role.findUniqueOrThrow({ where: { slug: 'user' } });
  const hash = await passwords.hash(WEBSITE_PASSWORD);
  assert.equal(
    await prisma.base.rolePermission.count({
      where: {
        role: { slug: { in: ['admin', 'user'] } },
        permission: { slug: { startsWith: 'persons.' } },
        deletedAt: null,
      },
    }),
    0,
  );
  const endpoints = [
    {
      resource: 'personnel',
      key: 'personnel',
      business: () => ({ companyId: graph.employment.company.id, personnelCode: randomUUID() }),
      update: { status: 'APPROVED' },
      permission: 'personnel',
    },
    {
      resource: 'personnel-companions',
      key: 'companion',
      business: () => ({ parentId: graph.parent.id, relationship: 'CHILD' }),
      update: { relationship: 'SPOUSE' },
      permission: 'personnel-companions',
    },
    {
      resource: 'users',
      key: 'user',
      business: () => ({ roleId: role.id }),
      update: { roleId: role.id },
      permission: 'users',
    },
  ];
  const login = async (type: 'admin' | 'website', nationalCode: string) => {
    const result = await http.json<Tokens>(
      'POST',
      `/api/v1/${type === 'admin' ? 'admin/auth' : 'website/auth'}/login/password`,
      200,
      'isolated identity permission actor login',
      { body: { nationalCode, password: WEBSITE_PASSWORD } },
    );
    return type === 'admin'
      ? (await selectRuntimeRole(http, result, '/api/v1/admin/auth')).accessToken
      : result.accessToken;
  };
  const limited = async (grants: string[]) => {
    const custom = await createCustomRole(prisma, grants);
    const account = await createTestUser(prisma, { roleSlug: custom.slug });
    await prisma.base.user.update({ where: { id: account.id }, data: { password: hash } });
    return login('admin', account.nationalCode);
  };
  const lookup = '/api/v1/admin/persons/lookup';
  const beforeLookup = await prisma.base.person.findUniqueOrThrow({
    where: { id: graph.person.id },
  });
  const found = await http.json<{ exists: boolean; person: PersonResponseDto }>(
    'POST',
    lookup,
    200,
    'lookup exact safe actual identity',
    { token, body: { nationalCode: graph.person.nationalCode } },
  );
  assert.deepEqual(Object.keys(found).sort(), ['exists', 'person']);
  assert.deepEqual(
    Object.keys(found.person).sort(),
    [
      'id',
      'firstName',
      'lastName',
      'nationalCode',
      'fatherName',
      'phone',
      'gender',
      'birthDate',
    ].sort(),
  );
  assert.equal(found.person.birthDate, '2000-02-29');
  assert.equal(found.person.nationalCode, graph.person.nationalCode);
  assert.deepEqual(
    await prisma.base.person.findUnique({ where: { id: graph.person.id } }),
    beforeLookup,
  );
  const absentCode = personInput().nationalCode;
  const count = await prisma.base.person.count();
  assert.deepEqual(
    await http.json('POST', lookup, 200, 'absent lookup has no insert', {
      token,
      body: { nationalCode: absentCode },
    }),
    { exists: false, person: null },
  );
  assert.equal(await prisma.base.person.count(), count);
  const reserved = await prisma.base.person.create({
    data: { ...personInput(), birthDate: null, deletedAt: new Date() },
  });
  assert.deepEqual(
    await http.json('POST', lookup, 200, 'deleted identity is not disclosed', {
      token,
      body: { nationalCode: reserved.nationalCode },
    }),
    { exists: false, person: null },
  );
  await http.check('POST', lookup, 401, 'lookup requires authentication', {
    body: { nationalCode: absentCode },
  });
  const businessOnly = await limited([
    'files.upload',
    ...endpoints.flatMap((e) => [`${e.permission}.create`, `${e.permission}.update`]),
  ]);
  await http.check('POST', lookup, 403, 'business grants do not permit identity lookup', {
    token: businessOnly,
    body: { nationalCode: absentCode },
  });
  for (const body of [
    {},
    { nationalCode: null },
    { nationalCode: '1234567890' },
    { nationalCode: absentCode, password: 'forbidden' },
  ])
    await http.check('POST', lookup, 400, 'strict lookup validation', { token, body });

  for (const endpoint of endpoints) {
    const path = `/api/v1/admin/${endpoint.resource}`;
    const person = personInput({
      fatherName: 'Original',
      gender: 'OTHER',
      birthDate: '2000-02-29',
    });
    const business = endpoint.business();
    const created = await http.json<RecordResponse>(
      'POST',
      path,
      201,
      'unified new Person and business',
      { token, body: { person, [endpoint.key]: business } },
    );
    const personId = created.person.id;
    const identityBefore = await prisma.base.person.findUniqueOrThrow({ where: { id: personId } });
    assert.equal(created.person.nationalCode, person.nationalCode);
    assert.equal(created.person.fatherName, 'Original');
    if (endpoint.resource === 'users')
      assert.equal(
        (await prisma.base.user.findUniqueOrThrow({ where: { id: created.id } })).password,
        null,
      );
    const conflicting = personInput({
      nationalCode: person.nationalCode,
      firstName: 'Different',
      lastName: 'Submitted',
      fatherName: 'Ignored',
      birthDate: '1999-01-01',
    });
    const reused = await http.check(
      'POST',
      path,
      endpoint.resource === 'users' ? 409 : 201,
      'existing Person is authoritative; existing account conflicts',
      { token, body: { person: conflicting, [endpoint.key]: endpoint.business() } },
    );
    if (endpoint.resource !== 'users')
      assert.equal((await http.data<RecordResponse>(reused)).person.id, personId);
    assert.deepEqual(
      await prisma.base.person.findUnique({ where: { id: personId } }),
      identityBefore,
    );
    const other = await prisma.base.person.create({ data: { ...personInput(), birthDate: null } });
    await http.check('POST', path, 400, 'personId and nationalCode mismatch rejected', {
      token,
      body: { person, personId: other.id, [endpoint.key]: endpoint.business() },
    });
    await http.check(
      'POST',
      path,
      endpoint.resource === 'users' ? 409 : 201,
      'matching explicit selection accepted',
      { token, body: { person, personId, [endpoint.key]: endpoint.business() } },
    );
    await http.check('POST', path, 409, 'deleted national code remains reserved', {
      token,
      body: {
        person: personInput({ nationalCode: reserved.nationalCode }),
        [endpoint.key]: endpoint.business(),
      },
    });
    const phoneConflict = personInput({ phone: other.phone });
    await http.check('POST', path, 409, 'new Person phone uniqueness rolls back', {
      token,
      body: { person: phoneConflict, [endpoint.key]: endpoint.business() },
    });
    assert.equal(
      await prisma.base.person.findUnique({ where: { nationalCode: phoneConflict.nationalCode } }),
      null,
    );
    for (const body of [
      { person: { ...person, firstName: null }, [endpoint.key]: business },
      { person: { ...person, phone: 'invalid' }, [endpoint.key]: business },
      { person: { ...person, birthDate: '2000-02-30' }, [endpoint.key]: business },
      { person: { ...person, password: 'forbidden' }, [endpoint.key]: business },
      { person, [endpoint.key]: { ...business, password: 'forbidden' } },
      { person, [endpoint.key]: business, ...business },
      { person: [], [endpoint.key]: business },
    ])
      await http.check('POST', path, 400, 'nested create validation and mixed-shape rejection', {
        token,
        body,
      });
    await http.check('POST', path, 403, 'business create alone cannot resolve identity', {
      token: businessOnly,
      body: { person, [endpoint.key]: business },
    });

    const row = () =>
      endpoint.resource === 'users'
        ? prisma.base.user.findUniqueOrThrow({ where: { id: created.id } })
        : endpoint.resource === 'personnel'
          ? prisma.base.personnelProfile.findUniqueOrThrow({ where: { id: created.id } })
          : prisma.base.personnelCompanion.findUniqueOrThrow({ where: { id: created.id } });
    const patch = (
      body: unknown,
      expected = 200,
      access = token,
      scenario = 'unified partial update',
    ) =>
      http.check('PATCH', `${path}/{id}`, expected, scenario, {
        token: access,
        params: { id: created.id },
        body,
      });
    const businessBefore = await row();
    await patch({
      person: {
        firstName: 'IdentityOnly',
        fatherName: null,
        phone: null,
        gender: null,
        birthDate: null,
      },
    });
    assert.deepEqual(await row(), businessBefore);
    const identityOnly = await prisma.base.person.findUniqueOrThrow({ where: { id: personId } });
    assert.equal(identityOnly.phone, null);
    assert.equal(identityOnly.fatherName, null);
    await patch(
      { [endpoint.key]: endpoint.update },
      200,
      businessOnly,
      'business-only does not need persons.update',
    );
    assert.deepEqual(
      await prisma.base.person.findUnique({ where: { id: personId } }),
      identityOnly,
    );
    await patch(
      { person: {} },
      403,
      businessOnly,
      'even empty identity object requires persons.update',
    );
    await patch(
      { person: { firstName: 'Denied' }, [endpoint.key]: endpoint.update },
      403,
      businessOnly,
    );
    assert.deepEqual(
      await prisma.base.person.findUnique({ where: { id: personId } }),
      identityOnly,
    );
    await patch({ person: { lastName: 'BothChanged' }, [endpoint.key]: endpoint.update });
    const snapshot = await row();
    const identitySnapshot = await prisma.base.person.findUniqueOrThrow({
      where: { id: personId },
    });
    for (const field of ['phone', 'nationalCode'] as const) {
      await patch(
        { person: { [field]: other[field] }, [endpoint.key]: endpoint.update },
        409,
        token,
        'identity uniqueness rolls back business mutation',
      );
      assert.deepEqual(await row(), snapshot);
      assert.deepEqual(
        await prisma.base.person.findUnique({ where: { id: personId } }),
        identitySnapshot,
      );
    }
    for (const body of [
      { personId: other.id },
      { person: null },
      { [endpoint.key]: null },
      { person: { firstName: null } },
      { person: { nationalCode: null } },
      { person: { password: 'forbidden' } },
      { person: { personId: other.id } },
      { [endpoint.key]: { personId: other.id } },
      { [endpoint.key]: { password: 'forbidden' } },
      { person: { firstName: 'Valid' }, ...endpoint.update },
    ])
      await patch(
        body,
        400,
        token,
        'PATCH rejects null required, unknown, mixed and rebind fields',
      );
    await patch({});
    assert.deepEqual(await row(), snapshot);
    assert.deepEqual(
      await prisma.base.person.findUnique({ where: { id: personId } }),
      identitySnapshot,
    );
  }

  // Invalid final business references cannot leave an identity behind.
  const invalidBusiness = [
    ['personnel', 'personnel', { companyId: randomUUID(), personnelCode: randomUUID() }, 400],
    [
      'personnel',
      'personnel',
      { companyId: graph.employment.company.id, personnelCode: randomUUID(), cityId: randomUUID() },
      400,
    ],
    ['personnel-companions', 'companion', { parentId: randomUUID(), relationship: 'CHILD' }, 404],
    [
      'personnel-companions',
      'companion',
      { parentId: graph.parent.id, relationship: 'CHILD', cityId: randomUUID() },
      400,
    ],
    ['users', 'user', { roleId: randomUUID() }, 400],
  ] as const;
  for (const [resource, key, business, status] of invalidBusiness) {
    const person = personInput();
    await http.check(
      'POST',
      `/api/v1/admin/${resource}`,
      status,
      'invalid business reference leaves no orphan Person',
      { token, body: { person, [key]: business } },
    );
    assert.equal(
      await prisma.base.person.findUnique({ where: { nationalCode: person.nationalCode } }),
      null,
    );
  }
  const inactive = await prisma.base.city.create({ data: referenceInput({ status: false }) });
  await http.check(
    'POST',
    '/api/v1/admin/personnel-companions',
    400,
    'inactive optional reference rejected atomically',
    {
      token,
      body: {
        person: personInput(),
        companion: { parentId: graph.parent.id, relationship: 'CHILD', cityId: inactive.id },
      },
    },
  );
  const duplicateCode = personInput();
  await http.check(
    'POST',
    '/api/v1/admin/personnel',
    409,
    'business code conflict rolls back newly created identity',
    {
      token,
      body: {
        person: duplicateCode,
        personnel: { companyId: graph.parent.companyId, personnelCode: graph.parent.personnelCode },
      },
    },
  );
  assert.equal(
    await prisma.base.person.findUnique({ where: { nationalCode: duplicateCode.nationalCode } }),
    null,
  );

  const sharedInput = personInput();
  const concurrent = await Promise.all(
    endpoints.map((e) =>
      http.json<RecordResponse>(
        'POST',
        `/api/v1/admin/${e.resource}`,
        201,
        'concurrent national code resolution across all three routes',
        { token, body: { person: sharedInput, [e.key]: e.business() } },
      ),
    ),
  );
  const sharedId = concurrent[0]!.person.id;
  assert.ok(concurrent.every((r) => r.person.id === sharedId));
  assert.equal(
    await prisma.base.person.count({ where: { nationalCode: sharedInput.nationalCode } }),
    1,
  );
  const sharedAccount = await prisma.base.user.findUniqueOrThrow({ where: { personId: sharedId } });
  const existingBefore = await prisma.base.person.findUniqueOrThrow({
    where: { id: graph.person.id },
  });
  const reusedUser = await http.json<RecordResponse>(
    'POST',
    '/api/v1/admin/users',
    201,
    'new ADMIN account reuses existing Person and ignores conflicting valid submitted phone',
    {
      token,
      body: {
        person: personInput({
          nationalCode: graph.person.nationalCode,
          phone: sharedInput.phone ?? null,
        }),
        user: { roleId: role.id },
      },
    },
  );
  assert.equal(reusedUser.person.id, graph.person.id);
  assert.deepEqual(
    await prisma.base.person.findUnique({ where: { id: graph.person.id } }),
    existingBefore,
  );
  const codeRace = randomUUID();
  const racers = [personInput(), personInput()];
  const raceResponses = await Promise.all(
    racers.map((person) =>
      fetch(`${http.baseUrl}/api/v1/admin/personnel`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          person,
          personnel: { companyId: graph.parent.companyId, personnelCode: codeRace },
        }),
        signal: AbortSignal.timeout(15000),
      }),
    ),
  );
  assert.deepEqual(raceResponses.map((r) => r.status).sort(), [201, 409]);
  raceResponses.forEach((response) =>
    http.cases.push({
      method: 'POST',
      path: '/api/v1/admin/personnel',
      scenario: 'concurrent company code conflict has no orphan identity',
      expected: response.status,
      actual: response.status,
    }),
  );
  assert.equal(
    await prisma.base.person.count({
      where: { nationalCode: { in: racers.map((p) => p.nationalCode) } },
    }),
    1,
  );
  const website = await prisma.base.websiteUser.create({
    data: { personId: sharedId, password: hash },
  });
  const webToken = await login('website', sharedInput.nationalCode);
  await http.check('POST', lookup, 401, 'WEBSITE token cannot access ADMIN identity lookup', {
    token: webToken,
    body: { nationalCode: sharedInput.nationalCode },
  });
  for (const e of endpoints)
    await http.check(
      'POST',
      `/api/v1/admin/${e.resource}`,
      401,
      'WEBSITE cannot provision ADMIN business resources',
      { token: webToken, body: { person: personInput(), [e.key]: e.business() } },
    );
  const owners = [{ userId: sharedAccount.id }, { websiteUserId: website.id }];
  const proofs = [];
  for (const owner of owners) {
    proofs.push(
      await prisma.base.otpVerification.create({
        data: {
          ...owner,
          phone: sharedInput.phone!,
          codeHash: randomUUID(),
          purpose: 'LOGIN',
          expiresAt: new Date(Date.now() + 600000),
        },
      }),
    );
    await prisma.base.authChallenge.create({
      data: {
        ...owner,
        tokenHash: randomUUID(),
        purpose: 'FIRST_PASSWORD_SETUP',
        expiresAt: new Date(Date.now() + 600000),
      },
    });
  }
  const patchShared = (identity: unknown) =>
    http.check(
      'PATCH',
      '/api/v1/admin/personnel/{id}',
      200,
      'shared identity update preserves independent accounts and sessions',
      { token, params: { id: concurrent[0]!.id }, body: { person: identity } },
    );
  await patchShared({
    firstName: 'Reflected',
    phone: sharedInput.phone,
    nationalCode: sharedInput.nationalCode,
  });
  assert.equal(
    await prisma.base.otpVerification.count({
      where: { id: { in: proofs.map((p) => p.id) }, consumedAt: null },
    }),
    2,
  );
  for (let index = 0; index < endpoints.length; index++) {
    const reflected = await http.json<RecordResponse>(
      'GET',
      `/api/v1/admin/${endpoints[index]!.resource}/{id}`,
      200,
      'shared identity automatically reflects through relation reads',
      { token, params: { id: concurrent[index]!.id } },
    );
    assert.equal(reflected.person.firstName, 'Reflected');
  }
  const me = await http.json<{ firstName: string }>(
    'GET',
    '/api/v1/website/auth/me',
    200,
    'shared identity reflects in WEBSITE account',
    { token: webToken },
  );
  assert.equal(me.firstName, 'Reflected');
  await patchShared({ phone: personInput().phone });
  assert.equal(
    await prisma.base.otpVerification.count({
      where: { id: { in: proofs.map((p) => p.id) }, consumedAt: null },
    }),
    0,
  );
  assert.equal(
    await prisma.base.authChallenge.count({ where: { OR: owners, consumedAt: null } }),
    0,
  );
  assert.deepEqual(
    await prisma.base.user.findUnique({ where: { id: sharedAccount.id } }),
    sharedAccount,
  );
  assert.deepEqual(
    await prisma.base.websiteUser.findUnique({ where: { id: website.id } }),
    website,
  );
  await http.check(
    'GET',
    '/api/v1/website/auth/me',
    200,
    'sensitive identity edit preserves website session',
    { token: webToken },
  );
  for (const index of [1, 2]) {
    const pending = await Promise.all(
      owners.map((owner) =>
        prisma.base.authChallenge.create({
          data: {
            ...owner,
            tokenHash: randomUUID(),
            purpose: 'FORGOT_PASSWORD',
            expiresAt: new Date(Date.now() + 600000),
          },
        }),
      ),
    );
    await http.check(
      'PATCH',
      `/api/v1/admin/${endpoints[index]!.resource}/{id}`,
      200,
      'sensitive national code edits invalidate both account proofs through each business API',
      {
        token,
        params: { id: concurrent[index]!.id },
        body: { person: { nationalCode: personInput().nationalCode } },
      },
    );
    assert.equal(
      await prisma.base.authChallenge.count({
        where: { id: { in: pending.map((p) => p.id) }, consumedAt: null },
      }),
      0,
    );
    assert.deepEqual(
      await prisma.base.user.findUnique({ where: { id: sharedAccount.id } }),
      sharedAccount,
    );
    assert.deepEqual(
      await prisma.base.websiteUser.findUnique({ where: { id: website.id } }),
      website,
    );
  }
  const currentShared = await prisma.base.person.findUniqueOrThrow({ where: { id: sharedId } });
  const readOnly = await limited(['persons.read', 'personnel.create']);
  await http.check(
    'POST',
    '/api/v1/admin/personnel',
    201,
    'read permission suffices for existing identity reuse',
    {
      token: readOnly,
      body: {
        person: { ...sharedInput, nationalCode: currentShared.nationalCode },
        personnel: endpoints[0]!.business(),
      },
    },
  );
  const deniedNew = personInput();
  await http.check(
    'POST',
    '/api/v1/admin/personnel',
    403,
    'new identity requires explicit persons.create',
    { token: readOnly, body: { person: deniedNew, personnel: endpoints[0]!.business() } },
  );
  assert.equal(
    await prisma.base.person.findUnique({ where: { nationalCode: deniedNew.nationalCode } }),
    null,
  );

  // Existing uploaded images remain account resources with an explicit ownership check.
  const uploaded = await http.json<{ id: string }>(
    'POST',
    '/api/v1/admin/files',
    201,
    'upload image for unified account avatar',
    { token, form: runtimeUpload('PRIVATE') },
  );
  const avatarUser = await http.json<RecordResponse>(
    'POST',
    '/api/v1/admin/users',
    201,
    'attach caller-owned image to account',
    {
      token,
      body: { person: personInput(), user: { roleId: role.id, avatarFileId: uploaded.id } },
    },
  );
  await http.check('PATCH', '/api/v1/admin/users/{id}', 403, 'cannot steal an assigned avatar', {
    token,
    params: { id: sharedAccount.id },
    body: { user: { avatarFileId: uploaded.id } },
  });
  await http.check(
    'PATCH',
    '/api/v1/admin/users/{id}',
    200,
    'explicit nested status uses existing revocation behavior',
    { token, params: { id: avatarUser.id }, body: { user: { status: 'INACTIVE' } } },
  );
  const statusOnlyDenied = await limited(['users.update', 'files.upload']);
  await http.check(
    'PATCH',
    '/api/v1/admin/users/{id}',
    400,
    'nested status preserves unchanged-status rejection',
    { token, params: { id: avatarUser.id }, body: { user: { status: 'INACTIVE' } } },
  );
  await http.check(
    'PATCH',
    '/api/v1/admin/users/{id}',
    403,
    'nested status requires dedicated capability',
    {
      token: statusOnlyDenied,
      params: { id: avatarUser.id },
      body: { user: { status: 'ACTIVE' } },
    },
  );
}
