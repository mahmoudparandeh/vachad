# نگاشت API بک‌اند برای پرتال `code/admin/portal`

تاریخ بررسی قرارداد: ۱۰ دسامبر ۲۰۲۶. بخش‌های «واقعیت بک‌اند» از `code/api/src`، `code/api/prisma/schema.prisma` و `code/api/openapi.json` استخراج شده‌اند؛ بخش تکمیلی پایین پس از تطبیق مصرف‌کننده در `code/admin/portal` به‌روز شده است. ۶۴۹ حذف تاریخی زیر `code/admin` حفظ شده‌اند و سند دربارهٔ پیاده‌سازی حذف‌شده ادعای جاری نمی‌کند.

## خلاصهٔ اجرایی

- ریشهٔ HTTP برابر `/api/v1` است. همهٔ APIهای پنل مدیر زیر `/api/v1/admin` هستند؛ فایل OpenAPI در `code/api/openapi.json` قرار دارد و قرارداد جاری ۹۸ عملیات یکتا دارد.
- پاسخ موفق عادی `{success:true,message,data}` و خطا `{success:false,message,errors,code,timestamp,path}` است. حذف‌ها معمولاً HTTP 200 و `data:null` می‌دهند؛ پاسخ باینری فایل و `/health` استثناهای مستند هستند.
- احراز هویت مدیر و وب‌سایت دو زمینهٔ جدا (`ADMIN` و `WEBSITE`) دارند. ورود مدیر پیش از صدور توکن عادی، انتخاب صریح نقش می‌خواهد؛ حتی اگر فقط یک نقش موجود باشد.
- مجوزها در هر درخواست از پایگاه داده خوانده می‌شوند. نقش `super-admin` میان‌بُر مجوز ندارد.
- snapshot تاریخی `code/admin/agent-config.json` که پیش‌تر ورود با تلفن و توکن مستقیم را توصیف می‌کرد، حذف‌شده و قرارداد جاری UI نیست. مصرف‌کنندهٔ فعال `code/admin/portal` از OpenAPI جاری تولید شده و ورود مدیر را با کد ملی و انتخاب نقش اجباری پیاده‌سازی می‌کند.
- نگاشت سرویس پیامک وجود دارد، ولی مرکز اعلان، API اعلان درون‌برنامه‌ای و WebSocket در بک‌اند پیدا نشد.

## قراردادهای سراسری

### پاسخ، خطا و اعتبارسنجی

`ResponseInterceptor` نتیجهٔ عادی کنترلر را داخل envelope موفق قرار می‌دهد. آرایه و مقدار تهی هم بدون تغییر در `data` قرار می‌گیرند. کنترلر فایل باینری پاسخ مستقیم می‌فرستد؛ `/health` DTO envelope خودش را دارد.

`AllExceptionsFilter` خطای یکسان‌شده با کدهای پایدار، پیام فارسی، `timestamp` و `path` برمی‌گرداند و `x-request-id` می‌گذارد. خطای ناشناخته پیام عمومی HTTP 500 می‌گیرد؛ جزئیات خام و stack trace در پاسخ نیست. اعتبارسنجی DTO معمولاً HTTP 400 با `code: VALIDATION_ERROR` و آرایهٔ `{field,message}` می‌دهد.

ValidationPipe سراسری `whitelist`, `forbidNonWhitelisted` و `transform` دارد. بدنه و queryهای ناشناخته رد می‌شوند. مقدارهای بولی query فقط طبق DTO هر مسیر تفسیر می‌شوند؛ در DTOهای دادهٔ پایه رشتهٔ دقیق `true` یا `false` پذیرفته می‌شود.

### احراز هویت و مجوز

ترتیب guardهای سراسری: Rate limit، JWT و سپس مجوز. مسیر بدون `@Public`, `@AuthenticatedOnly` یا `@RequirePermissions` به‌طور پیش‌فرض رد می‌شود. توکن باید زمینهٔ حساب درست داشته باشد: مسیرهای مدیریتی ADMIN و `/website/auth` فقط WEBSITE را می‌پذیرد.

`@RequirePermissions` همهٔ مجوزهای اعلام‌شده را از نقش فعال و grantهای فعال دیتابیس بررسی می‌کند. `super-admin` نیز به grant فعال نیاز دارد. `@AuthenticatedOnly` فقط ورود را می‌سنجد و کنترل دسترسی به منبع را به سرویس می‌سپارد؛ نمونهٔ اصلی آن خواندن فایل خصوصی است.

فهرست فعلی ۴۷ مجوز دارد: `users.*`, `roles.*`, `permissions.*`, `files.*`, `persons.*`, `personnel.*`, `personnel-companions.*`, `companies.*`, `cities.*`, `units.*`, `positions.*`, `fields.*` و `sms.send`. نقش‌های seedشده:

| نقش | grant پیش‌فرض |
| --- | --- |
| `super-admin` | همهٔ ۴۷ مجوز؛ همچنان بدون bypass |
| `admin` | `users.create/read/update/delete/restore/change-status`، `roles.read`، `permissions.read` و `files.upload/read/delete` |
| `user` | فقط `files.upload`؛ خواندن فایل خودش با کنترل مالکیت ممکن است |

نقش فعال هر نشست مدیر دقیقاً یکی است؛ مجوزهای نقش‌های دیگر با آن جمع نمی‌شوند. نقش باید تخصیص‌یافته، فعال و حذف‌نشده باشد. نقش‌های قابل تخصیص نیز بر اساس grantهای نقش فعال درخواست‌کننده محدود می‌شوند، مگر اینکه درخواست‌کننده `permissions.assign` داشته باشد.

## احراز هویت و انتخاب نقش

### مسیرهای مدیر

پیشوند یگانهٔ احراز هویت ADMIN `/api/v1/admin/auth` است. alias قدیمی `/api/v1/auth` حذف شده و نباید توسط کلاینت استفاده شود. پسوندهای مشترک:

