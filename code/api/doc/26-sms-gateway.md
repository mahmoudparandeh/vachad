# درگاه چندارائه‌دهندهٔ پیامک

## دامنه و مرز اطمینان

ماژول پیامک در `src/modules/sms` قرار دارد و دو مسیر دارد:

- `POST /api/v1/sms/send` برای ارسال به فهرست `userIds`؛
- `GET /api/v1/sms/logs` برای مشاهدهٔ سابقهٔ حذف‌نشدهٔ همان سامانه با شمارهٔ ماسک‌شده.

هر دو مسیر به توکن Bearer و مجوز `sms.send` نیاز دارند. کنترل مجوز از guardهای سراسری و سپس از خود `SmsService` عبور می‌کند. نوع حساب گیرنده با `accountType=ADMIN|WEBSITE` مشخص می‌شود؛ هر شناسه از رابطهٔ همان نوع به `Person.phone` می‌رسد. مدل تماس تازه‌ای ساخته نشده و شمارهٔ جدیدی روی User یا WebsiteUser ذخیره نمی‌شود.

مقدار `SENT` فقط یعنی درگاه یک شناسهٔ پذیرش برگشته است. این مقدار تحویل به گوشی یا حتی تحویل به شبکهٔ مخابرات را ثابت نمی‌کند. وضعیت delivery در این نسخه از API درگاه‌ها واکشی نمی‌شود.

## قرارداد ارسال

نمونه:

```http
POST /api/v1/sms/send
Authorization: Bearer <access-token>
Idempotency-Key: club-entry-20261208-001
Content-Type: application/json
```

```json
{
  "userIds": [
    "6b9f68cb-b162-49e5-b05c-c64b04dcddc3"
  ],
  "message": "ورود شما به مجموعه ثبت شد.",
  "category": "CLUB_ENTRY",
  "accountType": "ADMIN"
}
```

`category` الزامی است و فقط یکی از `LOGIN`، `MOBILE_NUMBER_CHANGE`، `CLUB_ENTRY`، `POOL_ENTRY`، `RECREATIONAL_CENTER_ENTRY` و `SYSTEM_NOTIFICATION` پذیرفته می‌شود. حداکثر صد شناسه و متن حداکثر ۱۸۰۰ نویسه است. نتیجهٔ هر ورودی جداگانه برگردانده می‌شود و برای شناسهٔ ناموجود، حساب غیرفعال، شمارهٔ نامعتبر یا شمارهٔ تکراری تلاش provider انجام نمی‌شود.

`Idempotency-Key` اختیاری است. اگر ارسال‌کننده هنگام retry همان کلید را با همان محتوای درخواست بفرستد، سابقهٔ ذخیره‌شده replay می‌شود. اگر همان کلید با متن، فهرست، دسته یا نوع حساب دیگری بیاید، `409` برگردانده می‌شود. بدون کلید، برای هر درخواست یک کلید تصادفی ساخته می‌شود و retry شبکه‌ای نمی‌تواند به‌صورت قطعی deduplicate شود.

## طراحی provider و failover

هسته فقط `SmsGatewayProvider` و `SmsProviderRegistry` را می‌شناسد. adapterها در این مسیرها جدا شده‌اند:

- `providers/kavenegar.provider.ts`؛ `POST https://api.kavenegar.com/v1/{API-KEY}/sms/send.json` با `receptor`، `message`، `sender` و `hide=1`؛ پذیرش فقط با `return.status=200`، یک entry معتبر و `messageid` عددی ثبت می‌شود.
- `providers/melipayamak.provider.ts`؛ REST `https://rest.payamak-panel.com/api/SendSMS/SendSMS` با فرم `username`، `password`، `from`، `to`، `text` و `isflash=false`. رسید عددی به شکل رشته حفظ می‌شود تا دقت شناسه از بین نرود.

