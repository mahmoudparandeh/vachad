# توسعهٔ ویژگی با معماری جاری

این راهنما از پیاده‌سازی واقعی City، Personnel، Company و نقش نمونه می‌گیرد. رابط اصلی NG-ZORRO/Tailwind، RTL، فرم، cropper، جدول، برد و کشو معیار است؛ بازآرایی مجوز بازطراحی نیست.

## ۱. مالکیت را پیش از ایجاد فایل مشخص کنید

ویژگی مستقل در `feature/<name>/` و با `<name>.routes.ts` به‌صورت lazy وارد می‌شود. component/page، فرم، view model، نگاشت اختصاصی و store همان ویژگی در پوشهٔ خودش می‌مانند. نمونهٔ مسیرهای واقعی `feature/configuration/configuration.routes.ts` و `feature/user/user.routes.ts` هستند.

قبل از ساخت جزء جدید، نمونهٔ مشابه را پیدا کنید. پیکربندی شهر/واحد/سمت/رشته از همان adapter مشترک استفاده می‌کند؛ نباید چهار سرویس HTTP مشابه ساخت. اگر دو ویژگی هم‌سطح به داده نیاز دارند، سرویس/lookup به دامنهٔ `core` و فرم مشترک دارای سرویس به `pattern` می‌رود. `pattern/user-form` برای نمایندهٔ شرکت و میزبان کاربر مثال واقعی است. `core/references/reference-options.store.ts` مثال lookup مشترک بدون import از configuration است.

## ۲. قرارداد را بررسی کنید

`npm run generate:api:check` را اجرا و schema/عملیات را بررسی کنید. نوع backend را از خروجی تولید وارد کنید؛ دستور تولید و نمونهٔ سرویس در [API-GUIDELINES.md](./API-GUIDELINES.md) آمده است. نبود قرارداد را با interface دستی جبران نکنید. یک API جدید به سرویس دامنهٔ مناسب در core افزوده می‌شود؛ اگر دامنه جدید است، پوشهٔ آن را ایجاد کنید، نه فایل عمومی همه‌منظوره.

## ۳. مدل نمایش را از DTO جدا کنید

نمونهٔ `feature/configuration/model/reference.model.ts` از `ReferenceResponseDto` مشتق می‌شود و فقط وضعیت عددی سازگار با کنترل قدیمی و والد گسترش‌یافتهٔ فرم را اضافه می‌کند. `ReferenceFormValue` دادهٔ تعامل است؛ در API ارسال مستقیم نمی‌شود. مدل‌های `UserView/PersonnelView/CompanionView` هویت را برای ستون‌های اصلی تخت می‌کنند و سرویس آن‌ها را از DTO تو‌در‌تو می‌سازد. وضعیت پرسنل و سازمانی، برعکس وضعیت نمایشی مرجع، alias مستقیم unionهای generated است (`UNDER_REVIEW | APPROVED | REJECTED`) و تبدیل عددی ندارد.

نوع‌های مشترک فقط وقتی مشترک‌اند که واقعاً مصرف‌کنندهٔ مستقل دارند. `core/people/user-form.model.ts` فرم مشترک نماینده را نگه می‌دارد؛ `feature/configuration/model/permission-tree.config.ts` مالک گروه‌بندی فارسی درخت نقش است و به core منتقل نمی‌شود.

## ۴. نگاشت ویژگی را در سرویس بنویسید

`CityService` از `OriginalReferenceAdapter` استفاده می‌کند؛ adapter به `ReferenceService` مرکزی می‌رسد. adapter وضعیت ۱/۲ رابط را به boolean تبدیل، والدها را hydrate و PATCH تغییرها را تولید می‌کند. `PersonnelService` در همان ویژگی با DTO تولیدی `{person,personnel}` کار می‌کند؛ statusهای تولیدشده را بی‌تغییر نگه می‌دارد و component این تبدیل را تکرار نمی‌کند. صفحه‌گستردهٔ پرسنل فقط برچسب‌های فارسی status را به همان سه union value تبدیل می‌کند؛ مقدارهای عددی و Active/Inactive معتبر نیستند.

سرویس ویژگی UI-free است: selector، modal، toast، FormField و busy در آن نیست. `original-drawer-save.ts` یک helper محلی هماهنگی ذخیرهٔ کشو است و API service نیست؛ مسئولیت آن بستن/نمایش خطای همان تعامل است. در feature جدید، تا زمانی که تکرار واقعی ندارید abstraction تازه نسازید.

## ۵. store و چرخهٔ داده

نمونهٔ اجراشدهٔ store شهر:

```ts
export const CityStore = viewStore<CityView, CityRequest>(() => {
  const service = inject(CityService);
  return {
    list: query => service.list(query),
    all: query => service.all(query),
    get: id => service.get(id),
  };
}, () => []);
```

`core/state/view-store.ts` وضعیت keyed فهرست و جزئیات را یک‌جا پیاده می‌کند. شناسهٔ مستقل و ثابت مانند `city-table` یا `personnel-form` به هر مصرف‌کننده بدهید. درخواست جدید فقط درخواست همان key را لغو می‌کند؛ جدول دیگر مستقل است. `loading/error/data/meta/params` برای هر snapshot نگه داشته می‌شود. درخواست موفق خالی با `data:[]` مشخص است؛ خطا با data تهی و پیام امن؛ retry خطا را پاک می‌کند. `selectList` وجود snapshot را مشخص می‌کند؛ نبود snapshot را با خالی بودن آرایه اشتباه نگیرید.

