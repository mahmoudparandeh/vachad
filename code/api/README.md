# بک‌اند وچد — فاز دوم

بک‌اند هویت، احراز هویت، کاربران، نقش‌ها، مجوزها و فایل با NestJS و PostgreSQL است. شناسهٔ ورود `nationalCode` است؛ ایمیل در مدل وجود ندارد. چهارده عملیات احراز هویت شامل ورود اول، رمز، OTP، بازیابی رمز، چرخش refresh و خروج پیاده‌سازی شده‌اند.

همهٔ دستورها از `code/api` اجرا می‌شوند. نیازمندی ثبت‌شده در پروژه Node.js نسخهٔ 24.15 یا بالاتر است؛ وابستگی‌ها با `package-lock.json` قفل شده‌اند.

```sh
npm ci
cp .env.example .env
# DATABASE_URL، دو کلید مستقل JWT و تنظیمات محلی را در .env تنظیم کنید.
npm run prisma:migrate:deploy
npm run prisma:seed
npm run start:dev
```

PowerShell برای کپی فایل: `Copy-Item .env.example .env`. پایگاه داده باید از قبل ساخته شده باشد. seed فقط با `ADMIN_NATIONAL_CODE`، `ADMIN_PHONE` و `ADMIN_PASSWORD` صریح مدیر اولیه می‌سازد؛ رمز ثابت یا حساب نمایشی تولیدی وجود ندارد. تکرار seed رمز، وضعیت یا نقش کاربر موجود را تغییر نمی‌دهد؛ نقش‌ها و مجوزهای سیستمی طبق تعریف کد همگام می‌شوند.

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
npm run lint
npm run format:check
npm run typecheck
npm run openapi:generate
```

API در `/api/v1`، رابط Swagger در `/swagger` و سند خام در `/swagger-json` است؛ دو مسیر مستندات به `SWAGGER_ENABLED=true` نیاز دارند. فایل نسخه‌شدهٔ قرارداد `openapi.json` با `npm run openapi:generate` ساخته می‌شود.

راهنمای کامل فارسی: [فهرست مستندات](doc/README.md)، [نصب](doc/02-installation.md)، [امنیت](doc/13-security.md)، [تست](doc/16-testing.md)، [استقرار](doc/17-deployment.md).

در تولید، SMS به آدرس HTTPS و اعتبارنامهٔ درگاه واقعی نیاز دارد؛ نبود تنظیمات یا عدم پذیرش درگاه پاسخ `503` می‌دهد. محدودسازی نرخ در حافظهٔ هر پردازه است؛ چند نمونهٔ برنامه به محدودکنندهٔ مشترک در درگاه یا سرویس مشترک نیاز دارد. فایل‌های عمومی نیز از کنترلر آگاه از دیتابیس خوانده می‌شوند؛ حذف نرم بایت‌ها را نگه می‌دارد و مسیر purge عمومی وجود ندارد.