راهنمای رسمی Kavenegar در `https://kavenegar.com/rest.html`، متد `sms/send.json`، محدودیت ۲۰۰ گیرنده و کدهای پاسخ ۴۰۰، ۴۰۲، ۴۰۴، ۴۰۵، ۴۰۹، ۴۱۱ تا ۴۱۴ و ۴۱۸ را مستند می‌کند. راهنمای رسمی Melipayamak در `https://www.melipayamak.com/api/sendsimplesms2/` آدرس REST، ورودی‌های SendSimpleSMS2، رسید یکتا و کدهای رد مانند ۰، ۲ تا ۷، ۱۰ تا ۱۸ و ۳۵ را مستند می‌کند. اجرای برنامه از این URLها در تست انجام نمی‌شود؛ تست‌ها transport را mock می‌کنند.

خطاها به چهار رفتار مهم تقسیم می‌شوند:

| نوع | نمونه | رفتار |
| --- | --- | --- |
| `PERMANENT` | اعتبارنامه، خط فرستنده، متن فیلترشده، شمارهٔ نامعتبر | همان provider متوقف می‌شود و ارسال دیگری انجام نمی‌شود |
| `API` قابل retry | پاسخ صریح maintenance یا `409` شناخته‌شدهٔ Kavenegar | در محدودهٔ retry و سپس provider بعدی امتحان می‌شود |
| `NETWORK` قابل retry | خطای اتصال که پیش از برقراری درخواست شناخته شده است | retry محدود یا failover مجاز است |
| `TIMEOUT`/`AMBIGUOUS` | timeout، قطع ارتباط پس از ارسال، JSON ناقص یا پاسخ متناقض | `UNKNOWN` ثبت می‌شود و failover خودکار انجام نمی‌شود |

این مرزبندی عمداً محافظه‌کارانه است: در timeout نمی‌توان ثابت کرد که provider پیام را ندیده است. تکرار خودکار ممکن است پیامک دوگانه بفرستد، بنابراین تضمین ما `at-most-one automatic retry after proven rejection` است، نه exactly-once delivery.

هر گیرنده به شکل جداگانه پردازش می‌شود. `SMS_CONCURRENCY` سقف کارگرهای هم‌زمان، `SMS_REQUEST_TIMEOUT` سقف هر درخواست، `SMS_TOTAL_TIMEOUT` سقف هر گیرنده و `SMS_MAX_RETRIES_PER_PROVIDER` سقف retry همان provider است. سقف توالی تلاش‌ها در migration دوازده ثبت شده است.

برای افزودن provider جدید، یک کلاس injectable بسازید که `SmsGatewayProvider` را پیاده کند، آن را در `SmsModule` به آرایهٔ `SMS_PROVIDERS` اضافه کنید و تنظیمات امن آن را به `SmsConfig` و validation اضافه کنید. `SmsService` و سیاست failover نباید به کلاس جدید import مستقیم داشته باشند.

## تنظیمات محیطی

در `.env.example` همهٔ گزینه‌ها آمده‌اند. مقدار امن پیش‌فرض `SMS_ENABLED=false` است.

```dotenv
SMS_ENABLED=false
SMS_PRIMARY_PROVIDER=kavenegar
SMS_PROVIDER_ORDER=kavenegar,melipayamak
SMS_FAILOVER_ENABLED=false
SMS_MAX_RETRIES_PER_PROVIDER=0
SMS_REQUEST_TIMEOUT=5000
SMS_TOTAL_TIMEOUT=30000
SMS_CONCURRENCY=5
SMS_CONTENT_HASH_KEY=
SMS_KAVENEGAR_ENABLED=false
SMS_KAVENEGAR_API_KEY=
SMS_KAVENEGAR_SENDER=
SMS_MELIPAYAMAK_ENABLED=false
SMS_MELIPAYAMAK_USERNAME=
SMS_MELIPAYAMAK_PASSWORD=
SMS_MELIPAYAMAK_SENDER=
```

