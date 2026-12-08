# بررسی و بدهی فنی

همهٔ دستورها از `code/admin` و با npm موجود اجرا می‌شوند. `npm start` روی ۴۵۰۰ است؛ Playwright مستقل روی ۴۴۱۰ dev server مدیریت می‌کند.

```sh
npm run generate:api
npm run generate:api:check
npm run lint
npm run typecheck
npm run test:run
npm run test:architecture
npm run build:production
npm run audit:architecture
npm run test:contract
```

lint واقعی ESLint، مرزها، چرخه‌ها و تطابق generator را اجرا می‌کند. typecheck تولید با tsc و کامپایل قالب با build/unit انجام می‌شود. آزمون قرارداد فقط Swagger، health و ۱۲ GET بدون هویت را می‌خواند. نباید برای این بررسی seed، DB یا دادهٔ واقعی را تغییر داد.

مرورگر نمونهٔ اصلی:

```sh
npm run test:e2e -- admin-auth-integration.e2e.ts original-city-ui.e2e.ts original-company-ui.e2e.ts original-references-ui.e2e.ts original-users-ui.e2e.ts admin-roles.e2e.ts role-status-select.e2e.ts persian-permissions.e2e.ts frontend-architecture.e2e.ts
```

هر تست desktop/mobile دارد؛ تمام mutation/OTP با fixture پاسخ می‌گیرد. چند تست قدیمی غیرانتخاب‌شدهٔ e2e هنوز قرارداد قبل از اتصال و صفحهٔ جایگزین را هدف می‌گیرند؛ اجرای کلی `test:e2e` معادل نتیجهٔ این مجموعهٔ معتبر نیست. `e2e-tests/` در gitignore برنامه و `agent-logs/` در gitignore ریشه‌اند؛ تحویل این فایل‌های محلی نباید به‌عنوان tracked گزارش شود. نتایج دقیق این مهاجرت در ARCHITECTURE ثبت می‌شود.

بدهی باقیمانده: هشدار budget اولیهٔ ۱٫۵MB (ساخت فعلی حدود ۱٫۹۹MB و زیر سقف خطای ۲MB)، CommonJS کتابخانهٔ موجود jalali-moment، مدل‌های نمایشی مرجع/شرکت با وضعیت قدیمی و کنترل‌های بدون endpoint. وضعیت Personnel و Organization اکنون دقیقاً union تولیدشدهٔ API است و cast عددی ندارد. هیچ budget برای مخفی‌کردن هشدار بالا برده نشده است. کمبود دقیق API و type deletedAt در API-GUIDELINES آمده است.

ConfigStore/RoleOptions چرخهٔ اختصاصی catalog و append دارند؛ generic کردن اجباری آن‌ها فرم اصلی را پیچیده می‌کند. readهای محلیِ مرتبط با بازکردن کشو، catalog مجوز/نماینده و هویت مستند و با لغو/خطای امن پوشش داده می‌شوند. گزارش قدیمی دربارهٔ نبود setup، تست auth خراب، حذف نقش با سرویس واحد و نبود lint/client دیگر وضعیت جاری نیست.
