# چک‌لیست توسعه و درس‌ها

۱. مرجع را از OpenAPI و UI اصلی بخوانید؛ خروجی تولیدی و نمونهٔ شبکه جای حدس را می‌گیرند. نام/slug/شناسه و false مجوزها مستقل‌اند.

۲. تفاوت «هنوز خوانده نشده»، «خواندن موفق خالی» و خطا را در store حفظ کنید. آرایهٔ fallback تازه در هر بار template می‌تواند چرخهٔ render ایجاد کند؛ fallback باید ثابت باشد. برای تصمیم load از snapshot استفاده کنید، نه truthy بودن آرایه.

۳. اشتراک داده از core دامنه و اشتراک تعامل از pattern انجام می‌شود. فرانت‌اند کاربران نباید store پیکربندی را import کند. حذف dead code فقط بعد از بررسی import، route، template، آزمون و file replacement مجاز است؛ اجزای اصلی حفظ‌شدهٔ غیرفعال را با صفحهٔ جایگزین اشتباه نگیرید.

۴. store فقط وضعیت و cancellation است؛ API در سرویس مرکزی، تبدیل فرم در adapter ویژگی، رفتار modal در مالک تعامل. لایهٔ مشترک نباید به feature وابسته شود. گزارش AST و lint این قواعد را اجرا می‌کنند.

۵. آزمون مفید race همان key، استقلال keyها، لغو نقش، UUID خارج صفحه، false، GET مستقل، PATCH تغییرها، retry و crop بدون آپلود را می‌سنجد. تعداد زیاد آزمون بدون این رفتارها تضمین نیست.

پیش از تحویل:

- مالکیت هر فایل و exception را در [ARCHITECTURE.md](./ARCHITECTURE.md) بررسی کنید.
- برای API جدید [API-GUIDELINES.md](./API-GUIDELINES.md) و برای feature جدید [FEATURE-DEVELOPMENT.md](./FEATURE-DEVELOPMENT.md) را دنبال کنید.
- الگوی UI اصلی، RTL، دسترسی با keyboard، focus و busy/validation را نگه دارید.
- هیچ DTO/endpoint موازی، any، raw fetch، import همسایه، catch خالی یا log هویت/توکن نسازید.
- دستورهای [بررسی](./05-validation-workflow-and-debt.md) را واقعاً اجرا و exit/result دقیق گزارش کنید؛ دادهٔ واقعی و SMS مجاز نیست.
- تصاویر پس از تعامل و mobile/desktop را باز کنید؛ فایل ignored را tracked ننامید.
