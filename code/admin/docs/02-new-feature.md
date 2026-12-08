# افزودن ویژگی

راهنمای کامل و جاری به [FEATURE-DEVELOPMENT.md](./FEATURE-DEVELOPMENT.md) منتقل شده است. راهنمای قرارداد و سرویس نیز [API-GUIDELINES.md](./API-GUIDELINES.md) است.

ترتیب کار: مالکیت و lazy route → قرارداد تولیدی → view model لازم → سرویس مرکزی دامنه و adapter ویژگی → store مشترک چرخهٔ وضعیت → component/form اصلی → آزمون رفتار → lint، typecheck، unit، build و مرورگر. هیچ DTO backend دستی، HttpClient در ویژگی، import از ویژگی همسایه یا صفحهٔ جایگزین مجاز نیست.

نمونهٔ واقعی کوچک: `feature/configuration/service/city.ts`، `store/city.store.ts` و `component/city/*`. نمونهٔ فرم تو‌در‌تو: `feature/user/component/personnel/*` همراه با `pattern/person-editor`. مثال قبلی Settings که در این برنامه پیاده نشده بود، مرجع کد جاری نیست؛ endpoint/ویژگی جدید فقط با قرارداد واقعی افزوده شود.
