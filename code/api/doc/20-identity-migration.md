# هویت مشترک و انتقال کنترل‌شده

این راهنما قرارداد نسخهٔ Person و روش انتقال کنترل‌شدهٔ دیتابیس شش‌مرحله‌ای قبلی است. انتقال واقعی توسعه با مجوز کاربر در پنجم دسامبر۲۰۲۶ انجام شد؛ gate پیش و پس از contract موفق بود و سرور کامپایل‌شدهٔ تازه روی پورت۵۵۵۵ با PID24008 فعال است. جزئیات انگلیسی در `reports/identity-migration-validation-latest.md` و `reports/identity-verification-latest.md` ثبت شده است.

## مدل و قرارداد

- Person تنها منبع firstName/lastName/nationalCode/fatherName/phone/gender/birthDate است. کد ملی ده‌رقمی یکتا؛ تلفن nullable و یکتا؛ تاریخ تولد PostgreSQL DATE است. هر مدل UUID و createdAt/updatedAt/deletedAt از Timestamptz(6) دارد.
- User فقط حساب ADMIN با role، رمز، وضعیت، avatar، مالکیت File و CompanyRepresentative است؛ personId nullable unique دارد. سرویس برای حساب فعال Person فعال را اجباری می‌کند. خروجی flat قبلی از Person نگاشت می‌شود و phone ممکن است null باشد.
- WebsiteUser یک personId اجباری unique و رمز/وضعیت مستقل دارد؛ role، تلفن و ستون هویتی ندارد. فقط درخواست صریح provisioning حساب می‌سازد. ایجاد Person، PersonnelProfile یا وابسته هیچ حسابی نمی‌سازد.
- PersonnelProfile به Person و Company وصل است؛ چند شرکت یا چند پروفایل برای Person ممکن است؛ personnelCode تا۵۰ و در شرکت یکتا و پس از حذف رزرو است. هیچ FK مرجع یا JSON ندارد.
- PersonRelationship جهت‌دار و با type رشته۵۰ توسعه‌پذیر است؛ unique(person,related,type)، منع self و relationship nullable۱۲۰ دارد. DEPENDENT_OF از وابسته به کارمندِ دارای Person/پروفایل حذف‌نشده و شرکت فعال است. فهرست نیز همین فیلترهای nested را اعمال می‌کند.
- مدل‌های City/Unit/Position/Field و روابط File/نمایندگی قبلی تغییر نمی‌کنند. نماینده همچنان User ID است؛ نمایش نام از Person می‌آید. Company فقط reverse پرسنل تازه می‌گیرد.
- حذف User، Person مشترک را حذف نمی‌کند. بازیابی حساب Person حذف‌شده را ضمنی فعال نمی‌کند؛ تصمیم بازگرداندن Person باید صریح و جدا باشد. رمز یا وضعیت حساب دیگر هرگز با provisioning، حذف یا reset این حساب تغییر نمی‌کند.

## احراز هویت و API

چهار جدول Session/RefreshToken/OtpVerification/AuthChallenge حفظ می‌شوند. userId و websiteUserId nullable هستند و CHECK دیتابیس دقیقاً یک مالک را اجباری می‌کند. هر query، proof، خانوادهٔ refresh و revoke با مالک و context صریح محدود است. تلفن OTP snapshot مقصد است؛ تلفن جاری از Person خوانده می‌شود.

JWT جدید sub/accountType/personId/sid/type و refresh نیز jti دارد. حساب وب از مسیرهای مدیریتی/RBAC/فایل خصوصی و حساب ADMIN از مسیر وب رد می‌شوند. هر چهارده عملیات auth در `/api/v1/auth` و `/api/v1/admin/auth` برای ADMIN و `/api/v1/website/auth` برای WEBSITE موجودند؛ مجموع inventory نهایی۹۴ است. پاسخ me وب role/permissions/avatar ندارد.

identify همیشه CONTINUE با PASSWORD/OTP می‌دهد. request OTP برای ناشناخته، غیرفعال، حذف‌شده، phone=null، cooldown و خطای adapter پاسخ ثابت expiresIn/resendAfter دارد؛ این پاسخ اثبات ارسال نیست. cooldown ارسال تازه را سرکوب می‌کند. login/otp برای حساب بدون رمز challenge اولین رمز و برای حساب دارای رمز token می‌دهد. verify، رمز و refresh نامعتبر نتیجهٔ عمومی۴۰۱ دارند؛ DTO بد۴۰۰ و rate limit۴۲۹ است. limiter با metadata context کار می‌کند و دو alias مدیریتی بودجهٔ شناسه را مشترک دارند. IP budget مشترک و limiter حافظه‌ای است.

