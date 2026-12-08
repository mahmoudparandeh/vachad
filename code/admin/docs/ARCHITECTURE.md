# معماری پنل مدیریت

## طرح مهاجرت پیش از تغییر ساختار

این سند پیش از ویرایش گسترده نوشته شده است. دامنهٔ مهاجرت تمام فرانت‌اند شامل احراز هویت، پیکربندی، کاربران، پرسنل، همراهان، داشبورد، الگوهای مشترک، پوسته، مدل‌ها و وضعیت است. ظاهر و رفتار صفحات اصلی قرارداد ثابت این کار است.

ممیزی با `node scripts/audit-architecture.mjs --write` همهٔ فایل‌های تولیدی TypeScript، واردکردن‌های ایستا و پویا، تعریف‌ها، دسترسی از `main.ts` و چرخه‌ها را در `architecture-inventory.json` ثبت می‌کند. این خروجی فهرست واقعی فایل‌ها است؛ کد غیرقابل دسترسی پیش از حذف باید از نظر مسیرها، قالب‌ها، آزمون‌ها و کاربرد عمومی بررسی شود.

مشکلات مشاهده‌شده: وابستگی `core/service/general.ts` و `core/store/config.store.ts` به مدل/سرویس ویژگی نقش؛ واردکردن مدل‌های پیکربندی در ویژگی کاربران؛ قرار گرفتن مدل درخت رابط در core؛ چند صفحهٔ جایگزین غیرفعال کنار صفحات اصلی؛ تکرار چرخهٔ بارگذاری در ۹ فروشگاه؛ تبدیل HTTP در فروشگاه‌ها؛ مدل دستی فایل و مسیرهای قدیمی بارگذاری که در OpenAPI وجود ندارند؛ نوع `any` در فیلتر و Excel؛ مستندات قدیمی که نبود کلاینت تولیدی را گزارش می‌کنند.

## مقصد و مالکیت

```text
src/app/
  app.*                    # پوسته و اتصال مسیرها
  core/
    core.ts                # ترکیب فراهم‌کننده‌های سراسری
    api/                   # انتقال HTTP، تولید قرارداد/کلاینت، خطای مشترک
    auth/                  # سرویس API و قرارداد نشست
    access-control/        # سرویس مرکزی نقش و دسترسی
    companies/             # سرویس مرکزی شرکت
    people/                # سرویس‌های شخص، کاربر، پرسنل و همراه
    references/            # سرویس مرکزی داده‌های مرجع
    files/                 # سرویس مرکزی فایل و وضعیت انتقال
    state/                 # چرخهٔ مشترک وضعیت و صفحه‌بندی نمایشی
    service/, util/        # زیرساخت عمومی باقی‌مانده
  layout/                  # قاب واکنش‌گرا، بدون وابستگی ویژگی
  feature/{auth,configuration,user,dashboard}/
    component/, page/       # همان رابط اصلی
    model/                 # فقط مدل فرم/نمایش، مشتق از قرارداد تولیدی
    service/               # نگاشت فرم/نمایش، بدون HTTP
    store/                 # وضعیت ویژگی، بدون ساخت URL یا HttpParams
  pattern/                 # فیلتر، تأیید، Excel، شخص و بارگذاری دارای سرویس
  ui/                      # کنترل نمایشی عمومی، بدون سرویس برنامه
```

جهت وابستگی: `app → core/layout/feature routes`؛ `layout → core/ui/pattern`؛ `feature → همان feature/core/ui/pattern`؛ `pattern → core/ui/pattern`؛ `core → core/environment`؛ `ui → ui/environment`. واردکردن پیاده‌سازی ویژگی همسایه ممنوع است. دادهٔ قابل استفاده در چند ویژگی به دامنهٔ مناسب core منتقل می‌شود؛ مدل نمایشی اختصاصی در همان ویژگی می‌ماند.

## ترتیب اجرا و معیار پایان

۱. ثبت ممیزی کل کد و این طرح؛ ۲. تثبیت تولید کلاینت و خدمات دامنه و مرزها؛ ۳. مهاجرت تمام مدل‌ها/فروشگاه‌ها/ویژگی‌ها؛ ۴. حذف جایگزین‌های غیرقابل دسترسی و کد منسوخِ اثبات‌شده؛ ۵. lint، بررسی چرخه، نوع، همهٔ آزمون‌ها، قرارداد و ساخت تولید؛ ۶. مستندات فارسی عملی و بررسی مرورگر با دادهٔ ساختگی در دسکتاپ و موبایل.

