# وضعیت و جریان داده

## راه‌اندازی

`main.ts` برنامه را با `app.config.ts` راه‌اندازی می‌کند. initializer پایان `SessionService.initialize()` را انتظار می‌کشد؛ نشست بازیابی‌شده پیش از me معتبر، دسترسی ایجاد نمی‌کند. `ConfigStore` مشاهدهٔ دستگاه را با teardown خودکار نگه می‌دارد. MainComponent پوستهٔ موجود و router outlet را نمایش می‌دهد.

## API

```text
component → feature store → feature view adapter → core domain service
                                                     ↓
                 backend ← interceptor ← HttpTransport ← generated ApiClient
```

برای mutation، هماهنگ‌کنندهٔ تعامل مستقیماً سرویس تایپ‌شدهٔ ویژگی را صدا می‌زند؛ busy، confirmation، خطا و refresh در مالک رابط می‌ماند. برخی GETهای مستقلِ پیش از بازشدن drawer، کاتالوگ مجوز و نماینده نیز با همان سرویس و lifecycle محلی اجرا می‌شوند تا رفتار کشو حفظ شود؛ هیچ component به HttpClient یا ApiClient دسترسی ندارد. برای توسعهٔ جدید، read state مشترک را از store مصرف کنید.

جزئیات کامل انواع تولیدی، multipart/binary و خطا در [API-GUIDELINES.md](./API-GUIDELINES.md) آمده است. QueryBuilder قدیمی حذف شده؛ store نباید HttpParams بسازد. viewQuery صرفاً adapter پارامترهای نمایشی است و شبکه ندارد.

## چرخهٔ store

۹ store اصلی از `core/state/view-store.ts` استفاده می‌کنند. فهرست و جزئیات به تفکیک storeId دارای data/loading/error/params/meta هستند. درخواست جدید، درخواست همان key را لغو می‌کند؛ key دیگر مستقل است. فهرست خالی موفق `[]` دارد؛ نبود snapshot از `selectList(...)() === null` معلوم می‌شود. fallback خالی reference ثابت دارد تا template بی‌نهایت تغییر نکند. query جدید هنگام loading هم باید به store برسد؛ store درخواست قبلی همان key را لغو و آخرین search را اجرا می‌کند.

loadAll به سرویس unpaginated می‌رسد؛ جدول صفحه‌بندی‌شده state جدا دارد. خطا داده/meta همان درخواست را پاک می‌کند و retry خطا را reset می‌کند. clear، destroy و تغییر نشست درخواست‌ها را لغو می‌کنند. Company چهار گروه نمایشی و catalog والد جدا دارد. snapshotهای جدول به عمد آرایه/گروه با ترتیب نمایشی‌اند؛ RoleOptions برای append صفحه‌ها از withEntities استفاده می‌کند و فراخوانی سرویس را در `defer` می‌گذارد تا خطای هم‌زمان نیز state خطا/loading را درست خاتمه دهد. حذف‌های اصلی نیز لغو نشست و teardown را می‌گیرند و مسیر سرویس را در `defer` می‌پیچند تا `finalize` برای خطاهای هم‌زمان/ناهم‌زمان اجرا شود.

ConfigStore عمومی، RoleOptions محلی فرم و پنج lookup مشترک نیز فقط سرویس مرکزی مصرف می‌کنند. SessionService مالک انحصاری توکن، selection proof، me، refresh و cross-tab است؛ برای این داده‌ها store موازی نسازید. جزئیات قرارداد ذخیرهٔ نسخهٔ ۱ در بخش نشست [07-backend-integration.md](./07-backend-integration.md) حفظ شده است.
