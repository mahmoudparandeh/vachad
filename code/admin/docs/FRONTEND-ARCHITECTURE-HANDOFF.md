# تحویل بازآرایی معماری فرانت‌اند

آخرین بازبینی: ۸ دسامبر ۲۰۲۶. کار روی branch و پوشهٔ فعلی انجام شد؛ هیچ branch/worktree/commit/reset، تغییر backend، migration یا تغییر دادهٔ توسعه انجام نشد. تغییرهای موجود در working tree حفظ شدند. رابط اصلی و layout/style آن بازطراحی نشدند.

## تغییرهای تکمیل‌شده در این ادامه

- وضعیت Personnel و Organization در مدل‌های فرم/نمایش از `ApiOperations` تولیدشده مشتق می‌شود و بدون تبدیل عددی در adapter، فیلتر و فرم باقی می‌ماند. صفحه‌گسترده فقط سه مقدار `UNDER_REVIEW | APPROVED | REJECTED` و برچسب‌های فارسی معادل را می‌پذیرد؛ Active/Inactive و وضعیت عددی قدیمی پذیرفته نیست.
- جستجوی Personnel هنگام بارگذاری درخواست پیشین به store می‌رسد؛ `viewStore` درخواست هم‌کلید قدیمی را لغو و جدیدترین query را اجرا می‌کند. جستجوی Admin/User نیز به loading قفل نشده است.
- mutationهای حذف اصلی برای Admin، User، Personnel، همراه و فهرست‌های پیکربندی با `defer` اجرا می‌شوند؛ خطای synchronous سرویس هم به error handler می‌رسد و busy با `finalize` آزاد می‌شود. RoleOptions نیز خطای synchronous و retry را پوشش می‌دهد. درخواست‌ها در destroy/لغو نشست خاتمه می‌یابند؛ حذف Company به‌طور اختصاصی با تست لغو و teardown پوشش دارد.
- خطاهای فهرست پیکربندی و user/personnel/company در رابط پیام و اقدام retry دارند. درخواست‌های API از کلاینت و سرویس‌های مرکزی تایپ‌شده باقی می‌مانند؛ endpoint یا DTO تازه ساخته نشد.
- راهنمای Persian API/feature/state/architecture، فهرست AST و handoff به قرارداد و رفتار جاری به‌روز شد.

## نتایج تازهٔ تأییدشده

همهٔ دستورهای زیر پس از آخرین تغییرهای کد اجرا شده‌اند:

| دستور | نتیجه |
| --- | --- |
| `npm run lint` | موفق؛ ESLint، architecture boundary/cycle و `generate:api:check`؛ ۲۳۵ فایل، صفر cycle و صفر violation؛ قرارداد ۱۱۳ operation و ۱۱۰ schema. یک هشدار deprecation در descriptorهای `mode` باقی است |
| `npm run typecheck` | موفق |
| `npm run test:architecture` | موفق؛ ۶/۶ تست |
| `npm run test:run` | موفق؛ ۱۱۷ فایل، ۶۵۰ تست پاس‌شده، بدون شکست/skip |
| `npm run build:production` | موفق؛ initial ۱٫۹۹MB؛ هشدار بودجهٔ ۱٫۵MB و CommonJS `jalali-moment` باقی است |
| `npm run test:contract` | موفق؛ path/schema با Swagger محلی منطبق، health=200، دوازده GET محافظت‌شده پاسخ ۴۰۱؛ بدون mutation کسب‌وکار یا SMS |
| `npm run audit:architecture` | موفق؛ ۲۳۵ فایل، ۲۲۳ reachable، صفر explicit `any`، صفر cycle؛ ۱۲ فایل خارج reachability در inventory ثبت‌اند |
| مجموعهٔ مرورگر منتخب | موفق؛ ۴۶/۴۶ تست desktop/mobile در ۴ دقیقه، با fixtureهای شبکه |

فرمان مرورگر اجراشده از `code/admin`:

```sh
npm run test:e2e -- admin-auth-integration.e2e.ts original-city-ui.e2e.ts original-company-ui.e2e.ts original-references-ui.e2e.ts original-users-ui.e2e.ts admin-roles.e2e.ts role-status-select.e2e.ts persian-permissions.e2e.ts frontend-architecture.e2e.ts
```

## تصاویر تازه

مسیر `agent-logs/2026-12-08-openapi-frontend-refactor/` (محلی و gitignored):

- `personnel-list_desktop.png`
- `personnel-list_mobile.png`
- `personnel-generated-status-form_desktop.png`
- `personnel-generated-status-form_mobile.png`

## محدودیت‌های واقعی OpenAPI و پیگیری

OpenAPI فعلی endpoint واردکردن دسته‌ای Excel، chunk upload، فهرست نقش جداگانهٔ site/admin، فیلد whitelist و شمار همراهان در پاسخ Personnel ندارد. `UserResponseDto.deletedAt` هنوز `unknown | null` است. پاسخ Companion وضعیت Personnel/Organization را عرضه نمی‌کند؛ status نمایشی companion به‌عنوان payload یا endpoint فرضی ارسال نمی‌شود. Excel موجود preview محلی است. برای این کمبودها backend/OpenAPI باید جداگانه به‌روزرسانی شود؛ این بازآرایی چیزی جعل نمی‌کند.

هشدارهای bundle/CommonJS و کنترل‌های قدیمی بدون API در [ARCHITECTURE.md](./ARCHITECTURE.md) و [API-GUIDELINES.md](./API-GUIDELINES.md) ثبت شده‌اند. پوشهٔ browser tests و agent logs در gitignore هستند؛ آزمون‌ها و تصاویر محلی‌اند و نباید tracked بودنشان ادعا شود.

**پیگیری:** مرور دستی جریان auth/انتخاب نقش و ذخیرهٔ نشست، فیلتر و search هم‌زمان با loading، CRUD/حذف و retry، lookupهای ng-select، هویت Person، وضعیت‌های personnel و صفحهٔ کوچک؛ تمرکز بر حفظ کنترل‌ها، متن‌ها و چیدمان موجود. موفقیت خودکار جای QA دستی نهایی را نمی‌گیرد.