تولید API از `../api/openapi.json` انجام می‌شود. تغییر قرارداد بک‌اند، دادهٔ واقعی، مجوزهای نامکی نشست، طراحی صفحات، یا ساخت وابستگی تازه برای نیازهای کسب‌وکار مجاز نیست. برای lint فقط ابزار توسعهٔ لازم افزوده می‌شود؛ مدیر بستهٔ موجود پروژه (`npm` و `package-lock.json`) حفظ می‌شود.

نشست اعتبارسنجی‌شدهٔ `vachad.admin.session.v1`، بررسی `/auth/me`، تمدید توکن، تعویض نقش، پاک‌سازی میان‌زبانه‌ای، جایگزینی کامل مجوزهای نقش، مقدار بولی `false` نقش، انتخاب نقش با `nz-select`، هویت تو‌در‌تو و lookup فقط‌خواندنی، cropper و Excel باید در آزمون‌های رفتاری حفظ شوند.

## نتیجهٔ مرور همهٔ ویژگی‌ها و جدول مهاجرت

این جدول فقط نتیجهٔ grep نیست: هر ردیف به مسیر route، میزبان اصلی، سرویس، store و رفتار قابل آزمون متصل است. فایل JSON همراه با TypeScript AST همهٔ فایل‌ها/تعریف‌ها/importها را ثبت و بخش‌های `features/services/stores/retainedUnreachable` را جدا تولید می‌کند. baseline ثبت‌شده پیش از مهاجرت ۲۶۷ فایل، ۷۸ any و دو چرخه بود؛ وضعیت فعلی ۲۳۵ فایل، ۲۲۳ reachable، صفر any و صفر چرخه است. عدد فایل تولید، spec و e2e را شامل نمی‌شود؛ قرارداد و کلاینت تولیدی در شمار فایل‌های تولید قرار دارند.

| دامنه و رابط اصلی | ایراد پیشین | مسیر نهایی و تصمیم | پوشش رفتاری |
| --- | --- | --- | --- |
| auth: login/select-role/first-login/reset-password | re-export و مدل تکراری ویژگی، خطر وابستگی core به feature | API در `core/auth`، aliasهای بلااستفاده حذف؛ صفحات اصلی و SessionService حفظ | ورود رمز/OTP، انتخاب صریح حتی یک نقش، اثبات محدود، reset و refresh/session tests |
| City | سرویس HTTP مجزا از مرجع مشترک و چرخهٔ store تکراری | CityService فقط adapter مرجع؛ CityStore از viewStore؛ CityContainer/List/Form/Drawer اصلی | list/all، parent، GET مستقل، PATCH، create، filter و Excel |
| Unit | چرخه و مدل دستی تکراری | UnitService → OriginalReferenceAdapter → core/references؛ UnitStore مشترک lifecycle | desktop/mobile list/detail/edit/create |
| Post/Position | همان چهارگان مرجع | نام نمایشی Post حفظ؛ عملیات واقعی positions از ReferenceService تولیدی | UUID و همان UI اصلی در دو viewport |
| Field | همان تکرار و import ناخواسته در فرم پرسنل | FieldService نمایشی؛ FieldOptionsStore مشترک core برای فرم مصرف‌کننده | list/all/detail و فرم پرسنل |
| Role/Permission | مدل درخت در core، گزینه و وضعیت ناهماهنگ، alias DTO | API یکتای AccessControlService؛ درخت/label در feature؛ RoleStore مشترک lifecycle؛ pagination all در سرویس مرکزی | false create/PATCH، حفظ slug، جایگزینی فقط IDs انتخابی، همهٔ ۴۶ نام فارسی |
| Company | چرخهٔ model/const و user model، صفحهٔ directory موازی، اشتراک مستقیم فرم feature همسایه | سرویس API در core/companies؛ CompanyService فقط گروه/فرم؛ CompanyStore با چهار گروه و catalog مستقل؛ UserForm در pattern | برد/کارت/منو/کشو اصلی، نماینده UUID و حذف صریح، parent، create/delete |
| Admin users | صفحهٔ جایگزین و store موازی؛ مسیر API/DTO پراکنده | UsersApiService مرکزی و UserService adapter؛ UserStore lifecycle مشترک؛ AdminContainer اصلی | nested Person، GET مستقل، خطای ۴۰۹ و retry، create با هویت موجود، crop/avatarFileId |
| Personnel | store تکراری و import پنج store پیکربندی | PersonnelApiService و PersonnelService؛ PersonnelStore؛ چهار lookup مرجع و company lookup در core با scope فرم | استقلال status/organizationalStatus، readonly lookup، UUID، create/edit/detail |
| Companions | directory و parent store موازی، والد/نوع‌های قدیمی | CompanionsApiService + RelatedPersonnelService؛ RelatedPersonnelStore؛ جدول تودرتوی اصلی حفظ | parentId پرسنل، all بدون page، GET مستقل، create/edit/detail و بسط ردیف |
| Dashboard | احتمال ساخت abstraction/API بی‌نیاز | route و صفحهٔ دو فایلی موجود؛ بدون API/store ساختگی | نمایش پس از انتخاب نقش |
| Layout/access/session | nav در core، import غلط، زیرساخت قابل تکرار | nav در layout؛ نشست/guard/interceptor یکتا؛ footer بی‌مصرف حذف | desktop/mobile منو، role switch، bootstrap me و cross-tab locks |
| File/date/person/Excel/filter/confirm | مرز ui/core غلط، endpoint قدیمی upload، any و helper عمومی وابسته به pattern | patternهای موجود منتقل؛ POST فایل و binary تولیدی؛ helper فیلتر محلی؛ Excel unknown/generic؛ confirm اصلی حفظ | crop cancel/confirm، multipart، preview/export بدون write، DatePicker و PersonEditor unit |

