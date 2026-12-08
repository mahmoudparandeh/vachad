# راهنمای عملی API فرانت‌اند

## منبع حقیقت و تولید

مرجع تمام URLها، body، query، پارامتر مسیر، پاسخ و مقدارهای enum، فایل `code/api/openapi.json` است. این سند بک‌اند را تغییر نمی‌دهد. از پوشهٔ `code/admin` اجرا کنید:

```sh
npm run generate:api
npm run generate:api:check
npm run test:contract
```

تولیدکنندهٔ `scripts/generate-api.mjs` دو فایل `src/app/core/api/generated-contracts.ts` و `api-client.ts` را با hash منبع تولید می‌کند. کنترل `--check` فقط تطابق را می‌سنجد؛ فایل‌ها را بازنویسی نمی‌کند. قرارداد فعلی ۱۱۳ عملیات و ۱۱۰ schema دارد. هنگام تغییر مجاز OpenAPI، تولید را دوباره اجرا و هر دو خروجی را بررسی کنید. این خروجی‌ها را **هرگز دستی ویرایش نکنید** و DTO موازی در ویژگی نسازید.

`ApiOperations['GET /users']['query']` نوع query همان عملیات است؛ `UserResponseDto` و `UpdateUnifiedUserDto` نیز از خروجی تولید وارد می‌شوند. `ApiClient.request` نوع body، پارامتر اجباری مسیر و query اجباری را به کلید عملیات پیوند می‌دهد و نوع پاسخ را استنتاج می‌کند. endpoint ناشناخته، فیلد نادرست و enum نامعتبر را با cast پنهان نکنید.

## محل سرویس و نمونهٔ واقعی

هر دامنه فقط یک پیاده‌سازی API در core دارد:

| مسئولیت | فایل |
| --- | --- |
| ورود، OTP، انتخاب/تعویض نقش، me و refresh | `core/auth/auth.service.ts` |
| نقش و کاتالوگ/جایگزینی مجوزها | `core/access-control/access-control.service.ts` |
| شرکت | `core/companies/companies-api.service.ts` |
| شهر، واحد، سمت، رشته | `core/references/reference.service.ts` |
| هویت مشترک و استعلام | `core/people/person.service.ts` |
| کاربر، پرسنل، همراه | سه سرویس `*-api.service.ts` در `core/people/` |
| فایل، پیشرفت و دریافت دودویی | `core/files/files-api.service.ts` |

نمونهٔ جاری از سرویس کاربران:

```ts
import type { ApiOperations, UpdateUnifiedUserDto } from '../api/generated-contracts';
export type UsersQuery = ApiOperations['GET /users']['query'];

// داخل UsersApiService؛ api همان ApiClient تزریق‌شده است.
list(query: UsersQuery = {}) {
  return this.api.request('GET /users', { query }).pipe(map(response => response.data));
}
update(id: string, body: UpdateUnifiedUserDto) {
  return this.api.request('PATCH /users/{id}', { params: { id }, body })
    .pipe(map(response => response.data));
}
```

سرویس API بدون modal، toast، route، فرم یا store است. unwrap کردن `data` و رفتار مشترک دامنه مانند پیمایش تمام صفحات نقش در همین سرویس انجام می‌شود. سرویس ویژگی مانند `feature/user/service/personnel.ts` فقط نگاشت فرم/نمای اصلی به قرارداد تولیدی و محاسبهٔ PATCH را انجام می‌دهد؛ URL، HttpClient و پیاده‌سازی endpoint ندارد. وضعیت پرسنل و سازمان مستقیماً از unionهای generated گرفته و بدون تبدیل عددی به فرم، query، جدول و صفحه‌گسترده منتقل می‌شوند. انتقال این نگاشت اختصاصی به یک پوشهٔ عمومی، مسئولیت‌ها را مخلوط می‌کند.

## جریان داده و خطا

```text
OpenAPI → generator → ApiClient → HttpTransport → interceptor
                       ↑
               core domain service
                       ↑
          feature view adapter → feature store → component
```

فقط `HttpTransport` به HttpClient دسترسی دارد. ساخت query، حفظ `false` و `0`، آرایه‌ها و encode پارامتر مسیر در آن انجام می‌شود. مدل store و component اجازهٔ واردکردن انتقال HTTP یا ApiClient را ندارند. component برای نوشتن از سرویس تایپ‌شدهٔ ویژگی استفاده می‌کند؛ نمایش busy، تأیید، خطا، موفقیت و refresh در مالک همان تعامل می‌ماند. اشتراک دستی باید `takeUntilDestroyed` داشته باشد و درخواست وابسته به نشست با `requestsCancelled$` لغو شود.

`globalInterceptor` مبدأ API را کنترل، Bearer مدیریت را فقط به درخواست مجاز اضافه و خطا را با `mapApiError` به `ApiError` امن تبدیل می‌کند. متن خام سرور، stack، فرم، فایل، شمارهٔ هویتی و توکن را نمایش یا log نکنید. خطای سرویس نباید به پاسخ موفق خالی تبدیل شود. store خطای امن را در snapshot می‌گذارد و retry بعدی آن را پاک می‌کند؛ خطای غیرمنتظرهٔ تعامل به ErrorHandler برنامه می‌رسد.

