# الگوهای رابط، فرم و فایل

NG-ZORRO و Tailwind فعلی، فارسی/RTL، theme و markup اصلی حفظ می‌شوند. مهاجرت API نباید ظاهر جدول، برد شرکت، فرم، کشو، فواصل، رنگ یا رفتار موبایل را تغییر دهد. اجزای متکی به سرویس برنامه در pattern و کنترل عمومی در ui قرار می‌گیرد.

فرم‌های جاری Signal Forms هستند؛ validation فارسی نزدیک فیلد، readonly هویت موجود و منع ارسال هنگام busy/upload حفظ شود. مثال‌ها: CityForm، AdminForm، PersonnelForm و RelationForm اصلی. DTO شبکه مدل فرم نیست؛ فقط سرویس نگاشت payload می‌سازد. lookup انتخاب‌شدهٔ خارج فهرست باید از GET مستقل UUID resolve شود؛ خطای lookup را به «یافت نشد» تبدیل نکنید.

ConfirmService در `pattern/confirm` بر اساس viewport همان modal/drawer را انتخاب می‌کند. استفادهٔ فرم، حذف، نماینده و Excel از teardown، تأیید و بازگرداندن focus پیروی کند. نمایندهٔ draft بدون UUID ذخیره‌شده به payload شرکت نمی‌رود؛ ابتدا باید انتخاب draft حذف/حل شود. backend، ساخت خودکار نماینده در درخواست شرکت ندارد.

مسیرهای جاری فایل:

- `pattern/upload-file/upload-file.component.ts`: انتخاب، crop، لغو، busy و پیشرفت.
- `pattern/cropper-modal/`: ابزار برش اصلی، بدون تغییر قالب/سبک در انتقال پوشه.
- `core/files/files-api.service.ts`: POST فایل تایپ‌شده، خروجی Blob و تبدیل رویداد پیشرفت.
- `pattern/file-preview/bearer.pipe.ts`: دریافت preview مجاز از endpoint فایل تولیدی.
- `pattern/date-picker/`: انتخابگر شمسی اصلی و کنترل ورودی/روز بدون ساعت.

ارسال فایل فقط POST `/files` است؛ chunk upload و endpointهای upload/download قدیمی حذف شده‌اند چون قرارداد جاری ندارند. لغو crop هیچ درخواست نمی‌سازد؛ تأیید یک File می‌فرستد. فایل حساب پس از upload با `avatarFileId` ذخیره می‌شود. درصد خواندن Excel مربوط به FileReader محلی است، نه شبکه.

`pattern/export/service/export.ts` با ExcelColumn تایپ‌شده، unknown برای سلول خام، generic برای ردیف و نگاشت مسیر تو‌در‌تو کار می‌کند. XLSX/XLS/CSV به‌صورت lazy خوانده می‌شود؛ پیش‌فرض ۱۰ مگابایت و ۱۰هزار ردیف است. preview، نام/alias ستون، خطای سطر، حفظ صفر تلفن و بازبینی پیش از تأیید وجود دارد. import داده را در سرور ذخیره نمی‌کند و export فقط ردیف‌های داده‌شده را می‌گیرد. مدل spreadsheet قدیمی هنوز ورودی عددی را در preview محلی می‌پذیرد؛ این ورودی مدل API/UUID نیست.

رفتارها را از label، role، متن و خروجی مشاهده‌شده آزمون کنید. برای تحویل، حالت فهرست، فرم باز، خطا و تعامل فایل را در موبایل و دسکتاپ تصویر بگیرید؛ وجود screenshot بدون اجرای تعامل کافی نیست.
