# نقشهٔ پروژه و مرزها

مرجع تفصیلی و جدول مهاجرت در [ARCHITECTURE.md](./ARCHITECTURE.md) و فهرست واقعی همهٔ فایل‌ها/وابستگی‌ها در [architecture-inventory.json](./architecture-inventory.json) است. این سند جایگزین گزارش قدیمی «کلاینت تولیدی پیدا نشد» شده است.

| پوشه | مسئولیت جاری |
| --- | --- |
| app، main | راه‌اندازی، provider، guard و lazy route |
| core/api | قرارداد/کلاینت تولیدی، انتقال خصوصی، خطای امن |
| core/auth، service/session*، interceptor | احراز هویت، نشست معتبر، refresh و هماهنگی تب‌ها |
| core/access-control، references، companies، people، files | پیاده‌سازی یکتای سرویس API هر دامنه |
| core/state | چرخهٔ مشترک snapshotهای نمایشی و query رابط |
| core/store | وضعیت عمومی دستگاه و cache نقش |
| layout | پوسته و منوی رومیزی/موبایل، مستقل از ویژگی |
| feature/auth | ورود، OTP، تعیین/بازیابی رمز و انتخاب نقش |
| feature/configuration | City، Unit، Post، Field، Role، Company اصلی |
| feature/user | Admin، Personnel و همراهان تودرتوی اصلی |
| feature/dashboard | صفحهٔ داشبورد فعلی، بدون سرویس/آمار فرضی |
| pattern | filter، confirm، Excel، person-editor، cropper، upload، user-form و تاریخ |
| ui | icon، search-input و کنترل/pipe عمومی مستقل از سرویس برنامه |

جهت وابستگی از خاص به مشترک است: feature به همان feature/core/pattern/ui، pattern به core/ui/pattern، layout به core/pattern/ui، core به core و ui به ui. هیچ feature از پیاده‌سازی feature همسایه استفاده نمی‌کند. app فقط route ویژگی را lazy بارگذاری می‌کند. `environment.develop.ts` با file replacement CLI وارد می‌شود؛ نبود مسیر import در AST به معنی حذف آن نیست.

`npm run audit:architecture` همهٔ importهای ایستا، export و dynamic import را با resolution واقعی TypeScript ثبت می‌کند. `npm run lint` و `npm run check:architecture` جهت وابستگی، حمل‌ونقل، any و چرخه‌های type/runtime را کنترل می‌کنند. test factoryهای `testing/` و specها خارج از مرز تولید هستند.