## JSON، multipart و binary

بدنهٔ فایل و enum دیدپذیری از schema multipart تولید می‌شوند؛ سرویس فایل `Blob/File` و `PUBLIC | PRIVATE` می‌گیرد و انتقال مرکزی FormData را می‌سازد. bodyهای جایگزین multipart کاربران نیز در `ApiOperations[...]['multipart']` تولید می‌شوند و با `encoding: 'multipart'` مشخص می‌شوند. فرم‌های جاری کاربران از JSON تو‌در‌تو و `avatarFileId` استفاده می‌کنند. برای فایل، endpointهای قدیمی chunk/upload/download وجود ندارند؛ آن‌ها را احیا نکنید. `GET /files/public/{filename}` و `GET /files/private/{id}` خروجی Blob دارند. تنها cast انتقال binary، تطبیق نوع runtime با نوع تولیدی است؛ به سرویس/ویژگی سرایت نمی‌کند.

## قراردادهای مهمی که نباید شکسته شوند

- شناسهٔ API، UUID رشته‌ای است. مدل‌های قدیمی نمایش گاهی `string | number` دارند تا ورودی کنترل اصلی حفظ شود؛ adapter پیش از درخواست ورودی عددی را رد می‌کند. هیچ شناسه‌ای را Number نکنید.
- پاسخ list از `items/meta` به شکل جدول اصلی نگاشت می‌شود؛ meta نمایشی DTO بک‌اند نیست. `/all` بدون `page/limit` خوانده می‌شود. نقش endpoint `/all` ندارد؛ سرویس با صفحه‌بندی واقعی تمام نقش‌ها را می‌خواند.
- `status:false` نقش/مرجع/شرکت باید ارسال شود. حذف `false` با شرط truthy مجاز نیست. نامک نقش در ویرایش نام حفظ می‌شود.
- وضعیت بررسی Personnel و وضعیت سازمانی فقط مقدارهای تولیدشدهٔ `UNDER_REVIEW | APPROVED | REJECTED` هستند. مقدارهای قدیمی عددی یا Active/Inactive نباید تبدیل یا به endpoint فرستاده شوند؛ برچسب فارسی صفحه‌گسترده نیز به همین سه مقدار نگاشت می‌شود.
- PATCH فقط تغییرها را می‌فرستد؛ فیلد حذف‌شده حفظ و `null` پاک‌سازی عمدی است. مجوزهای نقش فقط با عملیات اختصاصی و آرایهٔ UUIDهای انتخاب‌شده جایگزین می‌شوند.
- هویت کاربر/پرسنل/همراه در `person` و اطلاعات دامنه در `user/personnel/companion` است. parent همراه، UUID پروفایل پرسنل است. مشاهده/ویرایش از GET مستقل شناسه استفاده می‌کند.
- نشست معتبر با کلید `vachad.admin.session.v1` مطابق درخواست کاربر حفظ شده است. bootstrap/guard، me، refresh محدود، قفل تب‌ها و selectionToken فقط در حافظه در SessionService هستند؛ در سرویس دامنه دوباره پیاده‌سازی نشوند.

## کمبود واقعی قرارداد

قرارداد جاری endpoint واردکردن دسته‌ای Excel، chunk upload، فهرست نقش تفکیک‌شدهٔ site/admin، فیلد whitelist و تعداد همراهان در پاسخ Personnel ندارد. واردکردن Excel فعلاً فقط preview/تأیید محلی است؛ فیلدهای قدیمی بدون قرارداد به payload اضافه نمی‌شوند. `UserResponseDto.deletedAt` در OpenAPI فاقد نوع دقیق و به‌صورت `unknown | null` تولید شده است؛ فرانت‌اند نوع حدسی جایگزین نمی‌کند. پاسخ Companion فیلد status ندارد؛ صفحهٔ اصلی فیلد موجود را فقط نمایشی و غیرفعال نگه می‌دارد و status فرضی ارسال نمی‌کند. قیدهای معنایی OpenAPI مانند `oneOf` همراه با `required/not`، طول/الگو و UUID در زمان اجرا همچنان مسئولیت validator فرم و بک‌اند است؛ تایپ TypeScript معادل اعتبارسنجی runtime نیست.

اگر endpoint یا schema لازم در منبع نیست، **نوع، URL یا پاسخ فرضی نسازید**؛ کمبود را با نام عملیات و فیلد به مسئول بک‌اند گزارش کنید. این محدودیت مجوز تغییر بک‌اند در این بازآرایی نیست.

## درست و نادرست

| درست | نادرست |
| --- | --- |
| واردکردن DTO از generated-contracts | تعریف دوبارهٔ `UserResponseDto` در ویژگی |
| `core/people/UsersApiService` | کپی سرویس کاربران در پیکربندی |
| view model برای نام/وضعیت نمایش قدیمی | معرفی view model به‌عنوان پاسخ بک‌اند |
| `params: { id }` و query تولیدشده | الحاق رشتهٔ URL یا HttpParams در store |
| پیام امن، لغو نشست و retry | catch خالی یا تبدیل ۴۰۳ به فهرست موفق |
| mock شبکه در مرورگر | نوشتن دادهٔ واقعی یا ارسال SMS برای smoke test |
