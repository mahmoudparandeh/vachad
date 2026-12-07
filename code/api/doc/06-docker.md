# Docker

`Dockerfile` سه مرحلهٔ `deps/build/runtime` دارد. وابستگی‌ها با lock نصب، کلاینت تولید و سورس کامپایل می‌شود. runtime فقط وابستگی تولید و `dist` دارد و با کاربر `nestjs` اجرا می‌شود. Prisma CLI برای migration در runtime موجود است. فایل‌های محیط، storage، تست و خروجی محلی از زمینهٔ ساخت حذف شده‌اند.

Compose دو سرویس دارد: `postgres:18-alpine` و `backend`. `DATABASE_URL` کانتینر از `POSTGRES_*` و نام سرویس `postgres` ساخته می‌شود. حجم‌های نام‌دار `postgres_data` و `uploads_data` دیتابیس و `/app/storage` را نگه می‌دارند. مسیرهای upload تولیدی باید زیر همین storage باشند. برای انتشار تکرارپذیر digest تصویرهای پایه و خروجی را در سامانهٔ انتشار ثبت کنید؛ تگ‌های فعلی minor ثابت ندارند.

```sh
docker compose config --quiet
docker compose build backend
docker compose up -d --wait --wait-timeout 180
docker compose ps
```

این فرمان‌ها نیازمند `.env` تولیدی معتبرند: دو کلید قوی متفاوت، `OTP_PROVIDER=sms`، کد ثابت خالی، CORS محدود و hash rounds حداقل ۱۲. `.env.example` توسعه مستقیماً تنظیمات تولید نیست.

entrypoint ابتدا تاریخچه و checksum و ثبت contractهای کنترل‌شده را بررسی و سپس migration افزایشی بازبینی‌شده و `exec` برنامه را اجرا می‌کند. دیتابیس تازه یا cutover ناقص باید ابتدا با [runner امن](25-role-status-migrations.md) آماده شود؛ entrypoint در این حالت پیش از نوشتن journal متوقف می‌شود. برای seed اختیاری پس از سلامت:

```sh
docker compose exec -T backend npm run prisma:seed:prod
```

healthcheck دیتابیس `pg_isready` و healthcheck برنامه `/api/v1/health` است؛ سرویس سلامت برنامه کوئری واقعی SQL اجرا می‌کند. `depends_on:service_healthy` زمان شروع را هماهنگ می‌کند. raw spec در `/swagger-json` و UI در `/swagger` فقط با فعال‌بودن Swagger سرو می‌شوند.

## راستی‌آزمایی مجزا

`docker-compose.verify.yml` روی فایل اصلی اعمال می‌شود و `VERIFY_ENV_FILE` اجباری است. فایل اختصاصی باید از الگوی محیط ساخته شود، رازهای تصادفی مستقل، `POSTGRES_PORT` و `APP_PORT` آزاد و `ADMIN_*` اختصاصی یا خالی داشته باشد. URL توسعه را به کانتینر تست ندهید. نام project مجزا باعث جداشدن شبکه و حجم‌ها می‌شود.

```sh
docker compose -p vachad-api-verify --env-file /path/to/verify.env -f docker-compose.yml -f docker-compose.verify.yml config --quiet
docker compose -p vachad-api-verify --env-file /path/to/verify.env -f docker-compose.yml -f docker-compose.verify.yml build backend
docker compose -p vachad-api-verify --env-file /path/to/verify.env -f docker-compose.yml -f docker-compose.verify.yml up -d --wait --wait-timeout 180
```

در فایل verify، `VERIFY_ENV_FILE` مسیر مطلق همان فایل باشد. `APP_PORT=33123` و `POSTGRES_PORT=55433` نمونهٔ پورت‌های مجزا هستند؛ آزادبودن آن‌ها را پیش از اجرا بررسی کنید. هم سلامت، اتصال SQL، seed تولید و هم HTML رابط و JSON سند را بررسی کنید. لاگ یا `compose config` کامل ممکن است محیط را نمایش دهد؛ از `config --quiet` استفاده کنید.

توقف معمول `docker compose down` حجم‌ها را نگه می‌دارد. حذف volume فقط برای project آزمایشی‌ای مجاز است که خودتان ساخته‌اید و نام/برچسبش را تأیید کرده‌اید. هرگز پاک‌سازی عمومی Docker یا حذف حجم پروژه‌های دیگر انجام ندهید. روش انتشار در [استقرار](17-deployment.md) آمده است.
