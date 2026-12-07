# نقش‌ها و مجوزها

هر مدیر می‌تواند چند نقش داشته باشد ولی هر نشست دقیقاً یک نقش انتخاب‌شده دارد. مجوزها فقط از اتصال فعال همان نقش به `Permission` حذف‌نشده خوانده می‌شوند؛ نقش باید حذف‌نشده و دارای `status=true` باشد. نتیجه بین درخواست‌ها cache نمی‌شود. **مدیر کل bypass ندارد**: نامک `super-admin` به‌تنهایی مجوز نمی‌دهد؛ seed مجوزهای پیش‌فرض را به این نقش تخصیص می‌دهد. حذف تخصیص یا غیرفعال‌سازی نقش در درخواست بعدی اثر می‌کند.

نام‌های مفهومی SUPER_ADMIN/ADMIN/USER به نامک‌های پایدار `super-admin/admin/user` مربوط‌اند. این نقش‌ها قابل حذف یا تغییر نامک نیستند؛ نام نمایشی و توضیح قابل ویرایش‌اند.

| مجوز | super-admin | admin | user |
| --- | --- | --- | --- |
| `users.create` | ✓ | ✓ | — |
| `users.read` | ✓ | ✓ | — |
| `users.update` | ✓ | ✓ | — |
| `users.delete` | ✓ | ✓ | — |
| `users.restore` | ✓ | ✓ | — |
| `users.change-status` | ✓ | ✓ | — |
| `roles.create` | ✓ | — | — |
| `roles.read` | ✓ | ✓ | — |
| `roles.update` | ✓ | — | — |
| `roles.delete` | ✓ | — | — |
| `permissions.read` | ✓ | ✓ | — |
| `permissions.assign` | ✓ | — | — |
| `files.upload` | ✓ | ✓ | ✓ |
| `files.read` | ✓ | ✓ | — |
| `files.delete` | ✓ | ✓ | — |
| `cities.create` | ✓ | — | — |
| `cities.read` | ✓ | — | — |
| `cities.update` | ✓ | — | — |
| `cities.delete` | ✓ | — | — |
| `units.create` | ✓ | — | — |
| `units.read` | ✓ | — | — |
| `units.update` | ✓ | — | — |
| `units.delete` | ✓ | — | — |
| `positions.create` | ✓ | — | — |
| `positions.read` | ✓ | — | — |
| `positions.update` | ✓ | — | — |
| `positions.delete` | ✓ | — | — |
| `fields.create` | ✓ | — | — |
| `fields.read` | ✓ | — | — |
| `fields.update` | ✓ | — | — |
| `fields.delete` | ✓ | — | — |
| `companies.create` | ✓ | — | — |
| `companies.read` | ✓ | — | — |
| `companies.update` | ✓ | — | — |
| `companies.delete` | ✓ | — | — |

این ماتریس وضعیت پس از seed است؛ تغییرات مجاز دیتابیس همان لحظه سیاست را عوض می‌کنند. کاربر عادی بدون `files.read` فایل خودش را با کنترل مالکیت می‌خواند. دارندهٔ `files.delete` مجاز به حذف نرم فایل‌های هدف است و مجوز صرفاً مالکیت نیست.

مجموع مجوزها ۳۵ است؛ ۱۶ مجوز داده‌های پایه و چهار مجوز شرکت به admin/user افزوده نشده‌اند. مسیرهای فهرست، جزئیات و `/all` هر مجموعه همگی مجوز read همان مجموعه را می‌خواهند؛ `/companies/type-based` نیز `companies.read` می‌خواهد. نماینده بودن به‌تنهایی اختیار API نمی‌دهد. تغییر یک منبع مجوز منبع دیگر را ایجاد نمی‌کند؛ برای اعطای اختیار محدود از نقش سفارشی استفاده کنید. قراردادها در [داده‌های پایه](18-reference-data.md) و [شرکت‌ها](19-companies.md) هستند.

## API نقش

| مسیر | مجوز |
| --- | --- |
| `POST /roles` | `roles.create` |
| `GET /roles` و `GET /roles/:id` | `roles.read` |
| `PATCH /roles/:id` | `roles.update` |
| `DELETE /roles/:id` | `roles.delete` |
| `GET /roles/:id/permissions` | `roles.read` |
| `POST /roles/:id/permissions` | `permissions.assign` |
| `DELETE /roles/:id/permissions/:permissionId` | `permissions.assign` |
| `GET /permissions` | `permissions.read` |

همه زیر `/api/v1` و نیازمند access معتبرند. ایجاد نقش `{name,slug,description?,status?}` می‌گیرد؛ status فقط Boolean و پیش‌فرض true است. PATCH همان status اختیاری را برای فعال/غیرفعال‌سازی می‌پذیرد؛ null و رشتهٔ "false" معتبر نیستند. تمام پاسخ‌های ایجاد/فهرست/جزئیات/ویرایش نقش فیلد الزامی Boolean به نام status دارند. فهرست نقش‌ها `search/page/limit/sortBy/sortOrder/status` دارد؛ فیلتر query فقط `status=true` یا `status=false` و sort نقش `name/slug/createdAt/updatedAt` است.