فایل‌های production هر ویژگی در JSON فهرست شده‌اند: auth هفت فایل، configuration هشتادوهفت، user چهل‌وچهار و dashboard دو فایل. routes اصلی همان چهار lazy feature هستند؛ تب‌های درون configuration/user به route مستقل تازه تبدیل نشده‌اند چون این کار رفتار و ظاهر اصلی را عوض می‌کرد.

## سرویس‌ها و مدل‌های یکتا

۹ سرویس مرکزی API: AuthService، AccessControlService، ReferenceService، CompaniesApiService، PersonService، UsersApiService، PersonnelApiService، CompanionsApiService و FilesApiService. تمام درخواست‌های آن‌ها از ApiClient تولیدی عبور می‌کند. HttpTransport فقط serialization مشترک و event/binary را دارد؛ ویژگی به آن وابسته نیست. مولد، multipart fields/enum و نسخهٔ multipart جایگزین عملیات کاربران را نیز تولید می‌کند؛ FormData آزاد منبع نوع قرارداد نیست.

هشت فایل service در configuration شامل شش adapter موجود، OriginalReferenceAdapter و helper چرخهٔ کشو هستند. پنج فایل user شامل سه adapter دامنه، نگاشت هویت و bridge فرم به PersonEditor هستند. این‌ها کپی سرویس backend نیستند: هر کدام فقط view model/فرم اصلی، PATCH تغییرها و lifecycle رابط را نگاشت می‌کنند. core/service فقط DeviceService، SessionService و persistence را نگه می‌دارد. Pattern services شامل confirm/presenter، Excel و filter است و شبکهٔ مستقل ندارند. تمام این فایل‌ها و وابستگی واقعی‌شان در بخش services فهرست موجود است.

DTOهای backend فقط generated هستند. مدل‌های با پسوند View/FormValue/ActionEvent و spreadsheet قرارداد رابط‌اند و برای حفظ فرم/جدول اصلی توجیه دارند: name به‌جای firstName، گروه‌بندی برد، parent گسترش‌یافته و draft نماینده. وضعیت‌های Personnel/Organization مستقیماً از `ApiOperations` مشتق می‌شوند و رشته‌های `UNDER_REVIEW | APPROVED | REJECTED` را در form/filter/table/spreadsheet حفظ می‌کنند؛ تبدیل به عدد یا Active/Inactive ممنوع است. وضعیت‌های legacy فقط در view adapter مرجع/شرکت باقی مانده‌اند. BaseDto عددی قدیمی حذف شد؛ فیلدهای قابل استفاده از نوع تولیدی مشتق‌اند. uuid پیش از شبکه ورودی عددی را رد می‌کند. مدل transport خطا `ApiError` و state نمایشی `ResourceState/PaginationMeta` DTO سرور نیستند.

