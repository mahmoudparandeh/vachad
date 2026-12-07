# وضعیت نقش و تاریخچهٔ یکپارچهٔ migration

## قرارداد frontend

هر دو پیشوند `/api/v1/auth` و `/api/v1/admin/auth` قرارداد یکسان دارند. `POST /select-role` ورودی `{selectionToken,roleId}` می‌گیرد و پاسخ موفق ۲۰۰ به شکل زیر است. `permissions` آرایهٔ نامک مجوزهاست، نه شناسه یا آبجکت مجوز. این فهرست تازه، بدون تکرار و مرتب‌شده است و فقط نقش انتخاب‌شده را پوشش می‌دهد؛ هیچ اجتماع یا fallback وجود ندارد.

```json
{
  "success": true,
  "message": "...",
  "data": {
    "accessToken": "<opaque>",
    "refreshToken": "<opaque>",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "authenticated": true,
    "activeRole": { "id": "<uuid>", "name": "<name>", "slug": "<role-slug>" },
    "permissions": ["users.read"],
    "user": { "id": "<uuid>", "personId": "<uuid>", "firstName": "<name>", "lastName": "<name>" }
  }
}
```

`expiresIn` مقدار تنظیم‌شدهٔ عمر access است و نباید در frontend ثابت فرض شود. `POST /switch-role` با access معتبر و `{roleId}` نیز همین شکل پاسخ را دارد. پاسخ credential هنوز `{requiresRoleSelection:true,selectionToken,roles:[{id,name,slug}],expiresIn}` است، حتی برای یک نقش. `GET /available-roles` و roles در challenge فقط نقش‌های تخصیص‌یافتهٔ فعال و حذف‌نشده را نشان می‌دهند. summary نقش عمداً همان id/name/slug باقی است؛ status در DTO مدیریت نقش قرار دارد.

نقش غیرفعال را نمی‌توان انتخاب کرد؛ challenge قدیمی هم دوباره بررسی می‌شود و `403 ROLE_NOT_ASSIGNED` می‌گیرد و مصرف نمی‌شود. اگر هیچ نقش قابل استفاده‌ای نماند پاسخ `403 NO_USABLE_ROLES` است. access با نقش غیرفعال `401 ROLE_SELECTION_REQUIRED` می‌گیرد. refresh معتبر در صورت وجود نقش فعال دیگر فقط challenge انتخاب صریح برمی‌گرداند و توکن نقش دیگر را خودکار صادر نمی‌کند. خطاها قرارداد موجود مسطح `{success:false,code,message,errors,path,timestamp}` دارند. جریان مستقل WebsiteUser نقش و permissions نمی‌گیرد.

مدیریت نقش از `POST/PATCH /api/v1/roles` با Boolean اختیاری status استفاده می‌کند. پیش‌فرض ایجاد true است؛ status:false غیرفعال می‌سازد. `GET /roles?status=true|false` فیلتر وضعیت دارد و پاسخ‌های نقش `{id,name,slug,status,description,isSystem,createdAt,updatedAt}` هستند؛ جزئیات permissions آبجکتی همیشگی را نیز دارد. `Role.slug` به دلیل کاربرد واقعی در backend و frontend حفظ شد. مجوزها همچنان نامک مستقل خود را دارند. تغییر رادیو به nz-select فقط وظیفهٔ frontend است و به قرارداد تازه‌ای برای roleId نیاز ندارد.

## انتقال فایل‌ها و اجرا

چهار دایرکتوری با نام‌های `20261206002000_identity_contract`، `20261207000000_multi_role_expand`، `20261207001000_multi_role_backfill` و `20261207002000_multi_role_contract` از پوشهٔ controlled به `prisma/migrations` منتقل شدند؛ bytes و checksum و نام‌های ثبت‌شده ثابت‌اند. SQL تاریخی هنوز comment مسیر قدیمی را دارد؛ این comment عمداً برای حفظ checksum تغییر نکرده است. تاریخچهٔ دیتابیس نباید resolve/reset یا بازنویسی شود.

`npm run prisma:migrate:deploy -- --target isolated --env .env.test --execute --code-and-tests-verified --evidence storage/test/full-schema` تمام مراحل را با gate اجرا می‌کند. در توسعهٔ محلی ۵۴۳۲، target=development و `--issuer-stopped --local-postgres` لازم است؛ پیش از اجرا backup و توقف issuer شناسایی‌شده الزامی است. هدف و checksum کنترل می‌شوند. مراحل pending آینده وارد staging هویت/چندنقشی نمی‌شوند؛ فایل‌های قبلاً applied برای تطابق تاریخچه نگه داشته می‌شوند. contract قدیمی در دیتابیس migrated دوباره اجرا نمی‌شود.

افزونهٔ جدید `20261207003000_role_status` فقط `roles.status BOOLEAN NOT NULL DEFAULT true` را اضافه می‌کند. همهٔ roleهای موجود، حتی حذف‌شده، رکورد و مقدارهای قبلی خود را حفظ می‌کنند و status اولیه true دارند. runner همهٔ جدول‌ها و ردیف‌های موجود و migrationهای پیشین را مقایسه می‌کند و فقط ستون افزوده‌شده را از fingerprint نقش کنار می‌گذارد. seed یا تغییر داده برای این انتقال لازم نیست. cutoff توسعهٔ ثابت `2026-12-05T19:02:08.167Z` تغییر نمی‌کند.

rollback SQL همراه migration فقط برای برنامهٔ سازگار و issuer متوقف است؛ روش ترجیحی forward fix است. برای بازیابی اضطراری از backup جدا استفاده کنید و تاریخچهٔ migration را پاک نکنید.