component فهرست `loadList({storeId,params})` را فراخوانی و `selectListData/isListLoading/selectListError/selectListMeta` را می‌خواند. فرم lookup از `loadAll` و در نبود گزینهٔ انتخابی از `loadDetail` استفاده می‌کند. `clearList/clearDetail` هنگام پایان مالکیت درخواست را لغو می‌کنند. تغییر نقش/کاربر/logout تمام snapshotها و catalogها را پاک می‌کند؛ پاسخ دیررس نباید آن‌ها را بازگرداند.

store فقط وضعیت و هماهنگی async دارد. HttpClient، URL، HttpParams، DTO دست‌نویس و منطق محاسبهٔ PATCH در آن ممنوع است. query/pagination/sort رابط در مدل همان ویژگی است و سرویس آن را به query تولیدی تبدیل می‌کند. Company چهار گروه و catalog مستقل والد دارد؛ آرایهٔ ساده به آن تحمیل نکنید. `RoleOptionsStore` محلی فرم، صفحه‌ها را append می‌کند و از سرویس مرکزی مجوزدار استفاده می‌کند. `ConfigStore` مالک دستگاه و cache مشترک نقش است؛ توکن/نشست در SessionService می‌ماند.

## ۶. اتصال component و فرم

برای توسعهٔ تازه از component standalone، inject، OnPush، signal/computed و input/output استفاده کنید. فایل‌های قدیمی را فقط برای تغییر اسم یا قالب دوباره ننویسید. از فرم موجود و پیام خطای فارسی مرتبط با همان فیلد استفاده کنید. در ویرایش، ابتدا GET مستقل جزئیات بخوانید؛ شکست GET نباید با دادهٔ ردیف پوشانده شود. فرم هویت باید lookup و readOnly موجود را حفظ کند. تغییر کد ملی هویت قبلی را باطل می‌کند؛ UUID lookup خارج فهرست از GET شناسه resolve می‌شود.

در create/update/delete، component هماهنگ‌کننده از سرویس تایپ‌شده استفاده می‌کند؛ busy، جلوگیری از دوبار submit، تأیید حذف، پیام و refresh در همان مالک است. از `defer` دور فراخوانی mutation و `takeUntilDestroyed` و لغو نشست استفاده کنید تا خطای synchronous adapter نیز به error handler برسد و busy در `finalize` آزاد شود. خطا را بلع نکنید. برای فرم تو‌در‌تو یا upload، ذخیره تا پایان crop/upload قفل بماند. preview Excel عملیات شبکه و ذخیرهٔ سرور نیست.

## ۷. نام‌گذاری و import

- API DTO همیشه نام تولیدشده؛ alias query با `ApiOperations[...]`؛ فرم `...FormValue`، مدل نمایش `...View` و رخداد `...ActionEvent`.
- service API در `core/<domain>/*-api.service.ts` یا نام دامنهٔ موجود؛ service نگاشت و store در همان feature.
- از import مستقیم فایل مشخص استفاده کنید؛ barrel چنددامنه و import از sibling feature چرخه و coupling می‌سازند.
- import نوع را تا حد امکان `import type` بنویسید. `any`، cast برای فرار از contract و import استفاده‌نشده پذیرفته نیست.
- generic UI فقط input/output و نوع محلی نمایش دارد؛ جزء متکی به سرویس برنامه به pattern می‌رود. date-picker، cropper، upload، person-editor و user-form نمونه‌اند.

## ۸. بررسی عملی پیش از تحویل

از `code/admin` اجرا کنید:

```sh
npm run generate:api:check
npm run lint
npm run typecheck
npm run test:run
npm run test:architecture
npm run build:production
npm run audit:architecture
```

در دسترس بودن سرور: `npm run test:contract` فقط Swagger، health و GETهای بدون هویت را می‌خواند. مرورگر باید با fixture هر درخواست تغییردهنده و OTP را پاسخ دهد؛ از دادهٔ کسب‌وکار توسعه استفاده نکنید. تست‌های اصلی `original-*-ui.e2e.ts`، `role-status-select.e2e.ts` و `persian-permissions.e2e.ts` نمونهٔ رفتار واقعی هستند. تصاویر حالت عادی، فرم باز، خطا و موفقیت را در دسکتاپ/موبایل ذخیره کنید. پوشهٔ `e2e-tests` و `agent-logs` فعلاً gitignored هستند؛ داشتن فایل روی دیسک به معنی tracked بودن آن نیست.

آزمون store باید retry، empty، metadata، رقابت درخواست همان key، استقلال keyهای دیگر، GET جزئیات، لغو destroy و پاک‌سازی نشست را بسنجد. HTTP service با HttpTestingController و component با خروجی/نقش/label آزموده شود؛ تستی که فقط جزئیات implementation را تکرار کند کمکی نمی‌کند. lint و AST checker مرز لایه، sibling feature، حمل‌ونقل خصوصی، DTO تولیدی، any و چرخهٔ type/runtime را کنترل می‌کنند.

| انجام بدهید | انجام ندهید |
| --- | --- |
| افزودن جریان مستقل با lazy route | import پیاده‌سازی از یک feature دیگر |
| استخراج lookup مشترک به core دامنه | inject کردن CityStore پیکربندی در فرم پرسنل |
| حفظ key مستقل و لغو درخواست | به‌اشتراک‌گذاشتن state جدول با فرم lookup |
| تفاوت empty/loading/error/success | شرط truthy برای `false` یا نخوانده بودن داده |
| حفظ HTML/CSS اصلی و گرفتن تصویر واقعی | ساخت directory جایگزین برای ساده‌کردن اتصال |