برای فعال‌سازی، `SMS_CONTENT_HASH_KEY` باید یک راز مستقل حداقل ۳۲ نویسه‌ای باشد و با کلیدهای JWT یکسان نباشد. حداقل یک provider باید فعال باشد. اعتبارنامه در startup validation بررسی می‌شود، اما مقدار secrets هیچ‌وقت در پیام خطا یا لاگ چاپ نمی‌شود. sender باید طبق قالب عددی درگاه تنظیم شود.

## چرخهٔ لاگ و پایگاه داده

Migration افزایشی `20261208000000_sms_gateway` سه جدول می‌سازد:

- `sms_batches`: درخواست گروهی، digest کلیدواژه و مشخصات غیرمحرمانهٔ درخواست؛
- `sms_logs`: یک رکورد برای هر گیرنده، snapshot شماره، دسته و وضعیت نهایی؛
- `sms_attempts`: provider، شمارهٔ تلاش، طبقهٔ خطا، کد امن و شناسهٔ پذیرش.

متن پیام، OTP، رمز provider، پاسخ خام provider و URL حاوی secret ذخیره نمی‌شوند. `request_digest` با HMAC از کلید مستقل ساخته می‌شود و برای تشخیص reuse کلید idempotency است، نه برای بازسازی متن. شمارهٔ snapshot فقط برای audit باقی می‌ماند؛ مسیر GET آن را ماسک می‌کند.

وضعیت اصلی این چرخه را دنبال می‌کند:

`PENDING → SENDING → SENT | FAILED | UNKNOWN | SKIPPED`

وضعیت attempt مستقل است:

`STARTED → ACCEPTED | RETRYABLE_FAILURE | PERMANENT_FAILURE | UNKNOWN`

`UNKNOWN` نتیجهٔ شکست قابل اثبات نیست. چنین رکوردی باید با بررسی دستی یا گزارش delivery provider تعیین تکلیف شود و با retry بی‌کلید دوباره ارسال نشود. حذف نرم برای هر سه مدل فعال است؛ foreign keyها `RESTRICT` هستند تا سابقه با حذف حساب از بین نرود. جدول‌ها بر اساس زمان، وضعیت، دسته، provider و شناسه‌های رابطه‌ای index شده‌اند.

## Migration و بازگشت

روی توسعهٔ محلی پس از توقف issuer اجرا کنید:

```sh
npm run sms:migrate -- --target development --env .env --execute --local-postgres
```

اسکریپت فقط وقتی اجرا می‌شود که تاریخچهٔ migration قبلی کامل و معتبر باشد و تنها migration پیامک pending باشد. تست ایزولهٔ E2E همین migration را روی `vachad_test` اعمال می‌کند. هیچ reset، drop یا backfill روی جدول‌های هویت انجام نمی‌شود.

بازگشت عادی با `SMS_ENABLED=false` انجام می‌شود و دادهٔ audit حفظ می‌گردد. فایل `prisma/rollback/sms_gateway.sql` فقط وقتی جدول‌ها خالی باشند اجازهٔ حذف schema را می‌دهد؛ در محیط دارای سابقه، schema باید حفظ و قابلیت ارسال غیرفعال بماند تا migration forward بررسی‌شده جایگزین شود.

## تست و محدودیت‌ها

تست‌های unit و integration در `src/modules/sms` پاسخ موفق هر دو provider، receipt بزرگ، failover امن، عدم failover در ambiguity، timeout، خطای permanent و exhaustion را با HTTP mock پوشش می‌دهند. `test/sms.e2e-spec.ts` قرارداد HTTP، partial success، authorization، عدم ذخیرهٔ متن و idempotent replay را روی PostgreSQL ایزوله بررسی می‌کند. هیچ تستی به API واقعی Kavenegar یا Melipayamak وصل نمی‌شود.

این ماژول در نسخهٔ فعلی delivery callback یا polling وضعیت provider را پیاده نکرده است. بنابراین API دربارهٔ تحویل، عدم تحویل، خاموش بودن گوشی یا block مخابرات ادعایی ندارد. گزارش عملیاتی باید از شناسهٔ پذیرش provider و سامانهٔ delivery همان provider استفاده کند.
