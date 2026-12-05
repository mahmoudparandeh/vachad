# مرجع API

پایهٔ مسیرها `/api/v1` و شناسهٔ مسیر UUID است مگر filename فایل عمومی. پیام‌های پاسخ فارسی و نام فیلد/کدها انگلیسی‌اند. قرارداد ماشین‌خوان `../openapi.json`، UI `/swagger` در ریشه و JSON زنده `/swagger-json` است. `npm run openapi:generate` آن را بازتولید می‌کند.

## احراز هویت — ۱۴ عملیات

| متد و مسیر زیر `/auth` | بدنه/سیاست | دادهٔ موفق |
| --- | --- | --- |
| `POST /identify` | nationalCode؛ عمومی | flow و methods |
| `POST /first-login/request-otp` | nationalCode؛ عمومی | expiresIn/resendAfter |
| `POST /first-login/verify-otp` | nationalCode,code؛ عمومی | challenge/expiresIn |
| `POST /first-login/set-password` | nationalCode,challenge,password؛ عمومی | جفت توکن |
| `POST /login/password` | nationalCode,password؛ عمومی | جفت توکن |
| `POST /login/otp/request` | nationalCode؛ عمومی | expiresIn/resendAfter |
| `POST /login/otp/verify` | nationalCode,code؛ عمومی | جفت توکن |
| `POST /forgot-password/request-otp` | nationalCode؛ عمومی | expiresIn/resendAfter |
| `POST /forgot-password/verify-otp` | nationalCode,code؛ عمومی | challenge/expiresIn |
| `POST /forgot-password/reset` | nationalCode,challenge,password؛ عمومی | null؛ بدون توکن |
| `POST /refresh` | refreshToken؛ عمومی با اعتبارسنجی refresh | جفت توکن جدید |
| `POST /logout` | Bearer access | null |
| `POST /logout-all` | Bearer access | null |
| `GET /me` | Bearer access | حساب امن و مجوزهای فعلی |

همهٔ موفق‌ها ۲۰۰ هستند. ورودی نامعتبر ۴۰۰، حساب/کد/چالش/توکن نامعتبر ۴۰۱، identify ناشناخته ۴۰۴، cooldown/نرخ ۴۲۹ و ارسال پیامک ناموفق ۵۰۳ است.

```http
POST /api/v1/auth/login/password
Content-Type: application/json

{"nationalCode":"0012345679","password":"your-private-password"}
```

```json
{"success":true,"message":"عملیات با موفقیت انجام شد.","data":{"accessToken":"JWT","refreshToken":"JWT","tokenType":"Bearer","expiresIn":900}}
```

## کاربران — ۷ عملیات

| متد و مسیر | مجوز | ورودی/نتیجه |
| --- | --- | --- |
| `POST /users` | users.create | multipart نام، نام خانوادگی، کد ملی، تلفن، roleId؛ status/avatar اختیاری؛ ۲۰۱ |
| `GET /users` | users.read | page/limit/search/status/roleId/deleted/sortBy/sortOrder؛ ۲۰۰ |
| `GET /users/:id` | users.read | ۲۰۰ یا۴۰۴ |
| `PATCH /users/:id` | users.update | JSON/multipart allowlist و avatar/removeAvatar؛ ۲۰۰ |
| `PATCH /users/:id/status` | users.change-status | `{status:"INACTIVE"}`؛ ۲۰۰ |
| `DELETE /users/:id` | users.delete | حذف نرم؛ ۲۰۰ و data:null |
| `POST /users/:id/restore` | users.restore | بازیابی هدف؛ ۲۰۰ |

include/only حذف‌شده‌ها علاوه بر read به restore نیاز دارد. رمز در ورودی مدیریتی ممنوع است. نمونهٔ دادهٔ امن کاربر:

```json
{"id":"11111111-1111-4111-8111-111111111111","firstName":"علی","lastName":"رضایی","nationalCode":"001***5679","phone":"0912***4567","status":"ACTIVE","hasPassword":false,"role":{"id":"22222222-2222-4222-8222-222222222222","name":"کاربر","slug":"user"},"avatar":null,"createdAt":"2026-12-05T00:00:00.000Z","updatedAt":"2026-12-05T00:00:00.000Z","deletedAt":null}
```

## نقش و مجوز — ۹ عملیات

| متد و مسیر | مجوز | قرارداد |
| --- | --- | --- |
| `POST /roles` | roles.create | name,slug,description?؛ ۲۰۱ |
| `GET /roles` | roles.read | جستجو و صفحه‌بندی؛ ۲۰۰ |
| `GET /roles/:id` | roles.read | جزئیات همراه مجوزها؛ ۲۰۰ |
| `PATCH /roles/:id` | roles.update | name/slug/description؛ ۲۰۰ |
| `DELETE /roles/:id` | roles.delete | حذف نرم؛ ۲۰۰ |
| `GET /roles/:id/permissions` | roles.read | مجموعهٔ مجوزها؛ ۲۰۰ |
| `POST /roles/:id/permissions` | permissions.assign | permissionIds غیرخالی؛ جایگزینی مجموعه؛ ۲۰۰ |
| `DELETE /roles/:id/permissions/:permissionId` | permissions.assign | حذف یک تخصیص؛ ۲۰۰ |
| `GET /permissions` | permissions.read | جستجو و صفحه‌بندی؛ ۲۰۰ |

نقش سیستمی قابل حذف/تغییر slug نیست (۴۰۰)، نقش دارای کاربر ۴۰۹ و مجوز ناموجود یا حذف‌شده ۴۰۴ است. ماتریس کامل در [RBAC](11-roles-permissions.md).

## فایل و سلامت — ۵ عملیات

| متد و مسیر | سیاست | نتیجه |
| --- | --- | --- |
| `POST /files` | files.upload؛ multipart file,visibility? | ۲۰۱، metadata و URL |
| `GET /files/public/:filename` | عمومی، PUBLIC فعال | ۲۰۰ بایت؛ ۴۰۴ نامعتبر/خصوصی/حذف‌شده |
| `GET /files/private/:id` | مالک یا files.read | ۲۰۰ بایت؛ ۴۰۱/۴۰۳/۴۰۴ |
| `DELETE /files/:id` | files.delete | ۲۰۰؛ bytes نگه داشته می‌شوند |
| `GET /health` | عمومی | ۲۰۰ برنامه/DB سالم؛ ۵۰۳ قطع DB |

مجموع ۳۵ عملیات تجاری/سلامت است؛ مسیرهای UI و raw spec خارج از این عددند. upload نوع نامعتبر ۴۰۰ و حجم بیش از حد ۴۱۳ می‌دهد. همهٔ مسیرهای محافظت‌شده نبود توکن را با ۴۰۱ و نبود مجوز را با ۴۰۳ رد می‌کنند.

```json
{"success":false,"message":"داده‌های ورودی نامعتبر است.","errors":[{"field":"phone","message":"شماره تلفن وارد شده معتبر نیست."}],"code":"VALIDATION_ERROR","timestamp":"2026-12-05T00:00:00.000Z","path":"/api/v1/users"}
```

فهرست‌ها `data:{items:[],meta:{page,limit,total,totalPages}}` دارند. `x-request-id` پیگیری درخواست را ممکن می‌کند. هیچ متن خطا یا پارامتر داخلی دیتابیس نباید مبنای منطق کلاینت باشد؛ `code` پایدار است.
