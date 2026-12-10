import type { ContractSchema } from '../api/contract-schema';

export function fieldGuidance(key: string, resource: string, singular: string, schema?: ContractSchema): string | undefined {
  const name = key.split('.').at(-1) ?? key;
  if (name === 'parentId') return resource === 'personnel-companions'
    ? 'پروندهٔ پرسنلی مربوط به این همراه را انتخاب کنید.'
    : `بدون والد یعنی ${singular} در سطح اول است.`;
  const help: Record<string, string> = {
    nationalCode: 'کد ملی ۱۰ رقمی معتبر وارد کنید؛ برای استفاده از هویت ثبت‌شده، استعلام شخص را بزنید.',
    phone: 'شمارهٔ همراه ثبت‌شده را با ۰۹ شروع کنید؛ نمونه: ۰۹۱۲۱۲۳۴۵۶۷.',
    birthDate: 'تاریخ را به شمسی انتخاب کنید یا با قالب سال/ماه/روز وارد کنید.',
    personnelCode: 'کد پرسنلی یکتای این پرونده در سازمان را وارد کنید.',
    slug: 'یک نامک یکتا با حروف لاتین، عدد و خط تیره وارد کنید؛ نمونه: office-manager.',
    roleIds: 'نقش‌های قابل استفادهٔ این حساب را انتخاب کنید؛ هر نشست فقط یک نقش فعال دارد.',
    representatives: 'حساب‌های نمایندهٔ شرکت را انتخاب کنید؛ پاک کردن همهٔ گزینه‌ها، نمایندگان را حذف می‌کند.',
    organizationalStatus: 'نتیجهٔ بررسی سازمانی را جدا از وضعیت پرونده تعیین کنید.',
    status: 'وضعیت مناسب این رکورد را از گزینه‌ها انتخاب کنید.',
    cityId: 'شهر مربوط به این پرونده را انتخاب کنید.',
    companyId: 'شرکت محل فعالیت این پرسنل را انتخاب کنید.',
    unitId: 'در صورت نیاز، واحد سازمانی مربوط را انتخاب کنید.',
    positionId: 'در صورت نیاز، سمت سازمانی مربوط را انتخاب کنید.',
    fieldId: 'در صورت نیاز، رشتهٔ مرتبط را انتخاب کنید.',
    avatarFileId: 'تصویر را از بخش بارگذاری آواتار انتخاب و بارگذاری کنید.',
    removeAvatar: 'برای برداشتن تصویر فعلی حساب، گزینهٔ فعال را انتخاب کنید.',
  };
  return help[name] ?? (schema?.maxLength ? `حداکثر ${schema.maxLength} نویسه وارد کنید.` : undefined);
}

export function filterGuidance(name: string): string | undefined {
  const help: Record<string, string> = {
    search: 'بخشی از نام یا عبارت مورد نظر را وارد کنید و «اعمال فیلتر» را بزنید.',
    parentId: 'برای نمایش رکوردهای سطح اول، «فقط ریشه‌ها» را انتخاب کنید.',
    hierarchical: 'با انتخاب فعال، نتیجه با ترتیب والد و فرزند نمایش داده می‌شود.',
    deleted: 'برای مشاهدهٔ حساب‌های حذف‌شده، گزینهٔ فعال را انتخاب کنید.',
    status: 'برای محدود کردن فهرست، وضعیت را انتخاب کنید؛ پاک کردن انتخاب یعنی همهٔ وضعیت‌ها.',
    sortBy: 'مشخص کنید ترتیب فهرست براساس کدام ستون باشد.',
    sortOrder: 'صعودی از کم به زیاد و نزولی از زیاد به کم مرتب می‌کند.',
    nationalCode: 'کد ملی ۱۰ رقمی شخص مورد نظر را وارد کنید.',
    phone: 'شمارهٔ همراه شخص مورد نظر را وارد کنید.',
  };
  return help[name];
}

export function fieldDirection(path: string): 'ltr' | 'rtl' {
  return ['id', 'nationalCode', 'phone', 'maskedPhone', 'personnelCode', 'parentId', 'userId', 'slug']
    .includes(path.split('.').at(-1) ?? path) ? 'ltr' : 'rtl';
}
