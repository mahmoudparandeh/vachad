# مرجع API

پایهٔ مسیرها `/api/v1` و شناسهٔ مسیر UUID است مگر filename فایل عمومی. پیام‌های پاسخ فارسی و نام فیلد/کدها انگلیسی‌اند. قرارداد ماشین‌خوان `../openapi.json`، UI `/swagger` در ریشه و JSON زنده `/swagger-json` است. `npm run openapi:generate` آن را بازتولید می‌کند.

## احراز هویت — ۴۲ عملیات در سه مسیر

هر چهارده مسیر زیر در `/auth` و `/admin/auth` با context ADMIN و `/website/auth` با context WEBSITE موجودند. inventory نهایی۹۴ عملیات و operationId یکتا دارد. me وب role/permissions/avatar ندارد؛ phone در هر دو context nullable است.

| متد و مسیر زیر `/auth` | بدنه/سیاست | دادهٔ موفق |
| --- | --- | --- |
| `POST /identify` | nationalCode؛ عمومی | flow و methods |
| `POST /first-login/request-otp` | nationalCode؛ عمومی | expiresIn/resendAfter |
| `POST /first-login/verify-otp` | nationalCode,code؛ عمومی | challenge/expiresIn |
| `POST /first-login/set-password` | nationalCode,challenge,password؛ عمومی | جفت توکن |
| `POST /login/password` | nationalCode,password؛ عمومی | جفت توکن |
| `POST /login/otp/request` | nationalCode؛ عمومی | expiresIn/resendAfter |
| `POST /login/otp/verify` | nationalCode,code؛ عمومی | جفت توکن یا challenge اولین رمز |
| `POST /forgot-password/request-otp` | nationalCode؛ عمومی | expiresIn/resendAfter |
| `POST /forgot-password/verify-otp` | nationalCode,code؛ عمومی | challenge/expiresIn |
| `POST /forgot-password/reset` | nationalCode,challenge,password؛ عمومی | null؛ بدون توکن |
| `POST /refresh` | refreshToken؛ عمومی با اعتبارسنجی refresh | جفت توکن جدید |
| `POST /logout` | Bearer access | null |
| `POST /logout-all` | Bearer access | null |
| `GET /me` | Bearer access | حساب امن و مجوزهای فعلی |

همهٔ موفق‌ها۲۰۰ هستند. DTO نامعتبر۴۰۰، proof/رمز/توکن نامعتبر یا context اشتباه۴۰۱ و rate limit۴۲۹ است. identify و درخواست OTP عمومی یکسان‌اند؛ cooldown فقط ارسال را سرکوب می‌کند و درخواست ناشناخته۴۰۴ نمی‌دهد. پاسخ request اثبات ارسال نیست. [قرارداد و cutover](20-identity-migration.md).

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
| `GET /permissions` | permissions.read | همهٔ مجوزهای حذف‌نشده؛ search اختیاری؛ slug صعودی؛ ۲۰۰ و data آرایه، بدون صفحه‌بندی |

نقش سیستمی قابل حذف/تغییر slug نیست (۴۰۰)، نقش دارای کاربر ۴۰۹ و مجوز ناموجود یا حذف‌شده ۴۰۴ است. ماتریس کامل در [RBAC](11-roles-permissions.md).

## فایل و سلامت — ۵ عملیات

| متد و مسیر | سیاست | نتیجه |
| --- | --- | --- |
| `POST /files` | files.upload؛ multipart file,visibility? | ۲۰۱، metadata و URL |
| `GET /files/public/:filename` | عمومی، PUBLIC فعال | ۲۰۰ بایت؛ ۴۰۴ نامعتبر/خصوصی/حذف‌شده |
| `GET /files/private/:id` | مالک یا files.read | ۲۰۰ بایت؛ ۴۰۱/۴۰۳/۴۰۴ |
| `DELETE /files/:id` | files.delete | ۲۰۰؛ bytes نگه داشته می‌شوند |
| `GET /health` | عمومی | ۲۰۰ برنامه/DB سالم؛ ۵۰۳ قطع DB |

## داده‌های پایه — ۲۴ عملیات

برای هر `R` از `cities/units/positions/fields`، شش مسیر زیر مستقل است؛ مدل و جدول نهایی فیلد `Field/fields` است. همه از envelope استاندارد استفاده می‌کنند.

| مسیر | مجوز | نتیجه |
| --- | --- | --- |
| `POST /R` | `R.create` | name,parentId?,status?؛ ۲۰۱ و رکورد |
| `GET /R` | `R.read` | فیلتر/ترتیب/page/limit؛ ۲۰۰ و items/meta |
| `GET /R/all` | `R.read` | فیلتر/ترتیب؛ بدون صفحه‌بندی؛ ۲۰۰ و items بدون meta |
| `GET /R/:id` | `R.read` | ۲۰۰ و رکورد حذف‌نشده |
| `PATCH /R/:id` | `R.update` | name?/parentId?/status?؛ ۲۰۰ |
| `DELETE /R/:id` | `R.delete` | حذف نرم برگ؛ ۲۰۰ و data:null |

فیلترهای مشترک: `search,status=true/false,parentId=UUID/null,hierarchical=true/false,sortBy=name/createdAt,sortOrder=asc/desc`. نبود parentId یعنی همهٔ سطوح؛ مقدار رشتهٔ null فقط ریشه‌هاست. page=1/limit=20 (حداکثر۱۰۰) فقط روی فهرست مجازند و در all خطای۴۰۰ هستند. جنگل از نتایج همان صفحه/فیلتر ساخته می‌شود؛ والد خارج از نتیجه وارد نمی‌شود و فرزند منطبق ریشه می‌ماند. total تعداد همهٔ رکوردهای منطبق است، نه تعداد ریشه‌ها.

