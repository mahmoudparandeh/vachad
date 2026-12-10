import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import type { OpenAPIObject } from '@nestjs/swagger';
import type { AuthConfig, SwaggerConfig, ThrottleConfig } from '@config/configuration';
import type { ReferenceModel } from '@modules/reference-data/reference.service';
import type { PrismaService } from '@/prisma/prisma.service';
import type * as AppModuleType from '@/app.module';
import type * as BootstrapType from '@/bootstrap';
import type * as PrismaModuleType from '@/prisma/prisma.service';
import type * as PasswordModuleType from '@modules/auth/password.service';
import type * as OtpProviderType from '@modules/otp/otp-provider.interface';
import type * as ReferenceSeedType from '@/scripts/reference-data.seed';
import type * as CompanySeedType from '@/scripts/company-data.seed';
import { RuntimeHttp } from './fixtures/runtime-http';
import { TestOtpProvider } from './fixtures/otp.helper';
import { ensureRbac } from './fixtures/auth.helper';
import { referenceBatch, referenceInput } from './fixtures/reference.factory';
import type { ReferenceCollection, ReferenceRecord } from './fixtures/reference.factory';
import {
  runtimeAccount,
  runtimeRoleInput,
  runtimeUpload,
  runtimeUserInput,
  RUNTIME_NEW_PASSWORD,
  RUNTIME_PASSWORD,
} from './fixtures/runtime.factory';
import { PNG_BUFFER } from './fixtures/file.helper';
import globalSetup from './global-setup-e2e';
import { verifyCompanies } from './fixtures/company-runtime';
import { ALL_PERMISSION_SLUGS } from '@common/constants/rbac.constants';
import { verifyIdentityAuth } from './fixtures/identity-runtime';
import { verifyPersonnel } from './fixtures/personnel-runtime';
import { verifyCompanions } from './fixtures/companion-runtime';
import { verifyUnifiedPersons } from './fixtures/unified-person-runtime';
import { selectRuntimeRole } from './fixtures/role-auth-runtime';
import { verifyMultiRoleAuth } from './fixtures/multi-role-runtime';

interface Tokens {
  accessToken: string;
  refreshToken: string;
}
interface RuntimeUser {
  id: string;
  firstName: string;
  nationalCode: string;
  phone: string;
  deletedAt: string | null;
}
interface RuntimeRole {
  id: string;
  slug: string;
  name: string;
  permissions: Array<{ id: string; slug: string }>;
}
interface RuntimeFile {
  id: string;
  filename: string;
  size: number;
  visibility: string;
}