## فهرست کامل store و مالکیت وضعیت

۱۴ فایل store/factory، ۱۶ constructor concrete و یک factory مشترک وجود دارد:

| store | مالکیت و داده | سرویس | چرخه/استثنای موجه |
| --- | --- | --- | --- |
| CityStore | configuration، فهرست/جزئیات/والد | CityService | viewStore keyed، all بدون صفحه |
| UnitStore | configuration، واحد | UnitService | همان |
| PostStore | configuration، سمت | PostService | همان |
| FieldStore | configuration، رشته | FieldService | همان |
| RoleStore | configuration، نقش | RoleService | viewStore؛ all از pagination مرکزی |
| CompanyStore | configuration، برد چهار گروه + catalog والد | CompanyService | viewStore با L گروهی؛ catalog هنگام فیلتر حفظ می‌شود |
| UserStore | user، کاربران اصلی | UserService | viewStore keyed، meta و detail مستقل |
| PersonnelStore | user، پرسنل | PersonnelService | همان |
| RelatedPersonnelStore | user، همراهان به تفکیک UUID والد | RelatedPersonnelService | all بدون page/limit، بسط ردیف براساس وجود snapshot |
| CityOptionsStore | core/references، scope هر فرم | ReferenceService | DTO تولیدی، all و GET UUID خارج گزینه‌ها |
| UnitOptionsStore | همان، واحد | ReferenceService | همان |
| PositionOptionsStore | همان، سمت | ReferenceService | همان |
| FieldOptionsStore | همان، رشته | ReferenceService | همان |
| CompanyOptionsStore | core/companies، scope فرم | CompaniesApiService | گروه‌بندی واقعی type-based و detail تولیدی |
| RoleOptionsStore | user، scope AdminForm | AccessControlService | withEntities؛ صفحهٔ ۱ replace، بعدی append؛ permission guard؛ بدون HTTP |
| ConfigStore | root، viewport و catalog نقش | DeviceService + AccessControlService | toSignal برای device؛ loading/error/finalize برای roles؛ category قدیمی بدون API خالی می‌ماند |

viewStore وضعیت data/loading/error/params/meta، لغو request همان key، استقلال keyهای دیگر، clear/destroy/session reset، catalog و retry را یک‌جا پیاده می‌کند. fallback خالی reference ثابت دارد. successful empty با وجود snapshot از «خوانده‌نشده» جداست. snapshot آرایه/گروه به‌عمد view state مرتب‌شدهٔ جدول است؛ normalized cache backend دوم ساخته نشده است. RoleOptions برای merge صفحه‌ها withEntities دارد. mutation busy و موفقیت transient در مالک drawer/list باقی مانده، نه store HTTP جدید. lookupهای فرم در providers همان فرم‌اند و state جدول پیکربندی را دست نمی‌زنند.

SessionService، PersonEditor و FilterService کلاس store نیستند ولی وضعیت دارند و در مرور شامل‌اند: نشست مالک یکتای authority، PersonEditor مالک lookup محدود به فرم و FilterService مالک وضعیت نمایش فیلتر است. هیچ کدام payload backend موازی تعریف نمی‌کند. جزئیات مستقیم GET برای بازکردن drawer و کاتالوگ دسترسی/نماینده، exception مستندِ lifecycle محلی موجودند؛ درخواست از سرویس مرکزی عبور می‌کند، با destroy/session لغو و خطای امن نمایش داده می‌شود. آن‌ها را برای یکدست‌کردن نام‌ها به بازطراحی UI تبدیل نکرده‌ایم.

## حذف‌ها و فایل‌های عمداً نگه‌داشته‌شده