نام خالی/ورودی ناشناخته/UUID بدقالب ۴۰۰؛ والد ناموجود/حذف‌شده/مجموعهٔ دیگر یا چرخه ۴۰۰؛ هدف ناموجود/حذف‌شده ۴۰۴؛ نام تکراری نرمال‌شده در والد/ریشه، فرزند فعال زیر والد غیرفعال، غیرفعال‌سازی با فرزند فعال یا حذف با فرزند حذف‌نشده ۴۰۹ است. رزرو نام پس از حذف حفظ می‌شود. سیاست کامل و نمونهٔ JSON در [راهنمای داده‌های پایه](18-reference-data.md) است.

## شرکت‌ها — ۷ عملیات

| مسیر | مجوز | نتیجه |
| --- | --- | --- |
| `POST /companies` | companies.create | name و type الزامی؛ parentId/phone/status/representatives اختیاری با قواعد شرطی؛ ۲۰۱ |
| `GET /companies` | companies.read | search/type/parentId/status/sortBy/sortOrder/page/limit؛ data شامل items/meta |
| `GET /companies/all` | companies.read | همان فیلترها بدون pagination؛ data آرایهٔ تخت تمام نتایج |
| `GET /companies/type-based` | companies.read | data دقیقاً چهار آرایهٔ کلیدهای 1/2/3/4؛ گروه فقط بر اساس enum شرکت |
| `GET /companies/:id` | companies.read | تمام scalarها با والد پایه و نمایندگان امن؛ ۲۰۰/۴۰۴ |
| `PATCH /companies/:id` | companies.update | اعتبارسنجی نوع/والد مؤثر؛ representatives حذف‌شده حفظ، [] پاک کردن؛ ۲۰۰ |
| `DELETE /companies/:id` | companies.delete | حذف نرم شرکت و پیوندها؛ فرزند حذف‌نشده مانع حذف؛ ۲۰۰ و data:null |

نوع فقط `TYPE_1..TYPE_4`، شناسه UUID، تلفن phone و status بولی است. نوع یک بدون والد و سایر انواع با شرکت والد حذف‌نشده، بدون ترتیب اجباری نوع و بدون چرخه. all/type-based فاقد درخت/children و محدودیت تعدادند؛ page/limit/hierarchical در هر دو ۴۰۰ هستند. parent شامل تمام scalarهای خود والد ولی هیچ رابطه‌ای نیست؛ representatives فقط id/firstName/lastName کاربران حذف‌نشده‌اند. `deletedAt:null` در تمام scalarهای شرکت حاضر است. ساختار، مثال و سیاست تراکنش در [مدیریت شرکت‌ها](19-companies.md).

مجموع ۶۶ عملیات تجاری/سلامت است؛ مسیرهای UI و raw spec خارج از این عددند. upload نوع نامعتبر ۴۰۰ و حجم بیش از حد ۴۱۳ می‌دهد. همهٔ مسیرهای محافظت‌شده نبود توکن را با ۴۰۱ و نبود مجوز را با ۴۰۳ رد می‌کنند.

```json
{"success":false,"message":"داده‌های ورودی نامعتبر است.","errors":[{"field":"phone","message":"شماره تلفن وارد شده معتبر نیست."}],"code":"VALIDATION_ERROR","timestamp":"2026-12-05T00:00:00.000Z","path":"/api/v1/users"}
```

فهرست‌های صفحه‌بندی‌شده `data:{items:[],meta:{page,limit,total,totalPages}}` و مسیرهای all داده‌های پایه فقط `data:{items:[]}` دارند. `GET /permissions` و `GET /companies/all` بدون صفحه‌بندی `data:[]` دارند؛ `page/limit` خطای ۴۰۰ می‌دهند. `GET /companies/type-based` در همان envelope دارای `data:{"1":[],"2":[],"3":[],"4":[]}` است. `x-request-id` پیگیری درخواست را ممکن می‌کند. هیچ متن خطا یا پارامتر داخلی دیتابیس نباید مبنای منطق کلاینت باشد؛ `code` پایدار است.
> Personnel Management: see [the six protected endpoints, request/response contract and filters](21-personnel.md).
> Personnel Companions adds six ADMIN operations with mandatory parent filtering on `/all`: [contract](22-personnel-companions.md).
> مرحله سوم: `POST /api/v1/persons/lookup` فقط خواندنی و محافظت‌شده، و POST/PATCH یکپارچه person با personnel/user/companion. تمام مسیرهای قبلی باقی‌اند؛ PATCH همراه دیگر personId را نمی‌پذیرد. موجودی واقعی اکنون ۱۰۷ عملیات است: [قراردادهای جدید و سازگاری](23-unified-person-apis.md).

> تغییر چندنقشی مدیران: ورود اولیه فقط مجوز محدود انتخاب نقش می‌دهد؛ پاسخ کاربر دارای `roles` و پاسخ نشست دارای `activeRole` است. شش عملیات مستند شامل نام‌های مستعار مدیر افزوده شده و موجودی ۱۱۳ عملیات است: [قرارداد و مهاجرت](24-multi-role-authentication.md).
