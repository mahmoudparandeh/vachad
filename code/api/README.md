# بک‌اند وچد — فاز دوم

بک‌اند هویت، احراز هویت، کاربران، نقش‌ها، مجوزها و فایل با NestJS و PostgreSQL است. شناسهٔ ورود `nationalCode` است؛ ایمیل در مدل وجود ندارد. چهارده عملیات احراز هویت شامل ورود اول، رمز، OTP، بازیابی رمز، چرخش refresh و خروج پیاده‌سازی شده‌اند.

داده‌های پایهٔ شهرها، واحدها، سمت‌ها و فیلدها چهار ماژول مستقل با CRUD، سلسله‌مراتب و `/all` بدون صفحه‌بندی دارند: `/api/v1/cities`، `/api/v1/units`، `/api/v1/positions` و `/api/v1/fields`. راهنمای فیلتر/جنگل/قفل و حذف نرم در [داده‌های پایه](doc/18-reference-data.md) است. seed اکنون ۳۵ مجوز دارد؛ ۱۶ مجوز مرجع و چهار مجوز شرکت به صورت پیش‌فرض فقط به super-admin می‌رسند.

ماژول [مدیریت شرکت‌ها](doc/19-companies.md) هفت عملیات در `/api/v1/companies` دارد: CRUD، فهرست صفحه‌بندی‌شده، `/all` با data آرایهٔ تخت و `/type-based` با چهار گروه ثابت؛ هر دو بدون صفحه‌بندی. نمایندگان همچنان User ID هستند و نام از Person نگاشت می‌شود. با دو context صریح auth جدید، جمع API اکنون۹۴ عملیات است.

همهٔ دستورها از `code/api` اجرا می‌شوند. نیازمندی ثبت‌شده در پروژه Node.js نسخهٔ 24.15 یا بالاتر است؛ وابستگی‌ها با `package-lock.json` قفل شده‌اند.

```sh
npm ci
cp .env.example .env
# DATABASE_URL، دو کلید مستقل JWT و تنظیمات محلی را در .env تنظیم کنید.
npm run identity:deploy -- --target development --env .env
# Apply the controlled cutover only after following doc/20-identity-migration.md.
# Stop here until contract-verified evidence exists; then seed/start only in the authorized deployment phase.
```

PowerShell برای کپی فایل: `Copy-Item .env.example .env`. پایگاه داده باید از قبل ساخته شده باشد. seed فقط با `ADMIN_NATIONAL_CODE`، `ADMIN_PHONE` و `ADMIN_PASSWORD` صریح مدیر اولیه می‌سازد؛ رمز ثابت یا حساب نمایشی تولیدی وجود ندارد. تکرار seed رمز، وضعیت یا نقش کاربر موجود را تغییر نمی‌دهد؛ نقش‌ها و مجوزهای سیستمی طبق تعریف کد همگام می‌شوند.