فهرست حذف‌های بررسی‌شده در `architecture-removed.json` است: شش صفحهٔ جایگزین company/reference/role/users/personnel/companions و private store/helperهای اختصاصی آن‌ها؛ auth re-export، demo/counter؛ DTO فایل دستی/endpointهای upload قدیمی؛ QueryBuilder بی‌مصرف؛ bottom-sheet/confirm/breadcrumb/file-upload/modal-header قدیمی و footer placeholder بدون route؛ helper/exportهای بی‌مصرف و enum عددی Personnel که با union تولیدشده جایگزین شد. یک‌بارنویس‌های migrate بعد از اجرا حذف شده‌اند تا دوباره‌اجراشدنشان کد جاری را خراب نکند؛ generator و checkerها باقی‌اند.

۱۲ فایل خارج از reachability حذف کور نشده‌اند: شش فایل رابط **اصلی** site-user با درخواست صریح حفظ؛ یک directive مجوز با تست رفتاری؛ چهار کنترل/مدل عمومی فیلتر با تست و مصرف بالقوه؛ و environment.develop با CLI file replacement. UI سایت فعلاً notice نبود API مدیریت مستقل را نشان می‌دهد؛ صفحهٔ جعلی برای آن فعال نشده است. این exceptionها تک‌تک در `retainedUnreachable` ثبت‌اند و سرویس/DTO رقیب نیستند.

## قواعد خودکار و خودبازبینی

`eslint.config.mjs` قواعد unused import/variable، منع any و eslint-plugin-boundaries را فعال می‌کند؛ ruleهای تست فقط برای ساخت subject mock استثنا دارند. checker دوم با AST از alias و resolution واقعی استفاده می‌کند: HttpClient فقط در transport؛ transport فقط در کلاینت تولیدی؛ ApiClient فقط در سرویس‌های مرکزی؛ HTTP/serializer در store/component ممنوع؛ DTO backend دستی و fetch/XMLHttpRequest ممنوع؛ core/ui/sibling dependency و همهٔ چرخه‌های type/runtime بررسی می‌شوند. شش تست منفی checker، اجازهٔ derived view و سرویس درست را نیز می‌سنجند. چهار descriptor فایل قدیمی ESLint فعلاً از syntax سازگار mode:file استفاده می‌کنند؛ warning deprecation ابزار، خطای rule نیست.

آزمون‌های lifecycle، race/cancellation/session/metadata/catalog/destroy و fallback ثابت؛ lookup هر چهار مرجع و شرکت/UUID نامعتبر؛ ConfigStore و RoleOptions pagination/permission/retry و خطای synchronous؛ API multipart/binary و type-negative signatures؛ Personnel generated status و search هنگام loading؛ و حذف‌های user/configuration/company با خطای async/synchronous/cancellation پوشش دارند. نمونه‌های واقعی HTTP، هویت، role status و Persian permissions باقی‌اند. HTML/CSS و رفتار بصری اصلی حفظ شده‌اند؛ کد وضعیت فقط از مرجع API مستقیم استفاده می‌کند.

## مستندات توسعه و محدودیت‌ها

[API-GUIDELINES.md](./API-GUIDELINES.md) دستور generator، محل سرویس، مثال مصرف، خطا، multipart/binary، قرارداد نشست و کمبود دقیق API را دارد. [FEATURE-DEVELOPMENT.md](./FEATURE-DEVELOPMENT.md) مراحل ایجاد feature، مالکیت، naming، store/query/lifecycle، component و موارد درست/نادرست را با City/Personnel واقعی توضیح می‌دهد. docs شماره‌دار و READMEها از ادعاهای قدیمی «بدون generated client/lint» پاک و به این مرجع متصل شدند. بخش‌های تاریخی اتصال قدیمی صریحاً archive هستند.

بدهی واقعیِ خارج از این قرارداد: هشدار bundle حدود ۱٫۹۹MB در برابر warning ۱٫۵MB؛ jalali-moment CommonJS؛ مدل نمایش قدیمی و notice قابلیت‌های فاقد API؛ چند icon-only کنترل اصلی در mobile هنوز نام دسترس‌پذیر کامل ندارند. این بازآرایی بودجه، library UI یا layout را برای پوشاندن debt تغییر نداد. TypeScript نوع UUID/constraint runtime را اثبات نمی‌کند؛ backend و validator همچنان مرجع‌اند. backend فعلی برخی endpointهای Excel/chunk/whitelist/site-category را ندارد و deletedAt کاربر schema دقیق ندارد؛ هیچ endpoint/type جایگزین اختراع نشده است.