async function references(http: RuntimeHttp, prisma: PrismaService, token: string) {
  const resources: Array<[string, ReferenceModel]> = [
    ['cities', 'city'],
    ['fields', 'field'],
    ['units', 'unit'],
    ['positions', 'position'],
  ];
  for (const [resource, model] of resources) {
    const delegate = prisma.base[model] as PrismaService['base']['city'];
    const path = `/api/v1/admin/${resource}`;
    const prefix = randomUUID();
    const rootInput = referenceInput({ name: `${prefix} A` });
    const root = await http.json<ReferenceRecord>(
      'POST',
      path,
      201,
      'create normalized active root',
      {
        token,
        body: { ...rootInput, name: `  ${rootInput.name}  ` },
      },
    );
    assert.equal(root.name, rootInput.name);
    assert.equal(root.status, true);
    assert.equal(root.parentId, null);
    await http.check('POST', path, 409, 'duplicate sibling name', { token, body: rootInput });
    await http.check('POST', path, 400, 'invalid boolean body type', {
      token,
      body: { ...referenceInput(), status: 'false' },
    });
    const child = await http.json<ReferenceRecord>('POST', path, 201, 'create child', {
      token,
      body: referenceInput({ name: `${prefix} B`, parentId: root.id }),
    });
    const grandchild = await http.json<ReferenceRecord>('POST', path, 201, 'create grandchild', {
      token,
      body: referenceInput({ name: `${prefix} C`, parentId: child.id }),
    });
    const inactive = await http.json<ReferenceRecord>('POST', path, 201, 'explicit inactive root', {
      token,
      body: referenceInput({ name: `${prefix} D`, status: false }),
    });
    const defaults = await http.json<ReferenceCollection>(
      'GET',
      path,
      200,
      'Swagger omitted query defaults',
      { token },
    );
    assert.equal(defaults.meta?.page, 1);
    assert.equal(defaults.meta?.limit, 20);
    assert.ok(defaults.items.length <= 20);
    const queries: Array<[string, Record<string, string | number | boolean>, number]> = [
      ['search and asc name sort', { search: prefix, sortBy: 'name', sortOrder: 'asc' }, 4],
      ['boolean false string', { search: prefix, status: 'false' }, 1],
      ['boolean true string', { search: prefix, status: 'true' }, 3],
      ['root null string', { search: prefix, parentId: 'null' }, 2],
      ['direct child UUID', { parentId: root.id }, 1],
      [
        'hierarchical true string',
        { search: prefix, hierarchical: 'true', sortBy: 'name', sortOrder: 'asc' },
        2,
      ],
      [
        'hierarchical false and descending creation sort',
        { search: prefix, hierarchical: 'false', sortBy: 'createdAt', sortOrder: 'desc' },
        4,
      ],
    ];
    for (const endpoint of [path, `${path}/all`]) {
      for (const [label, query, length] of queries) {
        const result = await http.json<ReferenceCollection>('GET', endpoint, 200, label, {
          token,
          query,
        });
        assert.equal(result.items.length, length);
        if (query.hierarchical === 'true')
          assert.equal(result.items[0]?.children?.[0]?.children?.[0]?.id, grandchild.id);
        if (endpoint.endsWith('/all')) assert.equal(result.meta, undefined);
      }
      for (const query of [
        { status: '0' },
        { parentId: '' },
        { hierarchical: 'False' },
        { sortBy: 'status' },
      ])
        await http.check('GET', endpoint, 400, `invalid ${Object.keys(query)[0]}`, {
          token,
          query,
        });
    }
    const allDefaults = await http.json<ReferenceCollection>(
      'GET',
      `${path}/all`,
      200,
      'Swagger all omitted defaults',
      { token },
    );
    assert.equal(allDefaults.meta, undefined);
    assert.ok(allDefaults.items.length >= defaults.items.length);
    const page = await http.json<ReferenceCollection>(
      'GET',
      path,
      200,
      'explicit page limit serialized strings',
      {
        token,
        query: { search: prefix, page: '2', limit: '1', sortBy: 'name', sortOrder: 'asc' },
      },
    );
    assert.equal(page.items[0]?.id, child.id);
    assert.equal(page.meta?.total, 4);
    await http.check('GET', path, 400, 'invalid page', { token, query: { page: 0 } });
    await http.check('GET', `${path}/all`, 400, 'all rejects pagination', {
      token,
      query: { page: 1, limit: 20 },
    });
    const batch = await referenceBatch(prisma, model, 105);
    const all = await http.json<ReferenceCollection>(
      'GET',
      `${path}/all`,
      200,
      'all returns 105 matches',
      { token, query: { search: batch.prefix } },
    );
    const paginated = await http.json<ReferenceCollection>(
      'GET',
      path,
      200,
      'page caps 105 matches at default 20',
      { token, query: { search: batch.prefix } },
    );
    assert.equal(all.items.length, 105);
    assert.equal(paginated.items.length, 20);
    assert.equal(paginated.meta?.total, 105);
    const detail = await http.json<ReferenceRecord>(
      'GET',
      `${path}/{id}`,
      200,
      'read own created row',
      { token, params: { id: root.id } },
    );
    assert.equal(detail.id, root.id);
    await http.check('GET', `${path}/{id}`, 404, 'missing UUID', {
      token,
      params: { id: randomUUID() },
    });
    await http.check('GET', `${path}/{id}`, 400, 'malformed UUID', {
      token,
      params: { id: 'bad' },
    });
    await http.check('PATCH', `${path}/{id}`, 400, 'reject ancestor cycle', {
      token,
      params: { id: root.id },
      body: { parentId: grandchild.id },
    });
    await http.check(
      'PATCH',
      `${path}/{id}`,
      409,
      'reject inactive parent with active descendants',
      { token, params: { id: root.id }, body: { status: false } },
    );
    const changed = await http.json<ReferenceRecord>(
      'PATCH',
      `${path}/{id}`,
      200,
      'update false status explicitly',
      { token, params: { id: grandchild.id }, body: { status: false } },
    );
    assert.equal(changed.status, false);
    await http.check('DELETE', `${path}/{id}`, 409, 'parent with children protected', {
      token,
      params: { id: root.id },
    });
    for (const row of [grandchild, child, root, inactive]) {
      await http.check('DELETE', `${path}/{id}`, 200, 'soft delete fixture leaf', {
        token,
        params: { id: row.id },
      });
      await http.check('GET', `${path}/{id}`, 404, 'soft deleted row hidden', {
        token,
        params: { id: row.id },
      });
      const stored = await delegate.findUniqueOrThrow({ where: { id: row.id } });
      assert.ok(stored.deletedAt);
    }
    await http.check('DELETE', `${path}/{id}`, 404, 'repeat delete not found', {
      token,
      params: { id: root.id },
    });
    await http.check('POST', path, 409, 'soft deleted root name remains reserved', {
      token,
      body: rootInput,
    });
    await delegate.updateMany({
      where: { id: { in: batch.rows.map((row) => row.id) } },
      data: { deletedAt: new Date() },
    });
  }
}