همین `npm run prisma:seed` داده‌های پایهٔ تأییدشده را نیز اضافه می‌کند: ۲۵ ورودی شهر با ۲۴ نام یکتا، ۱۸ فیلد، ۲۵ واحد و ۳ سمت (جمع ۷۰ ریشهٔ فعال). املای ورودی حفظ و فقط فاصله‌ها طبق قواعد موجود یکسان می‌شوند. رکورد موجود، حتی غیرفعال یا حذف‌شده، بازنویسی/بازیابی نمی‌شود؛ تعداد درج و موارد موجود/رزروشده گزارش می‌شود. جزئیات و تنها برخورد فاصله در [راهنمای داده‌های پایه](doc/18-reference-data.md#seed-و-بازگشت) آمده است.

همین ورودی استاندارد [۴۳ شرکت](doc/19-companies.md#seed-۴۳-شرکت) را نیز افزایشی seed می‌کند: ۱۳ ریشهٔ TYPE_1 و۳۰ فرزند مستقیم TYPE_2، UUID تازه، وضعیت true و نمایندگان خالی. تلفن هر رکورد تازه تصادفی با قالب معتبر ۱۱رقمی 09 ساخته و فقط یک بار ذخیره می‌شود؛ تخصیص یا قابل‌تماس بودن شماره ادعا نمی‌شود و پیامک ارسال نمی‌شود. اجرای مجدد هیچ scalar، timestamp یا نمایندهٔ شرکت موجود را تغییر نمی‌دهد؛ والد حذف‌شده/مبهم باعث skip امن می‌شود.

## انتقال هویت Person

Person تنها منبع هویت است؛ User حساب ADMIN و WebsiteUser حساب مستقل وب است. چهارده عملیات در هر سه مسیر auth/admin-auth/website-auth با مسیر واقعی `/api/v1/auth`، `/api/v1/admin/auth` و `/api/v1/website/auth` موجود و inventory نهایی۹۴ عملیات است. دستور preflight بالا فقط خواندنی است؛ seed یا شروع نسخهٔ تازه پیش از contract مجاز نیست. [runbook انتقال، gate و rollback](doc/20-identity-migration.md) را اجرا کنید. این فاز دیتابیس توسعه و سرور۵۵۵۵ را تغییر نداده است.

## اجرای روزمرهٔ توسعه

پس از نصب وابستگی‌ها و آماده‌سازی جداگانهٔ دیتابیس و schema، از ریشهٔ مخزن اجرا کنید:

```sh
cd code/api
npm run start:dev
```

سرور با watch اجرا می‌شود و تنظیمات محلی را از `.env` می‌خواند. `DATABASE_URL` باید میزبان، پورت، نام دیتابیس و اعتبارنامهٔ درست PostgreSQL محلی شما را داشته باشد؛ اگر سرور رمز می‌خواهد، رمز را در همین URL وارد کنید. مقدار `POSTGRES_PASSWORD` به‌تنهایی جای رمز داخل `DATABASE_URL` را نمی‌گیرد. فایل `.env` موجود را با فایل نمونه بازنویسی نکنید و پس از تغییر آن، سرور را متوقف و دوباره اجرا کنید.

با تنظیم فعلی پروژه، سلامت سرویس در `http://localhost:5555/api/v1/health` است؛ تنها پاسخ `200` همراه با `data.database.status` برابر `up` اتصال سالم دیتابیس را تأیید می‌کند. Swagger با `SWAGGER_ENABLED=true` در `http://localhost:5555/swagger` و سند آن در `http://localhost:5555/swagger-json` در دسترس است. در صورت تغییر `APP_PORT`، پورت URLها را نیز تغییر دهید.

دستور `start:dev` هیچ migration یا seed اجرا نمی‌کند؛ ساخت دیتابیس و تغییر schema مرحله‌ای جداگانه با تأیید صریح است.

## توسعه و اعتبارنامهٔ تست

| کاربرد | هویت/رمز |
| --- | --- |
| مدیر محلی | از `ADMIN_*` خصوصی شما؛ در مستندات یا مخزن قرار نگیرد |
| OTP توسعه | `123456` فقط با `NODE_ENV=development` و `OTP_PROVIDER=mock` |
| حساب‌های E2E | کارخانه‌های تست برای هر نقش، هویت تصادفی و نشست مستقل می‌سازند؛ تست ورود رمز از رمز آزمایشی داخل fixture استفاده می‌کند |

برای تست، `.env.test.example` را به `.env.test` کپی کنید و `TEST_DATABASE_URL` را تنظیم کنید. مقصد مجاز تست فقط `localhost:55432/vachad_test` یا معادل loopback آن است. نام واقعی دیتابیس پیش از migration و fixture بررسی می‌شود. نبود تنظیمات امن باعث شکست اجرا می‌شود؛ تست دیتابیسی بی‌صدا رد نمی‌شود.

```sh
npm test -- --runInBand
npm run test:e2e
npm run test:runtime
npm run lint
npm run format:check
npm run typecheck
npm run openapi:generate
```

API در `/api/v1`، رابط Swagger در `/swagger` و سند خام در `/swagger-json` است؛ دو مسیر مستندات به `SWAGGER_ENABLED=true` نیاز دارند. فایل نسخه‌شدهٔ قرارداد `openapi.json` با `npm run openapi:generate` ساخته می‌شود.

`test:runtime` همهٔ عملیات سند زنده را با HTTP واقعی از build تازه و دیتابیس/storage اختصاصی تست بررسی و ماتریس را در `doc/reports/api-runtime-latest.md` ثبت می‌کند. برای اجرای مستقیم `dist` پس از تغییر کد یا schema، پردازهٔ سرور باید دوباره شروع شود؛ جزئیات در [راهنمای استقرار](doc/17-deployment.md) آمده است.

راهنمای کامل فارسی: [فهرست مستندات](doc/README.md)، [نصب](doc/02-installation.md)، [امنیت](doc/13-security.md)، [تست](doc/16-testing.md)، [استقرار](doc/17-deployment.md).

در تولید، SMS به HTTPS و اعتبارنامهٔ درگاه واقعی نیاز دارد؛ خطای adapter تراکنش را rollback می‌کند و درخواست عمومی auth برای جلوگیری از افشای وجود حساب پاسخ ثابت می‌دهد. پاسخ request اثبات ارسال نیست. محدودسازی نرخ حافظه‌ای و چند replica نیازمند limiter مشترک‌اند. فایل عمومی از کنترلر آگاه از دیتابیس خوانده می‌شود؛ حذف نرم بایت‌ها را نگه می‌دارد و purge عمومی وجود ندارد.
