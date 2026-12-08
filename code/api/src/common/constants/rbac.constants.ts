/**
 * RBAC vocabulary shared by the seed, guards, controllers and tests.
 *
 * Role slugs are stable API contracts: clients and tests refer to them and the
 * seed upserts by slug, so renaming one is a breaking change. The three system
 * roles below are seeded on every run and protected from deletion.
 */

export const SUPER_ADMIN_ROLE_SLUG = 'super-admin';
export const ADMIN_ROLE_SLUG = 'admin';
export const USER_ROLE_SLUG = 'user';

export const SYSTEM_ROLE_SLUGS: readonly string[] = [
  SUPER_ADMIN_ROLE_SLUG,
  ADMIN_ROLE_SLUG,
  USER_ROLE_SLUG,
];

export const PERMISSIONS = {
  SMS_SEND: 'sms.send',
  PERSONS_READ: 'persons.read',
  PERSONS_CREATE: 'persons.create',
  PERSONS_UPDATE: 'persons.update',
  COMPANIONS_CREATE: 'personnel-companions.create',
  COMPANIONS_READ: 'personnel-companions.read',
  COMPANIONS_UPDATE: 'personnel-companions.update',
  COMPANIONS_DELETE: 'personnel-companions.delete',
  PERSONNEL_CREATE: 'personnel.create',
  PERSONNEL_READ: 'personnel.read',
  PERSONNEL_UPDATE: 'personnel.update',
  PERSONNEL_DELETE: 'personnel.delete',
  COMPANIES_CREATE: 'companies.create',
  COMPANIES_READ: 'companies.read',
  COMPANIES_UPDATE: 'companies.update',
  COMPANIES_DELETE: 'companies.delete',
  USERS_CREATE: 'users.create',
  USERS_READ: 'users.read',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',
  USERS_RESTORE: 'users.restore',
  USERS_CHANGE_STATUS: 'users.change-status',

  ROLES_CREATE: 'roles.create',
  ROLES_READ: 'roles.read',
  ROLES_UPDATE: 'roles.update',
  ROLES_DELETE: 'roles.delete',

  PERMISSIONS_READ: 'permissions.read',
  PERMISSIONS_ASSIGN: 'permissions.assign',

  FILES_UPLOAD: 'files.upload',
  FILES_READ: 'files.read',
  FILES_DELETE: 'files.delete',

  CITIES_CREATE: 'cities.create',
  CITIES_READ: 'cities.read',
  CITIES_UPDATE: 'cities.update',
  CITIES_DELETE: 'cities.delete',
  UNITS_CREATE: 'units.create',
  UNITS_READ: 'units.read',
  UNITS_UPDATE: 'units.update',
  UNITS_DELETE: 'units.delete',
  POSITIONS_CREATE: 'positions.create',
  POSITIONS_READ: 'positions.read',
  POSITIONS_UPDATE: 'positions.update',
  POSITIONS_DELETE: 'positions.delete',
  FIELDS_CREATE: 'fields.create',
  FIELDS_READ: 'fields.read',
  FIELDS_UPDATE: 'fields.update',
  FIELDS_DELETE: 'fields.delete',
} as const;

export type PermissionSlug = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSION_SLUGS: readonly PermissionSlug[] = Object.values(PERMISSIONS);

export interface PermissionDefinition {
  slug: PermissionSlug;
  name: string;
  description: string;
}

