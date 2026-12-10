# ساختار پروژه

ریشهٔ اجرایی فرانت‌اند `code/admin/portal` است. ریشهٔ مخزن یک بسته یا مونو‌ریپوی اجرایی پی‌ان‌پی‌ام ندارد؛ فرمان‌های فرانت‌اند از فضای کاری جدید اجرا می‌شوند. فایل قفل و سیاست ساخت وابستگی‌های بومی در همین فضا نگهداری شده‌اند و مدیریت بستهٔ بک‌اند تغییر نکرده است.

```text
code/admin/portal/
  angular.json
  package.json
  pnpm-lock.yaml
  pnpm-workspace.yaml
  openapi-ts.config.ts
  eslint.config.mjs
  playwright.config.ts
  .postcssrc.json
  tooling/
    generate-contract.mjs
    verify-api.mjs
  e2e/
    fixtures.ts
    portal.spec.ts
  src/
    main.ts
    styles.css
    environments/
      environment.model.ts
      environment.ts              # مبدأ انتشار؛ نیازمند مقدار واقعی
      environment.development.ts  # مبدأ توسعه؛ درگاه ۵۵۵۵
    app/
      app.config.ts
      app.routes.ts
      core/
        api/generated/
        api/contract.gen.ts
        api/api-config.ts
        auth/
          session-storage.ts
        domain/
        files/
        sms/
        diagnostics/
      layout/
        shell.ts
        shell.html
      ui/
        fields/
        data-table/
        jalali-calendar/
          jalali-date-adapter.ts
          jalali-candy-date.ts
      pattern/
        entity-workbench/
        file-uploader/
      feature/
        <name>/
          components/       # اجزای اختصاصی همان ویژگی، در صورت نیاز
          pages/             # صفحه‌های route؛ هر صفحه فایل .ts و .html جدا
          services/           # سرویس‌های دامنهٔ همان ویژگی، در صورت نیاز
          store/              # فروشگاه سیگنالی و آزمون آن
          pipes/              # pipe اختصاصی همان ویژگی، در صورت نیاز
          directives/         # directive اختصاصی همان ویژگی، در صورت نیاز
          models/             # مدل‌های غیرتولیدیِ UI همان ویژگی، در صورت نیاز
          routes/             # مسیرهای lazy همان ویژگی
          index.ts            # API عمومی ویژگی
        auth/
          components/otp-input/ # wrapper نازک روی nz-input-otp
          pages/
          store/
          routes/
          index.ts
        overview/
        users/
        companies/
        roles/
        permissions/
        personnel/
        companions/
        references/
        files/
        sms/
        access/
```

`core/domain/catalog.ts` عنوان‌های فارسی، ستون‌ها و نام عملیات معتبر هر منبع را نگه می‌دارد. `RESOURCE` زمینهٔ منبع را به میزکار می‌رساند. فایل‌های فروشگاه در ویژگی‌ها از کارخانهٔ مشترک استفاده می‌کنند و با نام مستقل ارائه می‌شوند. هیچ ویژگی برای مصرف فروشگاه به ویژگی هم‌سطح مراجعه نمی‌کند.

`generated` و `contract.gen.ts` محصول تولید هستند و دستی ویرایش یا قالب‌بندی نمی‌شوند. همهٔ مؤلفه‌های انگولار در سورس برنامه از `templateUrl` و فایل HTML هم‌نام استفاده می‌کنند؛ template رشته‌ای در کد برنامه مجاز نیست. آزمون‌ها کنار منطق مربوط قرار دارند؛ داده‌های آزمون هویت در `core/testing/factories.ts` و داده‌های مصنوعی مرورگر در `e2e/fixtures.ts` ساخته می‌شوند.

پوشه‌های اختیاری ویژگی فقط هنگام وجود مسئولیت واقعی ساخته می‌شوند؛ پوشهٔ خالی یا فایل placeholder ایجاد نمی‌شود. اشتراک واقعی در `core`، `ui` یا `pattern` قرار می‌گیرد و ویژگی‌ها از همدیگر implementation وارد نمی‌کنند.

مستندات محصول در `doc/` ریشهٔ مخزن و تصاویر در پوشهٔ مشخص‌شدهٔ `agent-logs/` قرار دارند. خروجی ساخت، وابستگی‌ها و ردهای آزمون در کنترل نسخه قرار نمی‌گیرند. حذف‌های تاریخی `code/admin` جزو ورودی این کار هستند و نباید برای اجرای برنامهٔ جدید بازیابی شوند.

تنظیم نشانی مستقیم API در `src/environments` است و فقط هسته آن را می‌خواند؛ صفحات یا ویژگی‌ها نشانی سرویس را جداگانه تعریف نمی‌کنند. پراکسی توسعه حذف شده است. روش انتخاب فایل محیط، پیشوند و ساخت دوباره در [راهنمای API](api-integration.md) و وضعیت تصمیم‌ها در [دفتر تصمیم‌ها](decisions.md) نگهداری می‌شوند.
