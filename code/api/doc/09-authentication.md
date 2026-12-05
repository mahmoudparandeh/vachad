# احراز هویت

هر یک از `/api/v1/auth` و `/api/v1/admin/auth` برای ADMIN و `/api/v1/website/auth` برای WEBSITE چهارده عملیات زیر را دارند. نتیجهٔ موفق `200` است. شناسهٔ ورود از Person خوانده می‌شود و دو حساب رمز و وضعیت مستقل دارند. [مدل، مرز حساب و cutover](20-identity-migration.md).

## تشخیص مسیر و اولین رمز

`POST /identify` با `{nationalCode}` همیشه `data:{flow:"CONTINUE",methods:["PASSWORD","OTP"]}` می‌دهد. request OTP برای ناشناخته، غیرفعال، حذف‌شده، phone=null، cooldown یا شکست adapter همان expiresIn/resendAfter را می‌دهد. پاسخ عمومی اثبات ارسال نیست؛ cooldown ارسال تازه را سرکوب می‌کند. DTO بد۴۰۰ و نرخ بیش‌ازحد۴۲۹ است.

1. `POST /first-login/request-otp` با `{nationalCode}` کد می‌فرستد و `expiresIn/resendAfter` برمی‌گرداند.
2. `POST /first-login/verify-otp` با `{nationalCode,code}` یک `challenge` تصادفی کوتاه‌عمر می‌دهد؛ توکن ورود صادر نمی‌کند.
3. `POST /first-login/set-password` با `{nationalCode,challenge,password}` رمز را ذخیره، challenge را مصرف و سپس نشست و جفت توکن صادر می‌کند.

OTP یا کد ملی به‌تنهایی مجوز تنظیم رمز نیست. challenge به همان کاربر و purpose متصل است، فقط hash آن ذخیره می‌شود و یک‌بار قابل مصرف است. عملیات هم‌زمان با قفل کاربر هماهنگ می‌شوند.

## ورود و بازیابی

`POST /login/password` بدنهٔ `{nationalCode,password}` دارد. رمز با hash ذخیره‌شده مقایسه می‌شود و وضعیت حساب/نقش در تراکنش دوباره بررسی می‌شود.

`POST /login/otp/request` و `POST /login/otp/verify` برای حساب دارای رمز، توکن و برای حساب بدون رمز challenge اولین رمز می‌دهند؛ کلاینت از پاسخ اثبات‌شده ادامه می‌دهد. proof به context/حساب/purpose محدود است و در حساب دیگر پذیرفته نمی‌شود.

فراموشی رمز سه مرحله دارد: `/forgot-password/request-otp`، `/forgot-password/verify-otp` و `/forgot-password/reset`. دو مرحلهٔ اول مانند بالا با purpose جدا هستند؛ reset بدنهٔ `{nationalCode,challenge,password}` می‌گیرد، رمز را عوض و تمام نشست/refresh/OTP/challengeهای فعال را باطل می‌کند. پاسخ reset `data:null` است و **هیچ توکن ورودی ندارد**؛ کاربر باید دوباره وارد شود.

## توکن و نشست

JWT جدید sub/accountType/personId/sid/type و refresh نیز jti دارد. UUID باید رشته باشد. هر جدول auth دقیقاً یک مالک User یا WebsiteUser دارد. query و خانواده و revoke context صریح دارند. reset/logout حساب وب رمز یا نشست ADMIN همان Person را عوض نمی‌کند. me وب فاقد role/permissions/avatar و phone در هر دو پاسخ nullable است. WEBSITE به ADMIN/RBAC/فایل خصوصی وارد نمی‌شود. legacy فقط ADMIN با cutoff ثابت evidence و expiry اصلی و امضا/hash/session معتبر است؛ untyped وب رد می‌شود و refresh قدیمی typed صادر می‌کند. cutoff با restart تمدید نمی‌شود.

```json
{"success":true,"message":"عملیات با موفقیت انجام شد.","data":{"accessToken":"JWT","refreshToken":"JWT","tokenType":"Bearer","expiresIn":900}}
```

access و refresh با دو کلید مستقل و `HS256` امضا می‌شوند. نوع access برابر `access` و نوع refresh برابر `refresh` است. subject و session و شناسهٔ refresh باید UUID معتبر باشند و `exp` صریح، عدد صحیح و معتبر باشد. refresh به‌صورت SHA-256 ذخیره می‌شود؛ متن JWT فقط در پاسخ صدور دیده می‌شود.

`POST /refresh` عمومی است اما بدنهٔ `{refreshToken}` باید امضای کلید refresh، purpose، انقضای JWT/ردیف و hash معتبر داشته باشد. کاربر فعال، نقش حذف‌نشده و نشست معتبر نیز لازم است. هر بار توکن قبلی مصرف/باطل و توکن بعدی در همان تراکنش صادر می‌شود. استفادهٔ دوبارهٔ توکن مصرف‌شده، کل خانواده و نشست‌های آن را باطل می‌کند؛ این ابطال با وجود پاسخ `401` پایدار می‌ماند. کلاینت refresh را به‌صورت سریالی انجام دهد؛ دو درخواست هم‌زمان reuse محسوب می‌شوند.

هر درخواست محافظت‌شده وضعیت فعلی کاربر، حذف نرم، نقش و نشست را از دیتابیس می‌خواند. logout، تغییر وضعیت، حذف و reset دسترسی قدیمی را در درخواست بعدی رد می‌کنند، حتی اگر عمر JWT تمام نشده باشد.

`POST /logout` فقط نشست جاری را باطل می‌کند. `POST /logout-all` تمام نشست‌ها و توکن‌های کاربر را باطل می‌کند. هر دو access token می‌خواهند. `GET /me` حساب ماسک‌شده، `hasPassword`، نقش، مجوزهای فعلی و آواتار امن را برمی‌گرداند. توکن‌ها در URL/query قرار نگیرند و در لاگ ثبت نشوند.

حداقل رمز از `PASSWORD_MIN_LENGTH` و سقف قطعی ۷۲ بایت UTF-8 است؛ رمز طولانی بی‌صدا بریده نمی‌شود. در تولید هزینهٔ hash حداقل ۱۲ است. قواعد OTP و SMS در [سند OTP](10-otp.md) آمده‌اند.
