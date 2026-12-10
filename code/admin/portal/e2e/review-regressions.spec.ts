import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { installContracts, login } from './fixtures';

const screenshots = new URL('../../../../agent-logs/2026-12-08-enterprise-frontend/', import.meta.url);

test('mobile navigation isolates focus, closes with Escape and restores its trigger', async ({ page }) => {
  await installContracts(page);
  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const trigger = page.getByRole('button', { name: 'باز کردن منو' });
  await expect(page.locator('.sidebar')).toHaveAttribute('inert');
  await trigger.focus();
  await page.keyboard.press('Tab');
  expect(await page.locator('.sidebar').evaluate((element) => element.contains(document.activeElement))).toBe(false);
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('button', { name: 'بستن منو', exact: true })).toBeFocused();
  await page.getByRole('navigation').getByRole('link').last().focus();
  await page.keyboard.press('Tab');
  expect(await page.locator('.sidebar').evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await page.screenshot({ path: fileURLToPath(new URL('navigation_focus-trapped_mobile.png', screenshots)), fullPage: true });
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.sidebar')).toHaveAttribute('inert');
  await page.screenshot({ path: fileURLToPath(new URL('navigation_closed_mobile.png', screenshots)), fullPage: true });
});

test('invalid OTP submission announces and focuses all six official input cells', async ({ page }) => {
  await installContracts(page);
  await page.goto('/auth/login');
  await page.getByLabel('کد ملی').fill('۰۰۱۲۳۴۵۶۷۹');
  await page.getByRole('button', { name: 'ادامه', exact: true }).click();
  await page.getByRole('button', { name: 'ورود با کد پیامکی', exact: true }).click();
  await page.getByRole('button', { name: 'تأیید و ادامه', exact: true }).click();
  const cells = page.locator('nz-input-otp input');
  await expect(cells).toHaveCount(6);
  await expect(page.locator('nz-input-otp input[aria-invalid="true"][aria-describedby~="otp-error"]')).toHaveCount(6);
  await expect(cells.first()).toBeFocused();
  await expect(page.locator('nz-input-otp input.ant-input-status-error')).toHaveCount(6);
  await expect(page.getByRole('alert').filter({ hasText: 'کد تأیید ۶ رقمی' })).toBeVisible();
  await page.screenshot({ path: fileURLToPath(new URL('auth_otp-invalid_desktop.png', screenshots)), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: fileURLToPath(new URL('auth_otp-invalid_mobile.png', screenshots)), fullPage: true });
});

test('masked identifiers retain LTR order while Persian table cells stay RTL', async ({ page }) => {
  await installContracts(page);
  await login(page);
  await page.getByRole('link', { name: 'کاربران مدیر', exact: true }).click();
  const nationalCode = page.getByRole('cell', { name: '001****679', exact: true });
  await expect(nationalCode.locator('bdi[dir="ltr"]')).toHaveText('001****679');
  await expect(page.getByRole('cell', { name: '0912***4567', exact: true }).locator('bdi[dir="ltr"]')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'علی', exact: true })).toHaveCSS('direction', 'rtl');
  await page.screenshot({ path: fileURLToPath(new URL('users_identifiers-ltr_desktop.png', screenshots)), fullPage: true });
});

test('mobile selectors meet the shared target size and show actionable Persian guidance', async ({ page }) => {
  await installContracts(page);
  await login(page);
  await page.getByRole('link', { name: 'شهرها', exact: true }).click();
  await page.getByRole('button', { name: 'افزودن شهر', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByText('بدون والد یعنی شهر در سطح اول است.', { exact: true })).toBeVisible();
  await expect(page.locator('.ant-drawer-body')).not.toContainText(/null|JSON|parentId/);
  const selector = page.locator('.ant-drawer-body nz-select').first();
  expect((await selector.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expect(page.locator('.form-field small').first()).toHaveCSS('font-size', '11px');
  await page.screenshot({ path: fileURLToPath(new URL('cities_guidance-targets_mobile.png', screenshots)), fullPage: true });
});
