# استقرار و عملیات

قبل از انتشار، همهٔ تست‌ها، lint، format، typecheck، Prisma validation/generation، build و تولید OpenAPI پاس شوند. image از همان سورس آزموده‌شده یک‌بار ساخته و digest آن ثبت شود؛ همان خروجی میان محیط‌ها جابه‌جا شود. تنظیمات و رازها فقط هنگام اجرا تزریق شوند.

## آماده‌سازی

دیتابیس و storage پایدار، پشتیبان قابل بازیابی، HTTPS، CORS دقیق و دو کلید JWT مستقل لازم‌اند. `NODE_ENV=production`، `OTP_PROVIDER=sms`، `OTP_FIXED_CODE` خالی و hash rounds حداقل ۱۲ باشند. تنظیمات درگاه SMS و پذیرش قرارداد [پیامک](10-otp.md) باید با ارائه‌دهندهٔ واقعی کامل شود؛ برنامه بدون آن OTP موفق جعل نمی‌کند.

مسیرهای upload داخل `/app/storage/public` و `/app/storage/private` و volume پایدار باشند. دسترسی مستقیم storage در وب‌سرور باز نشود. فقط کنترلر فایل مجاز است bytes را سرو کند. برای چند replica، local storage مشترک/adapter مناسب و rate limiter مشترک در gateway لازم است؛ محدودکنندهٔ حافظه‌ای فعلی سراسری نیست.

## migration و seed

برای نسخهٔ Person و چندنقشی، ابتدا [runbook انتقال کنترل‌شده](20-identity-migration.md) و [وضعیت نقش و تاریخچهٔ اصلی](25-role-status-migrations.md) اجرا شود. همهٔ SQLها اکنون در مسیر اصلی‌اند ولی contract pending فقط پس از gate وارد staging اجرایی می‌شود. شروع binary نهایی پیش از contract-verified ممنوع است. issuer قدیمی باید متوقف و cutoff UTC ثابت در evidence ثبت شود.

```sh
npx prisma migrate status
npm run prisma:migrate:deploy -- --target development --env .env --execute --issuer-stopped --local-postgres --code-and-tests-verified --evidence storage/schema-deploy
npm run prisma:generate
npm run build
npm run prisma:seed:prod
npm run start:prod
```

فرمان بالا فقط برای هدف محلی تأییدشدهٔ ۵۴۳۲ و پس از backup و توقف واقعی issuer است؛ هدف ایزوله از `.env.test` و target=isolated استفاده می‌کند. در image، entrypoint ابتدا checksum تاریخچه و ثبت هر دو contract را بررسی می‌کند و فقط migration افزایشی بازبینی‌شدهٔ status را خودکار اعمال می‌کند؛ دیتابیس تازه یا cutover ناقص پیش از اجرای Prisma رد می‌شود و نیازمند runner کنترل‌شده است. در چند replica آن را به job منفرد انتشار تبدیل کنید. seed خودکار اجرا نمی‌شود و برای این تغییر لازم نیست.

اجرای مستقیم `node dist/main.js` یا `npm run start:prod` خروجی build را watch نمی‌کند. پس از تغییر کد، تولید Prisma Client یا migration، پردازهٔ قبلی همچنان کد بارگذاری‌شدهٔ قدیمی را اجرا می‌کند؛ موفقیت تست یا build به معنی به‌روز شدن سرور باز روی پورت نیست. پیش از migration ناسازگار، نمونهٔ قبلی را با همان supervisor یا PID تأییدشده متوقف کنید؛ client و build متناظر را آماده و سپس پردازهٔ تازه را شروع کنید. کل پردازه‌های Node یا پایگاه داده را متوقف نکنید. پس از شروع، علاوه بر health، با نشست معتبر `GET /api/v1/fields`، `GET /api/v1/fields/all` و قرارداد زندهٔ `/swagger-json` را بررسی کنید. مجوزها اکنون فقط فیلتر `search` و آرایهٔ بدون صفحه‌بندی دارند؛ مشاهدهٔ `page/limit` در این عملیات نشانهٔ سرور قدیمی است. برای تغییر نام جدول‌ها migrationهای تاریخی را بازنویسی یا داده را reset نکنید.

seed نقش/مجوزهای سیستمی را به تعریف کد همگام می‌کند؛ تغییرات دستی آن‌ها ممکن است برگردند. seed رمز مدیر موجود را تغییر نمی‌دهد، حساب دیگری را مدیر نمی‌کند و کاربر حذف‌شده را restore نمی‌کند. پیش از اجرا اثر سیاست دسترسی را مرور کنید. از seed برای تغییر رمز استفاده نکنید؛ جریان reset برای آن است.

migrationهای اعمال‌شده تغییر نمی‌کنند؛ انتقال چهار پوشه به مسیر اصلی نام یا checksum یا تاریخچه را تغییر نمی‌دهد. contractهای هویت و چندنقشی همچنان gate مستقل دارند. rollback وضعیت نقش فقط با برنامهٔ سازگار و issuer متوقف انجام می‌شود؛ راه ترجیحی forward fix است.

## کنترل پس از شروع

```sh
docker compose ps
curl http://localhost:3000/api/v1/health
curl http://localhost:3000/swagger
curl http://localhost:3000/swagger-json
```

پاسخ سلامت باید SQL واقعی را موفق اعلام کند. Swagger را در تولید خاموش یا در gateway محدود کنید؛ برای کنترل فوق موقتاً در محیط verify روشن باشد. مسیر محافظت‌شده بدون access باید ۴۰۱ دهد. ورود واقعی، refresh سریالی و logout در staging بررسی شوند؛ فایل uploadشده پس از restart در volume باقی بماند.

لاگ ساختاریافته را به گردآورنده منتقل کنید و نرخ ۵xx، زمان درخواست، فضای storage و شکست SMS را پایش کنید. این مخزن exporter metrics/tracing خارجی ندارد؛ پیکربندی زیرساخت پایش جداست. مجوز نوشتن storage برای کاربر غیر root برنامه برقرار باشد.

## بازگشت و نگهداری

برای rollback برنامه digest image قبلی را دوباره اجرا کنید. بازگشت image به‌تنهایی schema را عقب نمی‌برد؛ سازگاری آن با migration اعمال‌شده باید از قبل بررسی شود. تغییر schema آینده باید برنامهٔ rollback اختصاصی و آزمون بازیابی داشته باشد. از reset یا حذف دیتابیس برای بازگشت نسخه استفاده نکنید.

پشتیبان PostgreSQL و bytes فایل باید هماهنگ باشد؛ حذف نرم retention را افزایش می‌دهد و نیاز به سیاست نگهداری عملیاتی دارد. endpoint حذف فیزیکی عمومی وجود ندارد. `docker compose down` volume را نگه می‌دارد؛ پاک‌سازی فقط برای منابع آزمایشی شناخته‌شده و متعلق به همان اجرا انجام شود.
