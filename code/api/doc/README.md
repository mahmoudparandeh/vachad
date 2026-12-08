# مستندات فارسی بک‌اند وچد

این راهنما وضعیت اجرایی فاز دوم را توصیف می‌کند. شناسه‌های کد، فیلدهای API و کد خطا انگلیسی‌اند؛ پیام‌های کاربر فارسی‌اند. فرمان‌ها از `code/api` اجرا می‌شوند.

| سند | موضوع |
| --- | --- |
| [01-architecture.md](01-architecture.md) | ماژول‌ها، چرخهٔ درخواست و مرز تراکنش |
| [02-installation.md](02-installation.md) | نصب و راه‌اندازی محلی |
| [03-environment.md](03-environment.md) | همهٔ تنظیمات و قواعد اعتبارسنجی |
| [04-database.md](04-database.md) | migration، seed و نگهداری داده |
| [05-coding-standards.md](05-coding-standards.md) | DTO، پاسخ، خطا و قواعد کد |
| [06-docker.md](06-docker.md) | ساخت و اجرای کانتینر و راستی‌آزمایی مجزا |
| [07-development-guide.md](07-development-guide.md) | ساختار پوشه، فرمان‌ها و افزودن قابلیت |
| [08-users.md](08-users.md) | مدیریت و چرخهٔ عمر کاربران |
| [09-authentication.md](09-authentication.md) | ورود، رمز، refresh و خروج |
| [10-otp.md](10-otp.md) | OTP، چالش و قرارداد درگاه SMS |
| [11-roles-permissions.md](11-roles-permissions.md) | ماتریس ۳۵ مجوز و سیاست مدیر کل |
| [12-file-management.md](12-file-management.md) | ذخیره‌سازی و دسترسی امن فایل |
| [13-security.md](13-security.md) | کنترل‌ها و محدودیت‌های امنیتی |
| [14-database-models.md](14-database-models.md) | ۱۵ مدل و حدود دقیق حذف نرم |
| [15-api-reference.md](15-api-reference.md) | تمام مسیرها و مثال درخواست/پاسخ |
| [16-testing.md](16-testing.md) | محیط ایزوله و پوشش آزمون‌ها |
| [17-deployment.md](17-deployment.md) | seed تولید، انتشار و بازگشت نسخه |
| [18-reference-data.md](18-reference-data.md) | شهر، واحد، سمت و فیلد؛ فهرست/all، سلسله‌مراتب و هم‌زمانی |
| [19-companies.md](19-companies.md) | شرکت‌ها، هفت مسیر، والد، نمایندگان، all تخت و گروه‌بندی نوع |
| [26-sms-gateway.md](26-sms-gateway.md) | درگاه چندارائه‌دهندهٔ پیامک، failover، audit، idempotency و محدودیت تحویل |

برای شروع، نصب و تنظیمات را بخوانید؛ پیش از انتشار، امنیت، پایگاه داده و استقرار را مرور کنید. فایل‌های قدیمی با نام‌های `02-project-overview`، `06-folder-structure` و `15-deployment` در همین ساختار ادغام شده‌اند.
# راهنمای انتقال هویت

برای قرارداد Person، حساب‌های مستقل ADMIN/WEBSITE، inventory نهایی۹۴ عملیات، gate مهاجرت، cutoff ثابت و rollback، [انتقال هویت](20-identity-migration.md) را بخوانید. اعمال توسعه و شروع مجدد۵۵۵۵ در فاز جدا انجام می‌شود.
Personnel Management: [21-personnel.md](21-personnel.md).
Personnel Companions: [22-personnel-companions.md](22-personnel-companions.md).
Unified Person APIs: [23-unified-person-apis.md](23-unified-person-apis.md).

نقش‌های متعدد و انتخاب اجباری نقش مدیر: [راهنمای قرارداد و مهاجرت](24-multi-role-authentication.md).

وضعیت Boolean نقش، قرارداد permissions انتخاب نقش و انتقال امن migrationها به تاریخچهٔ اصلی: [راهنمای وضعیت نقش](25-role-status-migrations.md).
