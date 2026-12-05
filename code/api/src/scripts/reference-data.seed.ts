import { Prisma } from '@/generated/prisma/client';
import {
  REFERENCE_RESOURCES,
  type ReferenceModel,
} from '@modules/reference-data/reference.service';
import { normalizeReferenceName } from '@modules/reference-data/reference.utils';

export const REFERENCE_SEED_NAMES = {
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

export interface ReferenceSeedReport {
  model: ReferenceModel;
  raw: number;
  unique: number;
  inserted: number;
  existing: string[];
  deleted: string[];
  duplicates: Array<{ name: string; duplicateOf: string }>;
}

/** Caller uses ReadCommitted so reads after the service's lock see its last commit. */
export async function seedReferenceData(
  tx: Prisma.TransactionClient,
  datasets: Readonly<Record<ReferenceModel, readonly string[]>> = REFERENCE_SEED_NAMES,
): Promise<ReferenceSeedReport[]> {
  // The adapter binds generated DateTimes without an offset. Keep the instant
  // correct even when PostgreSQL defaults to a local timezone; transaction-only.
  await tx.$queryRaw`SELECT set_config('TimeZone', 'UTC', true)`;
  const reports: ReferenceSeedReport[] = [];
  // Fixed lock order also makes concurrent seed executions safe.
  for (const model of Object.keys(REFERENCE_RESOURCES) as ReferenceModel[]) {
    const resource = REFERENCE_RESOURCES[model];
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(1768124021::int, ${resource.lock}::int)`;
    const table = Prisma.raw(`"${resource.table}"`);
    const delegate = tx[model] as Prisma.TransactionClient['city'];
    const seen = new Map<string, string>();
    const report: ReferenceSeedReport = {
      model,
      raw: datasets[model].length,
      unique: 0,
      inserted: 0,
      existing: [],
      deleted: [],
      duplicates: [],
    };

    for (const rawName of datasets[model]) {
      const name = normalizeReferenceName(rawName);
      // Use the index function itself: JS case folding need not match PostgreSQL.
      const [normalized] = await tx.$queryRaw<Array<{ key: string }>>`
        SELECT reference_normalized_name(${name}) AS key
      `;
      const key = normalized!.key;
      const duplicateOf = seen.get(key);
      if (duplicateOf !== undefined) {
        report.duplicates.push({ name: rawName, duplicateOf });
        continue;
      }
      seen.set(key, rawName);
      report.unique += 1;

      // Deliberately include deleted roots: their normalized names stay reserved.
      // A same-named child does not satisfy a requested root.
      const [existing] = await tx.$queryRaw<Array<{ name: string; deletedAt: Date | null }>>(
        Prisma.sql`SELECT name, deleted_at AS "deletedAt" FROM ${table}
          WHERE parent_id IS NULL AND reference_normalized_name(name) = ${key} LIMIT 1`,
      );
      if (existing) {
        (existing.deletedAt === null ? report.existing : report.deleted).push(existing.name);
        continue;
      }

      // Let the existing Prisma defaults generate UUIDs and current timestamps.
      // Never update, reactivate, reparent or restore a matching record.
      await delegate.create({ data: { name, parentId: null, status: true } });
      report.inserted += 1;
    }
    reports.push(report);
  }
  return reports;
}
