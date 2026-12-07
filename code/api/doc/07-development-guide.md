# راهنمای توسعه

ساختار اصلی:

```text
src/
  common/       constants, decorators, guards, filters, interceptors, dto, utils
  config/       configuration و validation
  modules/      auth, otp, users, rbac, files, health
  prisma/       سرویس و افزونهٔ حذف نرم
  scripts/      seed و تولید OpenAPI
  generated/    کلاینت تولیدشده؛ ویرایش دستی نشود
prisma/         schema، seed entrypoint و migrations
test/           E2E، fixtures و حفاظت محیط تست
docker/         entrypoint
doc/            راهنمای فارسی
```

| فرمان | کاربرد |
| --- | --- |
| `npm ci` | نصب مطابق lock و تولید کلاینت |
| `npm run start:dev` | اجرای watch |
| `npm run start:prod` | اجرای `dist/main.js` پس از build |
| `npm run build` | Nest build و بازنویسی aliasها |
| `npm run typecheck` | بررسی نوع سورس و تست |
| `npm run lint` | ESLint بدون warning |
| `npm run format` / `format:check` | اعمال/بررسی قالب‌بندی |
| `npm test -- --runInBand` | تمام تست‌های واحد |
| `npm run test:e2e` | تمام تست‌های HTTP/دیتابیس واقعی |
| `npm run openapi:generate` | build و بازتولید قرارداد |
| `npm run prisma:generate` | تولید کلاینت |
| `npm run prisma:migrate:deploy -- <explicit target/env/evidence flags>` | اجرای امن فازهای هویت، چندنقشی و وضعیت نقش؛ راهنمای ۲۵ |
| `npm run prisma:seed` / `prisma:seed:prod` | seed سورس / خروجی تولید |

برای افزودن قابلیت، ابتدا کوچک‌ترین رفتار قابل مشاهده را تست و شکست آن را تأیید کنید. سپس حداقل پیاده‌سازی و بازآرایی در حالت سبز انجام شود. ماژول ویژگی، کنترلر نازک، سرویس و DTOهای دارای Swagger اضافه کنید. policy عمومی/نشست/مجوز و مالکیت منبع باید صریح باشد؛ route بدون policy با `403` رد می‌شود.

مدل جدید سه timestamp و UUID دارد و تغییر schema به migration جدید نیاز دارد. `base` را بی‌فیلتر وارد مسیر عادی نکنید. helper حذف نرم top-level برای روابط کافی نیست؛ [مرجع مدل‌ها](14-database-models.md) را رعایت کنید.

تست endpoint باید مسیر موفق، ورودی نامعتبر و مرز auth را پوشش دهد. مرزهای دیتابیس، شبکه و storage قابل mock هستند؛ متدهای داخلی همدیگر را mock نکنند. factoryها در `test/fixtures` هستند. runner فعلی Jest و Supertest است و پروژه در این مرحله به runner دیگری مهاجرت داده نمی‌شود.

پس از تغییر کد، تمام unit/E2E، lint، typecheck، format و build اجرا شوند. برای تغییر API، spec را تولید و coverage مسیرها را با کنترلرها مقایسه کنید. برای تغییر Docker، صرفاً parse کافی نیست؛ build و شروع سرویس با نام و حجم مجزا و بررسی HTTP لازم است.

لاگ ساختاریافته شامل `requestId/method/route/status/duration` باشد. route قالبی استفاده شود تا پارامتر یا query حساس ثبت نشود. نام و متن کاربران، کد ملی، تلفن، رمز و توکن در لاگ جایی ندارند. مشکلات اتصال یا درگاه با پیام عمومی گزارش شوند.
