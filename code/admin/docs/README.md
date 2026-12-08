# مستندات پنل مدیریت

مرجع جاری پس از مهاجرت معماری، سه راهنمای فارسی زیر است. گزارش‌های قبلی که نبود کلاینت/lint را بیان می‌کردند به‌روز شده‌اند؛ بخش‌های تاریخی اتصال بک‌اند به‌عنوان سابقه مشخص‌اند.

## Contents

- [معماری، فهرست و جدول مهاجرت](./ARCHITECTURE.md)
- [تولید قرارداد و توسعهٔ سرویس API](./API-GUIDELINES.md)
- [توسعهٔ ویژگی با نمونهٔ واقعی](./FEATURE-DEVELOPMENT.md)
- [فهرست AST همهٔ فایل‌ها، storeها، سرویس‌ها و وابستگی‌ها](./architecture-inventory.json)
- [نام‌های فارسی مجوزها](./08-permission-labels.md)

1. [Project map](./01-project-map.md)
2. [Adding a feature](./02-new-feature.md)
3. [State, API, and data flow](./03-state-api-data-flow.md)
4. [UI, forms, modal, upload, and table patterns](./04-ui-forms-modals-tables.md)
5. [Validation workflow and technical debt](./05-validation-workflow-and-debt.md)
6. [Lessons and future-agent checklist](./06-lessons-and-checklist.md)

## Verified stack

- Angular `^22.2.0`; Angular CLI/build `^22.2.6`.
- NG-ZORRO `^22.2.0`, Angular CDK `^22.2.6`, and `@ngrx/signals` `^22.0.1`.
- Tailwind CSS v4, TypeScript `~6.0.2`, RxJS `~7.8.0`.
- Vitest `^5.0.0` and Playwright `^1.65.1` are declared in `package.json`.
- The package manager is declared as npm `11.7.0`.
- The interface is Persian/RTL by default (`src/index.html`).

## Important scope note

پوشهٔ shared عمومی نداریم. سرویس‌های core بر اساس دامنه سازمان یافته‌اند؛ ui کنترل عمومی و pattern تعامل مشترک است. generator از `../api/openapi.json`، قرارداد و ApiClient را تولید می‌کند؛ تنها HttpTransport به HttpClient دسترسی دارد. lint، typecheck، architecture و generation check در package.json موجودند.

