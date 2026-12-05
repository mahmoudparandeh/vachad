# قراردادهای کد و API

TypeScript سخت‌گیرانه است؛ `any`، خواندن مستقیم محیط داخل سرویس، لاگ بدنه یا توکن و تغییر مستقیم شناسه/زمان‌های مدل از ورودی درخواست مجاز نیست. نام فایل‌ها `kebab-case` و ماژول‌ها ویژگی‌محورند. import نوعی با `import type` و aliasهای موجود نوشته می‌شود.

DTO کلاس دارای دکوراتور اعتبارسنجی و Swagger است. pipe سراسری `whitelist=true`، `forbidNonWhitelisted=true` و `transform=true` دارد؛ تبدیل ضمنی عمومی خاموش است. DTOهای ایجاد/ویرایش کاربر `password` ندارند و وضعیت فقط در مسیر اختصاصی تغییر می‌کند. query و sort نیز فهرست مجاز دارند.

پیشوند معمول `/api/v1` است. پاسخ موفق JSON:

```json
{"success":true,"message":"عملیات با موفقیت انجام شد.","data":{"id":"11111111-1111-4111-8111-111111111111"}}
```

نتیجهٔ بدون داده `data:null` دارد. فایل باینری و Swagger از envelope مستثنا هستند. فهرست‌های صفحه‌بندی‌شده `data.items` و `data.meta` با `page/limit/total/totalPages` دارند. حد معمول صفحه ۲۰ و سقف ۱۰۰ است. `GET /api/v1/permissions` استثنای بدون صفحه‌بندی است: همهٔ مجوزهای حذف‌نشده در `data:[]` بدون items/meta، فقط search اختیاری و ترتیب slug صعودی؛ page/limit پذیرفته نمی‌شوند. مسیرهای all داده‌های پایه نیز فقط `data.items` و بدون meta هستند.

```json
{"success":false,"message":"داده‌های ورودی نامعتبر است.","errors":[{"field":"phone","message":"شماره تلفن وارد شده معتبر نیست."}],"code":"VALIDATION_ERROR","timestamp":"2026-12-05T00:00:00.000Z","path":"/api/v1/users"}
```

کلاینت با `code` تصمیم می‌گیرد، نه متن فارسی. پیام‌های runtime در `src/common/constants/messages.fa.ts` و کدها در `error-codes.ts` متمرکزند. از exceptionهای HTTP با `{code,message}` استفاده کنید؛ پیام خام SQL/stack به پاسخ یا لاگ وارد نشود. خطاهای uniqueness دیتابیس به `409` و رکورد ناموجود به `404` نگاشت می‌شوند.

| HTTP | کدهای رایج |
| --- | --- |
| 400 | `VALIDATION_ERROR`، `BAD_REQUEST` |
| 401 / 403 | `UNAUTHORIZED` / `FORBIDDEN` |
| 404 / 409 | `NOT_FOUND` / `CONFLICT` |
| 413 / 415 | `PAYLOAD_TOO_LARGE` / `UNSUPPORTED_MEDIA_TYPE` |
| 429 | `TOO_MANY_REQUESTS` و معمولاً `Retry-After` |
| 500 / 503 | `INTERNAL_SERVER_ERROR` / `SERVICE_UNAVAILABLE` یا `DATABASE_UNAVAILABLE` |

هر مسیر باید `@Public`، `@AuthenticatedOnly` یا `@RequirePermissions` داشته باشد؛ نبود متادیتا دسترسی را رد می‌کند. مالکیت منبع جداگانه بررسی شود. مدیر کل نیز مجوز دیتابیسی می‌خواهد. پاسخ کاربر با mapper امن ساخته می‌شود؛ هش رمز، OTP، refresh و challenge در خروجی مدل قرار نمی‌گیرند.

دسترسی عادی از `prisma.client` است. تراکنش/بازیابی/یکتایی از `base` با دلیل روشن و فیلترهای فعال صریح استفاده می‌کند. nested write و upsert روی client عادی رد می‌شوند. برای روابط، فیلتر مستقل لازم است.

هر endpoint باید schema درخواست، پاسخ envelope، خطا و امنیت در Swagger داشته باشد. پس از تغییر قرارداد `npm run openapi:generate` اجرا شود. تست ورودی/خروجی و مرزهای شکست در چرخهٔ red-green نوشته شود؛ داده از factory و mock فقط در مرز شبکه/فایل/دیتابیس ساخته شود.
