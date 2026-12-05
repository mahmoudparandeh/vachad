# مرجع مدل‌ها و حذف نرم

هر مدل `id:UUID`، `createdAt/updatedAt:Timestamptz(6)` و `deletedAt:Timestamptz(6)?` دارد. نام جدول‌ها و ستون‌ها با `@map/@@map` به snake_case تبدیل می‌شود. schema منبع دقیق نوع/قید است؛ کلاینت تولیدشده ویرایش نشود.

| مدل | فیلدهای ویژه و قید |
| --- | --- |
| `User` | firstName/lastName تا۱۲۰؛ nationalCode ده‌رقمی unique؛ phone تا۳۲ unique؛ password nullable تا۲۵۵؛ status ACTIVE پیش‌فرض یا INACTIVE؛ roleId الزامی؛ avatarFileId nullable unique |
| `Role` | name و slug هرکدام تا۸۰ و unique؛ description تا۲۵۵ |
| `Permission` | slug تا۱۲۰ unique؛ name تا۱۲۰؛ description تا۲۵۵ |
| `RolePermission` | roleId/permissionId و unique جفت؛ دارای UUID و timestamp مستقل |
| `Session` | userId، userAgent تا۵۱۲ nullable، ipAddress تا۴۵ nullable، revokedAt nullable |
| `RefreshToken` | userId، tokenHash unique، familyId، replacedByTokenId nullable، sessionId nullable، expiresAt، revokedAt و metadata nullable |
| `OtpVerification` | userId اجباری، phone، codeHash، purpose، attempts پیش‌فرض۰، expiresAt، verifiedAt/consumedAt nullable |
| `AuthChallenge` | userId، purpose، tokenHash unique، expiresAt، consumedAt nullable |
| `File` | originalName/filename تا۲۵۵، mimeType تا۱۵۰، extension تا۲۰، size BigInt، storagePath تا۱۰۲۴، visibility پیش‌فرض PRIVATE، ownerId nullable |
| `City` | جدول cities؛ name تا۱۲۰، parentId nullable از همین مدل، status بولی پیش‌فرض true |
| `Unit` | جدول units؛ همان فیلدها با درخت مستقل |
| `Position` | جدول positions؛ همان فیلدها با درخت مستقل |
| `Field` | جدول fields؛ همان فیلدها با درخت مستقل |
| `Company` | جدول companies؛ name تا۱۲۰ و غیر unique؛ type از CompanyType؛ parentId nullable خود-FK با RESTRICT؛ phone nullable تا۳۲؛ status بولی پیش‌فرض true؛ CHECK نوع یک بدون والد و سایر انواع با والد |
| `CompanyRepresentative` | جدول company_representatives؛ companyId/userId با RESTRICT و unique جفت؛ UUID و سه زمان مستقل؛ حذف نرم و بازیابی پیوند به‌جای ساخت زوج تکراری |

رابطهٔ User→Role هنگام حذف فیزیکی Restrict است. آواتار و مالک فایل nullable و SetNull هستند. نشست/توکن/OTP/challenge به کاربر و RolePermission به نقش/مجوز FK دارند. cascadeهای SQL فقط حذف فیزیکی را توصیف می‌کنند؛ حذف نرم به‌خودی‌خود cascade دیتابیس ندارد.

enumهای purpose: OTP برابر FIRST_PASSWORD_SETUP/LOGIN/FORGOT_PASSWORD و challenge برابر FIRST_PASSWORD_SETUP/FORGOT_PASSWORD. فایل PUBLIC/PRIVATE است؛ user email ندارد.

ایندکس deletedAt روی هر مدل، کلیدهای رابطه روی جدول‌های مربوط و ایندکس expiresAt/revokedAt برای مدل‌های فنی وجود دارند. RefreshToken روی familyId و sessionId، OTP روی phone+purpose، User روی status و File روی filename/visibility نیز ایندکس دارد. قیود unique عادی‌اند؛ حذف نرم مقدار را آزاد نمی‌کند.