export const PERMISSION_DEFINITIONS: readonly PermissionDefinition[] = [
  { slug: PERMISSIONS.SMS_SEND, name: 'ارسال پیامک', description: 'ارسال پیامک به حساب‌های مجاز و مشاهده نتیجهٔ همان درخواست' },
  {
    slug: PERMISSIONS.PERSONS_READ,
    name: 'خواندن هویت اشخاص',
    description: 'استعلام و انتخاب هویت مشترک شخص',
  },
  {
    slug: PERMISSIONS.PERSONS_CREATE,
    name: 'ایجاد هویت شخص',
    description: 'ایجاد شخص جدید در درخواست یکپارچه',
  },
  {
    slug: PERMISSIONS.PERSONS_UPDATE,
    name: 'ویرایش هویت شخص',
    description: 'ویرایش هویت مشترک در تمام حساب‌ها و پرونده‌ها',
  },
  {
    slug: PERMISSIONS.COMPANIONS_CREATE,
    name: 'ایجاد همراه پرسنل',
    description: 'اتصال شخص موجود به پرونده پرسنلی',
  },
  {
    slug: PERMISSIONS.COMPANIONS_READ,
    name: 'مشاهده همراهان پرسنل',
    description: 'فهرست و جزئیات مجاز همراهان',
  },
  {
    slug: PERMISSIONS.COMPANIONS_UPDATE,
    name: 'ویرایش همراه پرسنل',
    description: 'ویرایش ارتباط‌ها بدون تغییر هویت',
  },
  {
    slug: PERMISSIONS.COMPANIONS_DELETE,
    name: 'حذف همراه پرسنل',
    description: 'حذف نرم همراه بدون تغییر والد یا شخص',
  },
  {
    slug: PERMISSIONS.PERSONNEL_CREATE,
    name: 'ایجاد پرسنل',
    description: 'ایجاد پرونده برای شخص موجود',
  },
  {
    slug: PERMISSIONS.PERSONNEL_READ,
    name: 'مشاهده پرسنل',
    description: 'فهرست و جزئیات مجاز پرسنل',
  },
  {
    slug: PERMISSIONS.PERSONNEL_UPDATE,
    name: 'ویرایش پرسنل',
    description: 'ویرایش اطلاعات استخدام و وضعیت‌های مستقل',
  },
  { slug: PERMISSIONS.PERSONNEL_DELETE, name: 'حذف پرسنل', description: 'حذف نرم پرونده پرسنلی' },
  {
    slug: PERMISSIONS.COMPANIES_CREATE,
    name: 'ایجاد شرکت',
    description: 'ایجاد شرکت و تخصیص نمایندگان',
  },
  {
    slug: PERMISSIONS.COMPANIES_READ,
    name: 'مشاهده شرکت‌ها',
    description: 'فهرست، همه، گروه‌بندی نوع و جزئیات شرکت‌ها',
  },
  {
    slug: PERMISSIONS.COMPANIES_UPDATE,
    name: 'ویرایش شرکت',
    description: 'ویرایش شرکت، والد و نمایندگان',
  },
  { slug: PERMISSIONS.COMPANIES_DELETE, name: 'حذف شرکت', description: 'حذف نرم شرکت بدون فرزند' },
  {
    slug: PERMISSIONS.CITIES_CREATE,
    name: 'ایجاد شهر',
    description: 'ایجاد شهر در سلسله‌مراتب شهرها',
  },
  { slug: PERMISSIONS.CITIES_READ, name: 'مشاهده شهرها', description: 'فهرست، همه و جزئیات شهرها' },
  {
    slug: PERMISSIONS.CITIES_UPDATE,
    name: 'ویرایش شهر',
    description: 'ویرایش نام، والد و وضعیت شهر',
  },
  { slug: PERMISSIONS.CITIES_DELETE, name: 'حذف شهر', description: 'حذف نرم شهر بدون فرزند' },
  {
    slug: PERMISSIONS.UNITS_CREATE,
    name: 'ایجاد واحد',
    description: 'ایجاد واحد در سلسله‌مراتب واحدها',
  },
  {
    slug: PERMISSIONS.UNITS_READ,
    name: 'مشاهده واحدها',
    description: 'فهرست، همه و جزئیات واحدها',
  },
  {
    slug: PERMISSIONS.UNITS_UPDATE,
    name: 'ویرایش واحد',
    description: 'ویرایش نام، والد و وضعیت واحد',
  },
  { slug: PERMISSIONS.UNITS_DELETE, name: 'حذف واحد', description: 'حذف نرم واحد بدون فرزند' },
  {
    slug: PERMISSIONS.POSITIONS_CREATE,
    name: 'ایجاد سمت',
    description: 'ایجاد سمت در سلسله‌مراتب سمت‌ها',
  },
  {
    slug: PERMISSIONS.POSITIONS_READ,
    name: 'مشاهده سمت‌ها',
    description: 'فهرست، همه و جزئیات سمت‌ها',
  },
  {
    slug: PERMISSIONS.POSITIONS_UPDATE,
    name: 'ویرایش سمت',
    description: 'ویرایش نام، والد و وضعیت سمت',
  },
  { slug: PERMISSIONS.POSITIONS_DELETE, name: 'حذف سمت', description: 'حذف نرم سمت بدون فرزند' },
  {
    slug: PERMISSIONS.FIELDS_CREATE,
    name: 'ایجاد فیلد',
    description: 'ایجاد فیلد در سلسله‌مراتب فیلدها',
  },
  {
    slug: PERMISSIONS.FIELDS_READ,
    name: 'مشاهده فیلدها',
    description: 'فهرست، همه و جزئیات فیلدها',
  },
  {
    slug: PERMISSIONS.FIELDS_UPDATE,
    name: 'ویرایش فیلد',
    description: 'ویرایش نام، والد و وضعیت فیلد',
  },
  { slug: PERMISSIONS.FIELDS_DELETE, name: 'حذف فیلد', description: 'حذف نرم فیلد بدون فرزند' },
  {
    slug: PERMISSIONS.USERS_CREATE,
    name: 'ایجاد کاربر',
    description: 'ساخت کاربر جدید',
  },
  {
    slug: PERMISSIONS.USERS_READ,
    name: 'مشاهده کاربران',
    description: 'مشاهده فهرست و جزئیات کاربران',
  },
  {
    slug: PERMISSIONS.USERS_UPDATE,
    name: 'ویرایش کاربر',
    description: 'به‌روزرسانی اطلاعات کاربر',
  },
  {
    slug: PERMISSIONS.USERS_DELETE,
    name: 'حذف کاربر',
    description: 'حذف نرم کاربر',
  },
  {
    slug: PERMISSIONS.USERS_RESTORE,
    name: 'بازیابی کاربر',
    description: 'بازیابی کاربر حذف‌شده',
  },
  {
    slug: PERMISSIONS.USERS_CHANGE_STATUS,
    name: 'تغییر وضعیت کاربر',
    description: 'فعال یا غیرفعال کردن حساب کاربر',
  },
  {
    slug: PERMISSIONS.ROLES_CREATE,
    name: 'ایجاد نقش',
    description: 'ساخت نقش جدید',
  },
  {
    slug: PERMISSIONS.ROLES_READ,
    name: 'مشاهده نقش‌ها',
    description: 'مشاهده نقش‌ها و دسترسی‌های آن‌ها',
  },
  {
    slug: PERMISSIONS.ROLES_UPDATE,
    name: 'ویرایش نقش',
    description: 'به‌روزرسانی نقش',
  },
  {
    slug: PERMISSIONS.ROLES_DELETE,
    name: 'حذف نقش',
    description: 'حذف نرم نقش',
  },
  {
    slug: PERMISSIONS.PERMISSIONS_READ,
    name: 'مشاهده دسترسی‌ها',
    description: 'مشاهده فهرست دسترسی‌ها',
  },
  {
    slug: PERMISSIONS.PERMISSIONS_ASSIGN,
    name: 'تخصیص دسترسی',
    description: 'تخصیص یا حذف دسترسی از نقش',
  },
  {
    slug: PERMISSIONS.FILES_UPLOAD,
    name: 'بارگذاری فایل',
    description: 'بارگذاری فایل جدید',
  },
  {
    slug: PERMISSIONS.FILES_READ,
    name: 'مشاهده فایل',
    description: 'دسترسی به فایل‌های خصوصی',
  },
  {
    slug: PERMISSIONS.FILES_DELETE,
    name: 'حذف فایل',
    description: 'حذف نرم فایل',
  },
];