| متد و پسوند | بدنه | رفتار |
| --- | --- | --- |
| `POST /identify` | `{nationalCode}` | پاسخ عمومی ثابت `flow: CONTINUE`, `methods: [PASSWORD, OTP]`؛ وجود حساب را افشا نمی‌کند |
| `POST /first-login/request-otp` | `{nationalCode}` | شروع تنظیم رمز نخست |
| `POST /first-login/verify-otp` | `{nationalCode,code}` | چالش یک‌بارمصرف تنظیم رمز |
| `POST /first-login/set-password` | `{nationalCode,challenge,password}` | تنظیم رمز؛ برای مدیر به مرحلهٔ انتخاب نقش می‌رود |
| `POST /login/password` | `{nationalCode,password}` | احراز مدرک؛ پاسخ مدیر challenge انتخاب نقش است، نه access token |
| `POST /login/otp/request` | `{nationalCode}` | درخواست OTP ورود |
| `POST /login/otp/verify` | `{nationalCode,code}` | نقش‌گزینی مدیر، یا challenge تنظیم رمز برای حساب passwordless |
| `POST /forgot-password/request-otp` | `{nationalCode}` | شروع بازیابی رمز |
| `POST /forgot-password/verify-otp` | `{nationalCode,code}` | challenge بازیابی |
| `POST /forgot-password/reset` | `{nationalCode,challenge,password}` | تغییر رمز و ابطال نشست‌ها؛ توکن صادر نمی‌شود |
| `POST /refresh` | `{refreshToken}` | چرخش refresh؛ برای نقش نامعتبر، challenge محدود انتخاب مجدد نقش |
| `POST /logout` | Bearer access | ابطال نشست فعلی |
| `POST /logout-all` | Bearer access | ابطال همهٔ نشست‌های حساب |
| `GET /me` | Bearer access | اطلاعات حساب، نقش‌ها و مجوزهای نقش فعال |

مسیرهای تکمیلی مدیر نیز فقط زیر `/api/v1/admin/auth` ارائه می‌شوند:

| متد و پسوند | ورودی و پاسخ |
| --- | --- |
| `POST /select-role` | `{selectionToken,roleId}`؛ انتخاب را دوباره اعتبارسنجی و challenge را اتمی مصرف می‌کند، سپس access/refresh و `activeRole`, `permissions`, `user` می‌دهد |
| `GET /available-roles` | Bearer؛ نقش‌های قابل استفادهٔ حساب جاری را به شکل آرایه می‌دهد |
| `POST /switch-role` | Bearer عادی و `{roleId}`؛ همان نشست را عوض و هر دو توکن را تازه می‌کند |

پس از password login یا ورود OTP موفق مدیر، پاسخ `data` شامل `requiresRoleSelection:true`, `selectionToken`, `roles:[{id,name,slug}]`, `expiresIn` است. انتخاب نقش برای مدیر تک‌نقشی هم اجباری است. `selectionToken` نه JWT است و نه access/refresh؛ فقط برای `select-role` و حداکثر ۳۰۰ ثانیه معتبر است. فقط پس از انتخاب موفق، پاسخ دارای `accessToken`, `refreshToken`, `tokenType`, `expiresIn`, `authenticated:true`, `activeRole`, `permissions:string[]` و خلاصهٔ `user` می‌شود.

OTP و challenge یک‌بارمصرف‌اند. refresh نیز باید سریالی انجام شود؛ replay توکن مصرف‌شده خانواده و نشست مرتبط را باطل می‌کند. `GET /me` اطلاعات تماس را ماسک می‌کند.

### زمینهٔ وب‌سایت

`/api/v1/website/auth` پسوندهای مشترک بالا را دارد، اما مسیرهای role selection، role availability و switch-role ندارد. ورود موفق WebsiteUser مستقیم توکن می‌دهد. `GET /website/auth/me` پاسخ محدود `WebsiteMeEnvelopeDto` دارد؛ role، permissions و avatar در آن نیستند. رمز، وضعیت و نشست WebsiteUser از حساب ADMIN همان Person جداست.

### تفکیک snapshot تاریخی از قرارداد و UI جاری

توصیف قدیمی `code/admin/agent-config.json` برای فهم سابقه مفید است؛ آن فایل حذف‌شده و آن جریان نه نیاز جاری UI است و نه مرجع endpoint. UI فعال `code/admin/portal` از `code/api/openapi.json` تولید شده است؛ آزمون‌های مرورگر مصنوعی مسیر انتخاب نقش اجباری را می‌پوشانند، اما جای آزمون با حساب زنده را نمی‌گیرند.

## نقشهٔ endpointها

همهٔ مسیرهای جدول زیر به `/api/v1` افزوده می‌شوند؛ مسیرهای مدیریتی در جدول با `/admin` آمده‌اند. موفقیت‌های JSON envelope دارند مگر آنجا که پاسخ باینری ذکر شده است.

## handoff تغییر مسیرهای پنل مدیر

این تغییر فقط route prefix است و نام فیلدهای JSON، DTOها، متدها، guardها، مجوزها و رفتار سرویس‌ها را تغییر نمی‌دهد. تغییر schema یا migration پایگاه داده لازم نیست. نگاشت دقیق گروه‌ها:

| گروه | مسیر قدیمی | مسیر جاری |
| --- | --- | --- |
| احراز هویت ADMIN | `/api/v1/auth/*` و `/api/v1/admin/auth/*` | `/api/v1/admin/auth/*` فقط؛ alias `/api/v1/auth/*` حذف شده است |
| کاربران | `/api/v1/users...` | `/api/v1/admin/users...` |
| هویت | `/api/v1/persons/lookup` | `/api/v1/admin/persons/lookup` |
| نقش و مجوز | `/api/v1/roles...`, `/api/v1/permissions` | `/api/v1/admin/roles...`, `/api/v1/admin/permissions` |
| شرکت | `/api/v1/companies...` | `/api/v1/admin/companies...` |
| مراجع پایه | `/api/v1/cities...`, `/units...`, `/positions...`, `/fields...` | همان suffixها زیر `/api/v1/admin/` |
| پرسنل و همراه | `/api/v1/personnel...`, `/api/v1/personnel-companions...` | همان suffixها زیر `/api/v1/admin/` |
| فایل مدیریتی | `POST/DELETE /api/v1/files...`, `GET /api/v1/files/private/:id` | همان عملیات زیر `/api/v1/admin/files...` |
| پیامک | `/api/v1/sms/send`, `/api/v1/sms/logs` | `/api/v1/admin/sms/send`, `/api/v1/admin/sms/logs` |

