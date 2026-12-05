# متغیرهای محیطی

منبع اجرا `src/config/configuration.ts` و اعتبارسنجی `src/config/validation.ts` است. سرویس‌ها فقط از `ConfigService` می‌خوانند. `.env` و `.env.test` خصوصی و نادیده‌گرفته‌شده‌اند؛ فایل‌های `.env.example` و `.env.test.example` الگو هستند.

در اجرای معمول، محیط سیستم بر فایل اولویت دارد؛ فایل مخصوص `NODE_ENV` و سپس `.env` خوانده می‌شود. E2E استثنای صریح دارد: URL را فقط از `.env.test` می‌گیرد و URL ارث‌رسیده را جایگزین می‌کند. جزئیات در [تست](16-testing.md).

| متغیر | مقدار/قاعده |
| --- | --- |
| `NODE_ENV` | اجباری؛ `development`، `test` یا `production` |
| `APP_NAME` | پیش‌فرض `Vachad` |
| `APP_PORT` | اجباری؛ ۱ تا ۶۵۵۳۵ |
| `APP_URL` | URL اجباری؛ پایهٔ لینک فایل |
| `API_PREFIX` | اجباری؛ نمونه `api/v1` |
| `DATABASE_URL` | اتصال PostgreSQL اجباری |
| `SHADOW_DATABASE_URL` | فقط برای ساخت migration توسعه؛ دیتابیس دورریختنی مستقل |
| `CORS_ORIGIN` | فهرست غیرخالی originها با کاما |
| `SWAGGER_ENABLED` | بولی اجباری؛ نمونه `true` |
| `SWAGGER_PATH` | اجباری؛ نمونه و پیش‌فرض کارخانه `swagger` در ریشه |
| `JWT_ACCESS_SECRET` | در همهٔ محیط‌ها اجباری |
| `JWT_REFRESH_SECRET` | اجباری و متفاوت با access |
| `JWT_ACCESS_EXPIRES_IN` | پیش‌فرض `15m` |
| `JWT_REFRESH_EXPIRES_IN` | پیش‌فرض `7d` |
| `PASSWORD_HASH_ROUNDS` | پیش‌فرض ۱۲؛ ۴ تا ۱۵، در production حداقل ۱۲ |
| `PASSWORD_MIN_LENGTH` | پیش‌فرض ۸؛ حداکثر عملی ۷۲ |
| `AUTH_CHALLENGE_TTL` | پیش‌فرض ۶۰۰ ثانیه؛ ۳۰ تا ۹۰۰ |

مدت JWT باید عدد مثبت با واحد صریح `s/m/h/d` باشد. کلیدهای تولیدی حداقل ۳۲ نویسه، تنوع مناسب و بدون عبارت‌های نمونه باشند. مقادیر نمونه، کلیدهای یکسان و CORS شامل `*` در تولید رد می‌شوند. پیام اعتبارسنجی نام متغیر را چاپ می‌کند، نه مقدار آن را.

| متغیر OTP | پیش‌فرض/کار |
| --- | --- |
| `OTP_PROVIDER` | `mock` در development، `sms` در دیگر محیط‌ها |
| `OTP_LENGTH` | ۶؛ در SMS بین ۴ تا ۸ رقم |
| `OTP_EXPIRES_IN` | ۱۲۰ ثانیه |
| `OTP_RESEND_COOLDOWN` | ۶۰ ثانیه |
| `OTP_MAX_ATTEMPTS` | ۵ |
| `OTP_FIXED_CODE` | خالی؛ فقط `123456` با development و mock پذیرفته می‌شود |
| `SMS_PROVIDER_URL` | آدرس HTTPS درگاه |
| `SMS_API_KEY` | کلید خصوصی درگاه |
| `SMS_SENDER` | شناسهٔ فرستنده |

mock همیشه `123456` تولید می‌کند؛ تنظیم `OTP_FIXED_CODE` برای فعال‌کردن mock لازم نیست. در test و production mock ممنوع است. SMS بدون سه تنظیم درگاه هنگام ارسال با `503` شکست می‌خورد و ارسال موفق جعل نمی‌شود.

| متغیر نرخ | پیش‌فرض |
| --- | --- |
| `THROTTLE_TTL` / `THROTTLE_LIMIT` | ۶۰ ثانیه / ۱۰۰ درخواست بر IP |
| `AUTH_THROTTLE_TTL` | ۶۰ ثانیه |
| `AUTH_IP_THROTTLE_LIMIT` | ۱۰۰ برای همهٔ عملیات auth روی IP |
| `AUTH_IDENTIFIER_THROTTLE_LIMIT` | ۱۰ برای شناسهٔ نرمال‌شده |
| `TRUST_PROXY` | `false`؛ `true` فقط پشت یک proxy مورد اعتماد |

محدودسازی در حافظهٔ هر پردازه است و پس از restart پاک می‌شود. چند replica به محدودکنندهٔ مشترک نیاز دارند.

| متغیر فایل | پیش‌فرض/کار |
| --- | --- |
| `UPLOAD_STORAGE_DRIVER` | فقط `local` پشتیبانی می‌شود |
| `UPLOAD_PUBLIC_PATH` | `./storage/public` |
| `UPLOAD_PRIVATE_PATH` | `./storage/private`؛ ریشه‌ها نباید توی هم باشند |
| `UPLOAD_PUBLIC_BASE_URL` | سازگاری قدیمی؛ لینک فعلی از `APP_URL` و کنترلر ساخته می‌شود |
| `UPLOAD_MAX_FILE_SIZE` | ۱۰۴۸۵۷۶۰ بایت |
| `UPLOAD_ALLOWED_MIME_TYPES` | فهرست مجاز؛ حتماً از فایل نمونه تنظیم شود |
| `UPLOAD_ALLOWED_EXTENSIONS` | فهرست مجاز؛ `jpg,jpeg,png,webp,pdf` در نمونه |

`POSTGRES_USER/PASSWORD/DB` برای Compose اجباری‌اند؛ `POSTGRES_PORT` پیش‌فرض ۵۴۳۲ است. `ADMIN_FIRST_NAME/LAST_NAME/NATIONAL_CODE/PHONE/PASSWORD` فقط seed را کنترل می‌کنند. اطلاعات مدیر موجود در اجرای دوباره دست‌نخورده می‌ماند؛ واژگان سیستمی RBAC طبق کد دوباره همگام می‌شوند.

`TEST_DATABASE_URL` فقط برای runner تست است. `VERIFY_ENV_FILE` فقط برای override راستی‌آزمایی Docker است و فایل محیط اختصاصی را معرفی می‌کند. در Docker مسیرهای upload باید زیر `/app/storage` باشند تا volume پایدار آن‌ها را پوشش دهد.