export interface RoleDefinition {
  slug: string;
  name: string;
  description: string;
  permissionSlugs: readonly PermissionSlug[];
}

export const ROLE_DEFINITIONS: readonly RoleDefinition[] = [
  {
    slug: SUPER_ADMIN_ROLE_SLUG,
    name: 'مدیر کل',
    description: 'دسترسی کامل به همه بخش‌های سامانه',
    permissionSlugs: ALL_PERMISSION_SLUGS,
  },
  {
    slug: ADMIN_ROLE_SLUG,
    name: 'مدیر',
    description: 'مدیریت کاربران و فایل‌ها و مشاهده نقش‌ها',
    permissionSlugs: [
      PERMISSIONS.USERS_CREATE,
      PERMISSIONS.USERS_READ,
      PERMISSIONS.USERS_UPDATE,
      PERMISSIONS.USERS_DELETE,
      PERMISSIONS.USERS_RESTORE,
      PERMISSIONS.USERS_CHANGE_STATUS,
      PERMISSIONS.ROLES_READ,
      PERMISSIONS.PERMISSIONS_READ,
      PERMISSIONS.FILES_UPLOAD,
      PERMISSIONS.FILES_READ,
      PERMISSIONS.FILES_DELETE,
    ],
  },
  {
    slug: USER_ROLE_SLUG,
    name: 'کاربر',
    description: 'کاربر عادی سامانه',
    // Regular users may upload files and read their own files (owner check in
    // FilesService); reading someone else file requires `files.read`.
    permissionSlugs: [PERMISSIONS.FILES_UPLOAD],
  },
];
