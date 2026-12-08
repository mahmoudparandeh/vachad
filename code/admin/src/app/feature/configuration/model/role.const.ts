import { RoleStatus } from './role.enum';
import { RoleFormValue } from './role.model';

export const ROLE_FORM_ID = 'role-create-form';

export const EMPTY_VALUE: RoleFormValue = {
  name: '',
  status: RoleStatus.Active,
  frontendLoginAllowed: false,
  adminPanelLoginAllowed: false,
  permissions: [],
};

/** Action suffix ("gymsReviews.read" -> "read") -> Persian verb. */
export const ACTION_LABELS: Record<string, string> = {
  assign: 'تخصیص',
  upload: 'بارگذاری',
  restore: 'بازیابی',
  'change-status': 'تغییر وضعیت',
  read: 'خواندن',
  view: 'خواندن', // older backend naming
  create: 'ایجاد',
  update: 'ویرایش',
  delete: 'حذف',
  cancel: 'لغو',
};

/** Resource prefix as the API sends it ("gymsReviews") -> Persian label. */
export const RESOURCE_LABELS: Record<string, string> = {
  files: 'فایل‌ها',
  personnel: 'پرسنل',
  'personnel-companions': 'همراهان پرسنل',
  persons: 'هویت اشخاص',
  // base
  cities: 'شهرها',
  companies: 'شرکت‌ها',
  units: 'واحدها',
  positions: 'سمت‌ها',
  fields: 'رشته‌ها',
  // hr / access
  employees: 'کارکنان',
  employeeRelatives: 'وابستگان کارکنان',
  users: 'کاربران',
  roles: 'نقش‌ها',
  permissions: 'مجوزها',
  // gym
  gyms: 'باشگاه‌ها',
  gymsPrograms: 'برنامه‌های باشگاه',
  gymsReservations: 'رزروهای باشگاه',
  gymsCheckins: 'ورود و خروج باشگاه',
  gymsReviews: 'نظرات باشگاه',
  gymsSuspensions: 'تعلیق‌های باشگاه',
  // pool
  pools: 'استخرها',
  poolsPrograms: 'برنامه‌های استخر',
  poolsReservations: 'رزروهای استخر',
  poolsCheckins: 'ورود و خروج استخر',
  poolsReviews: 'نظرات استخر',
  poolsSuspensions: 'تعلیق‌های استخر',
  // recreational
  recreationals: 'مجموعه‌های تفریحی',
  recreationalsPrograms: 'برنامه‌های تفریحی',
  recreationalsReservations: 'رزروهای تفریحی',
  recreationalsCheckins: 'ورود و خروج تفریحی',
  recreationalsReviews: 'نظرات تفریحی',
  recreationalsSuspensions: 'تعلیق‌های تفریحی',
  // tour
  tours: 'تورها',
  toursPrograms: 'برنامه‌های تور',
  toursReservations: 'رزروهای تور',
  toursCheckins: 'ورود و خروج تور',
  toursReviews: 'نظرات تور',
  toursSuspensions: 'تعلیق‌های تور',
  // sport classes
  sportClasses: 'کلاس‌های ورزشی',
  sportClassesRegistrations: 'ثبت‌نام کلاس‌های ورزشی',
  // support / system
  tickets: 'تیکت‌ها',
  faqs: 'سوالات متداول',
  notifications: 'اعلان‌ها',
  sms: 'پیامک',
  media: 'رسانه‌ها',
  reports: 'گزارش‌ها',
  logs: 'لاگ‌ها',
  settings: 'تنظیمات',
  whitelists: 'لیست سفید',
};
