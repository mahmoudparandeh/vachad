import { buildPermission } from './access-control.factory';

// Snapshot of all 46 canonical permission names; slugs are authorization contracts.
const catalog: ReadonlyArray<readonly [string, string]> = [
  ['persons.read', 'مشاهده هویت اشخاص'], ['persons.create', 'ایجاد هویت شخص'], ['persons.update', 'ویرایش هویت شخص'],
  ['personnel-companions.create', 'ایجاد همراه پرسنل'], ['personnel-companions.read', 'مشاهده همراهان پرسنل'], ['personnel-companions.update', 'ویرایش همراه پرسنل'], ['personnel-companions.delete', 'حذف همراه پرسنل'],
  ['personnel.create', 'ایجاد پرسنل'], ['personnel.read', 'مشاهده پرسنل'], ['personnel.update', 'ویرایش پرسنل'], ['personnel.delete', 'حذف پرسنل'],
  ['companies.create', 'ایجاد شرکت'], ['companies.read', 'مشاهده شرکت‌ها'], ['companies.update', 'ویرایش شرکت'], ['companies.delete', 'حذف شرکت'],
  ['cities.create', 'ایجاد شهر'], ['cities.read', 'مشاهده شهرها'], ['cities.update', 'ویرایش شهر'], ['cities.delete', 'حذف شهر'],
  ['units.create', 'ایجاد واحد'], ['units.read', 'مشاهده واحدها'], ['units.update', 'ویرایش واحد'], ['units.delete', 'حذف واحد'],
  ['positions.create', 'ایجاد سمت'], ['positions.read', 'مشاهده سمت‌ها'], ['positions.update', 'ویرایش سمت'], ['positions.delete', 'حذف سمت'],
  ['fields.create', 'ایجاد فیلد'], ['fields.read', 'مشاهده فیلدها'], ['fields.update', 'ویرایش فیلد'], ['fields.delete', 'حذف فیلد'],
  ['users.create', 'ایجاد کاربر'], ['users.read', 'مشاهده کاربران'], ['users.update', 'ویرایش کاربر'], ['users.delete', 'حذف کاربر'], ['users.restore', 'بازیابی کاربر'], ['users.change-status', 'تغییر وضعیت کاربر'],
  ['roles.create', 'ایجاد نقش'], ['roles.read', 'مشاهده نقش‌ها'], ['roles.update', 'ویرایش نقش'], ['roles.delete', 'حذف نقش'],
  ['permissions.read', 'مشاهده دسترسی‌ها'], ['permissions.assign', 'تخصیص دسترسی'],
  ['files.upload', 'بارگذاری فایل'], ['files.read', 'مشاهده فایل'], ['files.delete', 'حذف فایل'],
];

export const buildPermissionCatalog = () => catalog.map(([slug, name], index) => buildPermission({
  id: `01900000-0000-4000-8000-${String(index + 301).padStart(12, '0')}`, slug, name,
}));