async function main() {
  // This must finish before requiring AppModule or issuing any fixture write.
  await globalSetup();
  const compiled = createRequire(resolve('package.json'));
  const { AppModule } = compiled('./dist/app.module.js') as typeof AppModuleType;
  const { configureApp } = compiled('./dist/bootstrap.js') as typeof BootstrapType;
  const { PrismaService } = compiled('./dist/prisma/prisma.service.js') as typeof PrismaModuleType;
  const { PasswordService } = compiled(
    './dist/modules/auth/password.service.js',
  ) as typeof PasswordModuleType;
  const { OTP_PROVIDER } = compiled(
    './dist/modules/otp/otp-provider.interface.js',
  ) as typeof OtpProviderType;
  const { seedReferenceData } = compiled(
    './dist/scripts/reference-data.seed.js',
  ) as typeof ReferenceSeedType;
  const { seedCompanyData, COMPANY_SEED_DATA } = compiled(
    './dist/scripts/company-data.seed.js',
  ) as typeof CompanySeedType;
  const otp = new TestOtpProvider();
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(OTP_PROVIDER)
    .useValue(otp)
    .compile();
  const app = module.createNestApplication({ logger: false });
  const config = app.get(ConfigService);
  config.getOrThrow<SwaggerConfig>('swagger').enabled = true;
  config.getOrThrow<ThrottleConfig>('throttle').limit = 10000;
  Object.assign(config.getOrThrow<AuthConfig>('auth'), {
    ipThrottleLimit: 10000,
    identifierThrottleLimit: 10000,
  });
  configureApp(app);
  let http: RuntimeHttp | undefined;
  let passed = false;
  try {
    await app.listen(0, '127.0.0.1');
    http = new RuntimeHttp(await app.getUrl());
    const document = (await (
      await http.check('GET', '/swagger-json', 200, 'live OpenAPI JSON')
    ).json()) as OpenAPIObject;
    http.inventory(document);
    const committed = JSON.parse(readFileSync('openapi.json', 'utf8')) as OpenAPIObject;
    assert.deepEqual(
      document,
      committed,
      'compiled live OpenAPI must match the committed contract',
    );
    for (const path of [
      '/swagger',
      '/swagger/swagger-ui.css',
      '/swagger/swagger-ui-bundle.js',
      '/swagger/swagger-ui-init.js',
    ]) {
      const response = await http.check('GET', path, 200, 'Swagger UI delivery');
      assert.ok((await response.text()).length > 100);
    }
    const prisma = app.get(PrismaService);
    await ensureRbac(prisma);
    await prisma.base.$transaction((tx) => seedReferenceData(tx), { timeout: 30000 });
    const rerun = await prisma.base.$transaction((tx) => seedReferenceData(tx), { timeout: 30000 });
    assert.equal(
      rerun.reduce((total, item) => total + item.inserted, 0),
      0,
    );
    assert.equal(
      rerun.reduce((total, item) => total + item.unique, 0),
      70,
    );
    await prisma.base.$transaction((tx) => seedCompanyData(tx), { timeout: 30000 });
    const companyNames = COMPANY_SEED_DATA.map(([, name]) => name);
    const seededCompanies = await prisma.base.company.findMany({
      where: { name: { in: companyNames } },
      orderBy: { id: 'asc' },
    });
    const seededLinks = await prisma.base.companyRepresentative.findMany({
      where: { companyId: { in: seededCompanies.map((company) => company.id) } },
      orderBy: { id: 'asc' },
    });
    const companiesRerun = await prisma.base.$transaction((tx) => seedCompanyData(tx), {
      timeout: 30000,
    });
    assert.equal(companiesRerun.inserted, 0);
    assert.equal(companiesRerun.existing.length, 43);
    assert.deepEqual(
      await prisma.base.company.findMany({
        where: { name: { in: companyNames } },
        orderBy: { id: 'asc' },
      }),
      seededCompanies,
    );
    assert.deepEqual(
      await prisma.base.companyRepresentative.findMany({
        where: { companyId: { in: seededCompanies.map((company) => company.id) } },
        orderBy: { id: 'asc' },
      }),
      seededLinks,
    );
    const admin = await runtimeAccount(prisma, app.get(PasswordService), 'super-admin');
    const member = await runtimeAccount(prisma, app.get(PasswordService), 'user');
    const adminPrimary = await http.json<Tokens>(
      'POST',
      '/api/v1/admin/auth/login/password',
      200,
      'valid super-admin password session',
      { body: { nationalCode: admin.nationalCode, password: RUNTIME_PASSWORD } },
    );
    const adminTokens = await selectRuntimeRole(http, adminPrimary);
    const memberPrimary = await http.json<Tokens>(
      'POST',
      '/api/v1/admin/auth/login/password',
      200,
      'valid member password session',
      { body: { nationalCode: member.nationalCode, password: RUNTIME_PASSWORD } },
    );
    const memberTokens = await selectRuntimeRole(http, memberPrimary);
    const token = adminTokens.accessToken;
    // Every protected operation gets an actual unauthenticated HTTP request;
    // permission-required operations other than member upload also get 403.
    for (const { method, path, operation } of http.operations) {
      const params = { id: randomUUID(), permissionId: randomUUID(), filename: 'missing.png' };
      if (operation.security?.length) {
        await http.check(method, path, 401, 'missing bearer session', { params });
        const permissions = (operation as unknown as Record<string, unknown>)[
          'x-required-permissions'
        ];
        if (
          Array.isArray(permissions) &&
          permissions.length &&
          !permissions.includes('files.upload')
        )
          await http.check(method, path, 403, 'member lacks required permission', {
            params,
            token: memberTokens.accessToken,
          });
      } else if (method === 'POST' && path.includes('/auth/'))
        await http.check(method, path, 400, 'empty body validation', { body: {} });
    }
    const health = await http.json<{ status: string; database: { status: string } }>(
      'GET',
      '/api/v1/health',
      200,
      'real database dependency healthy',
    );
    assert.equal(health.status, 'ok');
    assert.equal(health.database.status, 'up');
    const me = await http.json<{ id: string; permissions: string[] }>(
      'GET',
      '/api/v1/admin/auth/me',
      200,
      'database-backed identity and permissions',
      { token },
    );
    assert.equal(me.id, admin.id);
    assert.equal(me.permissions.length, ALL_PERMISSION_SLUGS.length);

    const roleInput = runtimeRoleInput();
    const role = await http.json<RuntimeRole>('POST', '/api/v1/admin/roles', 201, 'create custom role', {
      token,
      body: roleInput,
    });
    await http.check('POST', '/api/v1/admin/roles', 409, 'duplicate slug conflict', {
      token,
      body: roleInput,
    });
    const roles = await http.json<{ items: RuntimeRole[] }>(
      'GET',
      '/api/v1/admin/roles',
      200,
      'search and default pagination',
      { token, query: { search: role.slug } },
    );
    assert.equal(roles.items[0]?.id, role.id);
    const roleDetail = await http.json<RuntimeRole>(
      'GET',
      '/api/v1/admin/roles/{id}',
      200,
      'role detail',
      { token, params: { id: role.id } },
    );
    assert.equal(roleDetail.id, role.id);
    await http.check('GET', '/api/v1/admin/roles/{id}', 404, 'missing role', {
      token,
      params: { id: randomUUID() },
    });
    const updatedRole = await http.json<RuntimeRole>(
      'PATCH',
      '/api/v1/admin/roles/{id}',
      200,
      'rename fixture role',
      { token, params: { id: role.id }, body: { name: `${roleInput.name} changed` } },
    );
    assert.ok(updatedRole.name.endsWith('changed'));
    const permissions = await http.json<Array<{ id: string; slug: string }>>(
      'GET',
      '/api/v1/admin/permissions',
      200,
      'unpaginated permission array',
      { token },
    );
    assert.ok(Array.isArray(permissions));
    assert.ok(permissions.length >= ALL_PERMISSION_SLUGS.length);
    const filtered = await http.json<Array<{ slug: string }>>(
      'GET',
      '/api/v1/admin/permissions',
      200,
      'permission search',
      { token, query: { search: 'fields.read' } },
    );
    assert.equal(filtered[0]?.slug, 'fields.read');
    await http.check('GET', '/api/v1/admin/permissions', 400, 'pagination rejected', {
      token,
      query: { page: 1, limit: 20 },
    });
    const permission = permissions.find((item) => item.slug === 'users.read');
    assert.ok(permission);
    const assigned = await http.json<RuntimeRole>(
      'POST',
      '/api/v1/admin/roles/{id}/permissions',
      200,
      'assign existing permission',
      { token, params: { id: role.id }, body: { permissionIds: [permission.id] } },
    );
    assert.equal(assigned.permissions.length, 1);
    const listed = await http.json<{ permissions: Array<{ id: string }> }>(
      'GET',
      '/api/v1/admin/roles/{id}/permissions',
      200,
      'list effective role permissions',
      { token, params: { id: role.id } },
    );
    assert.ok(listed.permissions.some((item) => item.id === permission.id));
    await http.check('POST', '/api/v1/admin/roles/{id}/permissions', 404, 'unknown permission rejected', {
      token,
      params: { id: role.id },
      body: { permissionIds: [randomUUID()] },
    });
    await http.check(
      'DELETE',
      '/api/v1/admin/roles/{id}/permissions/{permissionId}',
      200,
      'revoke assigned permission',
      { token, params: { id: role.id, permissionId: permission.id } },
    );
    const afterRevoke = await http.json<{ permissions: Array<{ id: string }> }>(
      'GET',
      '/api/v1/admin/roles/{id}/permissions',
      200,
      'revoked permission absent',
      { token, params: { id: role.id } },
    );
    assert.equal(afterRevoke.permissions.length, 0);
    await http.check('DELETE', '/api/v1/admin/roles/{id}', 200, 'soft delete unused custom role', {
      token,
      params: { id: role.id },
    });
    assert.ok((await prisma.base.role.findUniqueOrThrow({ where: { id: role.id } })).deletedAt);
    await http.check('GET', '/api/v1/admin/roles/{id}', 404, 'deleted role hidden', {
      token,
      params: { id: role.id },
    });

    const userRole = await prisma.base.role.findUniqueOrThrow({ where: { slug: 'user' } });
    const input = runtimeUserInput(userRole.id);
    const created = await http.json<RuntimeUser>(
      'POST',
      '/api/v1/admin/users',
      201,
      'create passwordless user',
      { token, body: input },
    );
    assert.notEqual(created.phone, input.phone);
    assert.notEqual(created.nationalCode, input.nationalCode);
    await http.check('POST', '/api/v1/admin/users', 409, 'duplicate identity conflict', {
      token,
      body: input,
    });
    const users = await http.json<{ items: RuntimeUser[]; meta: { page: number } }>(
      'GET',
      '/api/v1/admin/users',
      200,
      'search pagination and status',
      {
        token,
        query: { search: input.phone, status: 'ACTIVE', sortBy: 'firstName', sortOrder: 'asc' },
      },
    );
    assert.equal(users.items[0]?.id, created.id);
    assert.equal(users.meta.page, 1);
    const detail = await http.json<RuntimeUser>('GET', '/api/v1/admin/users/{id}', 200, 'user detail', {
      token,
      params: { id: created.id },
    });
    assert.equal(detail.id, created.id);
    const updated = await http.json<RuntimeUser>(
      'PATCH',
      '/api/v1/admin/users/{id}',
      200,
      'update allowed name',
      { token, params: { id: created.id }, body: { firstName: 'Updated runtime' } },
    );
    assert.equal(updated.firstName, 'Updated runtime');
    await http.check('PATCH', '/api/v1/admin/users/{id}', 400, 'generic patch rejects status', {
      token,
      params: { id: created.id },
      body: { status: 'INACTIVE' },
    });

    const identify = await http.json<{ nextStep: string }>(
      'POST',
      '/api/v1/admin/auth/identify',
      200,
      'passwordless account next step',
      { body: { nationalCode: input.nationalCode } },
    );
    assert.ok(identify);
    await http.check(
      'POST',
      '/api/v1/admin/auth/first-login/request-otp',
      200,
      'deliver first-login OTP at test boundary',
      { body: { nationalCode: input.nationalCode } },
    );
    const firstCode = otp.codeFor(input.phone);
    const challenge = await http.json<{ challenge: string }>(
      'POST',
      '/api/v1/admin/auth/first-login/verify-otp',
      200,
      'verify first-login OTP',
      { body: { nationalCode: input.nationalCode, code: firstCode } },
    );
    assert.equal(challenge.challenge.length, 43);
    const firstBody = {
      nationalCode: input.nationalCode,
      challenge: challenge.challenge,
      password: RUNTIME_PASSWORD,
    };
    const firstPrimary = await http.json<Tokens>(
      'POST',
      '/api/v1/admin/auth/first-login/set-password',
      200,
      'set first password and create session',
      { body: firstBody },
    );
    const first = await selectRuntimeRole(http, firstPrimary);
    assert.equal(typeof first.accessToken, 'string');
    await http.check(
      'POST',
      '/api/v1/admin/auth/first-login/set-password',
      401,
      'challenge cannot be reused',
      { body: firstBody },
    );
    await http.check(
      'POST',
      '/api/v1/admin/auth/login/otp/request',
      200,
      'cross-purpose OTP resend cooldown',
      { body: { nationalCode: input.nationalCode } },
    );
    await http.check('POST', '/api/v1/admin/auth/login/otp/request', 200, 'deliver login OTP', {
      body: { nationalCode: member.nationalCode },
    });
    const loginCode = otp.codeFor(member.phone);
    const loginBody = { nationalCode: member.nationalCode, code: loginCode };
    const otpPrimary = await http.json<Tokens>(
      'POST',
      '/api/v1/admin/auth/login/otp/verify',
      200,
      'OTP creates real database session',
      { body: loginBody },
    );
    const otpSession = await selectRuntimeRole(http, otpPrimary);
    await http.check('POST', '/api/v1/admin/auth/login/otp/verify', 401, 'OTP cannot be reused', {
      body: loginBody,
    });
    const rotated = await http.json<Tokens>(
      'POST',
      '/api/v1/admin/auth/refresh',
      200,
      'refresh token rotation',
      { body: { refreshToken: otpSession.refreshToken } },
    );
    assert.notEqual(rotated.refreshToken, otpSession.refreshToken);
    await http.check('POST', '/api/v1/admin/auth/refresh', 401, 'refresh reuse revoked', {
      body: { refreshToken: otpSession.refreshToken },
    });
    await http.check('GET', '/api/v1/admin/auth/me', 401, 'reuse revokes access session', {
      token: rotated.accessToken,
    });
    const resetAccount = await runtimeAccount(prisma, app.get(PasswordService), 'user');
    const resetPrimary = await http.json<Tokens>(
      'POST',
      '/api/v1/admin/auth/login/password',
      200,
      'session before password reset',
      { body: { nationalCode: resetAccount.nationalCode, password: RUNTIME_PASSWORD } },
    );
    const resetOriginal = await selectRuntimeRole(http, resetPrimary);
    await http.check('POST', '/api/v1/admin/auth/forgot-password/request-otp', 200, 'deliver reset OTP', {
      body: { nationalCode: resetAccount.nationalCode },
    });
    const resetChallenge = await http.json<{ challenge: string }>(
      'POST',
      '/api/v1/admin/auth/forgot-password/verify-otp',
      200,
      'purpose-bound reset challenge',
      { body: { nationalCode: resetAccount.nationalCode, code: otp.codeFor(resetAccount.phone) } },
    );
    const reset = await http.check(
      'POST',
      '/api/v1/admin/auth/forgot-password/reset',
      200,
      'reset password without issuing tokens',
      {
        body: {
          nationalCode: resetAccount.nationalCode,
          challenge: resetChallenge.challenge,
          password: RUNTIME_NEW_PASSWORD,
        },
      },
    );
    assert.ok(!/accessToken|refreshToken/.test(await reset.text()));
    await http.check('GET', '/api/v1/admin/auth/me', 401, 'reset revokes previous sessions', {
      token: resetOriginal.accessToken,
    });
    const resetLoginPrimary = await http.json<Tokens>(
      'POST',
      '/api/v1/admin/auth/login/password',
      200,
      'new password login',
      { body: { nationalCode: resetAccount.nationalCode, password: RUNTIME_NEW_PASSWORD } },
    );
    const resetLogin = await selectRuntimeRole(http, resetLoginPrimary);
    assert.equal(typeof resetLogin.accessToken, 'string');
    await http.check('PATCH', '/api/v1/admin/users/{id}/status', 200, 'deactivate fixture account', {
      token,
      params: { id: created.id },
      body: { status: 'INACTIVE' },
    });
    await http.check('GET', '/api/v1/admin/auth/me', 401, 'inactive account session revoked', {
      token: first.accessToken,
    });
    await http.check('PATCH', '/api/v1/admin/users/{id}/status', 200, 'reactivate fixture account', {
      token,
      params: { id: created.id },
      body: { status: 'ACTIVE' },
    });
    await http.check('DELETE', '/api/v1/admin/users/{id}', 200, 'soft delete fixture user', {
      token,
      params: { id: created.id },
    });
    assert.ok((await prisma.base.user.findUniqueOrThrow({ where: { id: created.id } })).deletedAt);
    await http.check('GET', '/api/v1/admin/users/{id}', 404, 'soft deleted user hidden', {
      token,
      params: { id: created.id },
    });
    const restored = await http.json<RuntimeUser>(
      'POST',
      '/api/v1/admin/users/{id}/restore',
      200,
      'restore fixture user',
      { token, params: { id: created.id } },
    );
    assert.equal(restored.deletedAt, null);
    await http.check(
      'POST',
      '/api/v1/admin/users/{id}/restore',
      400,
      'active user cannot be restored again',
      { token, params: { id: created.id } },
    );

    const files: RuntimeFile[] = [];
    for (const visibility of ['PRIVATE', 'PUBLIC'] as const) {
      const uploaded: RuntimeFile = await http.json<RuntimeFile>(
        'POST',
        '/api/v1/admin/files',
        201,
        `${visibility.toLowerCase()} multipart upload`,
        { token: memberTokens.accessToken, form: runtimeUpload(visibility) },
      );
      assert.equal(uploaded.size, PNG_BUFFER.length);
      assert.equal(uploaded.visibility, visibility);
      files.push(uploaded);
      const deliveryPath =
        visibility === 'PUBLIC' ? '/api/v1/files/public/{filename}' : '/api/v1/admin/files/private/{id}';
      const options =
        visibility === 'PUBLIC'
          ? { params: { filename: uploaded.filename } }
          : { params: { id: uploaded.id }, token: memberTokens.accessToken };
      const download = await http.check(
        'GET',
        deliveryPath,
        200,
        `${visibility.toLowerCase()} binary delivery`,
        options,
      );
      assert.deepEqual(Buffer.from(await download.arrayBuffer()), PNG_BUFFER);
      if (visibility === 'PRIVATE') {
        const strangerPrimary = await http.json<Tokens>(
          'POST',
          '/api/v1/admin/auth/login/password',
          200,
          'isolated stranger session',
          { body: { nationalCode: input.nationalCode, password: RUNTIME_PASSWORD } },
        );
        const stranger = await selectRuntimeRole(http, strangerPrimary);
        await http.check('GET', deliveryPath, 403, 'private owner boundary', {
          params: { id: uploaded.id },
          token: stranger.accessToken,
        });
      }
    }
    await http.check('POST', '/api/v1/admin/files', 400, 'reject invalid magic bytes', {
      token: memberTokens.accessToken,
      form: runtimeUpload('PRIVATE', false),
    });
    await http.check('GET', '/api/v1/files/public/{filename}', 404, 'invalid public filename', {
      params: { filename: 'file..png' },
    });
    for (const file of files) {
      const stored = await prisma.base.file.findUniqueOrThrow({ where: { id: file.id } });
      await http.check('DELETE', '/api/v1/admin/files/{id}', 200, 'soft delete file fixture', {
        token,
        params: { id: file.id },
      });
      assert.ok(existsSync(resolve('storage/test', stored.storagePath)));
      assert.ok((await prisma.base.file.findUniqueOrThrow({ where: { id: file.id } })).deletedAt);
      await http.check(
        'GET',
        '/api/v1/admin/files/private/{id}',
        404,
        'deleted private delivery hidden',
        { token, params: { id: file.id } },
      );
      await http.check(
        'GET',
        '/api/v1/files/public/{filename}',
        404,
        'deleted public delivery hidden',
        { params: { filename: file.filename } },
      );
    }
    await references(http, prisma, token);
    await verifyCompanies(http, prisma, token, [admin.id, member.id]);
    await verifyPersonnel(http, prisma, token, app.get(PasswordService));
    await verifyCompanions(http, prisma, token, app.get(PasswordService));
    await verifyUnifiedPersons(http, prisma, token, app.get(PasswordService));
    await verifyMultiRoleAuth(http, prisma, app.get(PasswordService));
    await http.check(
      'DELETE',
      '/api/v1/admin/users/{id}',
      200,
      'remove restored fixture from active reads',
      { token, params: { id: created.id } },
    );
    await http.check('POST', '/api/v1/admin/auth/logout', 200, 'logout current member session', {
      token: memberTokens.accessToken,
    });
    await http.check('GET', '/api/v1/admin/auth/me', 401, 'logout invalidates access immediately', {
      token: memberTokens.accessToken,
    });
    await http.check(
      'POST',
      '/api/v1/admin/auth/logout-all',
      200,
      'logout all administrator test sessions',
      { token },
    );
    await http.check('GET', '/api/v1/admin/auth/me', 401, 'logout-all invalidates access immediately', {
      token,
    });
    await verifyIdentityAuth(http, prisma, otp);
    assert.equal(http.operations.length, 98);
    http.assertComplete();
    passed = true;
    process.stdout.write(
      `[runtime] PASS: ${http.operations.length} operations; ${http.cases.length} real HTTP cases; doc/reports/api-runtime-latest.md\n`,
    );
  } finally {
    http?.writeReport(passed);
    await app.close();
  }
}

void main().catch((error: unknown) => {
  process.stderr.write(
    `[runtime] FAIL: ${error instanceof Error ? error.name : 'unknown failure'}; inspect the runtime matrix and assertions locally\n`,
  );
  if (error instanceof Error)
    process.stderr.write(
      `${
        error.stack
          ?.split('\n')
          .filter((line) => /^\s+at /.test(line))
          .slice(0, 3)
          .join('\n') ?? ''
      }\n`,
    );
  process.exitCode = 1;
});