نامک نقش حفظ شده است چون backend برای حفاظت نقش سیستمی، seed، زمینهٔ احراز هویت و آخرین مدیر کل از آن استفاده می‌کند؛ frontend نیز فرم نقش، import/export و تشخیص نقش نشست را بر همین قرارداد دارد. نامک مجوز نیز بدون تغییر است. غیرفعال‌سازی نقش super-admin وقتی مدیر فعال دارای آن وجود دارد با `403 LAST_ACTIVE_SUPER_ADMIN` رد می‌شود، زیرا غیرفعال‌کردن همان نقش همهٔ مدیران کل را از دسترس خارج می‌کند. seed نقش جدید را فعال می‌سازد ولی status نقش موجود را بازنویسی یا نقش غیرفعال را ضمنی فعال نمی‌کند.

همان مسیر `GET /api/v1/permissions` **همهٔ مجوزهای حذف‌نشده** را بدون صفحه‌بندی، به ترتیب صعودی و قطعی `slug` برمی‌گرداند؛ مجوز مسیر همچنان `permissions.read` است و فهرست فقط به مجوزهای نقش فراخواننده محدود نمی‌شود. تنها query اختیاری `search` است: متن trimشدهٔ ۱ تا ۱۲۰ نویسه، جستجوی بدون حساسیت به حروف در `name` یا `slug`. `page` و `limit` پذیرفته نمی‌شوند و `400 VALIDATION_ERROR` می‌دهند. پاسخ استاندارد `{success:true,message:"...",data:[...]}` است؛ `data.items`، `meta` یا اطلاعات صفحه وجود ندارد؛ نتیجهٔ خالی `data:[]` است. هر عضو همان `id,name,slug,description,createdAt,updatedAt` قبلی را دارد. هویت نامعتبر `401` و نداشتن مجوز زنده `403` است؛ مجوزهای حذف‌شده در فهرست نمی‌آیند.

تخصیص با `{permissionIds:[UUID,...]}` **کل مجموعه** را جایگزین می‌کند، نه اینکه فقط به قبلی اضافه کند. آرایه باید غیرخالی، بدون تکرار و دارای شناسه‌های فعال باشد. موارد خارج از فهرست حذف نرم و موارد قبلیِ حذف‌شده دوباره فعال می‌شوند. برای حذف آخرین مجوز از مسیر DELETE تک‌مجوز استفاده کنید. مجوز ناموجود/حذف‌شده `404` می‌دهد.

نقش دارای حتی یک کاربر حذف‌نشده (فعال یا غیرفعال) با `409` قابل حذف نیست. حذف نقش و تخصیص‌هایش در یک تراکنش نرم انجام می‌شود. کاربران حذف‌شده می‌توانند همچنان به نقش حذف‌شده اشاره کنند؛ بازیابی آن‌ها تا داشتن نقش معتبر رد می‌شود.

`permissions.assign` اختیار مدیریت سیاست دسترسی است. مدیری که آن را ندارد، در مدیریت کاربر نمی‌تواند از مجموعهٔ مجوزهای خودش فراتر برود. ایجاد نقش به‌تنهایی مجوزی به نقش نمی‌دهد.

seed نقش‌ها و مجوزهای سیستمی را به همین ماتریس برمی‌گرداند؛ بنابراین اجرای seed می‌تواند تخصیص سیستمی حذف‌شده را دوباره فعال کند. حساب مدیر موجود هرگز به‌طور ضمنی ارتقا یا restore نمی‌شود. جزئیات در [پایگاه داده](04-database.md).
> Personnel adds `personnel.create/read/update/delete`; only the existing super-admin default gains them. See [Personnel Management](21-personnel.md).
> `personnel-companions.create/read/update/delete` default only to super-admin: [Companions](22-personnel-companions.md).
> مجوزهای `persons.read/create/update` فقط به super-admin پیش‌فرض اضافه می‌شوند. ایجاد قدیمی کاربر نیز اکنون به `persons.read` و برای شخص جدید `persons.create` نیاز دارد؛ ویرایش هویت مشترک در هر قرارداد به `persons.update` نیاز دارد. ویرایش صرفاً کسب‌وکار مستقل است: [قرارداد و جدول مجوزهای یکپارچه](23-unified-person-apis.md).

> هر مدیر می‌تواند چند تخصیص `UserRole` داشته باشد ولی هر نشست فقط یک نقش فعال دارد. هیچ اجتماع مجوزی از نقش‌های دیگر انجام نمی‌شود؛ واگذاری نقش نیز از همین زمینه پیروی می‌کند: [انتخاب اجباری و تغییر نقش](24-multi-role-authentication.md).
