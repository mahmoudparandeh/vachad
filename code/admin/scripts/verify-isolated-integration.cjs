// Real compiled backend + prepared disposable test database. Never runs migrations or seeds.
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { readFileSync, mkdtempSync, rmSync } = require('node:fs');
const { resolve, join } = require('node:path');
const { randomUUID, randomInt } = require('node:crypto');
const apiRequire = createRequire(resolve('../api/package.json'));
const env = apiRequire('dotenv').parse(readFileSync(resolve('../api/.env.test')));
const connectionString = env.TEST_DATABASE_URL || env.DATABASE_URL;
const database = new URL(connectionString);
assert.ok(['localhost', '127.0.0.1'].includes(database.hostname) && database.port === '55432' && database.pathname === '/vachad_test', 'Dedicated database identity required');
const storage = mkdtempSync(join(process.env.LOCALAPPDATA, 'Temp', 'opencode', 'admin-isolated-'));
Object.assign(process.env, env, { DATABASE_URL: connectionString, NODE_ENV: 'test', OTP_PROVIDER: 'sms', OTP_FIXED_CODE: '', UPLOAD_PUBLIC_PATH: join(storage, 'public'), UPLOAD_PRIVATE_PATH: join(storage, 'private'), SMS_PROVIDER_URL: '', SMS_API_KEY: '', AUTH_LEGACY_CUTOFF: '2026-12-05T19:02:08.167Z' });
apiRequire('reflect-metadata');
const { Test } = apiRequire('@nestjs/testing');
const { AppModule } = apiRequire('./dist/app.module.js');
const { configureApp } = apiRequire('./dist/bootstrap.js');
const { PrismaService } = apiRequire('./dist/prisma/prisma.service.js');
const { PasswordService } = apiRequire('./dist/modules/auth/password.service.js');
const { OTP_PROVIDER } = apiRequire('./dist/modules/otp/otp-provider.interface.js');
const { ConfigService } = apiRequire('@nestjs/config');
const password = 'Isolated-test-password-73';
const prefix = 'fe-isolated-' + randomUUID();
const ids = { roles: [], users: [], persons: [], companies: [], personnel: [], companions: [], cities: [] };
const results = [];
let app; let prisma; let browser; let page;
function code() { const digits = Array.from({ length: 9 }, () => randomInt(0, 10)); const sum = digits.reduce((sum, value, i) => sum + value * (10 - i), 0) % 11; return digits.join('') + (sum < 2 ? sum : 11 - sum); }
async function main() {
  const { Client } = apiRequire('pg'); const check = new Client({ connectionString });
  try { await check.connect(); const identity = await check.query('SELECT current_database() AS database, current_schema() AS schema'); assert.equal(identity.rows[0].database, 'vachad_test'); assert.equal(identity.rows[0].schema, 'public'); } finally { await check.end(); }
  const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(OTP_PROVIDER).useValue({ generate: () => '729341', send: async () => { throw new Error('SMS is disabled in this frontend verification harness'); } }).compile();
  app = module.createNestApplication({ logger: false });
  const config = app.get(ConfigService); config.getOrThrow('throttle').limit = 10000;
  Object.assign(config.getOrThrow('auth'), { ipThrottleLimit: 10000, identifierThrottleLimit: 10000 });
  configureApp(app); await app.listen(0, '127.0.0.1');
  prisma = app.get(PrismaService);
  const permissions = await prisma.base.permission.findMany({ where: { deletedAt: null }, select: { id: true, slug: true } });
  assert.ok(permissions.some(item => item.slug === 'persons.read') && permissions.some(item => item.slug === 'users.create'), 'Prepared test permission vocabulary required; this harness will not seed it');
  const full = await prisma.base.role.create({ data: { name: prefix, slug: prefix, rolePermissions: { create: permissions.map(item => ({ permissionId: item.id })) } } }); ids.roles.push(full.id);
  const limited = await prisma.base.role.create({ data: { name: prefix + '-limited', slug: prefix + '-limited', rolePermissions: { create: permissions.filter(item => item.slug === 'cities.read').map(item => ({ permissionId: item.id })) } } }); ids.roles.push(limited.id);
  const nationalCode = code();
  const actor = await prisma.base.user.create({ data: { person: { create: { firstName: 'آزمون ایزوله', lastName: prefix, nationalCode, phone: '09' + randomInt(100000000, 999999999) } }, password: await app.get(PasswordService).hash(password), status: 'ACTIVE', roles: { create: [{ roleId: full.id }, { roleId: limited.id }] } }, include: { person: true } });
  ids.users.push(actor.id); ids.persons.push(actor.person.id);
  const origin = await app.getUrl();
  async function call(method, path, body, token, expected = 200) {
    const response = await fetch(origin + '/api/v1' + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: 'Bearer ' + token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    assert.equal(response.status, expected, method + ' ' + path + ' status');
    const envelope = await response.json(); assert.equal(envelope.success, true, method + ' ' + path + ' envelope'); return envelope.data;
  }
  const proof = await call('POST', '/auth/login/password', { nationalCode, password });
  assert.equal(proof.requiresRoleSelection, true); assert.equal(proof.accessToken, undefined);
  let tokens = await call('POST', '/auth/select-role', { selectionToken: proof.selectionToken, roleId: full.id });
  const me = await call('GET', '/auth/me', null, tokens.accessToken); assert.equal(me.activeRole.id, full.id); results.push('password -> mandatory selection -> authoritative me');
  const company = await call('POST', '/companies', { name: prefix, type: 'TYPE_1', parentId: null, status: true, representatives: [] }, tokens.accessToken, 201); ids.companies.push(company.id);
  const city = await call('POST', '/cities', { name: prefix, status: true, parentId: null }, tokens.accessToken, 201); ids.cities.push(city.id);
  const person = { firstName: 'شخص ایزوله', lastName: prefix, nationalCode: code(), phone: null, fatherName: null, gender: 'NOT_SPECIFIED', birthDate: '2000-02-29' };
  const absent = await call('POST', '/persons/lookup', { nationalCode: person.nationalCode }, tokens.accessToken); assert.equal(absent.exists, false);
  const user = await call('POST', '/users', { person, user: { roleIds: [limited.id], status: 'ACTIVE' } }, tokens.accessToken, 201); ids.users.push(user.id); ids.persons.push(user.person.id);
  const found = await call('POST', '/persons/lookup', { nationalCode: person.nationalCode }, tokens.accessToken); assert.equal(found.person.id, user.person.id); assert.equal(found.person.birthDate, '2000-02-29');
  const employment = await call('POST', '/personnel', { person, personnel: { companyId: company.id, personnelCode: prefix, cityId: city.id, status: 'UNDER_REVIEW', organizationalStatus: 'APPROVED' } }, tokens.accessToken, 201); ids.personnel.push(employment.id); assert.equal(employment.person.id, user.person.id);
  const updated = await call('PATCH', '/personnel/' + employment.id, { personnel: { cityId: null, status: 'APPROVED' } }, tokens.accessToken); assert.equal(updated.cityId, null); assert.equal(updated.organizationalStatus, 'APPROVED');
  const childPerson = { ...person, nationalCode: code(), firstName: 'همراه ایزوله' };
  const companion = await call('POST', '/personnel-companions', { person: childPerson, companion: { parentId: employment.id, relationship: 'CHILD', cityId: city.id } }, tokens.accessToken, 201); ids.companions.push(companion.id); ids.persons.push(companion.person.id);
  const companions = await call('GET', '/personnel-companions/all?parentId=' + employment.id, null, tokens.accessToken); assert.ok(Array.isArray(companions) && companions.some(item => item.id === companion.id));
  await call('PATCH', '/personnel-companions/' + companion.id, { companion: { relationship: 'SPOUSE', cityId: null } }, tokens.accessToken);
  const detail = await call('GET', '/users/' + user.id, null, tokens.accessToken); assert.equal(detail.person.id, employment.person.id);
  const board = await call('GET', '/companies/type-based?search=' + encodeURIComponent(prefix), null, tokens.accessToken); assert.deepEqual(Object.keys(board).sort(), ['1', '2', '3', '4']);
  results.push('real company/reference create; unified Person lookup and shared user/personnel; independent statuses; nullable references; companion profile UUID; company type groups');
  tokens = await call('POST', '/auth/switch-role', { roleId: limited.id }, tokens.accessToken);
  const limitedMe = await call('GET', '/auth/me', null, tokens.accessToken); assert.deepEqual(limitedMe.permissions, ['cities.read']);
  const denied = await fetch(origin + '/api/v1/users', { headers: { authorization: 'Bearer ' + tokens.accessToken } }); assert.equal(denied.status, 403);
  tokens = await call('POST', '/auth/refresh', { refreshToken: tokens.refreshToken }); assert.ok(tokens.accessToken && tokens.refreshToken);
  await call('POST', '/auth/logout', null, tokens.accessToken); results.push('role switch -> active-role-only permissions -> denied users -> refresh pair -> logout');
  const { chromium } = require('playwright'); browser = await chromium.launch(); page = await browser.newPage();
  await page.route('**/api/v1/**', async route => {
    try { const url = new URL(route.request().url()); const response = await route.fetch({ url: origin + url.pathname + url.search }); await route.fulfill({ response }); }
    catch { process.exitCode = 1; results.push('browser forwarding failed; request metadata suppressed'); }
  });
  await page.goto((process.env.BASE_URL || 'http://localhost:4410') + '/auth/login');
  await page.getByLabel('کد ملی', { exact: true }).fill(nationalCode); await page.getByRole('button', { name: 'ادامه', exact: true }).click();
  await page.getByLabel('رمز عبور', { exact: true }).fill(password); await page.getByRole('button', { name: 'ورود با رمز عبور', exact: true }).click();
  await page.getByLabel('نقش فعال', { exact: true }).click(); await page.getByText(prefix, { exact: true }).last().click(); await page.getByRole('button', { name: 'تأیید نقش و ورود' }).click();
  await page.getByRole('heading', { name: 'داشبورد', exact: true }).waitFor();
  await page.evaluate(() => { history.pushState(null, '', '/user'); window.dispatchEvent(new PopStateEvent('popstate')); });
  await page.getByRole('tab', { name: 'کاربران پنل مدیریت', exact: true }).waitFor();
  await page.getByRole('textbox', { name: 'جستجو در کاربران', exact: true }).fill(person.nationalCode); await page.getByRole('button', { name: 'جست‌وجو', exact: true }).first().click();
  const row = page.getByRole('row').filter({ hasText: person.nationalCode }); await row.getByRole('button', { name: 'مشاهده کاربر', exact: true }).click();
  await page.getByRole('definition').filter({ hasText: 'شخص ایزوله' }).waitFor();
  results.push('actual Angular browser password/selection/me and user list -> dedicated backend detail');
  console.log(JSON.stringify({ realBackend: true, isolatedDatabase: true, migrations: false, seeds: false, sms: false, passed: results }));
}
main().catch(error => { console.error('Isolated integration failed:', error instanceof assert.AssertionError ? error.message : String(error?.message ?? error?.code ?? 'unknown').split('\n')[0].replace(/Bearer\s+\S+/gi, 'Bearer [redacted]'), { completedChecks: results, frames: String(error?.stack ?? '').split('\n').filter(line => line.trim().startsWith('at ')).slice(0, 5) }); process.exitCode = 1; }).finally(async () => {
  await page?.unrouteAll({ behavior: 'wait' });
  await browser?.close();
  if (prisma) {
    try {
      await prisma.base.personnelCompanion.deleteMany({ where: { id: { in: ids.companions } } });
      await prisma.base.personnelProfile.deleteMany({ where: { id: { in: ids.personnel } } });
      await prisma.base.company.deleteMany({ where: { id: { in: ids.companies } } });
      await prisma.base.city.deleteMany({ where: { id: { in: ids.cities } } });
      await prisma.base.user.deleteMany({ where: { id: { in: ids.users } } });
      await prisma.base.person.deleteMany({ where: { id: { in: ids.persons } } });
      await prisma.base.role.deleteMany({ where: { id: { in: ids.roles } } });
      console.log('Isolated fixture cleanup completed; development database and backend files untouched.');
    } catch { console.error('Isolated fixture cleanup failed; inspect only the disposable test database'); process.exitCode = 1; }
  }
  await app?.close(); rmSync(storage, { recursive: true, force: true });
});
