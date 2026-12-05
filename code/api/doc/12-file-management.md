# مدیریت فایل

| مسیر زیر `/api/v1/files` | سیاست |
| --- | --- |
| `POST /` | `files.upload`، یک فایل multipart |
| `GET /public/:filename` | عمومی؛ ردیف فعال و `PUBLIC` لازم است |
| `GET /private/:id` | access معتبر؛ مالک یا مجوز `files.read` |
| `DELETE /:id` | `files.delete`؛ فقط حذف نرم |

فیلد `file` الزامی و `visibility=PUBLIC|PRIVATE` اختیاری با پیش‌فرض PRIVATE است. `ownerId` از نشست می‌آید و از بدنه پذیرفته نمی‌شود. مسیر عمومی **filename** تصادفی می‌گیرد، نه UUID ردیف به‌تنهایی. فایل خصوصی از مسیر عمومی `404` می‌دهد.

اعتبارسنجی شامل سقف اندازه در parser و سرویس، تطابق `size` و buffer، نام حداکثر ۲۵۵ نویسه بدون separator/control، پسوند مجاز، MIME مجاز و magic bytes است. MIME و پسوند واقعی باید با اعلام کلاینت تطابق داشته باشند؛ `jpeg` به `jpg` نرمال می‌شود. نمونهٔ تنظیمات PNG/JPEG/WebP/PDF است؛ آواتار فقط سه نوع تصویر را می‌پذیرد. فایل حجیم `413` و نوع یا محتوای ناسازگار `400` می‌گیرد.

نام ذخیره‌شده `UUID.ext` و مسیر منطقی `public/UUID.ext` یا `private/UUID.ext` است. نام اصلی برای انتخاب مسیر استفاده نمی‌شود. `LocalStorageProvider` دو ریشهٔ مجزا دارد، traversal/مسیر مطلق را رد می‌کند و فایل را با حالت عدم بازنویسی ذخیره می‌کند.

```sh
curl -X POST http://localhost:3000/api/v1/files -H "Authorization: Bearer ACCESS_TOKEN" -F "file=@sample.png" -F "visibility=PRIVATE"
```

پاسخ ۲۰۱ شامل `id/originalName/filename/mimeType/extension/size/visibility/ownerId/url/createdAt` در envelope است. size در SQL از نوع BigInt است؛ در JSON اگر در محدودهٔ امن باشد number و در غیر این صورت string ده‌دهی است. `storagePath` داخلی بازگردانده نمی‌شود. لینک از `APP_URL` و API prefix ساخته می‌شود؛ `UPLOAD_PUBLIC_BASE_URL` mount ایجاد نمی‌کند.

هیچ ریشه‌ای static mount نیست. حتی لینک عمومی پیش از خواندن بایت‌ها، دیتابیس را بررسی می‌کند و `Cache-Control:no-store` دارد. فایل خصوصی `private,no-store`، Content-Type معتبر، نام encodeشده و `nosniff` دارد. مالکیت فقط بعد از احراز هویت جاری اعتبار دارد؛ مدیر کل نیز برای خواندن فایل دیگران به `files.read` دیتابیسی نیاز دارد.

حذف معمول فقط `deletedAt` را تغییر می‌دهد. بایت فایل عمومی و خصوصی باقی می‌ماند و هر دو مسیر پس از حذف `404` می‌دهند. حذف کاربر آواتار را نگه می‌دارد؛ تعویض آواتار قبلی را حذف نرم می‌کند. API حذف فیزیکی/purge یا restore عمومی فایل وجود ندارد.

شکست درج فایل در دیتابیس با حذف بایت تازه‌نوشته‌شده جبران می‌شود. شکست تراکنش ساخت/ویرایش کاربر بعد از آپلود نیز همان فایل تازه را از storage و رکورد حذف می‌کند. این رفتار فقط جبران عملیات ناموفق است و پاک‌سازی فایل‌های موجود کاربر نیست. شکست filesystem در جبران باید با پایش فضای ذخیره و فرایند عملیاتی رسیدگی شود.

`StorageProvider` قرارداد `save/read/remove/exists` دارد؛ درایور اجرایی فعلی فقط local است. برای S3 باید adapter و سیاست URL/مجوز متناظر اضافه و تست شود؛ تنظیم `UPLOAD_STORAGE_DRIVER=s3` اکنون هنگام شروع رد می‌شود. magic bytes جایگزین ضدبدافزار یا decode/re-encode کامل تصویر نیست؛ به نیاز محصول می‌توان اسکن مستقل افزود.
