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
} as const;

export type PermissionSlug = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSION_SLUGS: readonly PermissionSlug[] = Object.values(PERMISSIONS);

export interface PermissionDefinition {
  slug: PermissionSlug;
  name: string;
  description: string;
}

export const PERMISSION_DEFINITIONS: readonly PermissionDefinition[] = [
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
