# تست و جداسازی پایگاه داده

runner موجود Jest برای unit و Jest/Supertest برای HTTP و integration است. E2E برنامهٔ واقعی، pipe/guard/filter/interceptor و PostgreSQL واقعی را اجرا می‌کند؛ SMS با adapter آزمایشی مرزی جایگزین می‌شود. تست‌ها در `src/**/*.spec.ts` و `test/*.e2e-spec.ts` هستند.

## محیط اجباری تست

`.env.test.example` را به `.env.test` کپی و اتصال خصوصی را تنظیم کنید. runner فقط `TEST_DATABASE_URL` داخل همین فایل را می‌پذیرد؛ برای سازگاری، `DATABASE_URL` داخل همین فایل نیز در صورت نبود کلید جدید مجاز است. مقدار ارث‌رسیدهٔ توسعه/تولید هرگز انتخاب نمی‌شود.

شرط مقصد: PostgreSQL، host فقط `localhost/127.0.0.1/[::1]`، پورت `55432` و دیتابیس دقیق `vachad_test`. query فقط `schema=public` است؛ پارامترهای تغییر host/options رد می‌شوند. `PG*` و shadow ارث‌رسیده پاک می‌شوند. قبل از migration و قبل از هر ساخت برنامهٔ تست، کوئری read-only نام واقعی دیتابیس و schema را بررسی می‌کند. شکست/نبود فایل یا mismatch اجرای suite را متوقف می‌کند؛ fixture اجرا نمی‌شود و راز چاپ نمی‌شود.

پایگاه دادهٔ تست باید از قبل توسط مالک محیط ایجاد شده باشد. runner فقط `migrate deploy` اجرا می‌کند؛ reset/drop/truncate انجام نمی‌دهد. fixtureها هویت‌های تصادفی می‌سازند و نقش‌های سیستمی را همگام می‌کنند؛ بنابراین این دیتابیس باید اختصاصی تست باشد و دادهٔ شخصی نداشته باشد. storage تست نیز `./storage/test/public` و `./storage/test/private` است.

```sh
npm test -- --runInBand
npm run test:e2e
npm run test:runtime
```

`test:runtime` ابتدا build تازه می‌سازد و سپس همان کد `dist` و bootstrap واقعی را روی پورت تصادفی loopback و دیتابیس اختصاصی تست اجرا می‌کند. همهٔ عملیات سند زنده باید درخواست HTTP موفق و مسیر خطا داشته باشند؛ هر مسیر محافظت‌شده نیز با نشست مفقود آزمایش می‌شود. ماتریس انگلیسی شامل سناریو و وضعیت مورد انتظار/واقعی در `doc/reports/api-runtime-latest.md` نوشته می‌شود و نبود پوشش یا assertion ناموفق اجرای فرمان را شکست می‌دهد. تنها adapter خروجی SMS آزمایشی است؛ داده، ذخیره‌سازی و HTTP واقعی‌اند. تست هیچ SMS پولی نمی‌فرستد.

مسیرهای upload باید صریحاً `storage/test/public` و `storage/test/private` باشند؛ مقدار توسعه، مسیر خالی، traversal یا redirect با symlink پیش از migration و fixture رد می‌شود. فایل‌ها و داده‌های قبلی پاک نمی‌شوند؛ fixtureهای یکتا فقط با سیاست حذف نرم مدیریت می‌شوند.

## پوشش رفتاری

| دسته | موارد مهم |
| --- | --- |
| محیط | URL ارث‌رسیده، فایل گمشده، URL ناسالم، هویت DB و خطای بدون راز |
| JWT | امضا، الگوریتم، purpose، exp اجباری، نشست و نقش زنده |
| رمز/OTP | اولین ورود، ورود رمز و OTP، hash، purpose/user binding، expiry، attempts، cooldown و مصرف هم‌زمان |
| refresh | چرخش اتمیک، reuse و ابطال پایدار خانواده/نشست با پاسخ خطا |
| کاربران | checksum، نرمال‌سازی، allowlist، نقش، فهرست، ماسک، وضعیت، حذف/restore و آواتار |
| RBAC | مجوز گمشده/حذف‌شده، اعطا/ابطال، مدیر کل دیتابیسی و جلوگیری از ارتقای اختیار |
| فایل | MIME/پسوند/magic bytes/حجم، traversal، مالکیت، جبران و حفظ bytes در حذف نرم |
| حذف نرم | ۱۳ مدل، counts/updates/deletes، روابط و محدودیت transaction/nested |
| داده‌های پایه | هر چهار ماژول CRUD/list/all، فیلتر/صفحه/جنگل، یکتایی نرمال‌شده و رقابت واقعی duplicate/reparent/وضعیت، مجوزهای زنده و والد مستقل |
| قرارداد | envelope، خطاهای امن، سلامت و OpenAPI |

factoryهای `test/fixtures` دادهٔ معتبر و مستقل می‌سازند. حساب محلی ثابت برای production ایجاد نمی‌شود؛ هویت/رمز seed مدیر از محیط خصوصی می‌آید. تست‌ها حق استفاده از اتصال توسعه یا چاپ اعتبارنامه را ندارند.

suite داده‌های پایه برای صدها درخواست HTTP بودجهٔ محدودکنندهٔ نرخ همان نمونهٔ برنامهٔ تست را افزایش می‌دهد؛ guard واقعی فعال است و تنظیم پیش‌فرض/تولید تغییر نمی‌کند. آزمون‌های امنیت نرخ موجود مستقل باقی می‌مانند.

```sh
npx prisma validate
npm run prisma:generate
npm run lint
npm run format:check
npm run typecheck
npm run build
npm run openapi:generate
```

خروجی نهایی هر فرمان باید صفر باشد. خطای عمدی ۵۰۰ در test fixture یا ۵۰۳ در سناریوی قطع DB با assertion بررسی می‌شود و شکست suite نیست. هشدار runtime دربارهٔ experimental VM modules مربوط به فرمان Jest موجود است.

راستی‌آزمایی Docker مستقل است: ساخت تصویر واقعی، کانتینر PostgreSQL، سلامت، Swagger HTML، JSON خام، مسیرهای محافظت‌شده و seed تولید باید بررسی شوند. صرفاً `compose config` یا وجود فایل spec کافی نیست. مسیر و فرمان‌های آن در [Docker](06-docker.md) است. شمار دقیق آزمون‌ها در گزارش نهایی همان اجرا ثبت می‌شود، نه به‌عنوان عدد ثابت و زودکهنه در این راهنما.
> Personnel CRUD, migration-preservation and real TCP checks: [Personnel Management verification commands](21-personnel.md#آزمونها-و-شواهد). The existing Jest/Supertest harness is retained without new dependencies.
> Companion CRUD and Person-only identity tests extend the real HTTP inventory to 106 operations: [verification](22-personnel-companions.md).
> مرحله سوم inventory را به ۱۰۷ عملیات افزایش می‌دهد. آزمون‌های `unified-*` و ماتریس `unified-person-runtime.ts` تشخیص معتبر در تراکنش نهایی، rollback، رقابت کد ملی، ثبات timestamp، مجوز هویت، ابطال اثبات‌ها و استقلال حساب را بررسی می‌کنند. شواهد توسعه جداگانه و فاقد CRUD ساختگی است: [راهنمای یکپارچه](23-unified-person-apis.md).
