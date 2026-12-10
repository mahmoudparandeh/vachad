import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buildImage, installContracts, login, uuid } from './fixtures';
const screenshotDir = new URL(
  '../../../../agent-logs/2026-12-08-enterprise-frontend/',
  import.meta.url,
);
test.beforeAll(async () => {
  await mkdir(screenshotDir, { recursive: true });
});
test('login validation and mandatory role selection', async ({ page }) => {
  const requests = await installContracts(page);
  await page.goto('/auth/login');
  await page.screenshot({
    path: fileURLToPath(new URL('auth_default_desktop.png', screenshotDir)),
    fullPage: true,
  });
  await page.getByRole('button', { name: 'ادامه', exact: true }).click();
  await expect(page.getByRole('alert').first()).toContainText('کد ملی');
  await page.screenshot({
    path: fileURLToPath(new URL('auth_validation_desktop.png', screenshotDir)),
    fullPage: true,
  });
  await page.getByLabel('کد ملی').fill('0012345679');
  await page.getByRole('button', { name: 'ادامه', exact: true }).click();
  expect(requests.find((request) => request.path === '/admin/auth/identify')).toMatchObject({
    method: 'POST',
    body: { nationalCode: '0012345679' },
  });
  expect(requests.find((request) => request.path === '/auth/identify')).toBeUndefined();
  await page.screenshot({ path: fileURLToPath(new URL('auth_password_desktop.png', screenshotDir)), fullPage: true });
  await page.getByLabel('رمز عبور', { exact: false }).fill('Synthetic-test-password');
  await page.getByRole('button', { name: 'ورود به حساب' }).click();
  await expect(page).toHaveURL(/auth\/roles/);
  await expect(page.getByRole('button', { name: 'ورود به فضای کار' })).toBeDisabled();
  await page.screenshot({
    path: fileURLToPath(new URL('auth_role-selection_desktop.png', screenshotDir)),
    fullPage: true,
  });
  const selectedRole = page.getByRole('radio', { name: /مدیر سازمان/ });
  await selectedRole.click();
  await expect(selectedRole).toBeChecked();
  await page.getByRole('button', { name: 'ورود به فضای کار' }).click();
  await expect(page).toHaveURL(/overview/);
  const storage = await page.evaluate(() => [
    ...Object.keys(localStorage),
    ...Object.keys(sessionStorage),
  ]);
  expect(storage).toEqual(['vachad.admin.session.v1']);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'سلام، علی', exact: true })).toBeVisible();
  const accessibility = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(accessibility.violations).toEqual([]);
});
test('CRUD workbench saves only fields the user changed', async ({ page }) => {
  const requests = await installContracts(page);
  await login(page);
  await page.getByRole('link', { name: 'شرکت‌ها', exact: true }).click();
  await page.getByRole('button', { name: 'جزئیات و ویرایش' }).first().click();
  await page.getByRole('button', { name: 'ویرایش شرکت', exact: true }).click();
  await page.getByLabel('نام', { exact: true }).fill('نام تازه');
  await page.getByRole('button', { name: 'ذخیره تغییرات', exact: true }).click();
  await expect(page.getByText('شرکت با موفقیت ذخیره شد.', { exact: true })).toBeVisible();
  expect(
    requests.find((r) => r.method === 'PATCH' && r.path.startsWith('/admin/companies/'))?.body,
  ).toEqual({ name: 'نام تازه' });
});
test('screenshots cover routes, forms, calendar, files and SMS', async ({ page }) => {
  test.setTimeout(60000);
  await installContracts(page);
  await login(page);
  const shot = async (name: string) => {
    await page.screenshot({ path: fileURLToPath(new URL(name, screenshotDir)), fullPage: true });
  };
  await shot('overview_authenticated_desktop.png');
  for (const [key, title] of [
    ['personnel', 'پرسنل'],
    ['personnel-companions', 'همراهان پرسنل'],
    ['users', 'کاربران مدیر'],
    ['companies', 'شرکت‌ها'],
    ['roles', 'نقش‌ها'],
    ['permissions', 'فهرست مجوزها'],
    ['cities', 'شهرها'],
    ['units', 'واحدها'],
    ['positions', 'سمت‌ها'],
    ['fields', 'رشته‌ها'],
  ]) {
    await page.getByRole('link', { name: title, exact: true }).click();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.getByRole('status', { name: 'دریافت فهرست' })).toBeHidden();
    await shot(key + '_list_desktop.png');
    await page.setViewportSize({ width: 390, height: 844 });
    await shot(key + '_list_mobile.png');
    await page.setViewportSize({ width: 1440, height: 1000 });
    if (key !== 'permissions') {
      await page
        .getByRole('button', { name: /افزودن/ })
        .first()
        .click();
      await shot(key + '_create_desktop.png');
      await page.setViewportSize({ width: 390, height: 844 });
      await shot(key + '_create_mobile.png');
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.getByRole('button', { name: 'انصراف', exact: true }).click();
    }
  }
  await page.getByRole('link', { name: 'پرسنل', exact: true }).click();
  await page.getByRole('button', { name: 'افزودن پرونده پرسنلی', exact: true }).click();
  await page.getByLabel('تاریخ تولد', { exact: false }).fill('۱۴۰۳/۰۱/۰۱');
  await page.getByLabel('تاریخ تولد', { exact: false }).press('Tab');
  await page.getByLabel('تاریخ تولد', { exact: false }).click();
  await expect(page.getByRole('button', { name: 'فروردین', exact: true })).toBeVisible();
  await shot('personnel_jalali-calendar_desktop.png');
  await page.getByLabel('تاریخ تولد', { exact: false }).press('Tab');
  await page.getByRole('button', { name: 'انصراف', exact: true }).click();
  await page.getByRole('link', { name: 'فایل‌ها', exact: true }).click();
  await shot('files_upload_desktop.png');
  await page.getByRole('link', { name: 'ارسال پیامک', exact: true }).click();
  await shot('sms_form_desktop.png');
  await page.getByLabel('شناسه حساب گیرندگان').fill(uuid(2));
  await page.getByLabel('متن پیامک').fill('پیام آزمایشی رابط کاربری');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'بررسی و ارسال پیامک' }).click();
  await expect(page.getByRole('status')).toContainText('پایان');
  await shot('sms_result_desktop.png');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await shot('sms_result_mobile.png');
  await page.getByRole('button', { name: 'باز کردن منو' }).click();
  await shot('navigation_open_mobile.png');
  await page.getByRole('link', { name: 'نمای کلی', exact: true }).click();
  await shot('overview_authenticated_mobile.png');
});
test('restored roles are revalidated and logout removes the persisted account', async ({
  page,
}) => {
  const requests = await installContracts(page);
  await login(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'سلام، علی', exact: true })).toBeVisible();
  expect(requests.filter((item) => item.path === '/admin/auth/me')).toHaveLength(2);
  await page.getByRole('button', { name: 'خروج از حساب', exact: true }).click();
  await expect(page).toHaveURL(/auth\/login/);
  expect(await page.evaluate(() => localStorage.getItem('vachad.admin.session.v1'))).toBeNull();
});
test('Jalali grid, calendar selection and typed validation preserve the date-only contract', async ({
  page,
}) => {
  const requests = await installContracts(page);
  await login(page);
  await page.getByRole('link', { name: 'پرسنل', exact: true }).click();
  await page.getByRole('button', { name: 'جزئیات و ویرایش' }).first().click();
  await page.getByRole('button', { name: 'ویرایش پرونده پرسنلی', exact: true }).click();
  const birth = page.getByLabel('تاریخ تولد', { exact: false });
  await birth.fill('۱۴۰۳/۰۱/۰۱');
  await birth.press('Tab');
  await birth.click();
  await expect(page.getByRole('button', { name: 'فروردین', exact: true })).toBeVisible();
  await page.getByTitle('1403/01/02', { exact: true }).click();
  await expect(birth).toHaveValue('1403/01/02');
  await page.getByRole('button', { name: 'ذخیره تغییرات', exact: true }).click();
  await expect(page.getByText('پرونده پرسنلی با موفقیت ذخیره شد.', { exact: true })).toBeVisible();
  expect(
    requests.find((item) => item.method === 'PATCH' && item.path.startsWith('/admin/personnel/'))?.body,
  ).toEqual({ person: { birthDate: '2024-03-21' } });
  await page.getByRole('button', { name: 'افزودن پرونده پرسنلی', exact: true }).click();
  await birth.fill('۱۴۰۰/۱۲/۳۰');
  await expect(page.getByRole('alert')).toContainText('تاریخ شمسی معتبر');
  await page.screenshot({
    path: fileURLToPath(new URL('personnel_invalid-jalali_desktop.png', screenshotDir)),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await birth.fill('1403/01/01');
  await birth.press('Tab');
  await birth.click();
  await expect(page.getByRole('button', { name: 'فروردین', exact: true })).toBeVisible();
  await page.screenshot({
    path: fileURLToPath(new URL('personnel_jalali-calendar_mobile.png', screenshotDir)),
    fullPage: true,
  });
});
test('NG-ZORRO filters and server pagination send whitelisted values', async ({ page }) => {
  const requests = await installContracts(page);
  await login(page);
  await page.getByRole('link', { name: 'شهرها', exact: true }).click();
  await page.getByRole('button', { name: /فیلترها/ }).click();
  await page.getByLabel('جستجو', { exact: true }).fill('تهران');
  await page.getByLabel('وضعیت', { exact: true }).click();
  await page.getByText('غیرفعال / خیر', { exact: true }).click();
  await page.getByRole('button', { name: 'اعمال فیلتر', exact: true }).click();
  await expect(page).toHaveURL(/status=false/);
  expect(
    requests.filter((item) => item.path === '/admin/cities' && item.method === 'GET').at(-1)?.query,
  ).toMatchObject({ status: 'false', search: 'تهران', page: '1', limit: '20' });
  await expect(page.locator('nz-table')).toHaveCount(1);
  await page.screenshot({
    path: fileURLToPath(new URL('cities_ng-zorro-filters_desktop.png', screenshotDir)),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: fileURLToPath(new URL('cities_ng-zorro-filters_mobile.png', screenshotDir)),
    fullPage: true,
  });
  const accessibility = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(accessibility.violations).toEqual([]);
});
test('NG-ZORRO upload uses multipart visibility and binary private/public downloads', async ({
  page,
}) => {
  const requests = await installContracts(page);
  await login(page);
  await page.getByRole('link', { name: 'فایل‌ها', exact: true }).click();
  await page.locator('nz-upload input[type=file]').setInputFiles(buildImage());
  await expect(page.getByRole('button', { name: 'اعمال برش تصویر' })).toBeVisible();
  await page.getByRole('button', { name: 'اعمال برش تصویر' }).click();
  await page.getByRole('button', { name: 'بارگذاری فایل', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('با موفقیت');
  expect(
    String(requests.find((item) => item.method === 'POST' && item.path === '/admin/files')?.body),
  ).toContain('\r\nPRIVATE\r\n');
  const privateDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'دریافت فایل', exact: true }).click();
  expect((await privateDownload).suggestedFilename()).toBe(uuid(40) + '.png');
  expect(
    requests.find((item) => item.path === '/admin/files/private/' + uuid(40))?.headers['authorization'],
  ).toBe('Bearer synthetic-browser-access');
  await page.screenshot({
    path: fileURLToPath(new URL('files_cropped-private-upload_desktop.png', screenshotDir)),
    fullPage: true,
  });
  await page.getByLabel('سطح دسترسی', { exact: true }).press('Enter');
  await page.getByText('عمومی — قابل مشاهده برای همه', { exact: true }).click();
  await page.getByRole('button', { name: 'بارگذاری فایل', exact: true }).click();
  await expect(page.getByLabel('نام ذخیره‌شدهٔ فایل عمومی')).toHaveValue(uuid(40) + '.png');
  const publicDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'دریافت فایل عمومی', exact: true }).click();
  expect((await publicDownload).suggestedFilename()).toBe(uuid(40) + '.png');
  expect(requests.some((item) => item.path === '/files/public/' + uuid(40) + '.png')).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('heading', { name: 'فایل‌ها', exact: true }).click();
  await page.screenshot({
    path: fileURLToPath(new URL('files_public-upload_mobile.png', screenshotDir)),
    fullPage: true,
  });
});
test('small role cannot navigate to administrative resources', async ({ page }) => {
  await installContracts(page, ['files.upload']);
  await login(page);
  await expect(page.getByRole('link', { name: 'کاربران مدیر', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'فایل‌ها', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'فایل‌ها', exact: true })).toBeVisible();
});