برای مسیرهای جدول بالا، روش HTTP و suffix دقیق به صورت زیر است؛ در همهٔ موارد مسیر جاری با جایگزینی prefix قدیمی با prefix جاری جدول ساخته می‌شود:

| گروه | متد و suffix قدیمی نسبت به مسیر پایه | متد و suffix جاری نسبت به مسیر پایه |
| --- | --- | --- |
| کاربران | `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id`, `POST /:id/restore` | بدون تغییر؛ base از `/api/v1/users` به `/api/v1/admin/users` |
| هویت | `POST /lookup` | بدون تغییر؛ base از `/api/v1/persons` به `/api/v1/admin/persons` |
| نقش‌ها | `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `GET /:id/permissions`, `POST /:id/permissions`, `DELETE /:id/permissions/:permissionId` | بدون تغییر؛ base از `/api/v1/roles` به `/api/v1/admin/roles` |
| مجوزها | `GET /` | بدون تغییر؛ base از `/api/v1/permissions` به `/api/v1/admin/permissions` |
| شرکت‌ها | `POST /`, `GET /`, `GET /all`, `GET /type-based`, `GET /:id`, `PATCH /:id`, `DELETE /:id` | بدون تغییر؛ base از `/api/v1/companies` به `/api/v1/admin/companies` |
| `cities`, `units`, `positions`, `fields` | برای هر منبع: `POST /`, `GET /`, `GET /all`, `GET /:id`, `PATCH /:id`, `DELETE /:id` | بدون تغییر؛ هر base از `/api/v1/{resource}` به `/api/v1/admin/{resource}` |
| پرسنل | `POST /`, `GET /`, `GET /all`, `GET /:id`, `PATCH /:id`, `DELETE /:id` | بدون تغییر؛ base از `/api/v1/personnel` به `/api/v1/admin/personnel` |
| همراهان پرسنل | `POST /`, `GET /`, `GET /all`, `GET /:id`, `PATCH /:id`, `DELETE /:id` | بدون تغییر؛ base از `/api/v1/personnel-companions` به `/api/v1/admin/personnel-companions` |
| فایل مدیریتی | `POST /`, `GET /private/:id`, `DELETE /:id` | بدون تغییر؛ base از `/api/v1/files` به `/api/v1/admin/files` |
| پیامک | `POST /send`, `GET /logs` | بدون تغییر؛ base از `/api/v1/sms` به `/api/v1/admin/sms` |

مسیرهای خارج از پنل مدیر عمداً جابه‌جا نشده‌اند: `/api/v1/website/auth/*`، `GET /api/v1/health` و `GET /api/v1/files/public/:filename` پابرجا هستند. OpenAPI جاری در `code/api/openapi.json` تولید شده و operationIdهای عملیات منتقل‌شده به‌دلیل route-based بودن از نو تولید شده‌اند؛ frontend باید spec را دوباره تولید کند.

### هویت و DTO شناسایی

DTO واقعی شناسایی مدیر `IdentifyDto` است و فیلد آن همچنان `nationalCode` است، نه `nationalId`. مسیر جاری `POST /api/v1/admin/auth/identify` است؛ مسیر وب‌سایت `POST /api/v1/website/auth/identify` می‌ماند. این کار هیچ تغییر DTO برای هماهنگی جداگانهٔ فرانت‌اند ایجاد نکرده است.

### کاربران و هویت

| مسیر | مجوز | ورودی/خروجی قابل اتکا |
| --- | --- | --- |
| `POST /admin/users` | `users.create`، به‌علاوهٔ مجوزهای Person و تخصیص نقش | شکل جدید `{person,user}` یا قرارداد مسطح قبلی؛ multipart قدیمی برای avatar نیز موجود است. `person` شامل هویت است؛ `user` شامل `roleIds` یا alias قدیمی `roleId`, status اختیاری و avatar. ایجاد از CRUD رمز نمی‌گیرد؛ حساب با password خالی ساخته می‌شود. پاسخ 201 |
| `GET /admin/users` | `users.read` | `page,limit,search,status,roleId,deleted,sortBy,sortOrder`; `data:{items,meta}` |
| `GET /admin/users/:id` | `users.read` | جزئیات کاربر؛ حذف‌شده یا Person حذف‌شده 404 |
| `PATCH /admin/users/:id` | `users.update` | `{person?,user?}` یا PATCH مسطح سازگار؛ تغییر هویت به `persons.update`، تغییر صریح `user.status` به `users.change-status` نیز نیاز دارد |
| `PATCH /admin/users/:id/status` | `users.change-status` | `{status:ACTIVE\|INACTIVE}`؛ غیرفعال‌سازی نشست‌ها و refreshها را باطل می‌کند |
| `DELETE /admin/users/:id` | `users.delete` | حذف نرم، ابطال نشست‌ها؛ `data:null` |
| `POST /admin/users/:id/restore` | `users.restore` | بازیابی حساب بدون restore ضمنی Person، نشست یا challenge |
| `POST /admin/persons/lookup` | `persons.read` | `{nationalCode}`؛ `data:{exists,person}`، شخص ناموجود/حذف‌شده `{exists:false,person:null}` |

در ساخت user، `roleIds` آرایهٔ نقش‌هاست؛ alias قدیمی `roleId` فقط برای نقش تکی است و ارسال هر دو با هم رد می‌شود. در PATCH حذف `roleIds` نقش‌ها را نگه می‌دارد. نقش‌های داده‌شده باید موجود باشند و حدود اعطای مجوز عامل رعایت شود.

**ملاحظهٔ حریم خصوصی پاسخ کاربران:** `data.items[].person` در پاسخ سرویس شامل `nationalCode` و `phone` کامل است؛ aliasهای قدیمی سطح بالا `nationalCode` و `phone` ماسک‌اند. مسیر فقط `users.read` می‌خواهد و برای projection پاسخ، `persons.read` جداگانه بررسی نمی‌شود. فرانت‌اند نباید شکل top-level ماسک‌شده را با شیء nested کامل اشتباه بگیرد؛ این سطح افشای داده باید با سیاست محصول/مجوزها تطبیق داده شود.

### نقش‌ها و مجوزها

| مسیر | مجوز | قرارداد |
| --- | --- | --- |
| `POST /admin/roles` | `roles.create` | `{name,slug,description?,status?}`؛ status بولی و پیش‌فرض true |
| `GET /admin/roles` | `roles.read` | جستجو/صفحه‌بندی/مرتب‌سازی و فیلتر status؛ `data:{items,meta}` |
| `GET /admin/roles/:id` | `roles.read` | نقش به‌علاوهٔ `permissions` |
| `PATCH /admin/roles/:id` | `roles.update` | name/slug/description/status اختیاری؛ status فقط boolean |
| `DELETE /admin/roles/:id` | `roles.delete` | حذف نرم؛ نقش سیستمی یا نقش دارای کاربر حذف‌نشده قابل حذف نیست |
| `GET /admin/roles/:id/permissions` | `roles.read` | `{roleId,permissions:[...]}` |
| `POST /admin/roles/:id/permissions` | `permissions.assign` | `{permissionIds:[UUID,...]}`؛ مجموعه را کامل جایگزین می‌کند، آرایه باید غیرخالی و بدون تکرار باشد |
| `DELETE /admin/roles/:id/permissions/:permissionId` | `permissions.assign` | حذف نرم یک grant |
| `GET /admin/permissions` | `permissions.read` | query اختیاری `search`; پاسخ `data:[...]` بدون pagination |

نقش شامل `id,name,slug,status,description,isSystem,createdAt,updatedAt` است. Permission شامل `id,name,slug,description,createdAt,updatedAt` است. `search` نقش روی نام و نامک، و `search` permission نیز روی نام و نامک انجام می‌شود. `permissions.assign` اختیار واگذاری بیرون از مجوزهای خود عامل را می‌دهد؛ نبود آن، نقش‌های قابل واگذاری را به توان عامل محدود می‌کند.

### پرسنل و همراهان

| مسیر | مجوز | قرارداد |
| --- | --- | --- |
| `POST /admin/personnel` | `personnel.create` و مجوز Person متناسب | `{person,personnel}` یا قرارداد قدیمی `{personId,...}`؛ person جدید در تراکنش با پرونده ساخته می‌شود |
| `GET /admin/personnel` | `personnel.read` | فیلتر هویت، شرکت، شهر، واحد، سمت، فیلد، دو وضعیت و کد پرسنلی؛ صفحه‌بندی `items/meta` |
| `GET /admin/personnel/all` | `personnel.read` | همان فیلتر و مرتب‌سازی، آرایهٔ کامل در `data`; `page/limit` رد می‌شوند |
| `GET /admin/personnel/:id` | `personnel.read` | Person، Company و چهار مرجع؛ کد ملی و تلفن در این پاسخ کامل‌اند |
| `PATCH /admin/personnel/:id` | `personnel.update` | `{person?,personnel?}` یا شکل قدیمی؛ بخش person به `persons.update` نیاز دارد |
| `DELETE /admin/personnel/:id` | `personnel.delete` | فقط پرونده نرم حذف می‌شود |
| `POST /admin/personnel-companions` | `personnel-companions.create` و مجوز Person متناسب | `{person,companion}` یا قرارداد قدیمی؛ `parentId` شناسهٔ پرونده پرسنلی است، `relationship` از enum همراهان |
| `GET /admin/personnel-companions` | `personnel-companions.read` | فیلتر شخص همراه، شهر، نسبت و پرونده والد؛ صفحه‌بندی `items/meta` |
| `GET /admin/personnel-companions/all` | `personnel-companions.read` | `parentId` UUID الزامی؛ آرایهٔ کامل همان والد در `data`; بدون pagination |
| `GET /admin/personnel-companions/:id` | `personnel-companions.read` | شخص همراه، شهر و خلاصهٔ پرونده والد |
| `PATCH /admin/personnel-companions/:id` | `personnel-companions.update` | `{person?,companion?}`؛ بخش person به `persons.update` نیاز دارد؛ تغییر `personId` در قرارداد PATCH ممنوع است |
| `DELETE /admin/personnel-companions/:id` | `personnel-companions.delete` | حذف نرم همراه |

وضعیت پرسنل و وضعیت سازمانی مستقل‌اند: `UNDER_REVIEW`, `APPROVED`, `REJECTED`. نسبت همراه: `CHILD`, `FATHER`, `MOTHER`, `SPOUSE`. همراه‌سازی شخص به‌تنهایی User، WebsiteUser، پرونده پرسنلی یا `PersonRelationship` ایجاد نمی‌کند.

### شرکت‌ها و داده‌های پایه

| منبع | مسیرها و مجوز |
| --- | --- |
| شرکت‌ها | `POST /admin/companies` — `companies.create`; `GET /admin/companies`, `/admin/companies/all`, `/admin/companies/type-based`, `/admin/companies/:id` — `companies.read`; `PATCH /admin/companies/:id` — `companies.update`; `DELETE /admin/companies/:id` — `companies.delete` |
| شهر، واحد، سمت، فیلد | برای هر `R` از `cities`, `units`, `positions`, `fields`: همهٔ عملیات زیر `/api/v1/admin/R` با مجوز متناظر `R.*` |

شرکت‌ها `type` از `TYPE_1..TYPE_4` دارند. `TYPE_1` ریشه است؛ انواع دیگر parent شرکت حذف‌نشده می‌خواهند و ترتیب عددی نوع والد اجباری نیست. `representatives` آرایهٔ UUIDهای User است؛ حذف فیلد در PATCH پیوندها را نگه می‌دارد و `[]` همه را پاک می‌کند. `GET /admin/companies` صفحه‌بندی‌شده است؛ `/admin/companies/all` آرایهٔ تخت و بدون سقف؛ `/type-based` همیشه شیء چهارکلیدی `{"1":[],"2":[],"3":[],"4":[]}` است. این دو مسیر unpaginated، queryهای `page`, `limit`, `hierarchical` را رد می‌کنند.

داده‌های پایهٔ چهارگانه درخت‌های مستقل‌اند. ورودی ایجاد `{name,parentId?,status?}` و ویرایش `{name?,parentId?,status?}` است. فیلترهای مشترک `search,status,parentId,hierarchical,sortBy,sortOrder` هستند. `parentId=null` رشته‌ای یعنی ریشه؛ حذف پارامتر یعنی همهٔ سطوح. فهرست عادی `page=1,limit=20`, حداکثر limit برابر 100 و `data:{items,meta}` دارد. `/R/all` بدون سقف است، `page/limit` را رد می‌کند و `data:{items}` می‌دهد. `children` فقط در `hierarchical=true` ساخته می‌شود و فقط از نتیجهٔ فیلترشده می‌آید. حذف مرجع نرم است؛ فرزند حذف‌نشده یا استفادهٔ فعال پرسنل/همراه می‌تواند حذف را با 409 متوقف کند.

### فایل و سلامت

| مسیر | مجوز/بدنه | شکل پاسخ و مرز دسترسی |
| --- | --- | --- |
| `POST /admin/files` | `files.upload`; multipart با `file` اجباری و `visibility=PUBLIC\|PRIVATE` اختیاری، پیش‌فرض PRIVATE | 201 و metadata شامل id/name/filename/mimeType/extension/size/visibility/ownerId/url/createdAt |
| `GET /files/public/:filename` | عمومی | باینری؛ filename تصادفی `UUID.ext` است، نه id؛ فایل حذف‌شده یا private برابر 404 |
| `GET /admin/files/private/:id` | Bearer؛ مالک فایل یا `files.read` | باینری؛ دسترسی غیرمالک بدون grant برابر 403 |
| `DELETE /admin/files/:id` | `files.delete` | حذف نرم؛ بایت‌ها نگه داشته می‌شوند و read بعدی 404 می‌دهد |
| `GET /health` | عمومی | وضعیت برنامه و اتصال واقعی PostgreSQL؛ اختلال DB برابر 503 |

Multer سقف فایل را از `UPLOAD_MAX_FILE_SIZE` می‌گیرد (پیش‌فرض کد ۱۰ MiB). پسوند، MIME ارسالی و magic bytes باید سازگار باشند. درایور اجرایی فعلی فقط local است؛ مسیر public/private جداست و هیچ مسیر استاتیکی فایل را دور نمی‌زند. `size` ممکن است number یا رشتهٔ ده‌دهی باشد. آواتار فقط PNG/JPEG/WebP است و فایل باید متعلق به درخواست‌کننده باشد. API برای فهرست فایل، بازیابی یا purge فیزیکی مسیر ندارد.

### پیامک

| مسیر | مجوز | ورودی/خروجی |
| --- | --- | --- |
| `POST /api/v1/admin/sms/send` | `sms.send` | `{userIds,message,category,accountType?}`؛ حداکثر ۱۰۰ گیرنده، message حداکثر ۱۸۰۰ نویسه؛ header اختیاری `Idempotency-Key`; `data` شامل نتیجهٔ مستقل هر گیرنده و batch است |
| `GET /api/v1/admin/sms/logs` | `sms.send` | فیلتر `category,status,limit`; limit پیش‌فرض ۵۰ و حداکثر ۱۰۰؛ `data` آرایهٔ لاگ با شمارهٔ ماسک‌شده |

`accountType` یکی از `ADMIN|WEBSITE` و پیش‌فرض ADMIN است؛ شماره از Person همان نوع حساب استخراج می‌شود. `category`: `LOGIN`, `MOBILE_NUMBER_CHANGE`, `CLUB_ENTRY`, `POOL_ENTRY`, `RECREATIONAL_CENTER_ENTRY`, `SYSTEM_NOTIFICATION`. `SENT` فقط پذیرش gateway است، تحویل گوشی را ثابت نمی‌کند. timeout یا پاسخ مبهم `UNKNOWN` می‌شود و failover خودکار نمی‌کند. متن پیام و payload خام provider ذخیره نمی‌شوند. SMS در این سیستم ارسال خروجی است و callback تحویل وجود ندارد.

**شکاف اعتبارسنجی header:** کنترلر `Idempotency-Key` را با `@Headers` می‌خواند؛ ValidationPipe سراسری header را validate نمی‌کند. متن Swagger بازهٔ ۸ تا ۶۴ را توصیف می‌کند، ولی DTO header جداگانه در controller استفاده نشده و سرویس فقط trim و truncate به ۶۴ انجام می‌دهد. بنابراین حداقل ۸ و ردکردن مقدار بلند در runtime تضمین نشده است؛ DTO `SmsHeadersDto` هم در مسیر کنترلر مصرف نمی‌شود.

**شکاف enum پاسخ:** `SmsSendResultDto.state` و OpenAPI مقدار `INTERRUPTED` را هم اعلام می‌کنند، اما `SmsService` فعلی در پاسخ فقط `COMPLETED` یا `PROCESSING` می‌سازد. کلاینت نباید انتظار داشته باشد پاسخ جاری این endpoint مقدار `INTERRUPTED` بدهد.

## جستجو و صفحه‌بندی

قاعدهٔ عمومی فهرست‌های صفحه‌بندی‌شده `page=1`, `limit=20`, حداکثر `limit=100` و `meta:{page,limit,total,totalPages}` است. یکسان‌سازی و فیلدهای قابل جستجو را DTO هر ماژول تعیین می‌کند:

| ماژول | جستجو و فیلتر | خروجی فهرست |
| --- | --- | --- |
| کاربران | search روی نام، نام‌خانوادگی، تلفن و کد ملی؛ status، roleId، deleted؛ sortBy محدود | `{items,meta}` |
| نقش‌ها | search روی name/slug؛ status و sortBy مجاز | `{items,meta}` |
| مجوزها | search روی name/slug | آرایهٔ کامل؛ page/limit پذیرفته نیست |
| مرجع‌ها | search نام، status، parentId، hierarchical و ترتیب | فهرست معمول `{items,meta}`؛ all دارای `{items}` بدون meta |
| شرکت‌ها | search نام، type/status/parentId و ترتیب | فهرست معمول `{items,meta}`؛ all آرایه؛ type-based گروه چهارگانه |
| پرسنل | فیلتر شناسه‌های Person/Company/مراجع، دو status، نام، کد ملی/پرسنلی؛ search ترکیبی | معمول `{items,meta}`؛ all آرایهٔ کامل |
| همراه | personId/cityId/relationship/parentId و فیلتر هویتی شخص همراه؛ search روی هویت همراه | معمول `{items,meta}`؛ all آرایهٔ کامل یک parent |
| لاگ پیامک | category/status و limit | آرایه بدون meta صفحه |

در مسیرهای `all` و `permissions` پارامترهای ناشناخته مثل `page/limit` عموماً به دلیل whitelist سراسری HTTP 400 می‌شوند، نه اینکه نادیده گرفته شوند. `personnel-companions/all` بدون `parentId` فهرست همهٔ همراهان نمی‌دهد.

## مدل داده و enumها

`Person` منبع یگانهٔ نام، کد ملی، تلفن، نام پدر، جنسیت و تاریخ تولد است. `User` حساب ADMIN و `WebsiteUser` حساب WEBSITE جداگانه‌اند؛ هرکدام رمز، status و session مستقل دارند. فقط User نقش‌های متعدد از طریق `UserRole` می‌گیرد. جداول auth شامل `Session`, `RefreshToken`, `OtpVerification`, `AuthChallenge` هستند. RBAC شامل Role/Permission و joinهایشان است. دامنهٔ کسب‌وکار شامل Company و نمایندگان، چهار جدول مرجع مستقل، `PersonnelProfile`, `PersonnelCompanion` و `PersonRelationship` است. پیامک سه جدول audit دارد: `SmsBatch`, `SmsLog`, `SmsAttempt`.

enumهای مهم: `UserStatus=ACTIVE|INACTIVE`; `PersonGender=MALE|FEMALE|OTHER|NOT_SPECIFIED`; `CompanyType=TYPE_1|TYPE_2|TYPE_3|TYPE_4`; `PersonnelStatus=UNDER_REVIEW|APPROVED|REJECTED`; `CompanionRelationship=CHILD|FATHER|MOTHER|SPOUSE`; `FileVisibility=PUBLIC|PRIVATE`; purposeهای OTP و challenge؛ و enumهای دسته/وضعیت/تلاش پیامک که در بخش پیامک آمده‌اند.

سیاست حذف بیشتر دامنه‌ها soft delete است. User فقط با endpoint restore بازیابی می‌شود؛ برای نقش، فایل، داده‌های پایه، شرکت، پرسنل و همراه API restore عمومی وجود ندارد. حذف Person/شناسه‌های هویت، کد پرسنلی و نام مرجع می‌تواند رزرو باقی بگذارد.

## ماژول‌های NestJS و قابلیت‌های بدون endpoint

| ماژول | مسئولیت/مسیر |
| --- | --- |
| `AuthModule` و `OtpModule` | احراز ADMIN/WEBSITE، challenge، token و OTP/SMS |
| `RbacModule` | `/api/v1/admin/roles`, `/api/v1/admin/permissions`؛ resolve مجوز دیتابیسی |
| `UsersModule`, `PersonsModule` | `/api/v1/admin/users`, `/api/v1/admin/persons/lookup` و هویت مشترک |
| `FilesModule` و `UploadModule` | آپلود، storage، دانلود عمومی/خصوصی |
| `CompaniesModule` | `/api/v1/admin/companies` |
| `PersonnelModule`, `PersonnelCompanionsModule` | `/api/v1/admin/personnel`, `/api/v1/admin/personnel-companions` |
| `CitiesModule`, `UnitsModule`, `PositionsModule`, `FieldsModule` | منابع پایه و درخت‌های مستقل |
| `SmsModule` | `/api/v1/admin/sms/send`, `/api/v1/admin/sms/logs` |
| `HealthModule` | `/health` |
| `WebsiteUsersModule` | provisioning حساب وب به شکل سرویس؛ کنترلر HTTP ندارد |
| `PersonRelationshipsModule` | سرویس روابط Person؛ کنترلر HTTP ندارد |

در نتیجه، `PersonRelationship` در schema و سرویس وجود دارد ولی endpoint عمومی برای ساخت/خواندنش در OpenAPI نیست. `WebsiteUsersService.createForPerson` نیز provisioning حساب وب را در سطح سرویس ارائه می‌کند، نه API. اگر رابط ادمین به این قابلیت‌ها نیاز دارد، قرارداد HTTP فعلی آن را عرضه نمی‌کند.

## اعلان و WebSocket

در سورس `code/api/src` هیچ `WebSocketGateway` یا endpoint اعلان/اشتراک بلادرنگ پیدا نشد. هیچ inbox یا CRUD اعلان وجود ندارد. `SYSTEM_NOTIFICATION` فقط یکی از دسته‌های ارسال SMS است؛ آن را با اعلان درون‌برنامه‌ای یا push اشتباه نگیرید. SMS logs هم history حمل پیامک است، نه اعلان‌های کاربر.

## وضعیت OpenAPI، مستندات و راهنمای مخزن

- Spec جاری: `code/api/openapi.json`; مسیرهای SMS در آن هستند. `code/api/test/openapi.e2e-spec.ts` انتظار ۹۸ operation و ID یکتا دارد. بازتولید از `code/api` با `npm run openapi:generate` تعریف شده است.
- گزارش `code/api/doc/reports/api-runtime-latest.md` فعلی هنوز ۱۱۳ عملیات و مسیرهای قبل از انتقال ADMIN را ثبت می‌کند؛ برای inventory قرارداد ۹۸ عملیاتی کنونی مرجع نیست. این گزارش تاریخی و فایل‌های زیر `code/api/doc` در handoff فرانت‌اند ویرایش نمی‌شوند.
- `code/api/doc/15-api-reference.md` نیز inventory قدیمی ۱۱۳ عملیات دارد و endpointهای SMS را در جدول مرکزی نیاورده است؛ راهنمای جزئی‌تر SMS در `code/api/doc/26-sms-gateway.md` موجود است.
- `code/api/doc/11-roles-permissions.md` در بخش‌هایی تعداد ۳۵ مجوز را می‌گوید؛ ثابت‌های فعلی ۴۷ slug دارند.
- `code/api/doc/14-database-models.md` هنوز مدل/ساختار پیش از چندنقشی، همراهان و audit پیامک را توصیف می‌کند. Schema جاری ۲۴ مدل دارد؛ سند مدل‌ها UserRole، PersonnelCompanion و سه مدل Sms را پوشش نمی‌دهد و توضیح نقش User هنوز قدیمی است.
- جدول ماژول‌های `code/api/doc/01-architecture.md` شرکت‌ها، پرسنل، همراهان و SMS را فهرست نمی‌کند، هرچند `AppModule` آن‌ها را وارد می‌کند.
- راهنماهای جزئی API در `code/api/doc/README.md` و اسناد ۱۸ تا ۲۶ موجودند؛ مرجع معماری مصرف‌کنندهٔ فعال [معماری پرتال](architecture.md) است. معماری تاریخی بک‌اند در `code/api/doc/01-architecture.md` جدا و دست‌نخورده باقی می‌ماند.
- `AGENTS.md` ریشه فقط می‌گوید در ترمینال انگلیسی پاسخ داده شود. `code/api/AGENTS.md` و `docs/agents/*.md` پیدا نشدند. بنابراین فرمان build از AGENTS به دست نمی‌آید؛ script واقعی API در `code/api/package.json` برابر `npm run build` است و از `code/api` اجرا می‌شود.
- `code/admin/agent-config.json` متعلق به snapshot تاریخی حذف‌شده است؛ برای قرارداد UI جاری باید سورس `code/admin/portal` و راهنماهای همین پوشه خوانده شوند.

## وضعیت migration

در filesystem شانزده پوشهٔ migration شماره‌دار، از `20261204124241_init` تا `20261208000000_sms_gateway` وجود دارد. آخرین migration جدول‌های audit پیامک و grant `sms.send` را اضافه می‌کند. `migration-history.ts` نام و checksum فایل‌های اعمال‌شده را با `_prisma_migrations` تطبیق می‌دهد؛ runnerهای deploy برای cutover هویت و چندنقشی gate دارند.

Rollbackهای کنار migration فقط برای `20261205210000_add_companies` و `20261207003000_role_status` پیدا شد؛ rollback پیامک جداگانه در `prisma/rollback/sms_gateway.sql` است و در صورت وجود دادهٔ audit حذف schema را متوقف می‌کند. مستندات برای انتقال‌های داده‌محور، اصلاح رو به جلو را ترجیح می‌دهند. وضعیت اعمال‌شدن migrationها روی دیتابیس زنده در این audit خوانده نشد؛ وجود فایل‌ها اثبات اجرای آن‌ها نیست.

## یافته‌های قابل اقدام

1. **ورود:** جریان فعال پرتال با کد ملی و نقش‌گزینی اجباری هماهنگ است؛ snapshot حذف‌شدهٔ `code/admin/agent-config.json` مرجع جریان جاری نیست. ورود کامل با حساب زنده همچنان به حساب توسعه‌ای واقعی نیاز دارد.
2. **دادهٔ هویت کاربر:** فیلد nested `person` کامل و alias سطح بالا ماسک است؛ با `users.read` قابل دریافت است. مرز مجوزی این رفتار با `persons.read` جدا نیست و باید آگاهانه مصرف شود.
3. **قرارداد SMS:** header idempotency در runtime کامل validate نمی‌شود و enum پاسخ OpenAPI مقدار `INTERRUPTED` را اعلام می‌کند که سرویس جاری تولید نمی‌کند.
4. **مستندات:** inventory، تعداد مجوزها، مدل‌ها و گزارش runtime از schema/spec فعلی عقب‌اند. برای مصرف typed بهتر است OpenAPI جاری مرجع باشد و report جدید مسیرهای پیامک را نیز پوشش دهد.
5. **قابلیت‌های فاقد HTTP:** PersonRelationship و provisioning حساب WebsiteUser فقط سرویس دارند؛ اعلان بلادرنگ/WebSocket و مرکز اعلان وجود ندارند.

## فایل‌های مرجع اصلی

`code/api/src/app.module.ts`, `code/api/src/bootstrap.ts`, `code/api/src/common/guards`, `code/api/src/common/pipes/validation-pipe.factory.ts`, `code/api/src/modules/auth`, `code/api/src/modules/rbac`, `code/api/src/modules/users`, `code/api/src/modules/persons`, `code/api/src/modules/personnel`, `code/api/src/modules/personnel-companions`, `code/api/src/modules/companies, `code/api/src/modules/reference-data`, `code/api/src/modules/files`, `code/api/src/modules/sms`, `code/api/prisma/schema.prisma`, `code/api/prisma/migrations` و `code/api/openapi.json`.

## پیاده‌سازی مصرف‌کنندهٔ جدید و یافته‌های تولید کلاینت

پس از ممیزی، فرانت‌اند جدید در `code/admin/portal` ساخته شد تا هر ۶۴۹ مسیر حذف‌شدهٔ تاریخی همچنان حذف‌شده بمانند. قرارداد ورود از کد ملی و نقش‌گزینی اجباری استفاده می‌کند و به snapshot ناسازگار قبلی متکی نیست. طبق الزام محصول، توکن‌ها، کاربر، نقش‌ها و مجوزها در `localStorage` ذخیره و در راه‌اندازی با `me` تأیید می‌شوند. کلاینت انگولار و توصیفگرهای فرم و فیلتر از همین OpenAPI تولید می‌شوند؛ تمام ۹۸ عملیات در آن موجودند. اتصال مستقیم از `environment.development.ts` یا `environment.ts` خوانده می‌شود؛ پراکسی حذف شده، پیشوند `/api/v1` فقط در path عملیات OpenAPI می‌آید و مبدأ توسعه از فایل محیط خوانده می‌شود.

میزکارهای کاربران، شرکت‌ها، نقش‌ها، مجوزها، پرسنل، همراهان و چهار مرجع از مسیرهای این سند استفاده می‌کنند. فایل، تصویر و پیامک نیز جریان مستقل دارند. شکل جدید متحد هویت برای ایجاد و ویرایش انتخاب شده است؛ کد ملی در ویرایش تغییر نمی‌کند و هویت ثبت‌شده از مسیر استعلام قابل استفاده است. فهرست کاربران aliasهای ماسک‌شده را نمایش می‌دهد و نمایش هویت nested در جزئیات به مجوز خواندن شخص محدود شده است؛ این سیاست نمایش، افشای اطلاعات پاسخ HTTP را اصلاح نمی‌کند.

تولید نوع‌ها، چند نقص اضافهٔ سند را آشکار کرد: `GET /api/v1/admin/sms/logs` مقدار `limit` را از نوع شیء معرفی می‌کند، در حالی که حد و توضیح عددی دارد؛ `SmsLogResponseDto.phone` و `errorCode` نیز به‌صورت شیء قابل تهی‌شدن تولید می‌شوند. فرانت‌اند این نوع‌ها را دستی تغییر نداده است؛ پارامتر مشکل‌دار limit را نمی‌فرستد و نمایش مقادیر پاسخ را با بررسی زمان اجرا انجام می‌دهد. برخی توضیحات قابل تهی‌شدن در نقش نیز بیش از حد کلی تایپ شده‌اند. اصلاح باید از DTO و تولید مجدد قرارداد در بک‌اند آغاز شود.

`FileResponseDto.ownerId` نیز در سند به‌صورت شیء قابل تهی‌شدن معرفی شده، در حالی که سرویس شناسهٔ مالک را می‌فرستد. UI برای کنترل مالکیت به این نوع نامعتبر تکیه نمی‌کند؛ مرز خواندن فایل خصوصی را خود endpoint اعمال می‌کند. نوع تولیدشده دستی اصلاح نشده است.

آزمون و تصاویر مرورگر از پاسخ مصنوعی منطبق با قرارداد استفاده می‌کنند. موفقیت ساخت یا این آزمون‌ها، وضعیت واقعی اجرای migration، دسترسی دیتابیس یا پذیرش/تحویل پیامک در محیط زنده را اثبات نمی‌کند. راهنمای اجرایی و مرز قابلیت‌ها در [راهنمای فرانت‌اند](README.md)، [ارتباط با API](api-integration.md) و [راهنمای توسعه](development-guidelines.md) ثبت شده است.

## پوشش رابط در برابر موجودبودن API

| گروه | وضعیت مصرف رابط |
| --- | --- |
| احراز مدیر | رمز، OTP، نخستین رمز، بازیابی، انتخاب نقش، `me`، تغییر نقش، نوسازی و دو خروج؛ بازگردانی localStorage با تأیید سرور |
| کاربران | فهرست/فیلتر، ایجاد، جزئیات واقعی، PATCH، وضعیت، حذف، بازیابی از سطر حذف‌شده، استعلام شخص و آواتار |
| نقش و مجوز | فهرست نقش و مجوز، CRUD نقش، خواندن/جایگزینی/حذف grant |
| شرکت، پرسنل، همراه و مراجع | فهرست/فیلتر/صفحه، CRUD و جزئیات واقعی؛ همراهان یک پرسنل با parentId؛ مراجع با نمایش درختی همان نتیجه |
| فایل و پیامک | upload عمومی/خصوصی، برش تصویر، دانلود باینری دو قرارداد، حذف فایل؛ ارسال پیامک، نتیجهٔ گیرنده و فیلتر لاگ |
| فقط SDK، بدون نمای مستقل | احراز WEBSITE، سلامت، نمای شرکت گروه‌بندی‌شده `/admin/companies/type-based` و حالت کامل `/admin/personnel/all` و `/admin/personnel-companions/all`؛ خروجی اکسل فعلی فقط صفحهٔ نمایان است |
| فاقد endpoint بک‌اند | inbox/WebSocket/اعلان بلادرنگ، provisioning حساب WEBSITE، روابط عمومی Person، ثبت گروهی اکسل، فهرست فایل و restore منابع به‌جز User |

حضور هر ۹۸ عملیات در SDK به‌معنای ساخت رابط برای همهٔ شکل‌های خروجی نیست. موارد سطر «فقط SDK» قابلیت موجود سرور با مصرف رابط محدود هستند؛ آن‌ها را با سطر «فاقد endpoint» یکی ندانید. در تحویل ۱۰ دسامبر، Swagger زندهٔ ۵۵۵۵ از نظر مسیرها و schemaها با OpenAPI محلی منطبق بود و شناسایی از مرورگر با بدنهٔ `{"nationalCode":"0012345679"}` پاسخ ۲۰۰ گرفت؛ پیش‌درخواست CORS نیز ۲۰۴ بود. ورود کامل، انتخاب نقش و بررسی عملیات روی دادهٔ واقعی سنجیده نشده‌اند. خطای قبلی `nationalId` با DTO فعلی ناسازگار و مربوط به runtime/schema قدیمی یا متفاوت بود؛ منشأ فرایند آن از شواهد مشخص نیست و هیچ فیلد جایگزین به کلاینت افزوده نشده است.
