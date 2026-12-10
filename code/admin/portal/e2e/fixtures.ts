import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
const spec = JSON.parse(
  readFileSync(new URL('../../../api/openapi.json', import.meta.url), 'utf8'),
) as { paths: Record<string, Record<string, { 'x-required-permissions'?: string[] }>> };
export const testPermissions = [
  'persons.create',
  'persons.update',
  ...new Set(
    Object.values(spec.paths).flatMap((methods) =>
      Object.values(methods).flatMap((operation) => operation['x-required-permissions'] ?? []),
    ),
  ),
];
export const role = {
  id: '01900000-0000-4000-8000-000000000001',
  name: 'مدیر سازمان',
  slug: 'super-admin',
};
export const date = '2026-12-08T10:00:00Z';
export const uuid = (n: number) => '01900000-0000-4000-8000-' + String(n).padStart(12, '0');
export function buildImage() {
  return {
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a/OQAAAAASUVORK5CYII=',
      'base64',
    ),
  };
}
export function buildReference(n = 10) {
  return {
    id: uuid(n),
    name: 'تهران',
    parentId: null,
    status: true,
    createdAt: date,
    updatedAt: date,
  };
}
export function buildPerson() {
  return {
    id: uuid(3),
    firstName: 'علی',
    lastName: 'رضایی',
    nationalCode: '0012345679',
    phone: '09121234567',
    fatherName: 'محمد',
    gender: 'MALE',
    birthDate: '1990-03-21',
  };
}
export function buildCompany() {
  return {
    id: uuid(4),
    name: 'گروه توسعه واچاد',
    type: 'TYPE_1',
    parentId: null,
    parent: null,
    phone: '09121234567',
    status: true,
    representatives: [],
    createdAt: date,
    updatedAt: date,
    deletedAt: null,
  };
}
export function buildUser() {
  return {
    id: uuid(2),
    person: buildPerson(),
    firstName: 'علی',
    lastName: 'رضایی',
    nationalCode: '001****679',
    phone: '0912***4567',
    status: 'ACTIVE',
    roles: [role],
    hasPassword: true,
    avatar: null,
    createdAt: date,
    updatedAt: date,
    deletedAt: null,
  };
}
export function buildPersonnel() {
  return {
    id: uuid(5),
    personId: uuid(3),
    companyId: uuid(4),
    personnelCode: 'EMP-1042',
    cityId: uuid(10),
    unitId: null,
    positionId: null,
    fieldId: null,
    status: 'APPROVED',
    organizationalStatus: 'UNDER_REVIEW',
    person: buildPerson(),
    company: buildCompany(),
    city: buildReference(),
    unit: null,
    position: null,
    field: null,
    createdAt: date,
    updatedAt: date,
  };
}
export function buildCompanion() {
  return {
    id: uuid(6),
    personId: uuid(7),
    parentId: uuid(5),
    cityId: uuid(10),
    relationship: 'SPOUSE',
    person: { ...buildPerson(), id: uuid(7), firstName: 'مریم', lastName: 'احمدی' },
    parent: { id: uuid(5), personnelCode: 'EMP-1042', person: buildPerson() },
    city: buildReference(),
    createdAt: date,
    updatedAt: date,
  };
}
export function buildAuth() {
  return {
    accessToken: 'synthetic-browser-access',
    refreshToken: 'synthetic-browser-refresh',
    tokenType: 'Bearer',
    expiresIn: 900,
    authenticated: true,
    activeRole: role,
    permissions: testPermissions,
    user: { id: uuid(2), personId: uuid(3), firstName: 'علی', lastName: 'رضایی' },
  };
}
export const envelope = (data: unknown) => ({
  success: true,
  message: 'عملیات با موفقیت انجام شد.',
  data,
});
export async function installContracts(page: Page, permissions = testPermissions) {
  const requests: {
    method: string;
    path: string;
    body: unknown;
    query: Record<string, string>;
    headers: Record<string, string>;
  }[] = [];
  const lists: Record<string, unknown[]> = {
    companies: [buildCompany()],
    users: [buildUser()],
    personnel: [buildPersonnel()],
    'personnel-companions': [buildCompanion()],
    cities: [buildReference()],
    units: [{ ...buildReference(11), name: 'واحد منابع انسانی' }],
    positions: [{ ...buildReference(12), name: 'کارشناس' }],
    fields: [{ ...buildReference(13), name: 'مدیریت' }],
    roles: [
      {
        ...role,
        status: true,
        isSystem: true,
        description: null,
        createdAt: date,
        updatedAt: date,
      },
    ],
    permissions: testPermissions.map((slug, i) => ({
      id: uuid(100 + i),
      name: slug,
      slug,
      description: null,
      createdAt: date,
      updatedAt: date,
    })),
  };
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace('/api/v1', '');
    const method = request.method();
    const segments = url.pathname.split('/');
    const knownOperation = Object.entries(spec.paths).some(([template, methods]) => {
      const parts = template.split('/');
      return methods[method.toLowerCase()] && parts.length === segments.length &&
        parts.every((part, index) => /^\{[^}]+\}$/.test(part) || part === segments[index]);
    });
    if (!knownOperation) {
      await route.fulfill({ status: 404, json: { success: false, code: 'NOT_FOUND', message: 'مسیر در قرارداد فعلی وجود ندارد.', errors: [] } });
      return;
    }
    let body: unknown = null;
    try {
      body = request.postDataJSON();
    } catch {
      body = request.postData();
    }
    requests.push({
      method,
      path,
      body,
      query: Object.fromEntries(url.searchParams),
      headers: request.headers(),
    });
    if (
      method === 'GET' &&
      (path.startsWith('/admin/files/private/') || path.startsWith('/files/public/'))
    ) {
      await route.fulfill({ status: 200, contentType: 'image/png', body: buildImage().buffer });
      return;
    }
    let data: unknown = null;
    let status = 200;
    if (
      path.endsWith('/auth/login/password') ||
      path.endsWith('/auth/first-login/set-password') ||
      path.endsWith('/auth/login/otp/verify')
    )
      data = {
        requiresRoleSelection: true,
        selectionToken: 's'.repeat(43),
        roles: [role],
        expiresIn: 300,
      };
    else if (path.endsWith('/auth/select-role') || path.endsWith('/auth/switch-role'))
      data = { ...buildAuth(), permissions };
    else if (path.endsWith('/auth/me'))
      data = {
        id: uuid(2),
        firstName: 'علی',
        lastName: 'رضایی',
        nationalCode: '001****679',
        phone: '0912***4567',
        status: 'ACTIVE',
        hasPassword: true,
        avatar: null,
        accountType: 'ADMIN',
        personId: uuid(3),
        activeRole: role,
        roles: [role],
        sessionId: uuid(8),
        permissions,
      };
    else if (path.endsWith('/auth/available-roles')) data = [role];
    else if (path.endsWith('/auth/identify'))
      data = { flow: 'CONTINUE', methods: ['PASSWORD', 'OTP'] };
    else if (path.endsWith('/request-otp') || path.endsWith('/otp/request'))
      data = { expiresIn: 120, resendAfter: 30 };
    else if (path.endsWith('/verify-otp')) data = { challenge: 'c'.repeat(43), expiresIn: 300 };
    else if (path.endsWith('/auth/refresh')) data = buildAuth();
    else if (path === '/admin/persons/lookup') data = { exists: true, person: buildPerson() };
    else if (path === '/admin/sms/logs') data = [];
    else if (path === '/admin/sms/send')
      data = {
        batchId: uuid(50),
        replayed: false,
        state: 'COMPLETED',
        total: 1,
        accepted: 1,
        failed: 0,
        uncertain: 0,
        skipped: 0,
        partialSuccess: false,
        results: [{ userId: uuid(2), status: 'SENT', phone: '0912***4567', errorCode: null }],
      };
    else if (path === '/admin/files' && method === 'POST') {
      status = 201;
      data = {
        id: uuid(40),
        originalName: 'avatar.png',
        filename: uuid(40) + '.png',
        mimeType: 'image/png',
        extension: 'png',
        size: 1200,
        visibility: String(body).includes('\r\nPUBLIC\r\n') ? 'PUBLIC' : 'PRIVATE',
        ownerId: uuid(2),
        url: '/api/v1/admin/files/private/' + uuid(40),
        createdAt: date,
      };
    } else if (path === '/health') data = { status: 'ok' };
    else if (/\/roles\/[^/]+\/permissions/.test(path))
      data = { roleId: role.id, permissions: lists['permissions'] };
    else {
      const [, key, id] = path.replace(/^\/admin\//, '/').split('/');
      const rows = lists[key];
      if (rows) {
        if (method === 'GET') {
          if (id === 'all')
            data = ['cities', 'units', 'positions', 'fields'].includes(key)
              ? { items: rows }
              : rows;
          else if (id === 'type-based') data = { '1': rows, '2': [], '3': [], '4': [] };
          else if (id) data = rows.find((row) => (row as { id: string }).id === id) ?? rows[0];
          else if (key === 'permissions') data = rows;
          else
            data = {
              items: rows,
              meta: {
                page: Number(url.searchParams.get('page') ?? 1),
                limit: Number(url.searchParams.get('limit') ?? 20),
                total: rows.length,
                totalPages: 1,
              },
            };
        } else if (method === 'POST') {
          status = 201;
          const created = { ...buildReference(80), ...(body as Record<string, unknown>) };
          rows.push(created);
          data = created;
        } else if (method === 'PATCH') {
          Object.assign(rows[0] as object, body);
          data = rows[0];
        } else if (method === 'DELETE') {
          rows.shift();
        }
      } else if (!path.includes('/auth/logout') && !path.endsWith('/auth/forgot-password/reset')) {
        await route.fulfill({
          status: 404,
          json: { success: false, code: 'NOT_FOUND', message: 'یافت نشد', errors: [] },
        });
        return;
      }
    }
    await route.fulfill({ status, json: envelope(data) });
  });
  return requests;
}
export async function login(page: Page) {
  await page.goto('/auth/login');
  await page.getByLabel('کد ملی').fill('0012345679');
  await page.getByRole('button', { name: 'ادامه', exact: true }).click();
  await page.getByLabel('رمز عبور', { exact: false }).fill('Synthetic-test-password');
  await page.getByRole('button', { name: 'ورود به حساب' }).click();
  const selectedRole = page.getByRole('radio', { name: /مدیر سازمان/ });
  await selectedRole.click();
  await expect(selectedRole).toBeChecked();
  await page.getByRole('button', { name: 'ورود به فضای کار' }).click();
  await page.waitForURL('**/overview');
}