## مراحل و gate

1. شش migration تاریخی و checksum آن‌ها دست‌نخورده‌اند. همهٔ مراحل هویت و چندنقشی اکنون در `prisma/migrations` هستند؛ فایل‌های منتقل‌شده حتی در comment و پایان خط تغییر نکرده‌اند.
2. expand چهار ستون هویتی قبلی User را نگه می‌دارد، چهار جدول جدید و nullable/XOR/indexهای auth را می‌سازد؛ دادهٔ قدیمی را تغییر نمی‌دهد.
3. preflight فقط خواندنی، نام/کد ملی/تلفن canonical و checksum و duplicate را بررسی می‌کند. گزارش فقط ID و reason است؛ هیچ PII یا hash رمز گزارش نمی‌شود. هویت متعارض merge، overwrite یا restore نمی‌شود.
4. backfill برای هر User یک Person با UUID تازه می‌سازد و هر سه timestamp، از جمله deletedAt را دقیق کپی می‌کند. اتصال با SQL خام انجام می‌شود تا users.updated_at حتی در میکروثانیه عوض نشود. هیچ WebsiteUser یا personnel/dependent ساخته نمی‌شود.
5. runner پیش و پس از backfill از همهٔ ستون‌های قدیمی User و تمام جداول auth/RBAC/File/reference/company/نمایندگی با canonical JSON در PostgreSQL و SHA-256 snapshot می‌گیرد؛ JavaScript تاریخ‌ها را برای hash به Date تبدیل نمی‌کند. ساختار جداول دست‌نخورده نیز مقایسه می‌شود. gate اختلاف را با ID گزارش می‌کند و ستون‌ها باقی می‌مانند.
6. contract در `prisma/migrations/20261206002000_identity_contract` است. runner فقط پس از gate نسخهٔ pending آن را در پوشهٔ موقت stage می‌کند. SQL علاوه بر کنترل کپی، session setting `vachad.identity_contract_gate=preservation-verified` می‌خواهد. فرمان npm deploy از runner امن استفاده می‌کند؛ اجرای مستقیم Prisma روی دیتابیس تازه در gate متوقف می‌شود و نباید کورکورانه retry یا resolve شود. setting جایگزین gate خارجی نیست.
7. contract فقط first_name/last_name/national_code/phone را از User حذف می‌کند. gate پس از contract دوباره اجرا و evidence با phase=contract-verified ذخیره می‌شود. evidence شامل شمارش و hash و ID است، نه مقادیر هویتی یا token.

## دستورات ایزوله

از `code/api` اجرا کنید؛ فایل صریح تنظیمات لازم است. runner به DATABASE_URL ارثی fallback نمی‌کند. فقط loopback:55432، public و نام مجاز هدف را می‌پذیرد. migration tests دیتابیس‌های تصادفی `vachad_identity_test_<16 hex>` را ایجاد و فقط همان منابع خودشان را حذف می‌کنند؛ `vachad_test` هرگز reset/drop/truncate نمی‌شود.

```sh
npm run identity:deploy -- --target isolated --env .env.test
npm run identity:deploy -- --target isolated --env .env.test --execute --evidence storage/test/identity-cutover.json
npm run prisma:migrate:deploy -- --target isolated --env .env.test --execute --code-and-tests-verified --evidence storage/test/full-schema
npm run typecheck
npm test -- --runInBand
npm run test:e2e
npm run test:runtime
```

بدون `--execute` فقط preflight خواندنی است. runner تست cutoff را یک بار ثبت و در resume از همان evidence استفاده می‌کند. cutoff توسعه هرگز از مقدار تست کپی نشود. evidence را حذف یا برای رفع خطا بازنویسی نکنید. اگر Prisma migration نیمه‌تمام گزارش کرد، ابتدا state/journal را بررسی کنید؛ retry یا resolve کور ممنوع است.

فرمان `identity:deploy` فقط فاز هویت را مدیریت می‌کند. ورودی کامل `prisma:migrate:deploy` ابتدا هویت، سپس چندنقشی و در پایان status نقش را اعمال می‌کند. checksum تاریخچه پیش از اجرا بررسی می‌شود؛ contract ثبت‌شده دوباره اجرا نمی‌شود. روی توسعهٔ تأییدشدهٔ loopback:5432/vachad، پس از backup و توقف issuer، همان فرمان کامل با `--target development --env .env --issuer-stopped --local-postgres` اجرا می‌شود. cutoff ثابت `2026-12-05T19:02:08.167Z` و baseline اصلی باید حفظ شوند. فایل rollback ستون status دستور دستی عملیاتی است، نه مجوز حذف تاریخچه یا اجرای آن روی برنامهٔ فعال.

