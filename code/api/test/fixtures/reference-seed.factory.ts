import type { ReferenceModel } from '@modules/reference-data/reference.service';
import { normalizeReferenceName } from '@modules/reference-data/reference.utils';
import { referenceRow } from './reference.factory';

/** Independent acceptance fixture: retain every spelling and punctuation mark supplied. */
export const expectedReferenceSeedInputs = {
  city: [
    'ایذه',
    'رامهرمز',
    'شمس آباد( عقدا)',
    'بهشهر',
    'بزد',
    'یرد',
    'نهبندان',
    'ترک آباد',
    'مجومرد',
    'رکن آباد',
    'اردکان-  ترک آباد',
    'اردکان احمدآباد',
    'اردکان- ترک آباد',
    'اردکان- احمدآباد',
    'میبد- بفروئیه',
    'اردکان- عقدا- هفتادر',
    'میبد بفروئیه',
    'اردکان - ترک آباد',
    'میبد - بفروییه',
    'یزد_بهاباد',
    'بهاباد احمد آباد',
    'اردل بخش میانکوه دهستان شلیل',
    'کرج شهرستان فردیس',
    'هفشجان',
    'قلعه تل',
  ],
  field: [
    'تنیس روی میز',
    'کاراته',
    'ایروبیک',
    'بازی ها و ورزش کودکان',
    'بسکتبال',
    'کشتی',
    'شطرنج',
    'ووشو',
    'تکواندو',
    'شنا',
    'فوتسال',
    'شمشیربازی',
    'دو و میدانی',
    'ژیمناستیک',
    'بدمینتون',
    'والیبال',
    'فوتبال',
    'اسکیت',
  ],
  unit: [
    'حراست',
    'IT',
    'عمرانی',
    'اداری',
    'انبار',
    'خدمات',
    'خرید',
    'تاسیسات',
    'DCC',
    'فضای سبز',
    'RO',
    'آزمایشگاه',
    'مواد اولیه',
    'برق',
    'ماشین آلات',
    'کنترل پروژه',
    'منابع طبیعی',
    'باشگاه اسب سواری',
    'انباشت و برداشت',
    'موسسه فرهنگی',
    'پلیس راهور',
    'نیروگاه سیکل ترکیبی',
    'ترانسپورت',
    'راننده',
    'راننده مینی بوس',
  ],
  position: ['راننده', 'اپراتور', 'اعضای هیات مدیره'],
} as const satisfies Record<ReferenceModel, readonly string[]>;

export function expectedReferenceSeedNames(model: ReferenceModel): string[] {
  return [...new Set(expectedReferenceSeedInputs[model].map(normalizeReferenceName))].sort();
}

/** Random namespace keeps database regression cases independent across runs. */
export function referenceSeedCaseFactory() {
  const unrelated = referenceRow();
  const inputs = {
    city: [`${unrelated.name} city`],
    unit: [`${unrelated.name} unit`],
    position: [`${unrelated.name} position`],
    field: [`${unrelated.name} field`],
  };
  return { inputs, unrelated };
}

export function referenceSeedPreservationFactory(model: ReferenceModel) {
  const { inputs, unrelated } = referenceSeedCaseFactory();
  const name = inputs[model][0]!;
  const existing = referenceRow({
    name: `\ufeff${name.toLowerCase().replaceAll(' ', '\u2003\t')}\n`,
    status: false,
  });
  const deleted = referenceRow({ name: `${name} deleted`, deletedAt: new Date() });
  const parent = referenceRow();
  const child = referenceRow({ name: `${name} child`, parentId: parent.id });
  inputs[model] = [name, ` ${name.toUpperCase()} `, deleted.name, child.name];
  return { inputs, existing, deleted, parent, child, unrelated };
}
