# نصب و اجرای محلی

پیش‌نیاز پروژه Node.js `>=24.15.0`، npm و PostgreSQL است. Compose موجود از `postgres:18-alpine` استفاده می‌کند. مسیر کار `code/api` است؛ پروژهٔ جدید یا دیتابیس جایگزین نسازید اگر محیط موجود آماده است.

```sh
npm ci
cp .env.example .env
```

در PowerShell از `Copy-Item .env.example .env` استفاده کنید. `npm ci` کلاینت Prisma را از schema تولید می‌کند. پیش از اجرا، دیتابیس توسعهٔ متعلق به خود را ایجاد و `DATABASE_URL` را تنظیم کنید. نمونهٔ فایل محیط شامل اعتبارنامهٔ واقعی نیست. دو کلید JWT مستقل تولید و `CORS_ORIGIN` را با آدرس واقعی فرانت تنظیم کنید.

```sh
npx prisma validate
npm run prisma:generate
npx prisma migrate status
npm run prisma:migrate:deploy -- --target development --env .env --execute --issuer-stopped --local-postgres --code-and-tests-verified --evidence storage/schema-first-deploy
npm run prisma:seed
npm run start:dev
```

فرمان بالا برای PostgreSQL محلی تأییدشده روی ۵۴۳۲ است و فرض می‌کند backup گرفته شده و issuer واقعاً متوقف است. پیش از اجرا [روش gate و انتقال](25-role-status-migrations.md) را بخوانید. برای دیتابیس موجود ابتدا وضعیت و checksum تاریخچه و پشتیبان را بررسی کنید؛ contract ثبت‌شده دوباره اجرا نمی‌شود. از reset و `db push` استفاده نکنید.

ساخت مدیر اولیه اختیاری است: `ADMIN_NATIONAL_CODE` دارای checksum معتبر، `ADMIN_PHONE` معتبر و `ADMIN_PASSWORD` خصوصی تنظیم شوند. نام و نام خانوادگی با `ADMIN_FIRST_NAME` و `ADMIN_LAST_NAME` قابل تنظیم‌اند. seed رمز حساب موجود را جایگزین نمی‌کند و کاربر موجود را ارتقا یا بازیابی نمی‌کند.

با تنظیم نمونهٔ پورت، سلامت در `http://localhost:3000/api/v1/health` و Swagger در `http://localhost:3000/swagger` در دسترس است. پاسخ سلامت باید `success=true` و `data.database.status=up` داشته باشد.

برای ورود محلی مدیر از `/auth/login/password` با `nationalCode` و رمز خصوصی seed استفاده کنید. کاربر ساخته‌شده با API رمز ندارد و باید جریان اولین ورود را طی کند. با `development + mock` کد OTP برابر `123456` است. در حالت SMS، اعتبارنامهٔ درگاه [OTP](10-otp.md) الزامی است.

تست دیتابیس تنظیمات مجزا می‌خواهد: `.env.test.example` را به `.env.test` کپی کنید و پایگاه دادهٔ اختصاصی `vachad_test` در loopback و پورت `55432` را آماده کنید. اتصال توسعه را به‌عنوان تست کپی نکنید. راهنمای کامل در [تست](16-testing.md) است.

| مشکل | بررسی |
| --- | --- |
| خطای اعتبارسنجی محیط | نام متغیر گزارش‌شده و فایل نمونه را بررسی کنید |
| خطای اتصال | سرویس، پورت و نام دیتابیس را بدون چاپ رمز بررسی کنید |
| خطای `401` | امضا/انقضا و وضعیت کاربر، نقش و نشست را بررسی کنید |
| خطای `503` پیامک | HTTPS، کلید، sender و قرارداد درگاه لازم‌اند |
| `409` هویت تکراری | کد ملی و تلفن پس از حذف نرم هم رزرو هستند |