## محدودهٔ افزونه

`prisma.client` روی هر ۱۵ مدل، top-level `findMany/findFirst/findFirstOrThrow/findUnique/findUniqueOrThrow/count/aggregate/groupBy/update/updateMany` را همیشه با `deletedAt:null` محدود می‌کند؛ حتی اگر caller خلاف آن را داده باشد. `delete/deleteMany` به update زمان حذف تبدیل می‌شوند.

`create/createMany` حذف نرم نمی‌خواهند؛ nested write و `upsert` روی کلاینت عادی عمداً رد می‌شوند. `client.$transaction` نیز رد می‌شود؛ بازنویسی delete در interactive transaction ممکن است از rollback خارج شود، پس تراکنش‌ها از `base.$transaction` با فیلتر و update نرم صریح استفاده می‌کنند.

افزونه **روابط nested، SQL خام، base یا کلاینت دیگر را خودکار فیلتر نمی‌کند**. رابطهٔ چندتایی باید هم خود join و هم مقصد را حذف‌نشده بگیرد:

```ts
rolePermissions: {
  where: activeRelationWhere({ permission: activeRelationWhere() }),
  select: { permission: true },
}
```

برای رابطهٔ تکی role/avatar، سرویس یا query وضعیت مقصد را بررسی و mapper مقدار حذف‌شده را پنهان می‌کند. فیلتر رابطه روی queryهای permission resolver نیز role، permission و join را فعال می‌خواهد.

`base` برای بررسی uniqueness با همهٔ رکوردها، restore هدف، دیدن refresh باطل‌شده برای تشخیص reuse و تراکنش‌های صریح استفاده می‌شود. هر base read/write باید دلیل داشته باشد. revoke در مدل فنی گاهی عمداً همهٔ ردیف‌های مرتبط را می‌بندد، حتی اگر قبلاً soft-deleted باشند؛ این کار حذف فیزیکی نیست.

حذف کاربر دسترسی‌های فنی را باطل می‌کند اما آواتار را پاک نمی‌کند. restore فقط کاربر را برمی‌گرداند. حذف نقش تخصیص‌ها را در همان تراکنش نرم می‌کند؛ نقش دارای کاربر حذف‌نشده حذف نمی‌شود. حذف فایل bytes را نگه می‌دارد و کنترلر ردیف حذف‌شده را نمی‌خواند. جبران آپلود تازه شکست‌خورده تنها مورد حذف فیزیکی داخلی فایل است و endpoint ندارد.

تست `soft-delete.e2e-spec.ts` نه مدل اولیه و `reference-data.e2e-spec.ts` چهار مدل جدید، count، update/delete، روابط و uniqueness محفوظ را در دیتابیس واقعی بررسی می‌کنند. مدل‌های مرجع خود-FK با RESTRICT، قید نام غیرخالی/والد غیرخود و unique index نام نرمال‌شده در ریشه و هر والد دارند. اطلاعات parent در پاسخ بارگذاری نمی‌شود. قواعد حذف فرزند، وضعیت، جنگل فیلترشده و قفل هم‌زمانی در [داده‌های پایه](18-reference-data.md) و تاریخچهٔ migration در [پایگاه داده](04-database.md) آمده است.

شرکت در پاسخ تمام scalarها و parent پایهٔ غیر بازگشتی دارد؛ parent حذف‌شده در mapper پنهان و pivot و User حذف‌شده در query صریحاً فیلتر می‌شوند. نماینده فقط id/firstName/lastName دارد. حذف شرکت دارای فرزند زنده ممنوع و حذف برگ با حذف نرم پیوندها یکپارچه است؛ کاربران و فایل‌ها حفظ می‌شوند. قفل منبع شرکت و تست‌های هم‌زمانی در [مدیریت شرکت‌ها](19-companies.md) شرح داده شده‌اند.
