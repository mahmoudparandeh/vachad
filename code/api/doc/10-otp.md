# OTP، challenge و پیامک

`OtpService` برای سه purpose مستقل `FIRST_PASSWORD_SETUP/LOGIN/FORGOT_PASSWORD` کار می‌کند. مالک XOR میان userId و websiteUserId است. hash شامل context/حساب/تلفن/purpose است؛ تلفن ردیف snapshot مقصد و تلفن جاری از Person است. phone=null هیچ SMS یا proof تازه‌ای ایجاد نمی‌کند. متن کد ذخیره یا لاگ نمی‌شود. پاسخ عمومی request ثابت است و اثبات ارسال نیست؛ خطای adapter تراکنش را rollback می‌کند. [قرارداد نسخهٔ هویت](20-identity-migration.md).

| کنترل | رفتار |
| --- | --- |
| انقضا | پیش‌فرض ۱۲۰ ثانیه؛ کد منقضی پذیرفته نمی‌شود |
| تلاش | پیش‌فرض ۵؛ تلاش غلط پیش از پاسخ خطا commit می‌شود |
| فاصلهٔ ارسال | پیش‌فرض۶۰ ثانیه برای همان حساب و context؛ ارسال دوم سرکوب و پاسخ۲۰۰ یکسان است |
| مصرف | تأیید موفق `verifiedAt/consumedAt` می‌گذارد |
| ارسال مجدد | OTP و challengeهای قبلی کاربر را مصرف می‌کند |
| هم‌زمانی | قفل کاربر از مصرف/صدور موفق چندگانه جلوگیری می‌کند |

challenge پس از تأیید OTP برای اولین رمز یا reset صادر می‌شود: ۳۲ بایت تصادفی، نمایش base64url با طول ۴۳، hash SHA-256، عمر پیش‌فرض ۶۰۰ ثانیه و purpose/user binding. `LOGIN` challenge ندارد و بعد از تأیید مستقیماً نشست می‌گیرد. مصرف challenge با شرط فعال، منقضی‌نشده و مصرف‌نشده در تراکنش انجام می‌شود.

## آداپتورها

`MockOtpProvider` فقط با `NODE_ENV=development` و `OTP_PROVIDER=mock` قابل ساخت است و همیشه `123456` می‌دهد. `OTP_FIXED_CODE` باید خالی یا در همین حالت دقیقاً `123456` باشد. mock ارسال واقعی ندارد و مخصوص توسعهٔ محلی است. استفاده از mock در test یا production هنگام راه‌اندازی رد می‌شود.

`SmsOtpProvider` با مولد تصادفی امن کد `OTP_LENGTH` رقمی می‌سازد و `HttpSmsProvider` ارسال را انجام می‌دهد. E2E provider را با adapter آزمایشی ثبت‌کنندهٔ حافظه‌ای جایگزین می‌کند؛ این adapter در برنامهٔ تولید وجود ندارد.

## قرارداد درگاه

سه متغیر `SMS_PROVIDER_URL`، `SMS_API_KEY` و `SMS_SENDER` لازم‌اند. URL باید HTTPS باشد. آداپتور درخواست زیر را با timeout پنج ثانیه و بدون دنبال‌کردن redirect می‌فرستد:

```http
POST /gateway/send
Authorization: Bearer <SMS_API_KEY>
Content-Type: application/json
```

```json
{"phone":"09xxxxxxxxx","code":"654321","purpose":"LOGIN","sender":"configured-sender"}
```

درگاه باید پاسخ موفق HTTP و JSON با `{"accepted":true}` بدهد. پاسخ دیگر، timeout، redirect، شبکه یا نبود تنظیمات در adapter خطای SERVICE_UNAVAILABLE می‌دهد؛ تراکنش rollback و API عمومی پاسخ ثابت۲۰۰ می‌دهد. این پاسخ ادعای ارسال نیست. پذیرش درگاه نیز اثبات تحویل نهایی نیست.

فراخوانی درگاه داخل تراکنش صدور OTP است تا شکست ارسال ردیف را باقی نگذارد. timeout تراکنش ۱۵ ثانیه است. تراکنش SQL و شبکه atomic توزیع‌شده نیستند: اگر درگاه پیامک را بپذیرد و commit دیتابیس شکست بخورد، کد ارسال‌شده قابل تأیید نخواهد بود. کاربر پس از cooldown دوباره درخواست کند؛ در مقیاس بزرگ outbox و idempotency درگاه قابل افزودن است.

صدور/مصرف، cooldown، انقضا، purpose/user binding، شمارندهٔ پایدار و هم‌زمانی در تست‌های `auth-flows` و `otp-security` پوشش دارند. محدودسازی IP و شناسه نیز برای کل auth اعمال می‌شود.
