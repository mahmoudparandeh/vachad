# کاربران

هر کاربر `firstName`، `lastName`، `nationalCode` یکتا، `phone` یکتا، نقش الزامی، رمز nullable و آواتار اختیاری دارد. `status` فقط `ACTIVE/INACTIVE` و پیش‌فرض `ACTIVE` است. فیلد ایمیل وجود ندارد. کد ملی با checksum و تلفن همراه ایرانی اعتبارسنجی می‌شوند؛ ارقام فارسی/عربی و پیشوندهای `+98/0098/98` نرمال می‌شوند.

| مسیر زیر `/api/v1` | مجوز | نتیجه |
| --- | --- | --- |
| `POST /users` | `users.create` | ۲۰۱؛ ساخت کاربر با رمز `null` |
| `GET /users` | `users.read` | فهرست امن و صفحه‌بندی |
| `GET /users/:id` | `users.read` | جزئیات؛ حذف‌شده `404` |
| `PATCH /users/:id` | `users.update` | ویرایش allowlist و آواتار |
| `PATCH /users/:id/status` | `users.change-status` | تغییر وضعیت و ابطال دسترسی |
| `DELETE /users/:id` | `users.delete` | حذف نرم |
| `POST /users/:id/restore` | `users.restore` | بازیابی فقط همان کاربر |

مدیری که `permissions.assign` ندارد نمی‌تواند کاربری با مجوزهای بالاتر از مجوزهای خودش بسازد/مدیریت کند یا نقش بالاتر به او بدهد. این بررسی علاوه بر مجوز مسیر و در مقابل نقش فعلی هدف و نقش درخواستی است. `admin` نمی‌تواند `super-admin` ایجاد کند.

ایجاد از `multipart/form-data` استفاده می‌کند؛ `firstName/lastName` بین ۲ تا ۱۲۰ نویسه، `nationalCode/phone/roleId` الزامی و `status/avatar` اختیاری‌اند. `password` حتی در ساخت توسط مدیر پذیرفته نمی‌شود. نقش باید حذف‌نشده باشد. برای ورود، کاربر جریان [اولین رمز](09-authentication.md) را طی می‌کند.

```sh
curl -X POST http://localhost:3000/api/v1/users -H "Authorization: Bearer ACCESS_TOKEN" -F "firstName=علی" -F "lastName=رضایی" -F "nationalCode=0012345679" -F "phone=09121234567" -F "roleId=ROLE_UUID" -F "avatar=@avatar.png"
```

ویرایش JSON یا multipart است. فقط `firstName/lastName/nationalCode/phone/roleId/removeAvatar` و فایل `avatar` پذیرفته می‌شوند؛ `password/status/deletedAt/avatarFileId` مجاز نیستند. `removeAvatar=true` و فایل جدید هم‌زمان `400` می‌دهند. آواتار فقط PNG/JPEG/WebP معتبر است. تعویض/حذف ارتباط، ردیف آواتار قبلی را حذف نرم و بایت‌های آن را نگه می‌دارد.

فهرست از `page=1`، `limit=20` با سقف ۱۰۰، `search` روی نام/نام خانوادگی/کد ملی/تلفن، `status`، `roleId`، `deleted=exclude|include|only`، `sortBy=createdAt|firstName|lastName|status` و `sortOrder=asc|desc` پشتیبانی می‌کند. دو حالت `include/only` علاوه بر `users.read` به `users.restore` نیاز دارند.

پاسخ‌ها `hasPassword`، هویت ماسک‌شده، `role:{id,name,slug}` و `avatar:{id,url,mimeType,size}|null` دارند. رمز یا هش هرگز برنمی‌گردد. نقش/آواتار حذف‌شده در mapper پنهان می‌شود. برای نمونهٔ کامل [مرجع API](15-api-reference.md) را ببینید.

غیرفعال‌سازی یا حذف در یک تراکنش، نشست‌ها و refreshها را باطل و OTP/چالش‌ها را مصرف‌شده می‌کند. تغییر تلفن/کد ملی نیز دسترسی قبلی را باطل می‌کند. غیرفعال‌کردن مجدد همان وضعیت `400` است. حذف کاربر آواتار را پاک نمی‌کند.

بازیابی وجود حذف نرم، نقش معتبر و یکتایی هویت را بررسی می‌کند. فقط `deletedAt` همان کاربر پاک می‌شود؛ نشست‌ها، OTP و challengeهای قبلی دوباره زنده نمی‌شوند. کد ملی/تلفن پس از حذف نرم هم رزرو می‌مانند. شکست عملیات پس از آپلود تازه، همان آپلود را جبران می‌کند؛ این جبران مسیر حذف عمومی نیست.