## روش cutover توسعه

مراحل زیر روش عملیاتی‌اند. اجرای واقعی توسعه با evidence خصوصی تازه و cutoff مستقل `2026-12-05T19:02:08.167Z` پایان یافت؛ فرمان اجرا را صرفاً برای مشاهدهٔ وضعیت دوباره اجرا نکنید، زیرا baseline اصلی باید حفظ شود. برای بررسی بعدی از preflight خواندنی و evidence ذخیره‌شده استفاده کنید.

1. پشتیبان قابل بازیابی از DB و bytes فایل و شمارش/checksum پایه بگیرید. `.env` توسعه باید DATABASE_URL هدف vachad داشته و TEST_DATABASE_URL نداشته باشد؛ runner در صورت وجود TEST_DATABASE_URL آن را ترجیح می‌دهد و target mismatch را رد می‌کند.
2. PID/supervisor دقیق issuer قدیمی را تأیید و تنها همان برنامه را متوقف کنید. worker یا replica صادرکنندهٔ قدیمی هم نباید باقی بماند. PostgreSQL را متوقف نکنید. زمان UTC پایان صدور را به شکل canonical با میلی‌ثانیه ثبت کنید.
3. همان زمان را در `--cutoff` و پس از تأیید evidence در `AUTH_LEGACY_CUTOFF` نسخهٔ تازه بگذارید. مقدار با restart عوض نمی‌شود. نبود cutoff سازگاری قدیمی را می‌بندد.
4. ابتدا preflight بدون execute؛ سپس فقط با مجوز همان فاز، دستور زیر با evidence تازهٔ توسعه اجرا شود. در اجرای واقعی، مسیر evidence در پوشهٔ خصوصی و محدودشدهٔ `identity-development-20261205-final` زیر temp تأییدشده بود، نه evidence تست یا مسیر عمومی. هر conflict قبل از ادامه نیاز به بررسی خصوصی ID دارد؛ دادهٔ نامعتبر را خودکار «اصلاح» نکنید.

```sh
npm run identity:deploy -- --target development --env .env
npm run identity:deploy -- --target development --env .env --execute --issuer-stopped --cutoff <fixed-UTC-stop-time> --evidence storage/identity-cutover-development.json
npm run prisma:generate
npm run build
```

5. فقط پس از contract-verified، برنامهٔ تازه با همان cutoff و کلیدهای JWT قبلی شروع شود. seed به‌طور پیش‌فرض لازم نیست؛ اجرای آن عمداً updatedAt و سیاست RBAC را تغییر می‌دهد و نباید از preservation به‌صورت کلی معاف شود.
6. health، Swagger۹۴ عملیات، ADMIN alias، WEBSITE، ورود معتبر، refresh سریالی، logout و مرز فایل/RBAC بررسی شوند. هیچ توکن، secret یا hash در گزارش قرار نگیرد.

legacy فقط ADMIN است: امضای معتبر، iat/createdAt پیش از cutoff، expiry در عمر اصلی، hash refresh و نشست واقعی لازم‌اند. refresh قدیمی توکن typed می‌گیرد؛ untyped وب ممنوع است. آخرین پایان سازگاری از cutoff واقعی و بیشینهٔ expiry توکن‌های اصلی محاسبه می‌شود؛ تاریخ دوازدهم دسامبر را ثابت فرض نکنید.

## بازگشت عملی

پیش از contract، issuer را متوقف نگه دارید. چهار ستون قدیمی و تمام داده‌های قبلی باقی‌اند؛ بازگشت به binary قدیمی فقط در صورت نبود write جدید به مدل‌های تازه ممکن است. از snapshot برای تطبیق دقیق و از پشتیبان هماهنگ استفاده کنید؛ داده‌های identity تازه را حذف نکنید. migration journal را با حذف دستی ردیف دست‌کاری نکنید. runner در شکست gate از همان baseline و cutoff resume می‌کند.

پس از contract، اجرای binary قدیمی مجاز نیست. راه ترجیحی forward fix است؛ در بازگشت اضطراری، DB و فایل‌ها از پشتیبان هماهنگ به محیط بازیابی جدا برگردند و writeهای پس از cutover با تصمیم عملیاتی حفظ/بازپخش شوند. بازسازی کور ستون‌ها از Person rollback کامل نیست: هویت مشترک و حساب وب معنای تازه دارند. reset/drop توسعه یا اجرای migration تاریخی مجدد راه rollback نیست.

## شواهد این فاز

انتقال ایزولهٔ ۱۶۹۳ User قدیمی با gate کامل انجام شد. سه تست دیتابیس جدا حفظ داده و timestamp، شکست gate با باقی‌ماندن ستون‌ها، رد contract بدون setting، resume و رد legacy نامعتبر را بررسی می‌کنند. تمام۱۴ عملیات هر دو context جدید در harness HTTP واقعی اجرا می‌شوند؛ گزارش ایزوله در `reports/api-runtime-latest.md` است. ۲۵۴ تست واحد، ۵۴۳ تست E2E و۵۰۸ حالت HTTP روی۹۴ عملیات، شواهد قبلی ایزوله‌اند و در توسعه دوباره اجرا نشده‌اند.

در توسعه، preflight تازه۱ User فعال،۱۰ Session،۱۰ RefreshToken،۴۳ Company و۷۰ ردیف مرجع یافت؛ conflict و رابطهٔ نامعتبر صفر بود. issuer قدیمی PID35836 پس از شناسایی دقیق متوقف شد. پشتیبان DB با فرمت custom و manifest فایل‌ها در مسیر خصوصی ثبت و تمام payloadهای archive خوانده شد؛ restore آزمایشی انجام نشد. هر دو پوشهٔ فایل خالی بودند. runner سپس expand وbackfill و gate خارجی وcontract را واقعاً اجرا کرد و `contract-verified` داد. شمار migrationها اکنون۹ است و شش checksum تاریخی ثابت‌اند. تاریخ نام migrationهای جدید صرفاً شناسه است؛ اجرای واقعی پنجم دسامبر UTC بود.

همهٔ ردیف‌های اصلی و ساختارهای محافظت‌شده دقیقاً حفظ شدند. Person1، WebsiteUser0، PersonnelProfile0 وPersonRelationship0 است؛ چهار ستون هویتی قدیمی User پس از gate حذف شد. UUID و رمز و role وstatus وavatar وtimestampهای User حفظ و هویت و هر سه timestamp دقیقاً به Person کپی شد. CompanyRepresentative همچنان User را ارجاع می‌دهد؛ هیچ FK پرسنلی به City/Unit/Position/Field اضافه نشده و هر چهار مدل تازه در soft delete ثبت‌اند. شمار مرجع دقیق City24، Unit25، Position3 وField18 است.

۳۴ بررسی HTTP توسعه شامل Swagger وassetها و برابری کامل spec۹۴عملیاتی، health واقعی DB، ورود با رمز موجود، typedJWT، ownership وrefresh سریالی وlogout محدود، me/users ازPerson، شرکت‌های۱۳/۳۰/۰/۰، مرجع‌ها وpermissions35 موفق بود. تنها۱Session و۲RefreshToken بررسی ایجاد و همگی revoke شدند؛ اکنون مجموع۱۱ و۱۲ است و۱۰ ردیف اصلی هر دو جدول بدون تغییر مانده‌اند. seed، reset، ساخت حساب وب/پرسنل/وابسته یا تماس SMS انجام نشد. برعکس‌بودن context و پاسخ عمومی وب نیز بررسی شد؛ تست مثبت حساب وب به شواهد ایزوله محدود است چون حساب وب توسعه وجود ندارد.

cutoff بالا در `.env` توسعه ذخیره و با validator کامپایل‌شده تأیید شد؛ تمام تنظیمات قبلی از جمله کلیدهای امضا حفظ شد. restart واقعی سرور تازه ازPID9840 بهPID24008 با همان cutoff وhealth وSwagger وpreservation دوباره موفق بود. نشانی فعال `http://localhost:5555/swagger` است.

هیچ raw token قدیمی در دسترس نبود؛ پذیرش یاrotation زندهٔ legacy ادعا نشده و توکن ساختگی تولید نشد. آخرین expiry اصلی ذخیره‌شدهٔ refresh برابر `2026-12-12T13:11:08.988Z` است؛ سقف مطلق تنظیمی refresh برابر `2026-12-12T19:02:08.167Z` و access برابر `2026-12-05T19:17:08.167Z` است. expiry واقعی هر توکن و امضا وhash وsession وابطال همچنان شرط‌اند و این سقف‌ها عمر توکن را افزایش نمی‌دهند. نبود raw access token مانع اندازه‌گیری expiry واقعی آن است. پس ازcontract فقط forward fix یا بازیابی هماهنگ در محیط بازیابی جدا مجاز است؛ binary قدیمی را روی این DB اجرا نکنید.
